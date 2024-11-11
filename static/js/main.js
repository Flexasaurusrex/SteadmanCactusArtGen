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
    
    // State for tracking selected images
    let selectedImages = new Set();
    
    // Load history on page load
    const loadHistory = async () => {
        try {
            const response = await fetch('/history');
            const artworks = await response.json();
            
            // Add history section if there are previous artworks
            if (artworks.length > 0) {
                const historySection = document.createElement('div');
                historySection.className = 'history-section mt-5';
                historySection.innerHTML = '<h3>Previously Generated Art</h3>';
                
                const historyGallery = document.createElement('div');
                historyGallery.className = 'gallery mt-3';
                
                artworks.forEach(artwork => {
                    const div = document.createElement('div');
                    div.className = 'gallery-item';
                    
                    // Create image element for history item
                    const img = document.createElement('img');
                    img.src = artwork.image_path;
                    img.alt = `Generated on ${new Date(artwork.created_at).toLocaleDateString()}`;
                    img.className = 'img-fluid';
                    
                    // Add checkbox for batch selection
                    const checkbox = document.createElement('input');
                    checkbox.type = 'checkbox';
                    checkbox.className = 'image-select';
                    checkbox.dataset.path = artwork.image_path;
                    checkbox.addEventListener('change', (e) => {
                        if (e.target.checked) {
                            selectedImages.add(artwork.image_path);
                        } else {
                            selectedImages.delete(artwork.image_path);
                        }
                        updateExportOptions();
                    });
                    
                    // Add download button
                    const downloadBtn = document.createElement('a');
                    downloadBtn.className = 'btn btn-sm btn-secondary mt-2';
                    downloadBtn.textContent = 'Download';
                    downloadBtn.href = artwork.image_path;
                    downloadBtn.download = `desert-art-${artwork.id}.png`;
                    
                    const controls = document.createElement('div');
                    controls.className = 'image-controls';
                    controls.appendChild(checkbox);
                    controls.appendChild(downloadBtn);
                    
                    div.appendChild(img);
                    div.appendChild(controls);
                    historyGallery.appendChild(div);
                });
                
                // Add export controls
                const exportControls = document.createElement('div');
                exportControls.className = 'export-controls mt-3';
                exportControls.innerHTML = `
                    <select id="exportFormat" class="form-select" style="width: auto; display: inline-block; margin-right: 10px;">
                        <option value="png">PNG</option>
                        <option value="jpg">JPG</option>
                    </select>
                    <button id="batchExportBtn" class="btn btn-primary" disabled>Export Selected</button>
                `;
                
                historySection.appendChild(historyGallery);
                historySection.appendChild(exportControls);
                document.querySelector('main').appendChild(historySection);
                
                // Add batch export functionality
                document.getElementById('batchExportBtn').addEventListener('click', async () => {
                    const format = document.getElementById('exportFormat').value;
                    const selectedPaths = Array.from(selectedImages);
                    
                    if (selectedPaths.length === 0) {
                        alert('Please select images to export');
                        return;
                    }
                    
                    try {
                        const response = await fetch('/export-batch', {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json'
                            },
                            body: JSON.stringify({
                                image_paths: selectedPaths,
                                format: format
                            })
                        });
                        
                        const data = await response.json();
                        if (data.status === 'success') {
                            const link = document.createElement('a');
                            link.href = data.download_url;
                            link.download = '';
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                        } else {
                            alert('Error exporting images: ' + data.message);
                        }
                    } catch (error) {
                        console.error('Error:', error);
                        alert('Error exporting images. Please try again.');
                    }
                });
            }
        } catch (error) {
            console.error('Error loading history:', error);
        }
    };
    
    // Function to update export button state
    const updateExportOptions = () => {
        const exportBtn = document.getElementById('batchExportBtn');
        if (exportBtn) {
            exportBtn.disabled = selectedImages.size === 0;
        }
    };
    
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
                    
                    // Create canvas wrapper to ensure proper sizing
                    const canvasWrapper = document.createElement('div');
                    canvasWrapper.style.width = '100%';
                    canvasWrapper.style.height = 'auto';
                    canvasWrapper.style.position = 'relative';
                    
                    // Create and setup canvas
                    const canvasId = `generated-canvas-${img.id}`;
                    const generatedCanvas = document.createElement('canvas');
                    generatedCanvas.id = canvasId;
                    generatedCanvas.className = 'generated-canvas';
                    generatedCanvas.width = 1200;
                    generatedCanvas.height = 1200;
                    
                    // Add canvas to wrapper
                    canvasWrapper.appendChild(generatedCanvas);
                    div.appendChild(canvasWrapper);
                    gallery.appendChild(div);
                    
                    // Now that canvas is in DOM, initialize ArtCanvas with error handling
                    try {
                        const artCanvas = new ArtCanvas(canvasId);
                        artCanvas.setupCanvas({ width: 1200, height: 1200 });
                        
                        // Create a fresh set of randomized parameters for each image
                        const params = {
                            ...img.parameters,
                            intensity: parseFloat(img.parameters.intensity),
                            chaos: parseFloat(img.parameters.chaos),
                            lineThickness: parseFloat(img.parameters.lineThickness),
                            vegetationDensity: parseFloat(img.parameters.vegetationDensity),
                            mountainComplexity: parseInt(img.parameters.mountainComplexity),
                            textureGrain: parseFloat(img.parameters.textureGrain),
                            colorIntensity: parseFloat(img.parameters.colorIntensity),
                            hueAdjust: parseFloat(img.parameters.hueAdjust)
                        };
                        
                        artCanvas.updatePreview(params);
                    } catch (error) {
                        console.error('Error initializing canvas:', error);
                        // Fallback to image display if canvas fails
                        const img = document.createElement('img');
                        img.src = img.image;
                        img.className = 'generated-canvas';
                        canvasWrapper.innerHTML = '';
                        canvasWrapper.appendChild(img);
                    }
                    
                    // Add controls (checkbox and download button)
                    const checkbox = document.createElement('input');
                    checkbox.type = 'checkbox';
                    checkbox.className = 'image-select';
                    checkbox.dataset.path = img.image;
                    checkbox.addEventListener('change', (e) => {
                        if (e.target.checked) {
                            selectedImages.add(e.target.dataset.path);
                        } else {
                            selectedImages.delete(e.target.dataset.path);
                        }
                        updateExportOptions();
                    });
                    
                    const downloadBtn = document.createElement('a');
                    downloadBtn.className = 'btn btn-sm btn-secondary mt-2';
                    downloadBtn.textContent = 'Download';
                    downloadBtn.href = img.image;
                    downloadBtn.download = `desert-art-${img.id}.png`;
                    
                    const controls = document.createElement('div');
                    controls.className = 'image-controls';
                    controls.appendChild(checkbox);
                    controls.appendChild(downloadBtn);
                    div.appendChild(controls);
                });
                
                // Add export controls if not already present
                if (!document.querySelector('.export-controls')) {
                    const exportControls = document.createElement('div');
                    exportControls.className = 'export-controls mt-3';
                    exportControls.innerHTML = `
                        <select id="exportFormat" class="form-select" style="width: auto; display: inline-block; margin-right: 10px;">
                            <option value="png">PNG</option>
                            <option value="jpg">JPG</option>
                        </select>
                        <button id="batchExportBtn" class="btn btn-primary" disabled>Export Selected</button>
                    `;
                    gallery.appendChild(exportControls);
                    
                    // Add batch export functionality
                    document.getElementById('batchExportBtn').addEventListener('click', async () => {
                        const format = document.getElementById('exportFormat').value;
                        const selectedPaths = Array.from(selectedImages);
                        
                        if (selectedPaths.length === 0) {
                            alert('Please select images to export');
                            return;
                        }
                        
                        try {
                            const response = await fetch('/export-batch', {
                                method: 'POST',
                                headers: {
                                    'Content-Type': 'application/json'
                                },
                                body: JSON.stringify({
                                    image_paths: selectedPaths,
                                    format: format
                                })
                            });
                            
                            const data = await response.json();
                            if (data.status === 'success') {
                                const link = document.createElement('a');
                                link.href = data.download_url;
                                link.download = '';
                                document.body.appendChild(link);
                                link.click();
                                document.body.removeChild(link);
                            } else {
                                alert('Error exporting images: ' + data.message);
                            }
                        } catch (error) {
                            console.error('Error:', error);
                            alert('Error exporting images. Please try again.');
                        }
                    });
                }
                
                // Reload history after generating new images
                loadHistory();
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
    
    // Initial preview update and history load
    updatePreview();
    loadHistory();
});