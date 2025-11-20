import { Unit } from './units.js';
import { distance } from '../utils.js';

// ===== Chaos Units =====

export class Dead extends Unit {
    constructor(x, y, team) {
        super(x, y, team);
        this.type = 'dead';
        this.health = 100;
        this.maxHealth = 100;
        this.damage = 10;
        this.attackRange = 30;
        this.attackSpeed = 70;
        this.moveSpeed = 1.5;
    }

    getIcon() { return '🧟'; }

    // Implement update if needed, or rely on generic Unit update + attack logic
    update(enemies, particles) {
         // Basic melee attack logic
         if (enemies.length > 0 && (!this.targetEnemy || this.targetEnemy.health <= 0)) {
            this.targetEnemy = enemies.reduce((nearest, enemy) => {
               const dist = distance(this.x, this.y, enemy.x, enemy.y);
               const nearestDist = nearest ? distance(this.x, this.y, nearest.x, nearest.y) : Infinity;
               return dist < nearestDist ? enemy : nearest;
           }, null);
       }

       if (this.targetEnemy && this.targetEnemy.health > 0) {
           const dist = distance(this.x, this.y, this.targetEnemy.x, this.targetEnemy.y);
           if (dist < this.attackRange) {
               if (this.attackCooldown <= 0) {
                   this.attackCooldown = this.attackSpeed;
                   particles.emitSwordSlash(this.x, this.y - 30, 0);
                   return { target: this.targetEnemy, damage: this.damage };
               }
           } else {
               this.moveTowards(this.targetEnemy.x, this.targetEnemy.y);
           }
       } else if (this.targetX !== null) {
             this.moveTowards(this.targetX, this.targetY);
       }

       if (this.attackCooldown > 0) this.attackCooldown--;
       return null;
    }


    draw(ctx) {
        super.draw(ctx);
        const breathe = Math.sin(this.breathePhase) * 2;

        ctx.save();
        ctx.translate(this.x, this.y);

        // Body (Zombie green-grey)
        ctx.strokeStyle = '#556b2f';
        ctx.fillStyle = '#556b2f';
        ctx.lineWidth = 3;

        // Torso
        ctx.beginPath();
        ctx.moveTo(0, -20);
        ctx.lineTo(0, -45 + breathe);
        ctx.stroke();

        // Head (decayed)
        ctx.beginPath();
        ctx.arc(0, -52 + breathe, 7, 0, Math.PI * 2);
        ctx.fill();

        // Arms (reaching out)
        ctx.beginPath();
        ctx.moveTo(0, -40 + breathe);
        ctx.lineTo(-12, -35 + breathe);
        ctx.moveTo(0, -40 + breathe);
        ctx.lineTo(12, -35 + breathe);
        ctx.stroke();

        // Legs
        ctx.beginPath();
        ctx.moveTo(0, -20);
        ctx.lineTo(-5, 0);
        ctx.moveTo(0, -20);
        ctx.lineTo(5, 0);
        ctx.stroke();

        ctx.restore();
    }
}

export class Crawler extends Unit {
    constructor(x, y, team) {
        super(x, y, team);
        this.type = 'crawler';
        this.health = 50;
        this.maxHealth = 50;
        this.damage = 25;
        this.attackRange = 25;
        this.attackSpeed = 30;
        this.moveSpeed = 3.5;
    }

    getIcon() { return '🕷️'; }

    update(enemies, particles) {
        // Generic melee update logic reused properly
        if (this.attackCooldown > 0) this.attackCooldown--;

        // Find nearest enemy
        if (enemies.length > 0 && (!this.targetEnemy || this.targetEnemy.health <= 0)) {
            this.targetEnemy = enemies.reduce((nearest, enemy) => {
                const dist = distance(this.x, this.y, enemy.x, enemy.y);
                const nearestDist = nearest ? distance(this.x, this.y, nearest.x, nearest.y) : Infinity;
                return dist < nearestDist ? enemy : nearest;
            }, null);
        }

        if (this.targetEnemy && this.targetEnemy.health > 0) {
            const dist = distance(this.x, this.y, this.targetEnemy.x, this.targetEnemy.y);
            if (dist < this.attackRange) {
                if (this.attackCooldown <= 0) {
                    this.attackCooldown = this.attackSpeed;
                    // Fast slash
                    particles.emitSwordSlash(this.x, this.y - 10, 0);
                    return { target: this.targetEnemy, damage: this.damage };
                }
            } else {
                this.moveTowards(this.targetEnemy.x, this.targetEnemy.y);
            }
        } else if (this.targetX !== null) {
            if (!this.moveTowards(this.targetX, this.targetY)) {
                this.targetX = null;
            }
        }
        return null;
    }

    draw(ctx) {
        super.draw(ctx);

        ctx.save();
        ctx.translate(this.x, this.y);

        // Crawler (low to ground, spider-like)
        ctx.strokeStyle = '#2d2d2d';
        ctx.fillStyle = '#2d2d2d';
        ctx.lineWidth = 2;

        // Body (oval)
        ctx.beginPath();
        ctx.ellipse(0, -10, 8, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Legs (4 on each side)
        const legOffset = Math.sin(this.animationFrame * 0.2) * 3;
        for (let i = -1; i <= 1; i += 2) {
            ctx.beginPath();
            ctx.moveTo(0, -10);
            ctx.lineTo(i * 10, -5 + legOffset);
            ctx.moveTo(0, -10);
            ctx.lineTo(i * 8, -12 - legOffset);
            ctx.stroke();
        }

        ctx.restore();
    }
}

export class Bomber extends Unit {
    constructor(x, y, team) {
        super(x, y, team);
        this.type = 'bomber';
        this.health = 80;
        this.maxHealth = 80;
        this.damage = 60;
        this.attackRange = 20;
        this.attackSpeed = 1;
        this.moveSpeed = 2.5;
        this.explosionRadius = 100;
        this.hasExploded = false;
    }

    getIcon() { return '💣'; }

    update(enemies, particles) {
        if (this.hasExploded) return null;

        if (this.attackCooldown > 0) this.attackCooldown--;

        // Find closest enemy
        if (!this.targetEnemy || this.targetEnemy.health <= 0) {
            let closest = null;
            let minDist = 500;
            for (let enemy of enemies) {
                const d = distance(this.x, this.y, enemy.x, enemy.y);
                if (d < minDist) {
                    minDist = d;
                    closest = enemy;
                }
            }
            this.targetEnemy = closest;
        }

        if (this.targetEnemy) {
            const dist = distance(this.x, this.y, this.targetEnemy.x, this.targetEnemy.y);
            if (dist < this.attackRange) {
                // EXPLODE!
                this.hasExploded = true;
                particles.emitExplosion(this.x, this.y);

                // Damage all enemies in radius
                const damages = [];
                for (let enemy of enemies) {
                    const d = distance(this.x, this.y, enemy.x, enemy.y);
                    if (d < this.explosionRadius) {
                        damages.push({ target: enemy, damage: this.damage });
                    }
                }

                // Kill self
                this.health = 0;

                return { aoe: damages };
            } else {
                this.moveTowards(this.targetEnemy.x, this.targetEnemy.y);
            }
        } else if (this.targetX !== null) {
            if (!this.moveTowards(this.targetX, this.targetY)) {
                this.targetX = null;
            }
        }
        return null;
    }

    draw(ctx) {
        super.draw(ctx);

        ctx.save();
        ctx.translate(this.x, this.y - 20);

        // Body (round with fuse)
        ctx.fillStyle = '#1a1a1a';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;

        // Bomb body
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Fuse (sparking)
        ctx.strokeStyle = '#8b4513';
        ctx.beginPath();
        ctx.moveTo(0, -12);
        ctx.lineTo(3, -20);
        ctx.stroke();

        // Spark
        if (Math.random() < 0.3) {
            ctx.fillStyle = '#ff6600';
            ctx.beginPath();
            ctx.arc(3, -20, 2, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }
}
