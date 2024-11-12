import os
from datetime import datetime, timedelta
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def cleanup_artwork_files(db, ArtworkGeneration, retention_days=30):
    """
    Cleanup artwork files and database entries older than retention_days
    Returns a tuple of (cleaned_files_count, cleaned_db_entries_count)
    """
    logger.info(f"Starting cleanup process with retention period of {retention_days} days")
    
    # Calculate cutoff date
    cutoff_date = datetime.utcnow() - timedelta(days=retention_days)
    logger.info(f"Cutoff date: {cutoff_date}")
    
    # Get all artwork entries
    artworks = ArtworkGeneration.query.all()
    logger.info(f"Found {len(artworks)} total artwork entries")
    
    cleaned_files = 0
    cleaned_entries = 0
    
    for artwork in artworks:
        should_delete = False
        
        # Check if file exists
        if artwork.image_path and os.path.exists(artwork.image_path):
            # Check if file is older than retention period
            if artwork.created_at < cutoff_date:
                try:
                    os.remove(artwork.image_path)
                    cleaned_files += 1
                    should_delete = True
                    logger.info(f"Removed old file: {artwork.image_path}")
                except OSError as e:
                    logger.error(f"Failed to remove file {artwork.image_path}: {str(e)}")
        else:
            # File doesn't exist, mark for deletion
            should_delete = True
            logger.info(f"Marking non-existent file for deletion: {artwork.image_path}")
        
        if should_delete:
            db.session.delete(artwork)
            cleaned_entries += 1
    
    # Commit changes
    try:
        if cleaned_entries > 0:
            db.session.commit()
            logger.info(f"Successfully removed {cleaned_entries} database entries")
    except Exception as e:
        db.session.rollback()
        logger.error(f"Error committing changes: {e}")
        return 0, 0
    
    # Cleanup orphaned files in generated directory
    generated_dir = 'static/generated'
    if os.path.exists(generated_dir):
        db_files = set(artwork.image_path for artwork in ArtworkGeneration.query.all())
        logger.info(f"Found {len(db_files)} files in database")
        
        orphaned_count = 0
        for filename in os.listdir(generated_dir):
            filepath = os.path.join(generated_dir, filename)
            if filepath not in db_files and os.path.isfile(filepath):
                try:
                    os.remove(filepath)
                    cleaned_files += 1
                    orphaned_count += 1
                    logger.info(f"Removed orphaned file: {filepath}")
                except OSError as e:
                    logger.error(f"Failed to remove orphaned file {filepath}: {str(e)}")
        
        logger.info(f"Cleaned up {orphaned_count} orphaned files")
    
    logger.info(f"Cleanup completed: removed {cleaned_files} files and {cleaned_entries} database entries")
    return cleaned_files, cleaned_entries
