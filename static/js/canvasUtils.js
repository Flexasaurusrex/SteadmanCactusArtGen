class CanvasUtils {
    static updateStyleParameters(canvas, params) {
        const ctx = canvas.getContext('2d');
        
        // Apply line thickness
        ctx.lineWidth = params.lineThickness || 1;
        
        // Apply vegetation density
        const vegetationScale = params.vegetationDensity || 1;
        ctx.scale(vegetationScale, vegetationScale);
        
        // Apply mountain complexity
        const mountainDetail = Math.max(3, Math.min(12, params.mountainComplexity || 5));
        
        // Apply texture grain
        const textureGrain = params.textureGrain || 1;
        
        return {
            ctx,
            mountainDetail,
            textureGrain,
            scale: vegetationScale
        };
    }
    
    static applyColorIntensity(color, intensity) {
        const rgb = this.hexToRgb(color);
        const adjustedRgb = {
            r: Math.min(255, Math.round(rgb.r * intensity)),
            g: Math.min(255, Math.round(rgb.g * intensity)),
            b: Math.min(255, Math.round(rgb.b * intensity))
        };
        return this.rgbToHex(adjustedRgb);
    }
    
    static hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16)
        } : null;
    }
    
    static rgbToHex({ r, g, b }) {
        return `#${[r, g, b].map(x => x.toString(16).padStart(2, '0')).join('')}`;
    }
}
