import { Entity } from './base.js';
import { distance } from '../utils.js';

export class Statue extends Entity {
    constructor(x, y, team) {
        super(x, y, team);
        this.type = 'statue';
        this.health = 500;
        this.maxHealth = 500;
        this.radius = 40;
        this.garrisonedUnits = [];
        this.archeryCooldown = 0;
        this.archerySpeed = 80; // Shoot every ~1.3 seconds
        this.archeryRange = 300;
        this.archeryDamage = 15;
    }

    getIcon() { return '🗽'; }

    garrisonUnit(unit) {
        this.garrisonedUnits.push(unit);
    }

    ungarrisonAll() {
        const units = [...this.garrisonedUnits];
        this.garrisonedUnits = [];
        return units;
    }

    update(enemies, particles) {
        // Statue archery - shoots if units are garrisoned
        if (this.garrisonedUnits.length > 0) {
            this.archeryCooldown--;
            if (this.archeryCooldown <= 0) {
                // Find nearest enemy
                let target = null;
                let minDist = this.archeryRange;
                for (let enemy of enemies) {
                    const d = distance(this.x, this.y, enemy.x, enemy.y);
                    if (d < minDist) {
                        minDist = d;
                        target = enemy;
                    }
                }

                if (target) {
                    this.archeryCooldown = this.archerySpeed;
                    particles.emitArrowTrail(this.x, this.y - 80);
                    return { target, damage: this.archeryDamage * Math.min(this.garrisonedUnits.length, 3) };
                }
            }
        }
        return null;
    }

    draw(ctx) {
        this.drawShadow(ctx);
        this.drawSelection(ctx);

        // Classic Stone Statue Look
        ctx.save();

        if (this.team === 'player' || this.team === 'order') {
            // Order Statue (Light Stone)
            ctx.fillStyle = '#d3d3d3'; // Light grey
            ctx.strokeStyle = '#a9a9a9'; // Darker grey outline
            ctx.lineWidth = 2;

            // Base
            ctx.fillRect(this.x - 30, this.y - 20, 60, 20);
            ctx.strokeRect(this.x - 30, this.y - 20, 60, 20);

            // Pillar
            ctx.fillRect(this.x - 20, this.y - 100, 40, 80);
            ctx.strokeRect(this.x - 20, this.y - 100, 40, 80);

            // Head/Orb
            ctx.beginPath();
            ctx.arc(this.x, this.y - 110, 15, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Wings/Decoration
            ctx.beginPath();
            ctx.moveTo(this.x - 20, this.y - 80);
            ctx.lineTo(this.x - 40, this.y - 100);
            ctx.lineTo(this.x - 20, this.y - 60);
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(this.x + 20, this.y - 80);
            ctx.lineTo(this.x + 40, this.y - 100);
            ctx.lineTo(this.x + 20, this.y - 60);
            ctx.fill();
            ctx.stroke();

        } else {
            // Chaos Statue (Dark Stone/Spikes)
            ctx.fillStyle = '#4a4a4a'; // Dark grey
            ctx.strokeStyle = '#2a2a2a'; // Almost black
            ctx.lineWidth = 2;

            // Base
            ctx.beginPath();
            ctx.moveTo(this.x - 30, this.y);
            ctx.lineTo(this.x + 30, this.y);
            ctx.lineTo(this.x + 20, this.y - 20);
            ctx.lineTo(this.x - 20, this.y - 20);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Spiky Pillar
            ctx.beginPath();
            ctx.moveTo(this.x - 20, this.y - 20);
            ctx.lineTo(this.x + 20, this.y - 20);
            ctx.lineTo(this.x + 10, this.y - 120); // Pointy top
            ctx.lineTo(this.x - 10, this.y - 120);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Spikes
            ctx.fillStyle = '#2a2a2a';
            ctx.beginPath();
            ctx.moveTo(this.x - 15, this.y - 60);
            ctx.lineTo(this.x - 35, this.y - 80);
            ctx.lineTo(this.x - 15, this.y - 70);
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(this.x + 15, this.y - 60);
            ctx.lineTo(this.x + 35, this.y - 80);
            ctx.lineTo(this.x + 15, this.y - 70);
            ctx.fill();
        }

        ctx.restore();
    }
}

export class GoldMine extends Entity {
    constructor(x, y) {
        super(x, y, 'neutral');
        this.type = 'goldmine';
        this.gold = 1000;
        this.radius = 30;
    }

    draw(ctx) {
        // Draw as a pile of gold nuggets
        ctx.save();

        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.beginPath();
        ctx.ellipse(this.x, this.y, 40, 15, 0, 0, Math.PI * 2);
        ctx.fill();

        // Gold nuggets
        ctx.fillStyle = '#ffd700';
        ctx.strokeStyle = '#b8860b';
        ctx.lineWidth = 1;

        // Draw a few random looking rocks
        const rocks = [
            { x: 0, y: -10, r: 15 },
            { x: -15, y: 0, r: 12 },
            { x: 15, y: 0, r: 12 },
            { x: -8, y: -15, r: 10 },
            { x: 8, y: -15, r: 10 },
            { x: 0, y: -25, r: 8 }
        ];

        for (let rock of rocks) {
            ctx.beginPath();
            ctx.arc(this.x + rock.x, this.y + rock.y, rock.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        }

        // Sparkles
        if (Math.random() < 0.05) {
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(this.x + (Math.random() - 0.5) * 30, this.y - 10 + (Math.random() - 0.5) * 20, 2, 0, Math.PI * 2);
            ctx.fill();
        }

        // Amount text
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px Inter';
        ctx.textAlign = 'center';
        ctx.strokeStyle = 'black';
        ctx.lineWidth = 3;
        ctx.strokeText(`${Math.floor(this.gold)}`, this.x, this.y - 40);
        ctx.fillText(`${Math.floor(this.gold)}`, this.x, this.y - 40);

        ctx.restore();
    }
}
