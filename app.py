import os
from flask import Flask, render_template, jsonify, request
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy.orm import DeclarativeBase
import random
from PIL import Image
import io
import base64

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

@app.route('/generate', methods=['POST'])
def generate_art():
    try:
        quantity = int(request.form.get('quantity', 1))
        style_params = {
            'intensity': float(request.form.get('intensity', 0.5)),
            'chaos': float(request.form.get('chaos', 0.5)),
            'color_tone': request.form.get('color_tone', 'desert')
        }
        
        # Simulate AI art generation (replace with actual AI integration)
        generated_images = []
        for _ in range(quantity):
            # Create a mock image (replace with actual AI generation)
            width, height = 1200, 1200
            img = Image.new('RGB', (width, height), color='bisque')
            
            # Convert to base64 for sending to frontend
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
