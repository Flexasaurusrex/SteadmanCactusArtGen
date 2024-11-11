import os
from flask import Flask, render_template, jsonify, request, send_from_directory
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy.orm import DeclarativeBase
import random
from PIL import Image
import io
import base64

class Base(DeclarativeBase):
    pass

db = SQLAlchemy(model_class=Base)
app = Flask(__name__, static_folder='static', template_folder='templates')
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

@app.route('/static/<path:filename>')
def serve_static(filename):
    if app.static_folder is None:
        return "Static folder not configured", 500
    return send_from_directory(app.static_folder, filename)

@app.route('/generate', methods=['POST'])
def generate_art():
    try:
        quantity = int(request.form.get('quantity', 1))
        style_params = {
            'intensity': float(request.form.get('intensity', 0.5)),
            'chaos': float(request.form.get('chaos', 0.5)),
            'line_thickness': float(request.form.get('lineThickness', 1.0)),
            'vegetation_density': float(request.form.get('vegetationDensity', 1.0)),
            'mountain_complexity': int(request.form.get('mountainComplexity', 5)),
            'texture_grain': float(request.form.get('textureGrain', 1.0)),
            'color_intensity': float(request.form.get('colorIntensity', 1.0)),
            'color_tone': request.form.get('color_tone', 'desert')
        }
        
        # Get the canvas data from the request
        canvas_data = request.form.get('canvas_data', '')
        if not canvas_data:
            return jsonify({'status': 'error', 'message': 'No canvas data provided'}), 400
        
        # Remove the data URL prefix to get the base64 data
        base64_data = canvas_data.split(',')[1]
        
        generated_images = []
        for _ in range(quantity):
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
                'id': random.randint(1000, 9999)
            })
        
        return jsonify({
            'status': 'success',
            'images': generated_images,
            'style_params': style_params
        })
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': str(e)
        }), 500

# Initialize database
with app.app_context():
    import models
    db.create_all()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
