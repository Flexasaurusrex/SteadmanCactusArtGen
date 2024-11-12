// Wait for both DOM and all resources to load
window.addEventListener('load', async function() {
    try {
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

        // Initialize canvas preview with error handling
        let canvas;
        try {
            canvas = new ArtCanvas('previewCanvas');
            const initialized = await canvas.waitForInitialization();
            if (!initialized) {
                throw new Error('Canvas failed to initialize properly');
            }
        } catch (error) {
            console.error('Canvas initialization failed:', error);
            // Show user-friendly error message
            const previewContainer = document.querySelector('.preview-container');
            if (previewContainer) {
                previewContainer.innerHTML = `
                    <div class="alert alert-danger">
                        Unable to initialize canvas. Please refresh the page or try a different browser.
                    </div>
                `;
            }
            return;
        }

        // State for tracking selected images and history visibility
        let selectedImages = new Set();
        let isHistoryVisible = false;

        // Load history on page load
        const loadHistory = async () => {
            try {
                const response = await fetch('/history');
                const artworks = await response.json();

                // Remove existing toggle button and history section
                const existingToggle = document.getElementById('toggleHistory');
                if (existingToggle) {
                    existingToggle.parentElement.remove();
                }
                const existingHistory = document.querySelector('.history-section');
                if (existingHistory) {
                    existingHistory.remove();
                }

                // Add history section if there are previous artworks
                if (artworks.length > 0) {
                    // Create history section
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

                    // Add export controls for history section
                    const exportControls = document.createElement('div');
                    exportControls.className = 'export-controls mt-3';
                    exportControls.innerHTML = `
                        <select id="historyExportFormat" class="form-select" style="width: auto; display: inline-block; margin-right: 10px;">
                            <option value="png">PNG</option>
                            <option value="jpg">JPG</option>
                        </select>
                        <button id="historyBatchExportBtn" class="btn btn-primary" disabled>Export Selected</button>
                    `;

                    historySection.appendChild(historyGallery);
                    historySection.appendChild(exportControls);

                    // Add toggle button before history section
                    const toggleContainer = document.createElement('div');
                    toggleContainer.className = 'text-center mb-3';
                    toggleContainer.innerHTML = `
                        <button id="toggleHistory" class="btn btn-secondary">
                            Show Previous Artwork
                        </button>
                    `;
                    document.querySelector('main').appendChild(toggleContainer);
                    document.querySelector('main').appendChild(historySection);

                    // Add toggle functionality
                    const toggleBtn = document.getElementById('toggleHistory');
                    historySection.style.display = isHistoryVisible ? 'block' : 'none';
                    toggleBtn.textContent = isHistoryVisible ? 'Hide Previous Artwork' : 'Show Previous Artwork';

                    toggleBtn.addEventListener('click', () => {
                        isHistoryVisible = !isHistoryVisible;
                        historySection.style.display = isHistoryVisible ? 'block' : 'none';
                        toggleBtn.textContent = isHistoryVisible ? 'Hide Previous Artwork' : 'Show Previous Artwork';
                    });

                    // Add batch export functionality for history
                    document.getElementById('historyBatchExportBtn').addEventListener('click', handleBatchExport);
                }
            } catch (error) {
                console.error('Error loading history:', error);
            }
        };

        // Function to handle batch export
        const handleBatchExport = async () => {
            const format = document.querySelector('.export-controls:not([style*="none"]) #exportFormat, #historyExportFormat').value;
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
        };

        // Function to update export button state
        const updateExportOptions = () => {
            const exportBtns = document.querySelectorAll('#batchExportBtn, #historyBatchExportBtn');
            exportBtns.forEach(btn => {
                if (btn) {
                    btn.disabled = selectedImages.size === 0;
                }
            });
        };

        // Update preview on parameter change with debouncing
        let previewTimeout;
        const updatePreview = async () => {
            if (!canvas || !canvas.isInitialized()) return;
            
            clearTimeout(previewTimeout);
            previewTimeout = setTimeout(async () => {
                try {
                    await canvas.updatePreview({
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
                } catch (error) {
                    console.error('Error updating preview:', error);
                }
            }, 50); // 50ms debounce delay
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
            if (element) {
                element.addEventListener('change', updatePreview);
                element.addEventListener('input', updatePreview);
            }
        });

        generateBtn.addEventListener('click', async function() {
            if (!canvas || !canvas.isInitialized()) {
                alert('Canvas is not properly initialized. Please refresh the page.');
                return;
            }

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

            try {
                // Get the preview canvas data and append it to formData
                const previewCanvas = document.getElementById('previewCanvas');
                const canvasData = previewCanvas.toDataURL('image/png');
                formData.append('canvas_data', canvasData);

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

                        // Replace canvas-based display with direct image rendering
                        const imgElement = document.createElement('img');
                        imgElement.src = img.image;
                        imgElement.className = 'generated-canvas';
                        imgElement.width = 1200;
                        imgElement.height = 1200;
                        canvasWrapper.appendChild(imgElement);
                        div.appendChild(canvasWrapper);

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
                        gallery.appendChild(div);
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
                        document.getElementById('batchExportBtn').addEventListener('click', handleBatchExport);
                    }

                    // Reload history after generating new images
                    loadHistory();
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
        await updatePreview();
        await loadHistory();
    } catch (error) {
        console.error('Error initializing application:', error);
    }
});