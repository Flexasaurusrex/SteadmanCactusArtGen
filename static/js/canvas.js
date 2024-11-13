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
        this.juddifyReady = false;
        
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

        // Initialize Judd image
        this.juddImage = new Image();
        this.juddImage.src = '/static/images/JUDD.svg';
        this.juddImage.onload = () => {
            console.log('Judd image loaded successfully');
            this.juddifyReady = true;
        };
        this.juddImage.onerror = () => {
            console.error('Failed to load Judd image');
            this.juddifyReady = false;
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
                pradify = false, rainbowSquiggle = false, juddify = false } = params;
        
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

            // Add Rainbow Squiggle if enabled (before other overlays)
            if (rainbowSquiggle) {
                this.addRainbowSquiggle();
            }

            // Add JUDD overlay if enabled
            if (juddify) {
                this.addJuddOverlay();
            }

            // Add PRADA overlay if enabled (last to ensure it's on top)
            if (pradify) {
                this.addPradaOverlay();
            }
        } catch (error) {
            console.error('Error updating preview:', error);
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

    addJuddOverlay() {
        if (!this.juddifyReady) {
            console.log('Judd image not yet loaded');
            return;
        }
        
        // Adjust size to maintain proper proportions for dome image
        const overlayWidth = this.canvas.width * 0.7;  // Increased to 70% for better dome visibility
        const overlayHeight = overlayWidth * 0.6;  // Adjusted for proper dome arch aspect ratio
        const x = (this.canvas.width - overlayWidth) / 2;  // Center horizontally
        const y = this.canvas.height - overlayHeight - 10;  // Position slightly above bottom with padding
        
        this.ctx.drawImage(this.juddImage, x, y, overlayWidth, overlayHeight);
    }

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

    drawClouds(colors, intensity, chaos) {
        const cloudCount = Math.floor(4 + chaos * 5);
        const baseColor = colors[2]; // Light base color
        const accentColors = colors.slice(4); // New accent colors for gradients
        
        // Create gradient for cloud background
        const skyGradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height * 0.4);
        skyGradient.addColorStop(0, `${accentColors[0]}40`);
        skyGradient.addColorStop(1, `${baseColor}10`);
        
        // Apply sky gradient
        this.ctx.fillStyle = skyGradient;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height * 0.4);

        for (let i = 0; i < cloudCount; i++) {
            const centerX = (this.canvas.width * (i + 0.5)) / cloudCount + (Math.random() - 0.5) * 100 * chaos;
            const centerY = this.canvas.height * (0.1 + Math.random() * 0.2);
            const cloudSize = (50 + Math.random() * 70) * intensity;
            
            // Create swirling pattern using Bezier curves
            const segmentCount = 8 + Math.floor(chaos * 8);
            const rotationAngle = Math.PI * 2 * Math.random() * chaos;
            
            for (let j = 0; j < segmentCount; j++) {
                const angle = (Math.PI * 2 * j) / segmentCount + rotationAngle;
                const nextAngle = (Math.PI * 2 * (j + 1)) / segmentCount + rotationAngle;
                
                // Control points for Bezier curve
                const radius = cloudSize * (0.7 + Math.random() * 0.5);
                const cp1Radius = radius * (0.8 + Math.random() * 0.4);
                const cp2Radius = radius * (0.8 + Math.random() * 0.4);
                
                const x1 = centerX + Math.cos(angle) * radius;
                const y1 = centerY + Math.sin(angle) * radius * 0.5;
                const x2 = centerX + Math.cos(nextAngle) * radius;
                const y2 = centerY + Math.sin(nextAngle) * radius * 0.5;
                
                const cp1x = centerX + Math.cos(angle + Math.PI/6) * cp1Radius;
                const cp1y = centerY + Math.sin(angle + Math.PI/6) * cp1Radius * 0.5;
                const cp2x = centerX + Math.cos(nextAngle - Math.PI/6) * cp2Radius;
                const cp2y = centerY + Math.sin(nextAngle - Math.PI/6) * cp2Radius * 0.5;
                
                // Create gradient for each cloud segment
                const cloudGradient = this.ctx.createRadialGradient(
                    centerX, centerY, 0,
                    centerX, centerY, radius
                );
                
                const cloudColor = accentColors[j % accentColors.length] || baseColor;
                cloudGradient.addColorStop(0, `${cloudColor}E6`); // 90% opacity
                cloudGradient.addColorStop(0.5, `${cloudColor}99`); // 60% opacity
                cloudGradient.addColorStop(1, `${cloudColor}40`); // 25% opacity
                
                // Draw swirling cloud segment
                this.ctx.beginPath();
                this.ctx.moveTo(x1, y1);
                this.ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x2, y2);
                this.ctx.lineTo(centerX, centerY);
                this.ctx.closePath();
                
                this.ctx.fillStyle = cloudGradient;
                this.ctx.fill();
                
                // Add Steadman-style ink effects
                if (chaos > 0.4) {
                    const inkPoints = [
                        {x: x1, y: y1},
                        {x: cp1x, y: cp1y},
                        {x: cp2x, y: cp2y},
                        {x: x2, y: y2}
                    ];
                    
                    inkPoints.forEach(point => {
                        if (Math.random() > 0.5) {
                            const splatCount = 3 + Math.floor(Math.random() * 5);
                            for (let k = 0; k < splatCount; k++) {
                                const splatterRadius = Math.random() * 3 * chaos;
                                const offsetX = (Math.random() - 0.5) * 20 * chaos;
                                const offsetY = (Math.random() - 0.5) * 20 * chaos;
                                
                                this.ctx.beginPath();
                                this.ctx.arc(
                                    point.x + offsetX,
                                    point.y + offsetY,
                                    splatterRadius,
                                    0,
                                    Math.PI * 2
                                );
                                this.ctx.fillStyle = `${colors[0]}80`;
                                this.ctx.fill();
                            }
                        }
                    });
                }
            }
        }
    }

    drawSun(colors, intensity, chaos) {
        const centerX = this.canvas.width * 0.7;
        const centerY = this.canvas.height * 0.2;
        const radius = 40 + (intensity * 20);

        // Draw main sun circle
        this.ctx.beginPath();
        this.ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        this.ctx.fillStyle = colors[0];
        this.ctx.fill();

        // Add Steadman-style ink splatters around sun
        const splatCount = 15 + (chaos * 20);
        for (let i = 0; i < splatCount; i++) {
            const angle = (Math.PI * 2 * i) / splatCount;
            const distance = radius + (Math.random() * 30 * chaos);
            const x = centerX + Math.cos(angle) * distance;
            const y = centerY + Math.sin(angle) * distance;
            
            this.ctx.beginPath();
            this.ctx.arc(x, y, Math.random() * 3, 0, Math.PI * 2);
            this.ctx.fillStyle = colors[0];
            this.ctx.fill();
        }
    }

    drawBuildings(colors, intensity, chaos) {
        const buildingCount = 3 + Math.floor(chaos * 4);
        const baseHeight = this.canvas.height * 0.4;
        
        for (let i = 0; i < buildingCount; i++) {
            const x = (this.canvas.width * (i + 1)) / (buildingCount + 1);
            const width = 30 + (Math.random() * 20);
            const height = baseHeight * (0.5 + (Math.random() * 0.5 * intensity));
            
            // Draw main building shape
            this.ctx.beginPath();
            this.ctx.rect(x - width/2, this.canvas.height - height, width, height);
            this.ctx.fillStyle = colors[1];
            this.ctx.fill();

            // Add Steadman-style lines
            if (chaos > 0.3) {
                for (let j = 0; j < 3; j++) {
                    this.ctx.beginPath();
                    this.ctx.moveTo(x - width/2 + (Math.random() * width), this.canvas.height - height);
                    this.ctx.lineTo(x - width/2 + (Math.random() * width), this.canvas.height);
                    this.ctx.strokeStyle = colors[0];
                    this.ctx.lineWidth = 1;
                    this.ctx.stroke();
                }
            }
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
    
    drawDesertLandscape(colors, intensity, chaos, lineThickness = 1, vegetationDensity = 1,
                       mountainComplexity = 5, textureGrain = 1) {
        const width = this.canvas.width;
        const height = this.canvas.height;
        
        // Background
        this.ctx.fillStyle = colors[2];
        this.ctx.fillRect(0, 0, width, height);

        // Draw clouds first (new)
        this.drawClouds(colors, intensity, chaos);
        
        // Draw sun
        this.drawSun(colors, intensity, chaos);
        
        // Generate random desert shapes (mountains)
        for (let i = 0; i < mountainComplexity; i++) {
            this.ctx.beginPath();
            this.ctx.moveTo(Math.random() * width, height);
            
            // Create jagged mountain-like shapes
            let points = [];
            const pointCount = 5 + Math.floor(chaos * 5); // Vary complexity with chaos
            for (let j = 0; j < pointCount; j++) {
                points.push({
                    x: (width * j) / (pointCount - 1) + (Math.random() - 0.5) * 100 * chaos,
                    y: height - (Math.random() * height * 0.6 * intensity)
                });
            }
            
            this.ctx.lineTo(points[0].x, points[0].y);
            for (let j = 1; j < points.length; j++) {
                this.ctx.lineTo(points[j].x, points[j].y);
            }
            
            this.ctx.lineTo(width, height);
            this.ctx.closePath();
            
            this.ctx.fillStyle = colors[Math.floor(Math.random() * 2)];
            this.ctx.fill();
            
            // Add Steadman-style ink effects with adjusted line thickness
            if (chaos > 0.3) {
                this.ctx.lineWidth = lineThickness;
                this.addInkSplatters(points, colors[0], textureGrain);
            }
        }

        // Add buildings in middle distance
        this.drawBuildings(colors, intensity, chaos);

        // Add cacti in foreground with vegetation density control
        const cactiCount = Math.floor((8 + Math.floor(chaos * 15)) * vegetationDensity);
        for (let i = 0; i < cactiCount; i++) {
            const x = Math.random() * width;
            const y = height - 10;
            const type = Math.random() > 0.2 ? 'saguaro' : 'barrel';
            this.drawCactus(x, y, type, colors, intensity, chaos);
        }
    }
    
    addInkSplatters(points, color, textureGrain = 1) {
        points.forEach(point => {
            const splatCount = Math.floor((Math.random() * 5 + 3) * textureGrain);
            for (let i = 0; i < splatCount; i++) {
                this.ctx.beginPath();
                this.ctx.arc(
                    point.x + (Math.random() - 0.5) * 30,
                    point.y + (Math.random() - 0.5) * 30,
                    Math.random() * 3 * textureGrain,
                    0,
                    Math.PI * 2
                );
                this.ctx.fillStyle = color;
                this.ctx.fill();
            }
        });
    }

    applyGlitchEffect() {
        if (!this.initialized || !this.ctx || !this.canvas) {
            console.error('Canvas not properly initialized');
            return;
        }

        // Get the current canvas image data
        const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
        const data = imageData.data;

        // Apply random glitch effects
        for (let i = 0; i < 10; i++) {
            // Random slice parameters
            const y = Math.random() * this.canvas.height;
            const sliceHeight = Math.random() * 20 + 5;
            const displacement = (Math.random() - 0.5) * 30;

            // Slice boundaries in the data array
            const startIdx = Math.floor(y) * this.canvas.width * 4;
            const endIdx = Math.floor(y + sliceHeight) * this.canvas.width * 4;

            // Shift slice horizontally
            if (displacement > 0) {
                for (let j = startIdx; j < endIdx; j += 4) {
                    const targetIdx = j + Math.floor(displacement) * 4;
                    if (targetIdx < data.length - 4) {
                        // RGB channels shift
                        data[targetIdx] = data[j];
                        data[targetIdx + 1] = data[j + 1];
                        data[targetIdx + 2] = data[j + 2];
                        // Keep alpha channel intact
                        data[targetIdx + 3] = data[j + 3];
                    }
                }
            } else {
                for (let j = endIdx - 4; j >= startIdx; j -= 4) {
                    const targetIdx = j + Math.floor(displacement) * 4;
                    if (targetIdx >= 0) {
                        // RGB channels shift
                        data[targetIdx] = data[j];
                        data[targetIdx + 1] = data[j + 1];
                        data[targetIdx + 2] = data[j + 2];
                        // Keep alpha channel intact
                        data[targetIdx + 3] = data[j + 3];
                    }
                }
            }

            // Random color channel adjustment
            if (Math.random() > 0.5) {
                const channel = Math.floor(Math.random() * 3);
                for (let j = startIdx; j < endIdx; j += 4) {
                    data[j + channel] = Math.min(255, data[j + channel] * 1.2);
                }
            }
        }

        // Apply the modified image data back to canvas
        this.ctx.putImageData(imageData, 0, 0);

        // Reset after a short delay
        setTimeout(() => {
            this.updatePreview(this.lastParams);
        }, 500);
    }

    drawDesertLandscape(colors, intensity, chaos, lineThickness, vegetationDensity, mountainComplexity, textureGrain) {
        // Store the parameters for reset after glitch
        this.lastParams = { intensity, chaos, lineThickness, vegetationDensity, mountainComplexity, textureGrain };
        
        // Draw clouds with enhanced parameters
        this.drawClouds(colors, intensity, chaos);
        
        // Future implementation for complete desert landscape
        // This is a placeholder for the full implementation
    }
}