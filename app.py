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

def create_new_canvas(params):
    """Generate a new canvas image with the given parameters"""
    width = 1200
    height = 1200
    
    # Create a new image with a desert background
    img = Image.new('RGBA', (width, height), (245, 222, 179, 255))  # Wheat color background
    
    # Create drawing context
    draw = Image.new('RGBA', (width, height), (0, 0, 0, 0))
    
    # Generate various elements
    # Sky gradient
    for y in range(height // 2):
        alpha = int(255 * (1 - y / (height / 2)))
        color = (135, 206, 235, alpha)  # Sky blue with fading alpha
        for x in range(width):
            draw.putpixel((x, y), color)
    
    # Add randomized mountains
    mountain_count = int(params['mountainComplexity'])
    for i in range(mountain_count):
        peak_x = random.randint(0, width)
        peak_y = int(height * 0.4 + random.uniform(-0.1, 0.1) * height)
        mountain_width = random.randint(width // 4, width // 2)
        
        # Create mountain points
        points = [(peak_x, peak_y)]
        for x in range(mountain_width // 2):
            y_offset = int(math.sqrt(x) * params['chaos'] * 50)
            points.append((peak_x + x, peak_y + y_offset))
            points.append((peak_x - x, peak_y + y_offset))
        
        # Draw mountain
        mountain_color = (139, 69, 19, int(255 * params['intensity']))  # Brown with intensity
        for point in points:
            if 0 <= point[0] < width and 0 <= point[1] < height:
                draw.putpixel(point, mountain_color)
    
    # Add cacti based on vegetation density
    cactus_count = int(10 * params['vegetationDensity'])
    for _ in range(cactus_count):
        x = random.randint(0, width)
        y = int(height * 0.6 + random.uniform(-0.1, 0.1) * height)
        cactus_height = int(100 * params['intensity'])
        
        # Draw cactus
        cactus_color = (34, 139, 34, int(255 * params['intensity']))  # Forest green
        for i in range(cactus_height):
            draw.putpixel((x, y - i), cactus_color)
            # Add arms with random probability
            if random.random() < params['chaos'] * 0.1:
                arm_length = random.randint(20, 40)
                for j in range(arm_length):
                    draw.putpixel((x + j, y - i), cactus_color)
    
    # Merge layers
    img = Image.alpha_composite(img, draw)
    
    # Apply color tone adjustments
    if params['color_tone'] == 'sunset':
        r, g, b, a = img.split()
        r = r.point(lambda x: x * 1.2)
        g = g.point(lambda x: x * 0.8)
        img = Image.merge('RGBA', (r, g, b, a))
    elif params['color_tone'] == 'night':
        r, g, b, a = img.split()
        for band in (r, g, b):
            band.point(lambda x: x * 0.6)
        img = Image.merge('RGBA', (r, g, b, a))
    
    # Convert to bytes
    img_byte_arr = io.BytesIO()
    img.save(img_byte_arr, format='PNG')
    img_byte_arr.seek(0)
    
    return f"data:image/png;base64,{base64.b64encode(img_byte_arr.getvalue()).decode()}"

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
    
    # Enhanced randomization for intensity
    base_intensity = float(params['intensity'])
    intensity_delta = base_intensity * intensity_variation
    params['intensity'] = max(0.1, min(1.0, base_intensity + random.uniform(-intensity_delta, intensity_delta)))
    
    # Enhanced randomization for chaos
    base_chaos = float(params['chaos'])
    chaos_delta = base_chaos * chaos_variation
    params['chaos'] = max(0.1, min(1.0, base_chaos + random.uniform(-chaos_delta, chaos_delta)))
    
    # Enhanced parameter randomization with multiplicative variations
    if 'lineThickness' in params:
        base_thickness = float(params['lineThickness'])
        params['lineThickness'] = max(0.5, min(3.0, base_thickness * random.uniform(0.7, 1.3)))
    
    if 'vegetationDensity' in params:
        base_density = float(params['vegetationDensity'])
        params['vegetationDensity'] = max(0.2, min(2.0, base_density * random.uniform(0.6, 1.4)))
    
    if 'mountainComplexity' in params:
        base_complexity = float(params['mountainComplexity'])
        variation = random.randint(-3, 3)
        if random.random() < 0.4:  # 40% chance of bigger variation
            variation *= 2
        params['mountainComplexity'] = max(3, min(12, base_complexity + variation))
    
    if 'textureGrain' in params:
        base_grain = float(params['textureGrain'])
        params['textureGrain'] = max(0.2, min(2.0, base_grain * random.uniform(0.6, 1.4)))
    
    if 'colorIntensity' in params:
        base_color_intensity = float(params['colorIntensity'])
        params['colorIntensity'] = max(0.5, min(1.5, base_color_intensity * random.uniform(0.8, 1.2)))
    
    if 'hueAdjust' in params:
        base_hue = float(params['hueAdjust'])
        hue_variation = random.uniform(-30, 30)  # Increased range for more variety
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
        
        generated_images = []
        for _ in range(quantity):
            # Generate completely new randomized parameters
            variation_params = randomize_parameters(base_params)
            
            # Create new canvas with randomized parameters
            canvas_data = create_new_canvas(variation_params)
            
            # Save the unique canvas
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
