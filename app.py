import os
from flask import Flask, render_template, jsonify, request, send_file
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy.orm import DeclarativeBase
import random
from PIL import Image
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
            
        # Create a temporary ZIP file
        zip_filename = f'desert_art_export_{datetime.now().strftime("%Y%m%d_%H%M%S")}.zip'
        zip_path = os.path.join('static/generated', zip_filename)
        
        # Ensure the target resolution
        target_size = (1200, 1200)
        
        with zipfile.ZipFile(zip_path, 'w') as zipf:
            for idx, path in enumerate(image_paths):
                if path.startswith('/'):
                    path = path[1:]  # Remove leading slash
                
                if os.path.exists(path):
                    # Open and resize the image to 1200x1200 if needed
                    with Image.open(path) as img:
                        # Resize if not already at target size
                        if img.size != target_size:
                            img = img.resize(target_size, Image.Resampling.LANCZOS)
                        
                        # Convert to RGB if PNG and exporting as JPG
                        if export_format.lower() == 'jpg' and img.mode in ('RGBA', 'LA'):
                            img = img.convert('RGB')
                        
                        # Save to bytes with high quality
                        img_byte_arr = io.BytesIO()
                        save_kwargs = {'format': 'JPEG' if export_format.lower() == 'jpg' else 'PNG'}
                        if export_format.lower() == 'jpg':
                            save_kwargs['quality'] = 95  # High quality JPEG
                        else:
                            save_kwargs['optimize'] = True  # Optimize PNG
                        
                        img.save(img_byte_arr, **save_kwargs)
                        img_byte_arr.seek(0)
                        
                        # Add to ZIP with new format extension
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

def save_image(image_data, params):
    from models import ArtworkGeneration
    
    # Create directory if it doesn't exist
    os.makedirs('static/generated', exist_ok=True)
    
    # Generate unique filename
    timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
    filename = f'generated_{timestamp}_{random.randint(1000, 9999)}.png'
    filepath = f'static/generated/{filename}'
    
    # Decode and save image at 1200x1200 resolution
    img_data = base64.b64decode(image_data.split(',')[1])
    with Image.open(io.BytesIO(img_data)) as img:
        # Resize to 1200x1200 if not already at that size
        if img.size != (1200, 1200):
            img = img.resize((1200, 1200), Image.Resampling.LANCZOS)
        img.save(filepath, 'PNG', optimize=True)
    
    # Save to database
    artwork = ArtworkGeneration(
        image_path=filepath,
        style_params=params
    )
    db.session.add(artwork)
    db.session.commit()
    
    return filepath

def get_random_weighted(min_val, max_val, weight=1.0):
    """Generate a random number with weighted distribution towards the center"""
    # Use sigmoid-like function for more natural distribution
    x = random.random()
    weighted = (math.tanh((x - 0.5) * weight) + 1) / 2
    return min_val + (max_val - min_val) * weighted

def ensure_distinct_parameters(existing_params, new_params, min_difference=0.2):
    """Ensure the new parameters are sufficiently different from existing ones"""
    def calculate_difference(params1, params2):
        diff_sum = 0
        count = 0
        for key in params1:
            if key in params2 and isinstance(params1[key], (int, float)):
                normalized_diff = abs(float(params1[key]) - float(params2[key])) / (
                    max(abs(float(params1[key])), abs(float(params2[key]))) + 0.0001
                )
                diff_sum += normalized_diff
                count += 1
        return diff_sum / count if count > 0 else 0

    max_attempts = 10
    current_attempt = 0
    
    while current_attempt < max_attempts:
        if not existing_params:  # If no existing parameters, accept new ones
            return True
        
        # Calculate minimum difference from all existing parameter sets
        min_diff = min(calculate_difference(existing_params[i], new_params) 
                      for i in range(len(existing_params)))
        
        if min_diff >= min_difference:
            return True
            
        current_attempt += 1
        
    return False

def randomize_parameters(base_params, existing_params=[]):
    """Create a randomized variation of the input parameters with enhanced variation"""
    params = base_params.copy()
    max_attempts = 20  # Maximum attempts to generate distinct parameters
    
    for attempt in range(max_attempts):
        # Enhanced randomization for each parameter
        # Intensity: Subtle variations with weighted distribution
        base_intensity = float(params['intensity'])
        params['intensity'] = get_random_weighted(
            max(0.1, base_intensity - 0.2),
            min(1.0, base_intensity + 0.2),
            weight=1.5
        )
        
        # Chaos: More dramatic variations allowed
        base_chaos = float(params['chaos'])
        params['chaos'] = get_random_weighted(
            max(0.1, base_chaos - 0.3),
            min(1.0, base_chaos + 0.3),
            weight=1.2
        )
        
        # Line thickness: Fine control with natural distribution
        if 'lineThickness' in params:
            base_thickness = float(params['lineThickness'])
            params['lineThickness'] = get_random_weighted(
                max(0.5, base_thickness - 0.4),
                min(3.0, base_thickness + 0.4),
                weight=2.0
            )
        
        # Vegetation density: Balanced variations
        if 'vegetationDensity' in params:
            base_density = float(params['vegetationDensity'])
            params['vegetationDensity'] = get_random_weighted(
                max(0.2, base_density - 0.3),
                min(2.0, base_density + 0.3),
                weight=1.8
            )
        
        # Mountain complexity: Integer-based variations
        if 'mountainComplexity' in params:
            base_complexity = float(params['mountainComplexity'])
            variation = random.randint(-2, 2)
            params['mountainComplexity'] = max(3, min(12, base_complexity + variation))
        
        # Texture grain: Subtle variations
        if 'textureGrain' in params:
            base_grain = float(params['textureGrain'])
            params['textureGrain'] = get_random_weighted(
                max(0.2, base_grain - 0.25),
                min(2.0, base_grain + 0.25),
                weight=2.0
            )
        
        # Color intensity: Balanced variations
        if 'colorIntensity' in params:
            base_color_intensity = float(params['colorIntensity'])
            params['colorIntensity'] = get_random_weighted(
                max(0.5, base_color_intensity - 0.2),
                min(1.5, base_color_intensity + 0.2),
                weight=1.5
            )
        
        # Hue adjustment: Full range variations with preference for subtle changes
        if 'hueAdjust' in params:
            base_hue = float(params['hueAdjust'])
            hue_variation = get_random_weighted(-30, 30, weight=1.2)
            params['hueAdjust'] = (base_hue + hue_variation) % 360
        
        # Check if these parameters are sufficiently different from existing ones
        if ensure_distinct_parameters(existing_params, params):
            return params
    
    # If we couldn't generate distinct parameters after max attempts,
    # return the last generated set
    return params

@app.route('/generate', methods=['POST'])
def generate_art():
    try:
        quantity = int(request.form.get('quantity', 1))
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
        
        # Get the canvas data from the request
        canvas_data = request.form.get('canvas_data', '')
        if not canvas_data:
            return jsonify({'status': 'error', 'message': 'No canvas data provided'}), 400
        
        generated_images = []
        generated_params = []  # Keep track of parameters for ensuring distinctness
        
        for _ in range(quantity):
            # Generate randomized parameters for each image
            variation_params = randomize_parameters(base_params, generated_params)
            generated_params.append(variation_params)
            
            # Save the image and get the filepath
            filepath = save_image(canvas_data, variation_params)
            
            generated_images.append({
                'image': f'/{filepath}',
                'id': random.randint(1000, 9999),
                'parameters': variation_params
            })
        
        return jsonify({
            'status': 'success',
            'images': generated_images
        })
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': str(e)
        }), 500

with app.app_context():
    import models
    db.create_all()
