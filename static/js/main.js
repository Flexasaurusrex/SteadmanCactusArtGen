document.addEventListener('DOMContentLoaded', function() {
    const generateBtn = document.getElementById('generateBtn');
    const quantityInput = document.getElementById('quantity');
    const intensitySlider = document.getElementById('intensity');
    const chaosSlider = document.getElementById('chaos');
    const colorToneSelect = document.getElementById('colorTone');
    const gallery = document.getElementById('gallery');
    
    // Initialize canvas preview
    const canvas = new ArtCanvas('previewCanvas');
    
    // Update preview on parameter change
    const updatePreview = () => {
        canvas.updatePreview({
            intensity: intensitySlider.value,
            chaos: chaosSlider.value,
            colorTone: colorToneSelect.value
        });
    };
    
    [intensitySlider, chaosSlider, colorToneSelect].forEach(element => {
        element.addEventListener('change', updatePreview);
        element.addEventListener('input', updatePreview);
    });
    
    generateBtn.addEventListener('click', async function() {
        generateBtn.disabled = true;
        generateBtn.textContent = 'Generating...';
        
        const formData = new FormData();
        formData.append('quantity', quantityInput.value);
        formData.append('intensity', intensitySlider.value);
        formData.append('chaos', chaosSlider.value);
        formData.append('color_tone', colorToneSelect.value);
        
        // Get the preview canvas data and append it to formData
        const previewCanvas = document.getElementById('previewCanvas');
        const canvasData = previewCanvas.toDataURL('image/png');
        formData.append('canvas_data', canvasData);
        
        try {
            const response = await fetch('/generate', {
                method: 'POST',
                body: formData
            });
            
            const data = await response.json();
            
            if (data.status === 'success') {
                // Clear existing gallery
                gallery.innerHTML = '';
                
                // Add new images
                data.images.forEach(img => {
                    const div = document.createElement('div');
                    div.className = 'gallery-item';
                    
                    const image = document.createElement('img');
                    image.src = img.image;
                    image.alt = `Generated Art ${img.id}`;
                    
                    const downloadBtn = document.createElement('a');
                    downloadBtn.className = 'btn btn-sm btn-secondary mt-2';
                    downloadBtn.textContent = 'Download';
                    downloadBtn.href = img.image;
                    downloadBtn.download = `desert-art-${img.id}.png`;
                    
                    div.appendChild(image);
                    div.appendChild(downloadBtn);
                    gallery.appendChild(div);
                });
            } else {
                alert('Error generating images. Please try again.');
            }
        } catch (error) {
            console.error('Error:', error);
            alert('Error generating images. Please try again.');
        } finally {
            generateBtn.disabled = false;
            generateBtn.textContent = 'Generate Art';
        }
    });
    
    // Initial preview update
    updatePreview();
});
