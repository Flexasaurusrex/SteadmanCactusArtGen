class ArtCanvas {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.setupCanvas();
    }
    
    setupCanvas() {
        // Make canvas responsive
        const resize = () => {
            const parent = this.canvas.parentElement;
            this.canvas.width = parent.clientWidth;
            this.canvas.height = 400;
        };
        
        window.addEventListener('resize', resize);
        resize();
    }
    
    updatePreview(params) {
        const { intensity, chaos, colorTone, lineThickness = 1, vegetationDensity = 1, 
                mountainComplexity = 5, textureGrain = 1, colorIntensity = 1 } = params;
        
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
        
        // Adjust color intensity
        const adjustedColors = selectedColors.map(color => this.adjustColorIntensity(color, colorIntensity));
        
        // Create abstract desert landscape with all parameters
        this.drawDesertLandscape(adjustedColors, parseFloat(intensity), parseFloat(chaos),
            parseFloat(lineThickness), parseFloat(vegetationDensity),
            parseInt(mountainComplexity), parseFloat(textureGrain));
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
        const cloudCount = Math.floor(5 + chaos * 7);
        const baseColor = colors[2];
        const accentColors = colors.slice(4);
        
        const skyGradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height * 0.4);
        skyGradient.addColorStop(0, `${accentColors[0]}80`);
        skyGradient.addColorStop(0.3, `${baseColor}40`);
        skyGradient.addColorStop(1, `${colors[0]}20`);
        
        this.ctx.fillStyle = skyGradient;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height * 0.4);

        for (let i = 0; i < cloudCount * 2; i++) {
            const x = Math.random() * this.canvas.width;
            const y = Math.random() * this.canvas.height * 0.3;
            const size = (20 + Math.random() * 40) * intensity;
            
            this.ctx.beginPath();
            if (Math.random() > 0.5) {
                const points = [];
                const vertices = 3 + Math.floor(Math.random() * 4);
                for (let j = 0; j < vertices; j++) {
                    const angle = (Math.PI * 2 * j) / vertices;
                    points.push({
                        x: x + Math.cos(angle) * size * (0.5 + Math.random() * 0.5),
                        y: y + Math.sin(angle) * size * (0.5 + Math.random() * 0.5)
                    });
                }
                this.ctx.moveTo(points[0].x, points[0].y);
                for (let j = 1; j < points.length; j++) {
                    this.ctx.lineTo(points[j].x, points[j].y);
                }
                this.ctx.closePath();
            } else {
                this.ctx.ellipse(x, y, size * (0.5 + Math.random() * 0.5), 
                               size * (0.3 + Math.random() * 0.7), 
                               Math.random() * Math.PI, 0, Math.PI * 2);
            }
            this.ctx.fillStyle = `${accentColors[i % accentColors.length]}40`;
            this.ctx.fill();
        }

        for (let i = 0; i < cloudCount; i++) {
            const centerX = (this.canvas.width * (i + 0.5)) / cloudCount + 
                          (Math.random() - 0.5) * 150 * chaos;
            const centerY = this.canvas.height * (0.05 + Math.random() * 0.2);
            const cloudSize = (60 + Math.random() * 90) * intensity;
            
            const segmentCount = 12 + Math.floor(chaos * 12);
            const rotationAngle = Math.PI * 2 * Math.random() * chaos;
            
            for (let j = 0; j < segmentCount; j++) {
                const angle = (Math.PI * 2 * j) / segmentCount + rotationAngle;
                const nextAngle = (Math.PI * 2 * (j + 1)) / segmentCount + rotationAngle;
                
                const radius = cloudSize * (0.6 + Math.random() * 0.8);
                const cp1Radius = radius * (0.7 + Math.random() * 0.6);
                const cp2Radius = radius * (0.7 + Math.random() * 0.6);
                
                const warpFactor = chaos * 0.5;
                const x1 = centerX + Math.cos(angle) * radius * (1 + Math.random() * warpFactor);
                const y1 = centerY + Math.sin(angle) * radius * (0.4 + Math.random() * warpFactor);
                const x2 = centerX + Math.cos(nextAngle) * radius * (1 + Math.random() * warpFactor);
                const y2 = centerY + Math.sin(nextAngle) * radius * (0.4 + Math.random() * warpFactor);
                
                const cp1x = centerX + Math.cos(angle + Math.PI/4) * cp1Radius * (1 + Math.random() * warpFactor);
                const cp1y = centerY + Math.sin(angle + Math.PI/4) * cp1Radius * (0.4 + Math.random() * warpFactor);
                const cp2x = centerX + Math.cos(nextAngle - Math.PI/4) * cp2Radius * (1 + Math.random() * warpFactor);
                const cp2y = centerY + Math.sin(nextAngle - Math.PI/4) * cp2Radius * (0.4 + Math.random() * warpFactor);
                
                const cloudGradient = this.ctx.createRadialGradient(
                    centerX, centerY, 0,
                    centerX, centerY, radius
                );
                
                const cloudColor = accentColors[j % accentColors.length] || baseColor;
                cloudGradient.addColorStop(0, `${cloudColor}FF`);
                cloudGradient.addColorStop(0.3, `${cloudColor}CC`);
                cloudGradient.addColorStop(0.7, `${cloudColor}66`);
                cloudGradient.addColorStop(1, `${cloudColor}00`);
                
                this.ctx.beginPath();
                this.ctx.moveTo(x1, y1);
                this.ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x2, y2);
                this.ctx.lineTo(centerX, centerY);
                this.ctx.closePath();
                
                this.ctx.fillStyle = cloudGradient;
                this.ctx.fill();
                
                if (chaos > 0.3) {
                    const splatPoints = [
                        {x: x1, y: y1}, {x: x2, y: y2},
                        {x: cp1x, y: cp1y}, {x: cp2x, y: cp2y}
                    ];
                    
                    splatPoints.forEach(point => {
                        if (Math.random() > 0.3) {
                            const splatCount = 5 + Math.floor(Math.random() * 8);
                            for (let k = 0; k < splatCount; k++) {
                                const splatterRadius = (Math.random() * 5 + 2) * chaos;
                                const offsetX = (Math.random() - 0.5) * 40 * chaos;
                                const offsetY = (Math.random() - 0.5) * 40 * chaos;
                                
                                this.ctx.beginPath();
                                this.ctx.arc(
                                    point.x + offsetX,
                                    point.y + offsetY,
                                    splatterRadius,
                                    0,
                                    Math.PI * 2
                                );
                                this.ctx.fillStyle = `${colors[0]}CC`;
                                this.ctx.fill();
                            }
                            
                            if (Math.random() > 0.5) {
                                const streakLength = 30 + Math.random() * 50 * chaos;
                                const angle = Math.random() * Math.PI * 2;
                                
                                this.ctx.beginPath();
                                this.ctx.moveTo(point.x, point.y);
                                this.ctx.lineTo(
                                    point.x + Math.cos(angle) * streakLength,
                                    point.y + Math.sin(angle) * streakLength
                                );
                                this.ctx.strokeStyle = `${colors[0]}99`;
                                this.ctx.lineWidth = 1 + Math.random() * 2;
                                this.ctx.stroke();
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
    
    drawDesertLandscape(colors, intensity, chaos, lineThickness, vegetationDensity, mountainComplexity, textureGrain) {
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
        gradient.addColorStop(0, colors[2]);
        gradient.addColorStop(0.4, colors[1]);
        gradient.addColorStop(1, colors[0]);
        
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        if (textureGrain > 0.2) {
            const grainSize = 1 + (textureGrain * 2);
            for (let i = 0; i < this.canvas.width * this.canvas.height * 0.1 * textureGrain; i++) {
                const x = Math.random() * this.canvas.width;
                const y = Math.random() * this.canvas.height;
                this.ctx.fillStyle = `rgba(0,0,0,${0.05 * textureGrain})`;
                this.ctx.fillRect(x, y, grainSize, grainSize);
            }
        }

        this.drawClouds(colors, intensity, chaos);
        this.drawSun(colors, intensity, chaos);
        
        const mountainCount = Math.max(3, Math.min(12, mountainComplexity));
        for (let i = 0; i < mountainCount; i++) {
            const mountainWidth = this.canvas.width / mountainCount;
            const x = (i - 0.5) * mountainWidth;
            const height = this.canvas.height * 0.3 * (0.7 + Math.random() * 0.3) * intensity;
            
            this.ctx.beginPath();
            this.ctx.moveTo(x, this.canvas.height);
            
            const points = [];
            const segments = Math.floor(mountainComplexity * 2);
            for (let j = 0; j <= segments; j++) {
                const px = x + (mountainWidth * j) / segments;
                const py = this.canvas.height - height * Math.sin((Math.PI * j) / segments) 
                    * (1 + Math.random() * 0.2 * chaos);
                points.push({x: px, y: py});
            }
            
            this.ctx.moveTo(points[0].x, this.canvas.height);
            this.ctx.lineTo(points[0].x, points[0].y);
            for (let j = 1; j < points.length; j++) {
                const cp1x = points[j-1].x + (points[j].x - points[j-1].x) / 3;
                const cp1y = points[j-1].y + (points[j].y - points[j-1].y) / 3;
                const cp2x = points[j-1].x + 2 * (points[j].x - points[j-1].x) / 3;
                const cp2y = points[j-1].y + 2 * (points[j].y - points[j-1].y) / 3;
                this.ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, points[j].x, points[j].y);
            }
            this.ctx.lineTo(points[points.length-1].x, this.canvas.height);
            
            const mountainGradient = this.ctx.createLinearGradient(x, 0, x + mountainWidth, 0);
            mountainGradient.addColorStop(0, colors[1]);
            mountainGradient.addColorStop(1, colors[0]);
            this.ctx.fillStyle = mountainGradient;
            this.ctx.fill();
            
            if (chaos > 0.3) {
                const lineCount = Math.floor(10 * chaos);
                this.ctx.lineWidth = lineThickness;
                this.ctx.strokeStyle = `${colors[0]}80`;
                for (let j = 0; j < lineCount; j++) {
                    const startX = x + Math.random() * mountainWidth;
                    const startY = this.canvas.height - height * 0.8;
                    this.ctx.beginPath();
                    this.ctx.moveTo(startX, startY);
                    this.ctx.lineTo(startX + (Math.random() - 0.5) * 50 * chaos,
                                  startY + Math.random() * height * 0.5);
                    this.ctx.stroke();
                }
            }
        }
        
        const cactiCount = Math.floor(5 * vegetationDensity);
        for (let i = 0; i < cactiCount; i++) {
            const x = Math.random() * this.canvas.width;
            const y = this.canvas.height - Math.random() * this.canvas.height * 0.2;
            const type = Math.random() > 0.5 ? 'saguaro' : 'barrel';
            this.drawCactus(x, y, type, colors, intensity, chaos);
        }
        
        this.ctx.lineWidth = lineThickness;
        this.drawBuildings(colors, intensity, chaos);
        
        if (chaos > 0.4) {
            const inkCount = Math.floor(20 * chaos * intensity);
            for (let i = 0; i < inkCount; i++) {
                const x = Math.random() * this.canvas.width;
                const y = Math.random() * this.canvas.height;
                const size = (Math.random() * 5 + 2) * lineThickness;
                
                this.ctx.beginPath();
                this.ctx.arc(x, y, size, 0, Math.PI * 2);
                this.ctx.fillStyle = `${colors[0]}40`;
                this.ctx.fill();
                
                if (Math.random() > 0.5) {
                    const angle = Math.random() * Math.PI * 2;
                    const length = 20 + Math.random() * 30 * chaos;
                    this.ctx.beginPath();
                    this.ctx.moveTo(x, y);
                    this.ctx.lineTo(x + Math.cos(angle) * length,
                                  y + Math.sin(angle) * length);
                    this.ctx.strokeStyle = `${colors[0]}60`;
                    this.ctx.lineWidth = lineThickness * 0.5;
                    this.ctx.stroke();
                }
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