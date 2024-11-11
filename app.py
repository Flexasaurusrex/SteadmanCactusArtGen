import os
from flask import Flask, render_template, jsonify, request
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy.orm import DeclarativeBase
import random
from PIL import Image
import io
import base64
import json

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

def randomize_parameters(base_params):
    """Create a randomized variation of the input parameters within acceptable ranges"""
    intensity_variation = 0.15  # ±15%
    chaos_variation = 0.20     # ±20%
    
    # Create a copy of the base parameters
    params = base_params.copy()
    
    # Randomize intensity within ±15% of base value
    base_intensity = float(params['intensity'])
    intensity_delta = base_intensity * intensity_variation
    params['intensity'] = max(0.1, min(1.0, base_intensity + random.uniform(-intensity_delta, intensity_delta)))
    
    # Randomize chaos within ±20% of base value
    base_chaos = float(params['chaos'])
    chaos_delta = base_chaos * chaos_variation
    params['chaos'] = max(0.1, min(1.0, base_chaos + random.uniform(-chaos_delta, chaos_delta)))
    
    # Randomize other parameters within reasonable ranges
    if 'lineThickness' in params:
        base_thickness = float(params['lineThickness'])
        params['lineThickness'] = max(0.5, min(3.0, base_thickness + random.uniform(-0.2, 0.2)))
    
    if 'vegetationDensity' in params:
        base_density = float(params['vegetationDensity'])
        params['vegetationDensity'] = max(0.2, min(2.0, base_density + random.uniform(-0.1, 0.1)))
    
    if 'mountainComplexity' in params:
        base_complexity = float(params['mountainComplexity'])
        params['mountainComplexity'] = max(3, min(12, base_complexity + random.randint(-1, 1)))
    
    if 'textureGrain' in params:
        base_grain = float(params['textureGrain'])
        params['textureGrain'] = max(0.2, min(2.0, base_grain + random.uniform(-0.1, 0.1)))
    
    if 'colorIntensity' in params:
        base_color_intensity = float(params['colorIntensity'])
        params['colorIntensity'] = max(0.5, min(1.5, base_color_intensity + random.uniform(-0.1, 0.1)))
    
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
            'colorIntensity': float(request.form.get('colorIntensity', 1.0))
        }
        
        # Get the canvas data from the request
        canvas_data = request.form.get('canvas_data', '')
        if not canvas_data:
            return jsonify({'status': 'error', 'message': 'No canvas data provided'}), 400
        
        # Remove the data URL prefix to get the base64 data
        base64_data = canvas_data.split(',')[1]
        
        generated_images = []
        for _ in range(quantity):
            # Generate randomized parameters for each image
            variation_params = randomize_parameters(base_params)
            
            # Convert base64 to image
            img_data = base64.b64decode(base64_data)
            img = Image.open(io.BytesIO(img_data))
            
            # Convert back to base64 for sending to frontend
            img_io = io.BytesIO()
            img.save(img_io, 'PNG')
            img_io.seek(0)
            img_data = base64.b64encode(img_io.getvalue()).decode()
            
            generated_images.append({
                'image': f'data:image/png;base64,{img_data}',
                'id': random.randint(1000, 9999),
                'parameters': variation_params  # Include the randomized parameters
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
