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
import numpy as np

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
                        save_kwargs = {'format': 'JPEG' if export_format.lower() == 'jpg' else 'PNG'}
                        if export_format.lower() == 'jpg':
                            save_kwargs['quality'] = 95
                        else:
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

def enhance_image_variation(img_data):
    """Create a unique variation of the input image"""
    # Decode base64 image
    img_bytes = base64.b64decode(img_data.split(',')[1])
    img = Image.open(io.BytesIO(img_bytes))
    
    # Convert to array for manipulation
    img_array = np.array(img)
    
    # Apply random adjustments
    # Hue variation
    hue_shift = random.uniform(-0.1, 0.1)
    saturation_shift = random.uniform(0.8, 1.2)
    value_shift = random.uniform(0.9, 1.1)
    
    # Convert to float for calculations
    img_float = img_array.astype(float)
    
    # Apply adjustments
    img_float *= value_shift
    np.clip(img_float, 0, 255, out=img_float)
    
    # Convert back to uint8
    img_array = img_float.astype(np.uint8)
    
    # Create new image from array
    new_img = Image.fromarray(img_array)
    
    # Save to bytes
    buffer = io.BytesIO()
    new_img.save(buffer, format='PNG')
    buffer.seek(0)
    
    # Convert back to base64
    return f"data:image/png;base64,{base64.b64encode(buffer.getvalue()).decode()}"

def save_image(image_data, params):
    from models import ArtworkGeneration
    
    os.makedirs('static/generated', exist_ok=True)
    
    timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
    filename = f'generated_{timestamp}_{random.randint(1000, 9999)}.png'
    filepath = f'static/generated/{filename}'
    
    img_data = base64.b64decode(image_data.split(',')[1])
    with Image.open(io.BytesIO(img_data)) as img:
        if img.size != (1200, 1200):
            img = img.resize((1200, 1200), Image.Resampling.LANCZOS)
        img.save(filepath, 'PNG', optimize=True)
    
    artwork = ArtworkGeneration(
        image_path=filepath,
        style_params=params
    )
    db.session.add(artwork)
    db.session.commit()
    
    return filepath

def randomize_parameters(base_params):
    """Create a randomized variation of the input parameters within acceptable ranges"""
    intensity_variation = random.uniform(0.2, 0.3)  # 20-30% variation
    chaos_variation = random.uniform(0.25, 0.35)    # 25-35% variation
    
    params = base_params.copy()
    
    # Randomize intensity with enhanced variation
    base_intensity = float(params['intensity'])
    intensity_delta = base_intensity * intensity_variation
    params['intensity'] = max(0.1, min(1.0, base_intensity + random.uniform(-intensity_delta, intensity_delta)))
    
    # Randomize chaos with enhanced variation
    base_chaos = float(params['chaos'])
    chaos_delta = base_chaos * chaos_variation
    params['chaos'] = max(0.1, min(1.0, base_chaos + random.uniform(-chaos_delta, chaos_delta)))
    
    # Enhanced parameter randomization
    if 'lineThickness' in params:
        base_thickness = float(params['lineThickness'])
        params['lineThickness'] = max(0.5, min(3.0, base_thickness * random.uniform(0.7, 1.3)))
    
    if 'vegetationDensity' in params:
        base_density = float(params['vegetationDensity'])
        params['vegetationDensity'] = max(0.2, min(2.0, base_density * random.uniform(0.8, 1.2)))
    
    if 'mountainComplexity' in params:
        base_complexity = float(params['mountainComplexity'])
        variation = random.randint(-2, 2)
        if random.random() < 0.3:  # 30% chance of bigger variation
            variation *= 2
        params['mountainComplexity'] = max(3, min(12, base_complexity + variation))
    
    if 'textureGrain' in params:
        base_grain = float(params['textureGrain'])
        params['textureGrain'] = max(0.2, min(2.0, base_grain * random.uniform(0.7, 1.3)))
    
    if 'colorIntensity' in params:
        base_color_intensity = float(params['colorIntensity'])
        params['colorIntensity'] = max(0.5, min(1.5, base_color_intensity * random.uniform(0.85, 1.15)))
    
    # Add slight hue variation
    if 'hueAdjust' in params:
        base_hue = float(params['hueAdjust'])
        hue_variation = random.uniform(-20, 20)
        params['hueAdjust'] = (base_hue + hue_variation) % 360
    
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
        
        canvas_data = request.form.get('canvas_data', '')
        if not canvas_data:
            return jsonify({'status': 'error', 'message': 'No canvas data provided'}), 400
        
        generated_images = []
        for _ in range(quantity):
            # Generate randomized parameters
            variation_params = randomize_parameters(base_params)
            
            # Create a unique variation of the image
            varied_canvas_data = enhance_image_variation(canvas_data)
            
            # Save the image and get the filepath
            filepath = save_image(varied_canvas_data, variation_params)
            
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
