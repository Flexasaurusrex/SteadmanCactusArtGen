class ArtCanvas {
    constructor(canvasId) {
        this.canvasId = canvasId;
        this.canvas = null;
        this.ctx = null;
        this.initialized = false;
        this.initializationAttempts = 0;
        this.maxAttempts = 3;
        this.pradifyReady = false;
        
        // Initialize Prada image
        this.pradaImage = new Image();
        this.pradaImage.src = '/static/images/PRADIFY.svg';
        this.pradaImage.onload = () => {
            console.log('Prada image loaded successfully');
            this.pradifyReady = true;
        };
        this.pradaImage.onerror = () => {
            console.error('Failed to load Prada image');
            this.pradifyReady = false;
        };
        
        // Start initialization
        this.initialize();
    }
    
    initialize() {
        if (this.initializationAttempts >= this.maxAttempts) {
            console.error(`Failed to initialize canvas after ${this.maxAttempts} attempts`);
            return;
        }
        
        this.canvas = document.getElementById(this.canvasId);
        if (!this.canvas) {
            console.error(`Canvas element with id ${this.canvasId} not found`);
            // Retry after a short delay
            setTimeout(() => {
                this.initializationAttempts++;
                this.initialize();
            }, 100);
            return;
        }
        
        try {
            this.ctx = this.canvas.getContext('2d');
            if (!this.ctx) {
                throw new Error('Failed to get canvas context');
            }
            
            // Initialize canvas only when both canvas and context are available
            this.setupCanvas();
            this.initialized = true;
            
            // Clear canvas initially
            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
            
            console.log('Canvas initialized successfully');
        } catch (error) {
            console.error('Canvas initialization error:', error);
            // Retry initialization
            setTimeout(() => {
                this.initializationAttempts++;
                this.initialize();
            }, 100);
        }
    }
    
    setupCanvas(forceSize = null) {
        if (!this.canvas || !this.ctx) {
            console.error('Cannot setup canvas: canvas or context not available');
            return;
        }
        
        // Make canvas responsive or use forced size for exports
        const resize = () => {
            if (!this.canvas) return;
            
            if (forceSize) {
                this.canvas.width = forceSize.width;
                this.canvas.height = forceSize.height;
            } else {
                const parent = this.canvas.parentElement;
                if (parent) {
                    this.canvas.width = parent.clientWidth;
                    this.canvas.height = 400;
                }
            }
        };
        
        // Initial resize
        resize();
        
        // Add resize listener
        window.removeEventListener('resize', resize); // Remove any existing listener
        window.addEventListener('resize', resize);
    }
    
    updatePreview(params) {
        // Ensure canvas is initialized
        if (!this.initialized || !this.ctx || !this.canvas) {
            console.error('Canvas not properly initialized');
            // Try to reinitialize
            if (this.initializationAttempts < this.maxAttempts) {
                this.initialize();
                // Return early, will retry on next update
                return;
            }
            return;
        }

        const { intensity, chaos, colorTone, lineThickness = 1, vegetationDensity = 1, 
                mountainComplexity = 5, textureGrain = 1, colorIntensity = 1, hueAdjust = 0,
                pradify = false, pradifyHue = 0 } = params;
        
        try {
            // Clear canvas
            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
            
            // Enhanced color palettes with new cloud colors
            const colors = {
                desert: ['#DEB887', '#CD5C5C', '#F5DEB3', '#2F4F4F', '#228B22'],
                sunset: ['#FF7F50', '#FF6347', '#FFE4B5', '#355E3B', '#FFB6C1', '#87CEEB'],
                night: ['#4A4A4A', '#696969', '#A9A9A9', '#004225', '#B0C4DE'],
                morning: ['#FFB6C1', '#FFA07A', '#FFF0F5', '#228B22', '#87CEEB'],
                storm: ['#4A4A4A', '#708090', '#D3D3D3', '#2F4F4F', '#B0C4DE']
            };
            
            const selectedColors = colors[colorTone] || colors.desert;
            
            // Adjust color intensity and hue
            const adjustedColors = selectedColors.map(color => 
                this.adjustColorHue(
                    this.adjustColorIntensity(color, colorIntensity),
                    hueAdjust
                )
            );
            
            // Create abstract desert landscape with all parameters
            this.drawDesertLandscape(adjustedColors, parseFloat(intensity), parseFloat(chaos),
                parseFloat(lineThickness), parseFloat(vegetationDensity),
                parseInt(mountainComplexity), parseFloat(textureGrain));

            // Add PRADA overlay if enabled
            if (pradify) {
                this.addPradaOverlay(pradifyHue);
            }
        } catch (error) {
            console.error('Error updating preview:', error);
        }
    }

    addPradaOverlay(hueAdjust = 0) {
        if (!this.pradifyReady) {
            console.log('Prada image not yet loaded');
            return;
        }

        // Create a temporary canvas for the overlay
        const tempCanvas = document.createElement('canvas');
        const tempCtx = tempCanvas.getContext('2d');
        
        // Set temp canvas dimensions
        const overlayWidth = this.canvas.width * 0.6;  // 60% of canvas width
        const overlayHeight = overlayWidth * (this.pradaImage.height / this.pradaImage.width);
        tempCanvas.width = overlayWidth;
        tempCanvas.height = overlayHeight;
        
        // Draw the image to temp canvas
        tempCtx.drawImage(this.pradaImage, 0, 0, overlayWidth, overlayHeight);
        
        // Apply hue adjustment if needed
        if (hueAdjust !== 0) {
            const imageData = tempCtx.getImageData(0, 0, overlayWidth, overlayHeight);
            const data = imageData.data;
            
            for (let i = 0; i < data.length; i += 4) {
                const r = data[i];
                const g = data[i + 1];
                const b = data[i + 2];
                const a = data[i + 3];
                
                if (a > 0) {  // Only adjust non-transparent pixels
                    const [h, s, l] = this.rgbToHsl(r, g, b);
                    const newHue = (h * 360 + parseFloat(hueAdjust)) % 360;
                    const [nr, ng, nb] = this.hslToRgb(newHue / 360, s, l);
                    
                    data[i] = nr;
                    data[i + 1] = ng;
                    data[i + 2] = nb;
                }
            }
            
            tempCtx.putImageData(imageData, 0, 0);
        }
        
        // Draw the adjusted overlay onto main canvas
        const x = (this.canvas.width - overlayWidth) / 2;
        const y = this.canvas.height - overlayHeight - 10;  // 10px padding from bottom
        this.ctx.drawImage(tempCanvas, x, y);
    }
    
    rgbToHsl(r, g, b) {
        r /= 255;
        g /= 255;
        b /= 255;
        
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        let h, s, l = (max + min) / 2;
        
        if (max === min) {
            h = s = 0;
        } else {
            const d = max - min;
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
            
            switch (max) {
                case r: h = (g - b) / d + (g < b ? 6 : 0); break;
                case g: h = (b - r) / d + 2; break;
                case b: h = (r - g) / d + 4; break;
            }
            h /= 6;
        }
        
        return [h, s, l];
    }
    
    hslToRgb(h, s, l) {
        let r, g, b;
        
        if (s === 0) {
            r = g = b = l;
        } else {
            const hue2rgb = (p, q, t) => {
                if (t < 0) t += 1;
                if (t > 1) t -= 1;
                if (t < 1/6) return p + (q - p) * 6 * t;
                if (t < 1/2) return q;
                if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
                return p;
            };
            
            const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
            const p = 2 * l - q;
            
            r = hue2rgb(p, q, h + 1/3);
            g = hue2rgb(p, q, h);
            b = hue2rgb(p, q, h - 1/3);
        }
        
        return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
    }

    [... rest of the class methods remain unchanged ...]
}
