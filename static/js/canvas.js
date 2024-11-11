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
        
        // Set desert colors based on colorTone with added variations
        const colors = {
            desert: ['#DEB887', '#CD5C5C', '#F5DEB3', '#2F4F4F', '#228B22'],
            sunset: ['#FF7F50', '#FF6347', '#FFE4B5', '#355E3B'],
            night: ['#4A4A4A', '#696969', '#A9A9A9', '#004225'],
            morning: ['#FFB6C1', '#FFA07A', '#FFF0F5', '#228B22'],
            storm: ['#4A4A4A', '#708090', '#D3D3D3', '#2F4F4F']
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
        const cloudCount = Math.floor(3 + chaos * 4);
        const baseColor = colors[2]; // Use the lightest color for clouds
        const shadowColor = colors[0]; // Use darker color for shadows
        
        for (let i = 0; i < cloudCount; i++) {
            const centerX = (this.canvas.width * (i + 1)) / (cloudCount + 1) + (Math.random() - 0.5) * 100 * chaos;
            const centerY = this.canvas.height * (0.15 + Math.random() * 0.15);
            const cloudSize = (40 + Math.random() * 60) * intensity;
            
            // Draw main cloud mass with multiple overlapping circles
            const segments = 5 + Math.floor(chaos * 5);
            for (let j = 0; j < segments; j++) {
                const offsetX = (Math.random() - 0.5) * cloudSize * 0.5;
                const offsetY = (Math.random() - 0.5) * cloudSize * 0.3;
                const radius = cloudSize * (0.5 + Math.random() * 0.5);
                
                // Draw main cloud segment
                this.ctx.beginPath();
                this.ctx.arc(centerX + offsetX, centerY + offsetY, radius, 0, Math.PI * 2);
                this.ctx.fillStyle = baseColor;
                this.ctx.fill();
                
                // Add dark undertones for storm suggestion
                this.ctx.beginPath();
                this.ctx.arc(centerX + offsetX, centerY + offsetY + radius * 0.2, radius * 0.8, 0, Math.PI * 2);
                this.ctx.fillStyle = `${shadowColor}40`; // 40 is hex for 25% opacity
                this.ctx.fill();
            }
            
            // Add Steadman-style ink splatters around edges
            const splatCount = 20 + Math.floor(chaos * 30);
            for (let k = 0; k < splatCount; k++) {
                const angle = Math.random() * Math.PI * 2;
                const distance = cloudSize * (0.8 + Math.random() * 0.4);
                const x = centerX + Math.cos(angle) * distance;
                const y = centerY + Math.sin(angle) * distance;
                
                // Ink splatter
                this.ctx.beginPath();
                this.ctx.arc(x, y, Math.random() * 3 * chaos, 0, Math.PI * 2);
                this.ctx.fillStyle = `${shadowColor}80`; // 80 is hex for 50% opacity
                this.ctx.fill();
                
                // Add wispy elements
                if (Math.random() > 0.7) {
                    const wisplength = cloudSize * 0.3 * Math.random();
                    this.ctx.beginPath();
                    this.ctx.moveTo(x, y);
                    this.ctx.lineTo(
                        x + Math.cos(angle) * wisplength,
                        y + Math.sin(angle) * wisplength
                    );
                    this.ctx.strokeStyle = `${baseColor}40`;
                    this.ctx.lineWidth = 1;
                    this.ctx.stroke();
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
}