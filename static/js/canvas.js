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
    
    // ... Previous methods remain unchanged until updatePreview ...

    adjustColorHue(color, hueAdjust) {
        if (hueAdjust === 0) return color;
        
        // Convert hex to HSL
        const hex = color.replace('#', '');
        const r = parseInt(hex.substr(0, 2), 16) / 255;
        const g = parseInt(hex.substr(2, 2), 16) / 255;
        const b = parseInt(hex.substr(4, 2), 16) / 255;
        
        const [h, s, l] = this.rgbToHsl(r, g, b);
        
        // Adjust hue
        let newHue = (h * 360 + parseFloat(hueAdjust)) % 360;
        if (newHue < 0) newHue += 360;
        
        // Convert back to RGB
        const [r1, g1, b1] = this.hslToRgb(newHue / 360, s, l);
        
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

    drawDesertLandscape(colors, intensity, chaos, lineThickness = 1, vegetationDensity = 1,
                       mountainComplexity = 5, textureGrain = 1) {
        const width = this.canvas.width;
        const height = this.canvas.height;
        
        // Background
        this.ctx.fillStyle = colors[2];
        this.ctx.fillRect(0, 0, width, height);

        // Draw clouds
        this.drawClouds(colors, intensity, chaos);
        
        // Draw sun
        this.drawSun(colors, intensity, chaos);
        
        // Generate random desert shapes (mountains)
        for (let i = 0; i < mountainComplexity; i++) {
            this.ctx.beginPath();
            this.ctx.moveTo(Math.random() * width, height);
            
            // Create jagged mountain-like shapes
            let points = [];
            const pointCount = 5 + Math.floor(chaos * 5);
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
            
            // Add Steadman-style ink effects
            if (chaos > 0.3) {
                this.ctx.lineWidth = lineThickness;
                this.addInkSplatters(points, colors[0], textureGrain);
            }
        }

        // Add buildings in middle distance
        this.drawBuildings(colors, intensity, chaos);

        // Add cacti in foreground
        const cactiCount = Math.floor((8 + Math.floor(chaos * 15)) * vegetationDensity);
        for (let i = 0; i < cactiCount; i++) {
            const x = Math.random() * width;
            const y = height - 10;
            const type = Math.random() > 0.2 ? 'saguaro' : 'barrel';
            this.drawCactus(x, y, type, colors, intensity, chaos);
        }
    }

    drawClouds(colors, intensity, chaos) {
        const cloudCount = Math.floor(4 + chaos * 5);
        const baseColor = colors[2];
        const accentColors = colors.slice(4);
        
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
            
            const segmentCount = 8 + Math.floor(chaos * 8);
            const rotationAngle = Math.PI * 2 * Math.random() * chaos;
            
            for (let j = 0; j < segmentCount; j++) {
                const angle = (Math.PI * 2 * j) / segmentCount + rotationAngle;
                const nextAngle = (Math.PI * 2 * (j + 1)) / segmentCount + rotationAngle;
                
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
                
                const cloudGradient = this.ctx.createRadialGradient(
                    centerX, centerY, 0,
                    centerX, centerY, radius
                );
                
                const cloudColor = accentColors[j % accentColors.length] || baseColor;
                cloudGradient.addColorStop(0, `${cloudColor}E6`);
                cloudGradient.addColorStop(0.5, `${cloudColor}99`);
                cloudGradient.addColorStop(1, `${cloudColor}40`);
                
                this.ctx.beginPath();
                this.ctx.moveTo(x1, y1);
                this.ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x2, y2);
                this.ctx.lineTo(centerX, centerY);
                this.ctx.closePath();
                
                this.ctx.fillStyle = cloudGradient;
                this.ctx.fill();
                
                if (chaos > 0.4) {
                    const inkPoints = [
                        {x: x1, y: y1},
                        {x: cp1x, y: cp1y},
                        {x: cp2x, y: cp2y},
                        {x: x2, y: y2}
                    ];
                    
                    this.addInkSplatters(inkPoints, colors[0], chaos);
                }
            }
        }
    }

    drawSun(colors, intensity, chaos) {
        const centerX = this.canvas.width * 0.7;
        const centerY = this.canvas.height * 0.2;
        const radius = 40 + (intensity * 20);

        this.ctx.beginPath();
        this.ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        this.ctx.fillStyle = colors[0];
        this.ctx.fill();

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
            
            this.ctx.beginPath();
            this.ctx.rect(x - width/2, this.canvas.height - height, width, height);
            this.ctx.fillStyle = colors[1];
            this.ctx.fill();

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
        const trunkWidth = 10;
        
        if (type === 'saguaro') {
            const cactusGreen = colors[colors.length - 1];
            this.ctx.beginPath();
            this.ctx.rect(x - trunkWidth, y - height, trunkWidth * 2, height);
            this.ctx.fillStyle = cactusGreen;
            this.ctx.fill();

            const armCount = 2 + Math.floor(Math.random() * 2);
            for (let side = -1; side <= 1; side += 2) {
                for (let i = 0; i < armCount; i++) {
                    const armHeight = height * (0.4 + Math.random() * 0.3);
                    const armY = y - height * (0.5 + Math.random() * 0.3);
                    const armAngle = (Math.PI / 6) * (Math.random() * 0.5 + 0.75) * side;
                    
                    this.ctx.save();
                    this.ctx.translate(x, armY);
                    this.ctx.rotate(armAngle);
                    this.ctx.beginPath();
                    this.ctx.rect(-trunkWidth, 0, trunkWidth * 2, armHeight);
                    this.ctx.fillStyle = cactusGreen;
                    this.ctx.fill();
                    
                    const spikeCount = 10 + Math.floor(chaos * 20);
                    for (let j = 0; j < spikeCount; j++) {
                        const spikeY = (armHeight * j) / spikeCount;
                        this.drawSpikes(-trunkWidth, spikeY, 8, Math.PI + armAngle, colors[0]);
                        this.drawSpikes(trunkWidth, spikeY, 8, armAngle, colors[0]);
                    }
                    
                    this.ctx.restore();
                }
            }

            const trunkSpikeCount = 20 + Math.floor(chaos * 30);
            for (let i = 0; i < trunkSpikeCount; i++) {
                const spikeY = y - height + (height * i) / trunkSpikeCount;
                this.drawSpikes(x - trunkWidth, spikeY, 8, Math.PI, colors[0]);
                this.drawSpikes(x + trunkWidth, spikeY, 8, 0, colors[0]);
            }
        } else {
            const barrelWidth = 20 + (Math.random() * 10);
            this.ctx.beginPath();
            this.ctx.ellipse(x, y - height/2, barrelWidth, height/2, 0, 0, Math.PI * 2);
            this.ctx.fillStyle = colors[colors.length - 1];
            this.ctx.fill();

            const barrelSpikeCount = 15 + Math.floor(chaos * 20);
            for (let i = 0; i < barrelSpikeCount; i++) {
                const angle = (Math.PI * 2 * i) / barrelSpikeCount;
                const spikeX = x + Math.cos(angle) * barrelWidth;
                const spikeY = y - height/2 + Math.sin(angle) * height/2;
                this.drawSpikes(spikeX, spikeY, 6, angle, colors[0]);
            }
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
}
