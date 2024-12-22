from app import db
from datetime import datetime

class ArtworkGeneration(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    image_path = db.Column(db.String(256))
    style_params = db.Column(db.JSON)

    def __repr__(self):
        return f'<ArtworkGeneration {self.id}>'