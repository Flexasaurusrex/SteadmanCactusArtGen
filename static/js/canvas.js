class ArtCanvas {
    constructor(canvasId) {
        this.initialized = false;
        this.initializationAttempts = 0;
        this.maxAttempts = 3;
        this.initializationDelay = 100;
        this.canvasId = canvasId;

        // Try to initialize immediately
        this.initializeCanvas();
    }
    
    async initializeCanvas() {
        if (this.initialized) return true;
        
        try {
            this.canvas = document.getElementById(this.canvasId);
            if (!this.canvas) {
                throw new Error(`Canvas element with id ${this.canvasId} not found`);
            }

            this.ctx = this.canvas.getContext('2d');
            if (!this.ctx) {
                throw new Error('Failed to get canvas context');
            }

            // Test the context
            this.ctx.save();
            this.ctx.restore();

            this.setupCanvas();
            this.initialized = true;
            console.log('Canvas initialized successfully');
            return true;
        } catch (error) {
            console.error('Canvas initialization error:', error);
            
            if (this.initializationAttempts < this.maxAttempts) {
                this.initializationAttempts++;
                console.log(`Retrying canvas initialization (attempt ${this.initializationAttempts}/${this.maxAttempts})`);
                
                // Wait for DOM and retry
                return new Promise((resolve) => {
                    setTimeout(() => {
                        if (document.readyState === 'complete') {
                            resolve(this.initializeCanvas());
                        } else {
                            document.addEventListener('DOMContentLoaded', () => {
                                resolve(this.initializeCanvas());
                            });
                        }
                    }, this.initializationDelay);
                });
            }
            return false;
        }
    }
    
    setupCanvas(forceSize = null) {
        if (!this.isReady()) return;
        
        const resize = () => {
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
        
        window.addEventListener('resize', resize);
        resize();
    }
    
    isReady() {
        if (!this.initialized || !this.canvas || !this.ctx) {
            console.error('Canvas not properly initialized');
            return false;
        }
        return true;
    }
    
    async updatePreview(params) {
        if (!this.isReady()) {
            // Try to initialize if not ready
            const initialized = await this.initializeCanvas();
            if (!initialized) {
                console.error('Failed to initialize canvas for preview update');
                return;
            }
        }

        const { intensity, chaos, colorTone, lineThickness = 1, vegetationDensity = 1, 
                mountainComplexity = 5, textureGrain = 1, colorIntensity = 1, hueAdjust = 0 } = params;
        
        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Enhanced color palettes with new cloud colors and extended ranges
        const colors = {
            desert: ['#DEB887', '#CD5C5C', '#F5DEB3', '#2F4F4F', '#228B22', '#B8860B', '#8B4513'],
            sunset: ['#FF7F50', '#FF6347', '#FFE4B5', '#355E3B', '#FFB6C1', '#87CEEB', '#DAA520'],
            night: ['#4A4A4A', '#696969', '#A9A9A9', '#004225', '#B0C4DE', '#483D8B', '#191970'],
            morning: ['#FFB6C1', '#FFA07A', '#FFF0F5', '#228B22', '#87CEEB', '#DDA0DD', '#98FB98'],
            storm: ['#4A4A4A', '#708090', '#D3D3D3', '#2F4F4F', '#B0C4DE', '#778899', '#4682B4']
        };
        
        const selectedColors = colors[colorTone] || colors.desert;
        
        // Apply more dramatic color adjustments
        const adjustedColors = selectedColors.map(color => 
            this.adjustColorHue(
                this.adjustColorIntensity(color, colorIntensity * 1.2),
                hueAdjust * 1.5
            )
        );
        
        // Draw background with enhanced gradients
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
        gradient.addColorStop(0, adjustedColors[2]);
        gradient.addColorStop(0.5, adjustedColors[1]);
        gradient.addColorStop(1, adjustedColors[0]);
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Add texture variation based on textureGrain
        const textureSize = Math.max(2, Math.floor(10 * textureGrain));
        for (let i = 0; i < this.canvas.width; i += textureSize) {
            for (let j = 0; j < this.canvas.height; j += textureSize) {
                if (Math.random() > 0.5) {
                    this.ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.1})`;
                    this.ctx.fillRect(i, j, textureSize, textureSize);
                }
            }
        }

        // Draw more varied landscape elements
        this.drawLandscape(adjustedColors, intensity, chaos, lineThickness, 
                          vegetationDensity, mountainComplexity, textureGrain);
    }

    drawLandscape(colors, intensity, chaos, lineThickness, vegetationDensity, 
                 mountainComplexity, textureGrain) {
        // Draw mountains with enhanced complexity
        this.drawMountains(colors, intensity, chaos, mountainComplexity);
        
        // Draw cacti with more variations
        const cactiCount = Math.floor(5 + vegetationDensity * 10);
        for (let i = 0; i < cactiCount; i++) {
            const x = Math.random() * this.canvas.width;
            const y = this.canvas.height - Math.random() * 100;
            const type = Math.random() > 0.5 ? 'saguaro' : 'barrel';
            this.drawCactus(x, y, type, colors, intensity * 1.2, chaos);
        }

        // Add Steadman-style ink effects
        if (chaos > 0.3) {
            const inkLines = Math.floor(20 * chaos);
            for (let i = 0; i < inkLines; i++) {
                const startX = Math.random() * this.canvas.width;
                const startY = Math.random() * this.canvas.height;
                const length = Math.random() * 50 * chaos;
                const angle = Math.random() * Math.PI * 2;
                
                this.ctx.beginPath();
                this.ctx.moveTo(startX, startY);
                this.ctx.lineTo(
                    startX + Math.cos(angle) * length,
                    startY + Math.sin(angle) * length
                );
                this.ctx.strokeStyle = `rgba(0,0,0,${0.1 + Math.random() * 0.2})`;
                this.ctx.lineWidth = lineThickness * Math.random() * 2;
                this.ctx.stroke();
            }
        }
    }

    drawMountains(colors, intensity, chaos, complexity) {
        const mountainRanges = Math.floor(complexity / 3);
        for (let range = 0; range < mountainRanges; range++) {
            const points = [];
            const segments = Math.floor(10 + complexity * 2);
            
            for (let i = 0; i <= segments; i++) {
                const x = (this.canvas.width * i) / segments;
                const heightFactor = 1 - (range / mountainRanges) * 0.3;
                const y = this.canvas.height - 
                         (100 + Math.random() * 200 * intensity * heightFactor);
                points.push({x, y});
            }

            // Add jagged details
            for (let i = 0; i < points.length - 1; i++) {
                const midX = (points[i].x + points[i + 1].x) / 2;
                const midY = (points[i].y + points[i + 1].y) / 2 +
                            (Math.random() - 0.5) * 50 * chaos;
                points.splice(i + 1, 0, {x: midX, y: midY});
            }

            this.ctx.beginPath();
            this.ctx.moveTo(points[0].x, points[0].y);
            for (let i = 1; i < points.length; i++) {
                this.ctx.lineTo(points[i].x, points[i].y);
            }
            this.ctx.lineTo(this.canvas.width, this.canvas.height);
            this.ctx.lineTo(0, this.canvas.height);
            this.ctx.closePath();

            const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
            gradient.addColorStop(0, colors[range % colors.length]);
            gradient.addColorStop(1, colors[(range + 1) % colors.length]);
            this.ctx.fillStyle = gradient;
            this.ctx.fill();
        }
    }

    drawSpikes(x, y, length, angle, color) {
        const spikeLength = length * (0.5 + Math.random() * 0.5);
        const spikeAngle = angle + (Math.random() - 0.5) * Math.PI / 4;
        
        this.ctx.beginPath();
        this.ctx.moveTo(x, y);
        this.ctx.lineTo(
            x + Math.cos(spikeAngle) * spikeLength,
            y + Math.sin(spikeAngle) * spikeLength
        );
        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = 1;
        this.ctx.stroke();
    }

    drawCactus(x, y, type, colors, intensity, chaos) {
        const height = 100 + (Math.random() * 100 * intensity);
        const trunkWidth = 10;  // Increased trunk thickness
        
        if (type === 'saguaro') {
            // Main trunk with green color
            const cactusGreen = colors[colors.length - 1];  // Use the last color (green)
            this.ctx.beginPath();
            this.ctx.rect(x - trunkWidth, y - height, trunkWidth * 2, height);
            this.ctx.fillStyle = cactusGreen;
            this.ctx.fill();

            // 2-3 arms on each side
            const armCount = 2 + Math.floor(Math.random() * 2);  // 2-3 arms
            for (let side = -1; side <= 1; side += 2) {  // Left and right sides
                for (let i = 0; i < armCount; i++) {
                    const armHeight = height * (0.4 + Math.random() * 0.3);
                    const armY = y - height * (0.5 + Math.random() * 0.3);
                    const armAngle = (Math.PI / 6) * (Math.random() * 0.5 + 0.75) * side;
                    
                    // Draw arm
                    this.ctx.save();
                    this.ctx.translate(x, armY);
                    this.ctx.rotate(armAngle);
                    this.ctx.beginPath();
                    this.ctx.rect(-trunkWidth, 0, trunkWidth * 2, armHeight);
                    this.ctx.fillStyle = cactusGreen;
                    this.ctx.fill();
                    
                    // Add spikes to arm
                    const spikeCount = 10 + Math.floor(chaos * 20);
                    for (let j = 0; j < spikeCount; j++) {
                        const spikeY = (armHeight * j) / spikeCount;
                        this.drawSpikes(-trunkWidth, spikeY, 8, Math.PI + armAngle, colors[0]);
                        this.drawSpikes(trunkWidth, spikeY, 8, armAngle, colors[0]);
                    }
                    
                    this.ctx.restore();
                }
            }

            // Add spikes to main trunk
            const trunkSpikeCount = 20 + Math.floor(chaos * 30);
            for (let i = 0; i < trunkSpikeCount; i++) {
                const spikeY = y - height + (height * i) / trunkSpikeCount;
                this.drawSpikes(x - trunkWidth, spikeY, 8, Math.PI, colors[0]);
                this.drawSpikes(x + trunkWidth, spikeY, 8, 0, colors[0]);
            }
        } else { // barrel cactus
            const barrelWidth = 20 + (Math.random() * 10);
            this.ctx.beginPath();
            this.ctx.ellipse(x, y - height/2, barrelWidth, height/2, 0, 0, Math.PI * 2);
            this.ctx.fillStyle = colors[colors.length - 1];  // Use green color
            this.ctx.fill();

            // Add spikes to barrel cactus
            const barrelSpikeCount = 15 + Math.floor(chaos * 20);
            for (let i = 0; i < barrelSpikeCount; i++) {
                const angle = (Math.PI * 2 * i) / barrelSpikeCount;
                const spikeX = x + Math.cos(angle) * barrelWidth;
                const spikeY = y - height/2 + Math.sin(angle) * height/2;
                this.drawSpikes(spikeX, spikeY, 6, angle, colors[0]);
            }
        }
    }

    adjustColorHue(color, hueAdjust) {
        if (hueAdjust === 0) return color;
        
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
        
        h = (h * 360 + parseFloat(hueAdjust)) % 360;
        if (h < 0) h += 360;
        h /= 360;
        
        let r1, g1, b1;
        if (s === 0) {
            r1 = g1 = b1 = l;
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
            
            r1 = hue2rgb(p, q, h + 1/3);
            g1 = hue2rgb(p, q, h);
            b1 = hue2rgb(p, q, h - 1/3);
        }
        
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
}