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
    
    // [All previous methods remain the same: updatePreview(), addRainbowSquiggle(), 
    // addPradaOverlay(), adjustColorHue(), adjustColorIntensity(), 
    // drawClouds(), drawSun(), drawBuildings(), drawSpikes(), drawCactus(), 
    // drawDesertLandscape(), addInkSplatters()]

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
}