export class Particle {
    x: number;
    y: number;
    size: number;
    life: number;
    maxLife: number;
    color: string;
    vx: number;
    vy: number;

    constructor(x: number, y: number, color: string) {
        this.x = x;
        this.y = y;
        this.size = Math.random() * 5 + 2;
        this.maxLife = Math.random() * 0.5 + 0.2; // Seconds
        this.life = this.maxLife;
        this.color = color;
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 100 + 50;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
    }

    update(deltaTime: number) {
        this.x += this.vx * deltaTime;
        this.y += this.vy * deltaTime;
        this.life -= deltaTime;
    }

    render(ctx: CanvasRenderingContext2D) {
        ctx.globalAlpha = this.life / this.maxLife;
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.size, this.size);
        ctx.globalAlpha = 1.0;
    }
}

export class ParticleSystem {
    private particles: Particle[] = [];

    update(deltaTime: number) {
        this.particles.forEach(p => p.update(deltaTime));
        this.particles = this.particles.filter(p => p.life > 0);
    }

    render(ctx: CanvasRenderingContext2D) {
        this.particles.forEach(p => p.render(ctx));
    }

    spawnExplosion(x: number, y: number, color: string = '#f03e3e', count: number = 10) {
        for (let i = 0; i < count; i++) {
            this.particles.push(new Particle(x, y, color));
        }
    }
}
