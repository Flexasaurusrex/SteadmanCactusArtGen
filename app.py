import os
from flask import Flask, render_template, jsonify, request, send_file
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy.orm import DeclarativeBase
import random
from PIL import Image, ImageEnhance
import io
import base64
import json
from datetime import datetime
import zipfile
from werkzeug.utils import secure_filename
import math

class Base(DeclarativeBase):
    pass

db = SQLAlchemy(model_class=Base)
app = Flask(__name__)
app.secret_key = os.environ.get("FLASK_SECRET_KEY") or "marfa_desert_art_key"
app.config["SQLALCHEMY_DATABASE_URI"] = os.environ.get("DATABASE_URL", "sqlite:///art.db")
app.config["SQLALCHEMY_ENGINE_OPTIONS"] = {
    "pool_recycle": 300,
    "pool_pre_ping": True,
}
db.init_app(app)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/history')
def get_history():
    from models import ArtworkGeneration
    artworks = ArtworkGeneration.query.order_by(ArtworkGeneration.created_at.desc()).limit(10).all()
    return jsonify([{
        'id': artwork.id,
        'created_at': artwork.created_at.isoformat(),
        'image_path': artwork.image_path,
        'style_params': artwork.style_params
    } for artwork in artworks])

@app.route('/export-batch', methods=['POST'])
def export_batch():
    try:
        image_paths = request.json.get('image_paths', [])
        export_format = request.json.get('format', 'png')
        
        if not image_paths:
            return jsonify({'status': 'error', 'message': 'No images selected'}), 400
        
        zip_filename = f'desert_art_export_{datetime.now().strftime("%Y%m%d_%H%M%S")}.zip'
        zip_path = os.path.join('static/generated', zip_filename)
        
        target_size = (1200, 1200)
        
        with zipfile.ZipFile(zip_path, 'w') as zipf:
            for idx, path in enumerate(image_paths):
                if path.startswith('/'):
                    path = path[1:]
                
                if os.path.exists(path):
                    with Image.open(path) as img:
                        if img.size != target_size:
                            img = img.resize(target_size, Image.Resampling.LANCZOS)
                        
                        if export_format.lower() == 'jpg' and img.mode in ('RGBA', 'LA'):
                            img = img.convert('RGB')
                        
                        img_byte_arr = io.BytesIO()
                        save_kwargs = {}
                        if export_format.lower() == 'jpg':
                            save_kwargs['format'] = 'JPEG'
                            save_kwargs['quality'] = 95
                        else:
                            save_kwargs['format'] = 'PNG'
                            save_kwargs['optimize'] = True
                        
                        img.save(img_byte_arr, **save_kwargs)
                        img_byte_arr.seek(0)
                        
                        base_name = os.path.splitext(os.path.basename(path))[0]
                        zipf.writestr(f'{base_name}.{export_format.lower()}', img_byte_arr.getvalue())
        
        return jsonify({
            'status': 'success',
            'download_url': f'/{zip_path}'
        })
        
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': str(e)
        }), 500

def get_random_weighted(min_val, max_val, weight=1.0):
    """Generate a random number with weighted distribution towards the center"""
    x = random.random()
    weighted = (math.tanh((x - 0.5) * weight) + 1) / 2
    return min_val + (max_val - min_val) * weighted

def ensure_distinct_parameters(existing_params, new_params, min_difference=0.15):
    """Ensure the new parameters are sufficiently different from existing ones"""
    def calculate_difference(params1, params2):
        diff_sum = 0
        count = 0  # Initialized count variable
        weights = {
            'intensity': 1.5,
            'chaos': 1.2,
            'colorIntensity': 1.8,
            'hueAdjust': 1.3,
            'mountainComplexity': 1.4,
            'vegetationDensity': 1.2
        }
        
        for key in params1:
            if key in params2 and isinstance(params1[key], (int, float)):
                weight = weights.get(key, 1.0)
                normalized_diff = abs(float(params1[key]) - float(params2[key])) / (
                    max(abs(float(params1[key])), abs(float(params2[key]))) + 0.0001
                )
                diff_sum += normalized_diff * weight
                count += 1
        return diff_sum / count if count > 0 else 0

    max_attempts = 10
    current_attempt = 0
    
    while current_attempt < max_attempts:
        if not existing_params:
            return True
        
        min_diff = min(calculate_difference(existing_params[i], new_params) 
                      for i in range(len(existing_params)))
        
        if min_diff >= min_difference:
            return True
            
        current_attempt += 1
        
    return False

def randomize_parameters(base_params, existing_params=[]):
    """Create a randomized variation of the input parameters with enhanced variation"""
    params = base_params.copy()
    max_attempts = 20
    
    for attempt in range(max_attempts):
        # Increased variation ranges for more diversity
        base_intensity = float(params['intensity'])
        params['intensity'] = get_random_weighted(
            max(0.1, base_intensity - 0.3),
            min(1.0, base_intensity + 0.3),
            weight=1.5
        )
        
        base_chaos = float(params['chaos'])
        params['chaos'] = get_random_weighted(
            max(0.1, base_chaos - 0.4),
            min(1.0, base_chaos + 0.4),
            weight=1.2
        )
        
        if 'lineThickness' in params:
            base_thickness = float(params['lineThickness'])
            params['lineThickness'] = get_random_weighted(
                max(0.5, base_thickness - 0.5),
                min(3.0, base_thickness + 0.5),
                weight=2.0
            )
        
        if 'vegetationDensity' in params:
            base_density = float(params['vegetationDensity'])
            params['vegetationDensity'] = get_random_weighted(
                max(0.2, base_density - 0.4),
                min(2.0, base_density + 0.4),
                weight=1.8
            )
        
        if 'mountainComplexity' in params:
            base_complexity = float(params['mountainComplexity'])
            variation = random.randint(-3, 3)  # Increased range
            params['mountainComplexity'] = max(3, min(12, base_complexity + variation))
            # Add random mountain position offsets
            params['mountainOffset'] = random.uniform(-0.2, 0.2)
        
        if 'textureGrain' in params:
            base_grain = float(params['textureGrain'])
            params['textureGrain'] = get_random_weighted(
                max(0.2, base_grain - 0.35),
                min(2.0, base_grain + 0.35),
                weight=2.0
            )
        
        if 'colorIntensity' in params:
            base_color_intensity = float(params['colorIntensity'])
            params['colorIntensity'] = get_random_weighted(
                max(0.5, base_color_intensity - 0.3),
                min(1.5, base_color_intensity + 0.3),
                weight=1.5
            )
        
        if 'hueAdjust' in params:
            base_hue = float(params['hueAdjust'])
            hue_variation = get_random_weighted(-45, 45, weight=1.2)  # Increased range
            params['hueAdjust'] = (base_hue + hue_variation) % 360
        
        # Add cloud formation variations
        params['cloudDensity'] = random.uniform(0.6, 1.4)
        params['cloudPattern'] = random.randint(1, 4)
        
        if ensure_distinct_parameters(existing_params, params):
            return params
    
    return params

@app.route('/generate', methods=['POST'])
def generate_art():
    try:
        quantity = min(int(request.form.get('quantity', 1)), 10)  # Limit to 10 images max
        base_params = {
            'intensity': float(request.form.get('intensity', 0.5)),
            'chaos': float(request.form.get('chaos', 0.5)),
            'color_tone': request.form.get('color_tone', 'desert'),
            'lineThickness': float(request.form.get('lineThickness', 1.0)),
            'vegetationDensity': float(request.form.get('vegetationDensity', 1.0)),
            'mountainComplexity': float(request.form.get('mountainComplexity', 5)),
            'textureGrain': float(request.form.get('textureGrain', 1.0)),
            'colorIntensity': float(request.form.get('colorIntensity', 1.0)),
            'hueAdjust': float(request.form.get('hueAdjust', 0))
        }
        
        canvas_data = request.form.get('canvas_data')
        if not canvas_data:
            raise ValueError("No canvas data provided")
        
        try:
            image_data = base64.b64decode(canvas_data.split(',')[1])
            base_img = Image.open(io.BytesIO(image_data))
        except Exception as e:
            raise ValueError(f"Invalid canvas data: {str(e)}")
        
        generated_images = []
        generated_params = []
        
        os.makedirs('static/generated', exist_ok=True)
        
        for _ in range(quantity):
            try:
                variation_params = randomize_parameters(base_params, generated_params)
                generated_params.append(variation_params)
                
                variation_img = base_img.copy()
                
                # Apply enhanced parameter-based transformations
                if variation_params != base_params:
                    # Color transformations with increased variation
                    enhancer = ImageEnhance.Color(variation_img)
                    variation_img = enhancer.enhance(variation_params['colorIntensity'] * 1.2)
                    
                    # Brightness/contrast adjustments with wider range
                    brightness = ImageEnhance.Brightness(variation_img)
                    variation_img = brightness.enhance(0.7 + (variation_params['intensity'] * 0.6))
                    
                    # Contrast enhancement for more dramatic effects
                    contrast = ImageEnhance.Contrast(variation_img)
                    variation_img = contrast.enhance(0.8 + (variation_params['chaos'] * 0.4))
                    
                    # Apply enhanced hue rotation
                    if variation_params['hueAdjust'] != 0:
                        variation_img = variation_img.convert('HSV')
                        h, s, v = variation_img.split()
                        h = h.point(lambda x: (x + variation_params['hueAdjust'] * 1.5) % 256)
                        s = s.point(lambda x: min(255, x * (1 + variation_params['chaos'] * 0.3)))
                        variation_img = Image.merge('HSV', (h, s, v)).convert('RGB')
                
                timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
                filepath = f'static/generated/generated_{timestamp}_{random.randint(1000, 9999)}.png'
                
                variation_img.save(filepath, 'PNG', optimize=True)
                
                artwork = models.ArtworkGeneration(
                    image_path=filepath,
                    style_params=variation_params
                )
                db.session.add(artwork)
                
                generated_images.append({
                    'image': f'/{filepath}',
                    'id': artwork.id,
                    'parameters': variation_params
                })
                
            except Exception as e:
                print(f"Error generating variation {_+1}: {str(e)}")
                continue
        
        if not generated_images:
            raise ValueError("Failed to generate any valid images")
        
        db.session.commit()
        
        return jsonify({
            'status': 'success',
            'images': generated_images
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({
            'status': 'error',
            'message': str(e)
        }), 500

with app.app_context():
    import models
    db.create_all()