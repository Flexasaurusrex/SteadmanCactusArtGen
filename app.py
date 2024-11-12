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
                        save_kwargs = {}
                        if export_format.lower() == 'jpg':
                            save_kwargs['format'] = 'JPEG'
                            save_kwargs['quality'] = 95  # High quality JPEG
                        else:
                            save_kwargs['format'] = 'PNG'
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
    
    # Decode and save image at 144 DPI (2400x2400 resolution for 144 DPI at same size)
    img_data = base64.b64decode(image_data.split(',')[1])
    with Image.open(io.BytesIO(img_data)) as img:
        # Calculate new dimensions for 144 DPI (2x the original 72 DPI)
        target_size = (2400, 2400)  # Doubled from 1200x1200
        
        # Resize to target size if not already at that size
        if img.size != target_size:
            img = img.resize(target_size, Image.Resampling.LANCZOS)
        
        # Set DPI metadata
        img.info['dpi'] = (144, 144)
        
        # Save with high quality and DPI information
        img.save(filepath, 'PNG', optimize=True, dpi=(144, 144))
    
    # Save to database
    artwork = ArtworkGeneration(
        image_path=filepath,
        style_params=params
    )
    db.session.add(artwork)
    db.session.commit()
    
    return filepath

def randomize_parameters(base_params):
    """Create a randomized variation of the input parameters within acceptable ranges"""
    # Create a copy of the base parameters
    params = base_params.copy()
    
    # Define variation ranges for each parameter type with increased ranges and adjusted weights
    variations = {
        'intensity': {'range': 0.3, 'min': 0.1, 'max': 1.0, 'weight': 1.2},
        'chaos': {'range': 0.35, 'min': 0.1, 'max': 1.0, 'weight': 1.4},
        'lineThickness': {'range': 0.4, 'min': 0.5, 'max': 3.0, 'weight': 1.0},
        'vegetationDensity': {'range': 0.3, 'min': 0.2, 'max': 2.0, 'weight': 1.1},
        'mountainComplexity': {'range': 3, 'min': 3, 'max': 12, 'weight': 1.2},
        'textureGrain': {'range': 0.3, 'min': 0.2, 'max': 2.0, 'weight': 0.9},
        'colorIntensity': {'range': 0.25, 'min': 0.5, 'max': 1.5, 'weight': 1.3},
        'hueAdjust': {'range': 30, 'min': -180, 'max': 180, 'weight': 0.8}
    }
    
    # Color tone variations with weighted probabilities
    color_tones = {
        'desert': 0.3,
        'sunset': 0.25,
        'night': 0.15,
        'morning': 0.2,
        'storm': 0.1
    }
    
    # Randomize numeric parameters
    for param_name, variation in variations.items():
        if param_name in params:
            base_value = float(params[param_name])
            variation_amount = variation['range'] * variation['weight']
            
            if param_name == 'mountainComplexity':
                # Integer parameter
                delta = random.randint(-int(variation_amount), int(variation_amount))
                new_value = base_value + delta
            elif param_name == 'hueAdjust':
                # Special case for hue adjustment
                delta = random.uniform(-variation_amount, variation_amount) * 15
                new_value = base_value + delta
            else:
                # Float parameters with weighted randomization
                delta = random.uniform(-variation_amount, variation_amount) * base_value
                new_value = base_value + delta
            
            # Ensure values stay within bounds
            params[param_name] = max(variation['min'], min(variation['max'], new_value))
    
    # Randomly change color tone based on weighted probabilities with increased chance (50%)
    if 'color_tone' in params:
        if random.random() < 0.5:  # 50% chance to change color tone
            params['color_tone'] = random.choices(
                list(color_tones.keys()),
                weights=list(color_tones.values())
            )[0]
    
    # Ensure aesthetic coherence with conditional adjustments
    if params.get('chaos', 0) > 0.8:
        # Increase line thickness for high chaos
        params['lineThickness'] = min(3.0, params.get('lineThickness', 1) * 1.2)
        
    if params.get('intensity', 0) < 0.3:
        # Reduce vegetation density for low intensity
        params['vegetationDensity'] = max(0.2, params.get('vegetationDensity', 1) * 0.8)
    
    # Adjust color intensity based on time of day themes
    if params.get('color_tone') == 'night':
        params['colorIntensity'] = max(0.5, min(1.2, params.get('colorIntensity', 1) * 0.85))
    elif params.get('color_tone') == 'sunset':
        params['colorIntensity'] = max(0.5, min(1.5, params.get('colorIntensity', 1) * 1.15))
    
    return params

@app.route('/generate', methods=['POST'])
def generate_art():
    try:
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
        
        # Generate randomized parameters for the image
        variation_params = randomize_parameters(base_params)
        
        # Save the image and get the filepath
        filepath = save_image(canvas_data, variation_params)
        
        return jsonify({
            'status': 'success',
            'images': [{
                'image': f'/{filepath}',
                'id': random.randint(1000, 9999),
                'parameters': variation_params
            }]
        })
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': str(e)
        }), 500

with app.app_context():
    import models
    db.create_all()