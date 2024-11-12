class ArtCanvas {
    constructor(canvasId) {
        this.canvasId = canvasId;
        this.canvas = null;
        this.ctx = null;
        this.initialized = false;
        this.initializationAttempts = 0;
        this.maxAttempts = 3;
        this.pradifyReady = false;
        this.rainbowSquiggleReady = false;
        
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

        // Initialize Rainbow Squiggle
        this.rainbowSquiggleImage = new Image();
        this.rainbowSquiggleImage.src = '/static/images/RAINBOWSQUIGGLE.svg';
        this.rainbowSquiggleImage.onload = () => {
            console.log('Rainbow Squiggle loaded successfully');
            this.rainbowSquiggleReady = true;
        };
        this.rainbowSquiggleImage.onerror = () => {
            console.error('Failed to load Rainbow Squiggle');
            this.rainbowSquiggleReady = false;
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
        if (!this.initialized || !this.ctx || !this.canvas) {
            console.error('Canvas not properly initialized');
            return;
        }

        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw desert landscape based on parameters
        this.drawDesertLandscape(params);

        // Add overlays if enabled
        if (params.pradify && this.pradifyReady) {
            this.addPradaOverlay();
        }
        if (params.rainbowSquiggle && this.rainbowSquiggleReady) {
            this.addRainbowSquiggle();
        }
    }
    
    addRainbowSquiggle() {
        if (!this.rainbowSquiggleReady) {
            console.log('Rainbow Squiggle not yet loaded');
            return;
        }

        // Calculate random vertical position in top third of canvas
        const maxTop = this.canvas.height * 0.33; // Top third of canvas
        const minTop = 20; // Minimum padding from top
        const randomTop = minTop + (Math.random() * (maxTop - minTop));

        const squiggleWidth = this.canvas.width * 0.8;  // 80% of canvas width
        const squiggleHeight = squiggleWidth * (this.rainbowSquiggleImage.height / this.rainbowSquiggleImage.width);
        const x = (this.canvas.width - squiggleWidth) / 2;

        this.ctx.drawImage(this.rainbowSquiggleImage, x, randomTop, squiggleWidth, squiggleHeight);
    }

    addPradaOverlay() {
        if (!this.pradifyReady) {
            console.log('Prada image not yet loaded');
            return;
        }
        const overlayWidth = this.canvas.width * 0.6;  // 60% of canvas width
        const overlayHeight = overlayWidth * (this.pradaImage.height / this.pradaImage.width);
        const x = (this.canvas.width - overlayWidth) / 2;
        const y = this.canvas.height - overlayHeight - 10;  // 10px padding from bottom

        this.ctx.drawImage(this.pradaImage, x, y, overlayWidth, overlayHeight);
    }

    applyGlitchEffect() {
        if (!this.initialized || !this.ctx || !this.canvas) {
            console.error('Canvas not properly initialized');
            return;
        }

        // Get the current canvas data
        const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
        const data = imageData.data;
        
        // Parameters for glitch effect
        const intensity = 0.1 + Math.random() * 0.3; // Random intensity between 0.1 and 0.4
        const sliceCount = 5 + Math.floor(Math.random() * 10); // Random number of slices
        const maxOffset = Math.floor(this.canvas.width * 0.1); // Maximum pixel offset
        
        // Create temporary canvas for manipulation
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = this.canvas.width;
        tempCanvas.height = this.canvas.height;
        const tempCtx = tempCanvas.getContext('2d');
        tempCtx.putImageData(imageData, 0, 0);
        
        // Clear original canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Apply glitch effect
        for (let i = 0; i < sliceCount; i++) {
            // Define random slice
            const sliceY = Math.random() * this.canvas.height;
            const sliceHeight = Math.random() * (this.canvas.height / 4); // Max height is 1/4 of canvas
            const offsetX = (Math.random() - 0.5) * maxOffset;
            
            // Draw slice with offset
            this.ctx.drawImage(
                tempCanvas,
                0, sliceY, this.canvas.width, sliceHeight, // Source rectangle
                offsetX, sliceY, this.canvas.width, sliceHeight // Destination rectangle
            );
            
            // Random color channel shift
            if (Math.random() < intensity) {
                const shiftCtx = this.ctx.getImageData(0, sliceY, this.canvas.width, sliceHeight);
                const shiftData = shiftCtx.data;
                
                for (let j = 0; j < shiftData.length; j += 4) {
                    // Randomly shift RGB channels
                    const shift = Math.floor(Math.random() * 30) - 15;
                    shiftData[j] = Math.min(255, Math.max(0, shiftData[j] + shift)); // Red
                    shiftData[j + 1] = Math.min(255, Math.max(0, shiftData[j + 1] - shift)); // Green
                    shiftData[j + 2] = Math.min(255, Math.max(0, shiftData[j + 2] + shift)); // Blue
                }
                
                this.ctx.putImageData(shiftCtx, offsetX, sliceY);
            }
        }
        
        // Add scan lines effect
        const scanLineCount = 50;
        const scanLineHeight = this.canvas.height / scanLineCount;
        this.ctx.globalAlpha = 0.1;
        for (let i = 0; i < scanLineCount; i++) {
            if (i % 2 === 0) {
                this.ctx.fillStyle = '#000';
                this.ctx.fillRect(0, i * scanLineHeight, this.canvas.width, scanLineHeight);
            }
        }
        this.ctx.globalAlpha = 1.0;
        
        // Add chromatic aberration
        const aberrationOffset = 3;
        const rgbData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
        const rgbDataCopy = new ImageData(new Uint8ClampedArray(rgbData.data), this.canvas.width);
        
        for (let y = 0; y < this.canvas.height; y++) {
            for (let x = 0; x < this.canvas.width; x++) {
                const i = (y * this.canvas.width + x) * 4;
                
                // Shift red channel left
                if (x > aberrationOffset) {
                    rgbData.data[i] = rgbDataCopy.data[i - aberrationOffset * 4];
                }
                
                // Shift blue channel right
                if (x < this.canvas.width - aberrationOffset) {
                    rgbData.data[i + 2] = rgbDataCopy.data[i + aberrationOffset * 4 + 2];
                }
            }
        }
        
        this.ctx.putImageData(rgbData, 0, 0);
    }

    // Drawing methods for desert landscape
    drawDesertLandscape(params) {
        const { intensity, chaos, colorTone = 'desert', lineThickness = 1, vegetationDensity = 1, 
                mountainComplexity = 5, textureGrain = 1, colorIntensity = 1, hueAdjust = 0 } = params;

        // Enhanced color palettes
        const colors = {
            desert: ['#DEB887', '#CD5C5C', '#F5DEB3', '#2F4F4F', '#228B22'],
            sunset: ['#FF7F50', '#FF6347', '#FFE4B5', '#355E3B', '#FFB6C1', '#87CEEB'],
            night: ['#4A4A4A', '#696969', '#A9A9A9', '#004225', '#B0C4DE'],
            morning: ['#FFB6C1', '#FFA07A', '#FFF0F5', '#228B22', '#87CEEB'],
            storm: ['#4A4A4A', '#708090', '#D3D3D3', '#2F4F4F', '#B0C4DE']
        };

        const selectedColors = colors[colorTone] || colors.desert;
        
        // Adjust colors based on parameters
        const adjustedColors = selectedColors.map(color => 
            this.adjustColorHue(
                this.adjustColorIntensity(color, colorIntensity),
                hueAdjust
            )
        );

        // Draw background
        this.ctx.fillStyle = adjustedColors[2];
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw clouds
        this.drawClouds(adjustedColors, intensity, chaos);
        
        // Draw sun
        this.drawSun(adjustedColors, intensity, chaos);
        
        // Draw mountains
        for (let i = 0; i < mountainComplexity; i++) {
            this.drawMountain(adjustedColors, intensity, chaos, lineThickness, textureGrain);
        }
        
        // Draw buildings
        this.drawBuildings(adjustedColors, intensity, chaos);
        
        // Draw cacti
        const cactiCount = Math.floor((8 + Math.floor(chaos * 15)) * vegetationDensity);
        for (let i = 0; i < cactiCount; i++) {
            const x = Math.random() * this.canvas.width;
            const y = this.canvas.height - 10;
            const type = Math.random() > 0.2 ? 'saguaro' : 'barrel';
            this.drawCactus(x, y, type, adjustedColors, intensity, chaos);
        }
    }

    // Color adjustment methods
    adjustColorHue(color, hueAdjust) {
        if (hueAdjust === 0) return color;
        
        // Convert hex to HSL
        const hex = color.replace('#', '');
        const r = parseInt(hex.substr(0, 2), 16) / 255;
        const g = parseInt(hex.substr(2, 2), 16) / 255;
        const b = parseInt(hex.substr(4, 2), 16) / 255;
        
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
        
        // Adjust hue
        h = (h * 360 + parseFloat(hueAdjust)) % 360;
        if (h < 0) h += 360;
        h /= 360;
        
        // Convert back to RGB
        const hue2rgb = (p, q, t) => {
            if (t < 0) t += 1;
            if (t > 1) t -= 1;
            if (t < 1/6) return p + (q - p) * 6 * t;
            if (t < 1/2) return q;
            if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
            return p;
        };

        let r1, g1, b1;
        if (s === 0) {
            r1 = g1 = b1 = l;
        } else {
            const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
            const p = 2 * l - q;
            
            r1 = hue2rgb(p, q, h + 1/3);
            g1 = hue2rgb(p, q, h);
            b1 = hue2rgb(p, q, h - 1/3);
        }
        
        // Convert to hex
        const toHex = x => {
            const hex = Math.round(x * 255).toString(16);
            return hex.length === 1 ? '0' + hex : hex;
        };
        
        return `#${toHex(r1)}${toHex(g1)}${toHex(b1)}`;
    }

    adjustColorIntensity(color, intensity) {
        const hex = color.replace('#', '');
        const r = parseInt(hex.substr(0, 2), 16);
        const g = parseInt(hex.substr(2, 2), 16);
        const b = parseInt(hex.substr(4, 2), 16);
        
        const factor = intensity;
        const newR = Math.min(255, Math.max(0, Math.round(r * factor)));
        const newG = Math.min(255, Math.max(0, Math.round(g * factor)));
        const newB = Math.min(255, Math.max(0, Math.round(b * factor)));
        
        return `#${newR.toString(16).padStart(2, '0')}${newG.toString(16).padStart(2, '0')}${newB.toString(16).padStart(2, '0')}`;
    }

    // Drawing methods for landscape elements
    drawClouds(colors, intensity, chaos) {
        // Cloud implementation...
        const cloudCount = Math.floor(4 + chaos * 5);
        for (let i = 0; i < cloudCount; i++) {
            const x = Math.random() * this.canvas.width;
            const y = Math.random() * this.canvas.height * 0.3;
            const size = (30 + Math.random() * 50) * intensity;
            
            this.ctx.beginPath();
            this.ctx.arc(x, y, size, 0, Math.PI * 2);
            this.ctx.fillStyle = colors[2] + '80';
            this.ctx.fill();
        }
    }

    drawSun(colors, intensity, chaos) {
        const x = this.canvas.width * 0.8;
        const y = this.canvas.height * 0.2;
        const size = (30 + Math.random() * 20) * intensity;
        
        this.ctx.beginPath();
        this.ctx.arc(x, y, size, 0, Math.PI * 2);
        this.ctx.fillStyle = colors[0];
        this.ctx.fill();
    }

    drawMountain(colors, intensity, chaos, lineThickness, textureGrain) {
        const points = [];
        const pointCount = 5 + Math.floor(chaos * 5);
        
        for (let i = 0; i < pointCount; i++) {
            points.push({
                x: (this.canvas.width * i) / (pointCount - 1),
                y: this.canvas.height - Math.random() * this.canvas.height * 0.6 * intensity
            });
        }
        
        this.ctx.beginPath();
        this.ctx.moveTo(points[0].x, this.canvas.height);
        points.forEach(point => this.ctx.lineTo(point.x, point.y));
        this.ctx.lineTo(points[points.length - 1].x, this.canvas.height);
        this.ctx.closePath();
        
        this.ctx.fillStyle = colors[Math.floor(Math.random() * 2)];
        this.ctx.fill();
        
        // Add texture
        if (textureGrain > 0) {
            const grainCount = Math.floor(50 * textureGrain);
            for (let i = 0; i < grainCount; i++) {
                const x = Math.random() * this.canvas.width;
                const y = Math.random() * this.canvas.height;
                this.ctx.beginPath();
                this.ctx.arc(x, y, Math.random() * 2 * textureGrain, 0, Math.PI * 2);
                this.ctx.fillStyle = colors[0] + '40';
                this.ctx.fill();
            }
        }
    }

    drawBuildings(colors, intensity, chaos) {
        const buildingCount = Math.floor(3 + chaos * 4);
        
        for (let i = 0; i < buildingCount; i++) {
            const x = (this.canvas.width * (i + 1)) / (buildingCount + 1);
            const width = 30 + Math.random() * 20;
            const height = this.canvas.height * (0.2 + Math.random() * 0.3) * intensity;
            
            this.ctx.fillStyle = colors[1];
            this.ctx.fillRect(x - width/2, this.canvas.height - height, width, height);
        }
    }

    drawCactus(x, y, type, colors, intensity, chaos) {
        const height = (50 + Math.random() * 100) * intensity;
        const width = height * 0.2;
        
        this.ctx.fillStyle = colors[4];
        if (type === 'saguaro') {
            // Draw main trunk
            this.ctx.fillRect(x - width/2, y - height, width, height);
            
            // Add arms
            const armCount = Math.floor(1 + chaos * 3);
            for (let i = 0; i < armCount; i++) {
                const armHeight = height * 0.4;
                const armY = y - height * (0.4 + Math.random() * 0.4);
                const armX = x + (Math.random() > 0.5 ? width : -width);
                
                this.ctx.fillRect(armX - width/2, armY, width, armHeight);
            }
        } else {
            // Barrel cactus
            this.ctx.beginPath();
            this.ctx.ellipse(x, y - height/2, width, height/2, 0, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }
}
