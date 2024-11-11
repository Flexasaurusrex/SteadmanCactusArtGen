document.addEventListener('DOMContentLoaded', function() {
    const generateBtn = document.getElementById('generateBtn');
    const quantityInput = document.getElementById('quantity');
    const intensitySlider = document.getElementById('intensity');
    const chaosSlider = document.getElementById('chaos');
    const lineThicknessSlider = document.getElementById('lineThickness');
    const vegetationDensitySlider = document.getElementById('vegetationDensity');
    const mountainComplexitySlider = document.getElementById('mountainComplexity');
    const textureGrainSlider = document.getElementById('textureGrain');
    const colorIntensitySlider = document.getElementById('colorIntensity');
    const hueAdjustSlider = document.getElementById('hueAdjust');
    const colorToneSelect = document.getElementById('colorTone');
    const gallery = document.getElementById('gallery');
    
    // Initialize canvas preview
    const canvas = new ArtCanvas('previewCanvas');
    
    // Update preview on parameter change
    const updatePreview = () => {
        canvas.updatePreview({
            intensity: intensitySlider.value,
            chaos: chaosSlider.value,
            lineThickness: lineThicknessSlider.value,
            vegetationDensity: vegetationDensitySlider.value,
            mountainComplexity: mountainComplexitySlider.value,
            textureGrain: textureGrainSlider.value,
            colorIntensity: colorIntensitySlider.value,
            hueAdjust: hueAdjustSlider.value,
            colorTone: colorToneSelect.value
        });

        // Update value displays
        document.querySelectorAll('.control-group').forEach(group => {
            const slider = group.querySelector('.slider');
            const display = group.querySelector('.value-display');
            if (slider && display) {
                let value = slider.value;
                if (slider.id === 'intensity' || slider.id === 'chaos') {
                    value = `${Math.round(value * 100)}%`;
                } else if (slider.id === 'mountainComplexity') {
                    value = Math.round(value);
                } else if (slider.id === 'hueAdjust') {
                    value = `${value}°`;
                } else {
                    value = `${value}x`;
                }
                display.textContent = value;
            }
        });
    };
    
    // Add event listeners to all sliders and controls
    [
        intensitySlider,
        chaosSlider,
        lineThicknessSlider,
        vegetationDensitySlider,
        mountainComplexitySlider,
        textureGrainSlider,
        colorIntensitySlider,
        hueAdjustSlider,
        colorToneSelect
    ].forEach(element => {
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
        formData.append('lineThickness', lineThicknessSlider.value);
        formData.append('vegetationDensity', vegetationDensitySlider.value);
        formData.append('mountainComplexity', mountainComplexitySlider.value);
        formData.append('textureGrain', textureGrainSlider.value);
        formData.append('colorIntensity', colorIntensitySlider.value);
        formData.append('hueAdjust', hueAdjustSlider.value);
        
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
                
                // Add new images with their unique parameters
                data.images.forEach(img => {
                    const div = document.createElement('div');
                    div.className = 'gallery-item';
                    
                    // Create a unique ID for the canvas
                    const canvasId = `generated-canvas-${img.id}`;
                    const generatedCanvas = document.createElement('canvas');
                    generatedCanvas.id = canvasId;
                    generatedCanvas.className = 'generated-canvas';
                    
                    // Set initial dimensions
                    generatedCanvas.width = 1200;
                    generatedCanvas.height = 1200;
                    
                    // Add the canvas to DOM
                    div.appendChild(generatedCanvas);
                    gallery.appendChild(div);
                    
                    // Initialize ArtCanvas with randomized parameters from backend
                    const artCanvas = new ArtCanvas(canvasId);
                    artCanvas.updatePreview(img.parameters); // Use the randomized parameters
                    
                    const downloadBtn = document.createElement('a');
                    downloadBtn.className = 'btn btn-sm btn-secondary mt-2';
                    downloadBtn.textContent = 'Download';
                    downloadBtn.href = generatedCanvas.toDataURL('image/png');
                    downloadBtn.download = `desert-art-${img.id}.png`;
                    div.appendChild(downloadBtn);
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
