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
    
    drawDesertLandscape(colors, intensity, chaos) {
        const width = this.canvas.width;
        const height = this.canvas.height;
        
        // Background
        this.ctx.fillStyle = colors[2];
        this.ctx.fillRect(0, 0, width, height);
        
        // Generate random desert shapes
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
