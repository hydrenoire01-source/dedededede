import { CONFIG } from './constants.js';

export class Particle {
    constructor(x, y, vx, vy, life, color, size, gravity = 0) {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.life = life;
        this.maxLife = life;
        this.color = color;
        this.size = size;
        this.gravity = gravity;
        this.alpha = 1;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += this.gravity;
        this.life--;
        this.alpha = this.life / this.maxLife;
        return this.life > 0;
    }

    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

export class ParticleSystem {
    constructor() {
        this.particles = [];
    }

    emit(x, y, count, config) {
        if (!CONFIG.PARTICLES_ENABLED) return;

        for (let i = 0; i < count; i++) {
            const angle = (Math.random() * Math.PI * 2);
            const speed = config.speed || (Math.random() * 2 + 1);
            const vx = Math.cos(angle) * speed;
            const vy = Math.sin(angle) * speed;
            const life = config.life || (Math.random() * 20 + 20);
            const color = config.color || '#fff';
            const size = config.size || (Math.random() * 3 + 1);
            const gravity = config.gravity || 0;

            this.particles.push(new Particle(x, y, vx, vy, life, color, size, gravity));
        }
    }

    emitDust(x, y) {
        this.emit(x, y, 2, {
            speed: 0.5,
            life: 20,
            color: 'rgba(139, 115, 85, 0.4)',
            size: 2,
            gravity: 0
        });
    }

    emitBlood(x, y) {
        this.emit(x, y, 8, {
            speed: 3,
            life: 20,
            color: '#ff4444',
            size: 2,
            gravity: 0.2
        });
    }

    emitGoldSparkle(x, y) {
        this.emit(x, y, 5, {
            speed: 1,
            life: 30,
            color: '#ffd700',
            size: 3,
            gravity: -0.05
        });
    }

    emitSwordSlash(x, y, direction) {
        for (let i = 0; i < 8; i++) {
            const angle = direction + (Math.random() - 0.5) * 0.5;
            const speed = Math.random() * 4 + 3;
            const vx = Math.cos(angle) * speed;
            const vy = Math.sin(angle) * speed;

            this.particles.push(new Particle(
                x, y, vx, vy, 15,
                `rgba(${200 + Math.random() * 55}, ${200 + Math.random() * 55}, 255, 0.8)`,
                2 + Math.random(), 0
            ));
        }
    }

    emitExplosion(x, y) {
        // Big fiery explosion
        this.emit(x, y, 30, {
            speed: 5,
            life: 25,
            color: '#ff6600',
            size: 4,
            gravity: 0.1
        });
        // Smoke
        this.emit(x, y, 15, {
            speed: 2,
            life: 40,
            color: 'rgba(80, 80, 80, 0.6)',
            size: 6,
            gravity: -0.05
        });
    }

    emitArrowTrail(x, y) {
        this.emit(x, y, 1, {
            speed: 0,
            life: 10,
            color: 'rgba(255, 215, 0, 0.6)',
            size: 2,
            gravity: 0
        });
    }

    update() {
        this.particles = this.particles.filter(p => p.update());
    }

    draw(ctx) {
        for (let particle of this.particles) {
            particle.draw(ctx);
        }
    }
}
