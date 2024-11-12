class ArtCanvas {
    constructor(canvasId) {
        this.initialized = false;
        this.initializationPromise = null;
        try {
            this.canvas = document.getElementById(canvasId);
            if (!this.canvas) {
                throw new Error(`Canvas element with id ${canvasId} not found`);
            }
            
            this.ctx = this.canvas.getContext('2d', {
                alpha: true,
                desynchronized: false,
                willReadFrequently: true
            });
            if (!this.ctx) {
                throw new Error('Failed to get canvas context');
            }
            
            // Initialize style consistency parameters
            this.styleCache = new Map();
            this.seedValue = Date.now(); // Add a seed for consistent randomization
            this.textureLoaded = false;
            
            // Initialize with promise
            this.initializationPromise = this.initialize();
        } catch (error) {
            console.error('Error in canvas construction:', error);
            this.showError('Failed to initialize canvas');
        }
    }

    async initialize() {
        try {
            // Setup canvas first
            this.setupCanvas();
            
            // Initialize texture with SVG fallback
            await this.initializeTexture();
            
            // Initialize with default values
            await this.updatePreview({
                intensity: 0.5,
                chaos: 0.5,
                colorTone: 'desert',
                lineThickness: 1,
                vegetationDensity: 1,
                mountainComplexity: 5,
                textureGrain: 1,
                colorIntensity: 1,
                hueAdjust: 0
            });
            
            this.initialized = true;
            this.textureLoaded = true;
            return true;
        } catch (error) {
            console.error('Error during initialization:', error);
            this.showError('Error during initialization');
            return false;
        }
    }

    async waitForInitialization() {
        try {
            if (this.initializationPromise) {
                return await this.initializationPromise;
            }
            return this.initialized;
        } catch (error) {
            console.error('Error waiting for initialization:', error);
            return false;
        }
    }

    async initializeTexture() {
        try {
            // Try to load SVG texture first
            const svgTexture = await this.loadSVGTexture();
            if (svgTexture) {
                this.baseNoisePattern = svgTexture;
                return;
            }

            // Fallback to generated noise pattern
            this.baseNoisePattern = await this.generateNoisePattern();
            if (!this.baseNoisePattern) {
                throw new Error('Failed to generate noise pattern');
            }
        } catch (error) {
            console.error('Error initializing texture:', error);
            // Create a simple fallback texture
            this.baseNoisePattern = this.generateFallbackTexture();
            if (!this.baseNoisePattern) {
                throw new Error('Failed to generate fallback texture');
            }
        }
    }

    async loadSVGTexture() {
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
                const tempCanvas = document.createElement('canvas');
                tempCanvas.width = img.width;
                tempCanvas.height = img.height;
                const tempCtx = tempCanvas.getContext('2d');
                if (tempCtx) {
                    tempCtx.drawImage(img, 0, 0);
                    resolve(tempCanvas);
                } else {
                    resolve(null);
                }
            };
            img.onerror = () => resolve(null);
            img.src = '/static/images/texture.svg';
        });
    }

    generateFallbackTexture() {
        try {
            const noiseCanvas = document.createElement('canvas');
            noiseCanvas.width = 256;
            noiseCanvas.height = 256;
            const nctx = noiseCanvas.getContext('2d');
            
            if (!nctx) return null;
            
            // Create a simple diagonal pattern
            nctx.fillStyle = '#f0f0f0';
            nctx.fillRect(0, 0, 256, 256);
            nctx.strokeStyle = 'rgba(0,0,0,0.1)';
            nctx.lineWidth = 1;
            
            for (let i = 0; i < 256; i += 8) {
                nctx.beginPath();
                nctx.moveTo(i, 0);
                nctx.lineTo(i + 8, 256);
                nctx.stroke();
            }
            
            return noiseCanvas;
        } catch (error) {
            console.error('Error generating fallback texture:', error);
            return null;
        }
    }

    showError(message) {
        if (this.canvas && this.ctx) {
            this.ctx.fillStyle = '#f8d7da';
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            this.ctx.fillStyle = '#721c24';
            this.ctx.font = '16px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText(message, this.canvas.width/2, this.canvas.height/2);
        }
    }
    
    isInitialized() {
        return this.initialized && this.textureLoaded;
    }

    // Seeded random number generator for consistency
    seededRandom() {
        const x = Math.sin(this.seedValue++) * 10000;
        return x - Math.floor(x);
    }
    
    setupCanvas(forceSize = null) {
        try {
            const resize = () => {
                if (forceSize) {
                    this.canvas.width = forceSize.width;
                    this.canvas.height = forceSize.height;
                } else {
                    const parent = this.canvas.parentElement;
                    if (parent) {
                        const size = Math.min(parent.clientWidth, 800);
                        this.canvas.width = size;
                        this.canvas.height = size;
                    }
                }
                if (this.ctx) {
                    this.ctx.imageSmoothingEnabled = true;
                    this.ctx.imageSmoothingQuality = 'high';
                }
            };
            
            window.addEventListener('resize', resize);
            resize();
        } catch (error) {
            console.error('Error in setupCanvas:', error);
            throw error;
        }
    }
    
    generateNoisePattern() {
        return new Promise((resolve, reject) => {
            try {
                const noiseCanvas = document.createElement('canvas');
                noiseCanvas.width = 256;
                noiseCanvas.height = 256;
                const nctx = noiseCanvas.getContext('2d');
                
                if (!nctx) {
                    reject(new Error('Failed to get noise canvas context'));
                    return;
                }
                
                const imageData = nctx.createImageData(256, 256);
                const data = imageData.data;
                
                for (let i = 0; i < data.length; i += 4) {
                    const value = this.seededRandom() * 255;
                    data[i] = value;     // r
                    data[i + 1] = value; // g
                    data[i + 2] = value; // b
                    data[i + 3] = 25;    // alpha
                }
                
                nctx.putImageData(imageData, 0, 0);
                resolve(noiseCanvas);
            } catch (error) {
                reject(error);
            }
        });
    }

    getConsistentColors(colorTone, intensity, chaos) {
        try {
            const cacheKey = `${colorTone}-${intensity}-${chaos}`;
            if (this.styleCache.has(cacheKey)) {
                return this.styleCache.get(cacheKey);
            }
            
            const baseColors = {
                desert: ['#DEB887', '#CD5C5C', '#F5DEB3', '#2F4F4F', '#228B22'],
                sunset: ['#FF7F50', '#FF6347', '#FFE4B5', '#355E3B', '#FFB6C1', '#87CEEB'],
                night: ['#4A4A4A', '#696969', '#A9A9A9', '#004225', '#B0C4DE'],
                morning: ['#FFB6C1', '#FFA07A', '#FFF0F5', '#228B22', '#87CEEB'],
                storm: ['#4A4A4A', '#708090', '#D3D3D3', '#2F4F4F', '#B0C4DE']
            };
            
            const colors = baseColors[colorTone] || baseColors.desert;
            const adjustedColors = colors.map(color => {
                const adjusted = this.adjustColorIntensity(color, intensity);
                return this.applyConsistentNoise(adjusted, chaos);
            });
            
            this.styleCache.set(cacheKey, adjustedColors);
            return adjustedColors;
        } catch (error) {
            console.error('Error in getConsistentColors:', error);
            return ['#DEB887', '#CD5C5C', '#F5DEB3', '#2F4F4F', '#228B22']; // Default desert colors
        }
    }
    
    applyConsistentNoise(color, chaos) {
        try {
            const rgb = this.hexToRgb(color);
            if (!rgb) return color;
            
            const noiseAmount = chaos * 20;
            // Use seeded random for consistent noise patterns
            const noise = Math.sin(rgb.r * 0.1 + this.seededRandom()) * 
                         Math.cos(rgb.g * 0.1 + this.seededRandom()) * 
                         Math.sin(rgb.b * 0.1 + this.seededRandom()) * noiseAmount;
            
            return this.rgbToHex({
                r: Math.min(255, Math.max(0, Math.round(rgb.r + noise))),
                g: Math.min(255, Math.max(0, Math.round(rgb.g + noise))),
                b: Math.min(255, Math.max(0, Math.round(rgb.b + noise)))
            });
        } catch (error) {
            console.error('Error in applyConsistentNoise:', error);
            return color;
        }
    }
    
    hexToRgb(hex) {
        try {
            const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
            return result ? {
                r: parseInt(result[1], 16),
                g: parseInt(result[2], 16),
                b: parseInt(result[3], 16)
            } : null;
        } catch (error) {
            console.error('Error in hexToRgb:', error);
            return null;
        }
    }
    
    rgbToHex({r, g, b}) {
        try {
            return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
        } catch (error) {
            console.error('Error in rgbToHex:', error);
            return '#000000';
        }
    }
    
    adjustColorIntensity(color, intensity) {
        try {
            const rgb = this.hexToRgb(color);
            if (!rgb) return color;
            
            const adjustedRgb = {
                r: Math.min(255, Math.round(rgb.r * intensity)),
                g: Math.min(255, Math.round(rgb.g * intensity)),
                b: Math.min(255, Math.round(rgb.b * intensity))
            };
            
            return this.rgbToHex(adjustedRgb);
        } catch (error) {
            console.error('Error in adjustColorIntensity:', error);
            return color;
        }
    }
    
    async updatePreview(params) {
        try {
            if (!this.ctx || !this.canvas || !this.isInitialized()) {
                console.error('Canvas, context, or texture not initialized');
                return;
            }
            
            const { intensity, chaos, colorTone, lineThickness = 1, vegetationDensity = 1,
                    mountainComplexity = 5, textureGrain = 1, colorIntensity = 1, hueAdjust = 0 } = params;
            
            // Reset seed for consistent generation
            this.seedValue = Date.now();
            
            // Clear canvas
            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
            
            // Get consistent colors
            const colors = this.getConsistentColors(colorTone, colorIntensity, chaos);
            
            // Apply base texture
            if (this.baseNoisePattern) {
                this.applyBaseTexture(textureGrain, chaos);
            }
            
            // Draw landscape elements with enhanced consistency
            await this.drawDesertLandscape(colors, intensity, chaos, lineThickness, vegetationDensity,
                                   mountainComplexity, textureGrain);
        } catch (error) {
            console.error('Error in updatePreview:', error);
            this.showError('Error updating preview');
        }
    }
    
    applyBaseTexture(grain, chaos) {
        try {
            if (!this.baseNoisePattern || !this.ctx) return;
            
            const pattern = this.ctx.createPattern(this.baseNoisePattern, 'repeat');
            if (pattern) {
                this.ctx.globalAlpha = 0.1 + (chaos * 0.1);
                this.ctx.fillStyle = pattern;
                this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
                this.ctx.globalAlpha = 1;
            }
        } catch (error) {
            console.error('Error in applyBaseTexture:', error);
        }
    }
    
    async drawDesertLandscape(colors, intensity, chaos, lineThickness, vegetationDensity, mountainComplexity, textureGrain) {
        try {
            const width = this.canvas.width;
            const height = this.canvas.height;
            
            // Draw sky with enhanced gradient
            const skyGradient = this.ctx.createLinearGradient(0, 0, 0, height * 0.6);
            skyGradient.addColorStop(0, colors[2]);
            skyGradient.addColorStop(0.5, this.adjustColorIntensity(colors[2], 0.9));
            skyGradient.addColorStop(1, this.adjustColorIntensity(colors[2], 0.8));
            this.ctx.fillStyle = skyGradient;
            this.ctx.fillRect(0, 0, width, height * 0.6);
            
            // Draw mountains with improved consistency
            const mountainPoints = this.generateMountainPoints(width, height, mountainComplexity, intensity);
            this.drawMountains(mountainPoints, colors[3], height);
            
            // Draw vegetation with consistent distribution
            await this.drawVegetation(width, height, colors, vegetationDensity, intensity, chaos);
            
        } catch (error) {
            console.error('Error in drawDesertLandscape:', error);
            this.showError('Error drawing landscape');
        }
    }

    generateMountainPoints(width, height, complexity, intensity) {
        const points = [];
        const mountainCount = Math.min(12, Math.max(3, complexity));
        
        for (let i = 0; i <= mountainCount; i++) {
            const x = (width * i) / mountainCount;
            const y = height - (height * 0.3 * intensity * (0.5 + this.seededRandom() * 0.5));
            points.push({x, y});
        }
        
        return points;
    }

    drawMountains(points, color, height) {
        this.ctx.beginPath();
        this.ctx.moveTo(0, height);
        
        points.forEach((point, i) => {
            if (i === 0) {
                this.ctx.moveTo(point.x, point.y);
            } else {
                const xc = (points[i - 1].x + point.x) / 2;
                const yc = (points[i - 1].y + point.y) / 2;
                this.ctx.quadraticCurveTo(points[i - 1].x, points[i - 1].y, xc, yc);
            }
        });
        
        this.ctx.lineTo(this.canvas.width, height);
        this.ctx.closePath();
        
        const gradient = this.ctx.createLinearGradient(0, height * 0.4, 0, height);
        gradient.addColorStop(0, color);
        gradient.addColorStop(1, this.adjustColorIntensity(color, 0.8));
        
        this.ctx.fillStyle = gradient;
        this.ctx.fill();
    }

    async drawVegetation(width, height, colors, density, intensity, chaos) {
        const positions = this.generateVegetationPositions(width, height, density);
        
        for (const pos of positions) {
            if (this.seededRandom() > 0.5) {
                this.drawSaguaroCactus(pos.x, pos.y, colors[4], intensity, chaos);
            } else {
                this.drawBarrelCactus(pos.x, pos.y, colors[4], intensity, chaos);
            }
        }
    }

    generateVegetationPositions(width, height, density) {
        const positions = [];
        const gridSize = Math.sqrt(10 * density);
        const cellWidth = width / gridSize;
        const cellHeight = (height * 0.3) / gridSize;
        
        for (let i = 0; i < gridSize; i++) {
            for (let j = 0; j < gridSize; j++) {
                const x = width * 0.1 + (cellWidth * i) + (this.seededRandom() * cellWidth * 0.8);
                const y = height * 0.6 + (cellHeight * j) + (this.seededRandom() * cellHeight * 0.8);
                positions.push({x, y});
            }
        }
        
        return positions;
    }

    drawSaguaroCactus(x, y, color, intensity, chaos) {
        const height = 80 + (this.seededRandom() * 80 * intensity);
        const width = 20;
        
        this.ctx.fillStyle = color;
        
        // Main trunk
        this.ctx.beginPath();
        this.ctx.rect(x - width/2, y - height, width, height);
        this.ctx.fill();
        
        // Arms
        const armCount = 1 + Math.floor(this.seededRandom() * 2);
        for (let i = 0; i < armCount; i++) {
            const armHeight = height * 0.6;
            const armY = y - height * 0.7;
            const armAngle = (Math.PI / 4) * (this.seededRandom() > 0.5 ? 1 : -1);
            
            this.ctx.save();
            this.ctx.translate(x, armY);
            this.ctx.rotate(armAngle);
            this.ctx.beginPath();
            this.ctx.rect(-width/2, 0, width, armHeight);
            this.ctx.fill();
            this.ctx.restore();
        }
    }

    drawBarrelCactus(x, y, color, intensity, chaos) {
        const radius = 15 + (this.seededRandom() * 10 * intensity);
        
        this.ctx.fillStyle = color;
        this.ctx.beginPath();
        this.ctx.ellipse(x, y, radius, radius * 1.2, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Add spines
        const spineCount = 8 + Math.floor(this.seededRandom() * 4);
        for (let i = 0; i < spineCount; i++) {
            const angle = (i / spineCount) * Math.PI * 2;
            const spineLength = radius * 0.4;
            
            this.ctx.beginPath();
            this.ctx.moveTo(
                x + Math.cos(angle) * radius,
                y + Math.sin(angle) * radius * 1.2
            );
            this.ctx.lineTo(
                x + Math.cos(angle) * (radius + spineLength),
                y + Math.sin(angle) * (radius * 1.2 + spineLength)
            );
            this.ctx.strokeStyle = this.adjustColorIntensity(color, 0.7);
            this.ctx.lineWidth = 1;
            this.ctx.stroke();
        }
    }
}
