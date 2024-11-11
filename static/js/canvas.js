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
        const { intensity, chaos, colorTone } = params;
        
        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Set desert colors based on colorTone
        const colors = {
            desert: ['#DEB887', '#CD5C5C', '#F5DEB3'],
            sunset: ['#FF7F50', '#FF6347', '#FFE4B5'],
            night: ['#4A4A4A', '#696969', '#A9A9A9']
        };
        
        const selectedColors = colors[colorTone] || colors.desert;
        
        // Create abstract desert landscape
        this.drawDesertLandscape(selectedColors, parseFloat(intensity), parseFloat(chaos));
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

    drawCactus(x, y, type, colors, intensity, chaos) {
        const height = 40 + (Math.random() * 40 * intensity);
        
        if (type === 'saguaro') {
            // Main trunk
            this.ctx.beginPath();
            this.ctx.rect(x - 5, y - height, 10, height);
            this.ctx.fillStyle = colors[1];
            this.ctx.fill();

            // Arms
            if (Math.random() > 0.5) {
                const armHeight = height * 0.6;
                const armY = y - height * 0.7;
                
                // Left arm
                this.ctx.beginPath();
                this.ctx.rect(x - 15, armY, 10, armHeight);
                this.ctx.fill();

                // Right arm
                this.ctx.beginPath();
                this.ctx.rect(x + 5, armY + 10, 10, armHeight - 10);
                this.ctx.fill();
            }
        } else { // barrel cactus
            this.ctx.beginPath();
            this.ctx.ellipse(x, y - height/2, 15, height/2, 0, 0, Math.PI * 2);
            this.ctx.fillStyle = colors[1];
            this.ctx.fill();
        }

        // Add Steadman-style details
        if (chaos > 0.3) {
            const detailCount = 5 + Math.floor(chaos * 10);
            for (let i = 0; i < detailCount; i++) {
                const detailX = x + (Math.random() - 0.5) * 20;
                const detailY = y - (Math.random() * height);
                
                this.ctx.beginPath();
                this.ctx.moveTo(detailX, detailY);
                this.ctx.lineTo(detailX + (Math.random() - 0.5) * 10, detailY + (Math.random() - 0.5) * 10);
                this.ctx.strokeStyle = colors[0];
                this.ctx.lineWidth = 1;
                this.ctx.stroke();
            }
        }
    }
    
    drawDesertLandscape(colors, intensity, chaos) {
        const width = this.canvas.width;
        const height = this.canvas.height;
        
        // Background
        this.ctx.fillStyle = colors[2];
        this.ctx.fillRect(0, 0, width, height);

        // Draw sun
        this.drawSun(colors, intensity, chaos);
        
        // Generate random desert shapes (mountains)
        for (let i = 0; i < 5 + chaos * 10; i++) {
            this.ctx.beginPath();
            this.ctx.moveTo(Math.random() * width, height);
            
            // Create jagged mountain-like shapes
            let points = [];
            for (let j = 0; j < 5; j++) {
                points.push({
                    x: (width * j) / 4 + (Math.random() - 0.5) * 100 * chaos,
                    y: height - (Math.random() * height * 0.6 * intensity)
                });
            }
            
            this.ctx.lineTo(points[0].x, points[0].y);
            for (let j = 1; j < points.length; j++) {
                this.ctx.lineTo(points[j].x, points[j].y);
            }
            
            this.ctx.lineTo(width, height);
            this.ctx.closePath();
            
            // Fill with random desert color
            this.ctx.fillStyle = colors[Math.floor(Math.random() * 2)];
            this.ctx.fill();
            
            // Add Steadman-style ink effects
            if (chaos > 0.5) {
                this.addInkSplatters(points, colors[0]);
            }
        }

        // Add buildings in middle distance
        this.drawBuildings(colors, intensity, chaos);

        // Add cacti in foreground
        const cactiCount = 5 + Math.floor(chaos * 10);
        for (let i = 0; i < cactiCount; i++) {
            const x = Math.random() * width;
            const y = height - 10;
            const type = Math.random() > 0.5 ? 'saguaro' : 'barrel';
            this.drawCactus(x, y, type, colors, intensity, chaos);
        }
    }
    
    addInkSplatters(points, color) {
        points.forEach(point => {
            const splatCount = Math.floor(Math.random() * 5) + 3;
            for (let i = 0; i < splatCount; i++) {
                this.ctx.beginPath();
                this.ctx.arc(
                    point.x + (Math.random() - 0.5) * 30,
                    point.y + (Math.random() - 0.5) * 30,
                    Math.random() * 3,
                    0,
                    Math.PI * 2
                );
                this.ctx.fillStyle = color;
                this.ctx.fill();
            }
        });
    }
}
