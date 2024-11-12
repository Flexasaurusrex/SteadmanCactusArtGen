class ArtCanvas {
    constructor(canvasId) {
        this.canvasId = canvasId;
        this.canvas = null;
        this.ctx = null;
        this.initialized = false;
        this.initializationAttempts = 0;
        this.maxAttempts = 3;
        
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
            
            this.setupCanvas();
            this.initialized = true;
            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
            console.log('Canvas initialized successfully');
        } catch (error) {
            console.error('Canvas initialization error:', error);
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
        
        resize();
        window.removeEventListener('resize', resize);
        window.addEventListener('resize', resize);
    }
    
    updatePreview(params) {
        if (!this.initialized || !this.ctx || !this.canvas) {
            console.error('Canvas not properly initialized');
            if (this.initializationAttempts < this.maxAttempts) {
                this.initialize();
                return;
            }
            return;
        }

        try {
            this.generateBaseImage(params);
            this.applyColorAdjustments(params.hueAdjust, params.colorIntensity);
        } catch (error) {
            console.error('Error updating preview:', error);
        }
    }

    generateBaseImage(params) {
        const { intensity, chaos, colorTone, lineThickness,
                vegetationDensity, mountainComplexity, textureGrain } = params;
        
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        const colors = {
            desert: ['#DEB887', '#CD5C5C', '#F5DEB3', '#2F4F4F', '#228B22'],
            sunset: ['#FF7F50', '#FF6347', '#FFE4B5', '#355E3B', '#FFB6C1', '#87CEEB'],
            night: ['#4A4A4A', '#696969', '#A9A9A9', '#004225', '#B0C4DE'],
            morning: ['#FFB6C1', '#FFA07A', '#FFF0F5', '#228B22', '#87CEEB'],
            storm: ['#4A4A4A', '#708090', '#D3D3D3', '#2F4F4F', '#B0C4DE']
        };
        
        const selectedColors = colors[colorTone] || colors.desert;
        
        this.drawDesertLandscape(selectedColors, parseFloat(intensity), parseFloat(chaos),
            parseFloat(lineThickness), parseFloat(vegetationDensity),
            parseInt(mountainComplexity), parseFloat(textureGrain));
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
        
        return [r * 255, g * 255, b * 255];
    }

    applyColorAdjustments(hueAdjust, colorIntensity) {
        const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
        const data = imageData.data;
        
        for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            
            const [h, s, l] = this.rgbToHsl(r, g, b);
            
            let newHue = (h + hueAdjust / 360) % 1;
            if (newHue < 0) newHue += 1;
            
            const [newR, newG, newB] = this.hslToRgb(newHue, s, l);
            
            data[i] = Math.min(255, Math.max(0, newR * colorIntensity));
            data[i + 1] = Math.min(255, Math.max(0, newG * colorIntensity));
            data[i + 2] = Math.min(255, Math.max(0, newB * colorIntensity));
        }
        
        this.ctx.putImageData(imageData, 0, 0);
    }

    drawClouds(colors, intensity, chaos) {
        const cloudCount = Math.floor(4 + chaos * 5);
        const baseColor = colors[2];
        const accentColors = colors.slice(4);
        
        const skyGradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height * 0.4);
        skyGradient.addColorStop(0, `${accentColors[0]}40`);
        skyGradient.addColorStop(1, `${baseColor}10`);
        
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
    
    drawDesertLandscape(colors, intensity, chaos, lineThickness, vegetationDensity,
                       mountainComplexity, textureGrain) {
        const width = this.canvas.width;
        const height = this.canvas.height;
        
        this.ctx.fillStyle = colors[2];
        this.ctx.fillRect(0, 0, width, height);

        this.drawClouds(colors, intensity, chaos);
        this.drawSun(colors, intensity, chaos);
        
        for (let i = 0; i < mountainComplexity; i++) {
            this.ctx.beginPath();
            this.ctx.moveTo(Math.random() * width, height);
            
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
            
            if (chaos > 0.3) {
                this.ctx.lineWidth = lineThickness;
                this.addInkSplatters(points, colors[0], textureGrain);
            }
        }

        this.drawBuildings(colors, intensity, chaos);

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
}