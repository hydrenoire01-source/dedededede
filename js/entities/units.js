import { Entity } from './base.js';
import { distance } from '../utils.js';

export class Unit extends Entity {
    constructor(x, y, team) {
        super(x, y, team);
        this.moveSpeed = 2;
        this.attackRange = 30;
        this.attackSpeed = 30;
        this.attackCooldown = 0;
        this.targetX = null;
        this.targetY = null;
        this.targetEnemy = null;
        this.walkCycle = 0;
        this.abilities = []; // List of abilities
    }

    moveTowards(targetX, targetY) {
        const dx = targetX - this.x;
        const dy = targetY - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > 5) {
            this.x += (dx / dist) * this.moveSpeed;
            this.y += (dy / dist) * this.moveSpeed;
            return true;
        }
        return false;
    }
}

// ===== Order Units =====

export class Miner extends Unit {
    constructor(x, y, team) {
        super(x, y, team);
        this.type = 'miner';
        this.moveSpeed = 1.5;
        this.targetMine = null;
        this.carryingGold = false;
        this.gatherRate = 0.5;
        this.targetX = x;
        this.targetY = y;
        this.isPraying = false;
        this.manaRate = 0.2;
        this.abilities = ['pray', 'wall'];
    }

    getIcon() { return '⛏️'; }

    update(goldMines, statue, particles) {
        // Praying logic
        if (this.isPraying && statue) {
            if (distance(this.x, this.y, statue.x, statue.y) > 50) {
                this.moveTowards(statue.x, statue.y);
                return { mana: 0 };
            } else {
                 // Pray animation?
                 return { mana: this.manaRate };
            }
        }

        // Find nearest gold mine if not assigned
        if (!this.targetMine && goldMines.length > 0 && !this.carryingGold) {
             // Basic auto-mine logic handled by controller usually, but keep simple default here
        }

        // Store previous position for movement detection
        const prevX = this.x;
        const prevY = this.y;

        // Apply Tech
        // Ideally check this once or rely on base speed, but for now check here
        // Assuming we can access game via some global or passed parameter.
        // But update() signature is update(goldMines, statue, particles). No game ref.
        // We might need to pass tech flags in update or store reference to game in unit.
        // For simplicity, let's assume the caller of update() passes tech or we hack it.
        // Actually, units don't have ref to game. We should probably pass a 'context' object.

        // Let's rely on the fact that we can modify properties when tech is researched in UpgradeManager.applyUpgrade
        // BUT existing units need updating. UpgradeManager.applyUpgrade can iterate units.

        // Mining behavior
        if (this.targetMine && !this.carryingGold) {
            const dist = distance(this.x, this.y, this.targetMine.x, this.targetMine.y);
            if (dist < 40) {
                this.carryingGold = true;
                // particles.emitGoldSparkle(this.x, this.y);
            } else {
                this.moveTowards(this.targetMine.x, this.targetMine.y);
            }
        } else if (this.carryingGold && statue) {
            const dist = distance(this.x, this.y, statue.x, statue.y);
            if (dist < 50) {
                this.carryingGold = false;
                particles.emitGoldSparkle(this.x, this.y - 20);
                return { gold: 10 }; // Return amount
            } else {
                this.moveTowards(statue.x, statue.y);
            }
        } else if (this.targetX !== null) {
            if (!this.moveTowards(this.targetX, this.targetY)) {
                // Reached target
            }
        }

        // Animation
        if (Math.abs(this.x - prevX) > 0.1 || Math.abs(this.y - prevY) > 0.1) {
            this.walkCycle++;
            if (this.walkCycle % 15 === 0) {
                particles.emitDust(this.x, this.y);
            }
        }

        return null;
    }

    draw(ctx) {
        super.draw(ctx);

        const breathe = Math.sin(this.breathePhase) * 0.5;
        const walkOffset = Math.sin(this.walkCycle * 0.2) * 5;

        ctx.save();
        ctx.strokeStyle = 'black';
        ctx.fillStyle = 'black';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Legs
        ctx.beginPath();
        ctx.moveTo(this.x, this.y - 20);
        ctx.lineTo(this.x - 8 + walkOffset, this.y);
        ctx.moveTo(this.x, this.y - 20);
        ctx.lineTo(this.x + 8 - walkOffset, this.y);
        ctx.stroke();

        // Body
        ctx.beginPath();
        ctx.moveTo(this.x, this.y - 20);
        ctx.lineTo(this.x, this.y - 45 + breathe);
        ctx.stroke();

        // Head
        ctx.beginPath();
        ctx.arc(this.x, this.y - 52 + breathe, 7, 0, Math.PI * 2);
        ctx.fill();

        // Arms (Holding Pickaxe or Praying)
        if (this.isPraying) {
             // Praying arms up
            ctx.beginPath();
            ctx.moveTo(this.x, this.y - 40 + breathe);
            ctx.lineTo(this.x - 10, this.y - 60 + breathe);
            ctx.moveTo(this.x, this.y - 40 + breathe);
            ctx.lineTo(this.x + 10, this.y - 60 + breathe);
            ctx.stroke();
        } else {
            ctx.beginPath();
            ctx.moveTo(this.x, this.y - 40 + breathe);
            ctx.lineTo(this.x + 10, this.y - 30 + breathe);
            ctx.stroke();

            // Pickaxe
            ctx.save();
            ctx.translate(this.x + 10, this.y - 30 + breathe);
            ctx.rotate(Math.sin(this.walkCycle * 0.1) * 0.5); // Mining animation

            // Handle
            ctx.strokeStyle = '#5c4033'; // Wood
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(10, -10);
            ctx.stroke();

            // Head
            ctx.strokeStyle = '#888'; // Metal
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(5, -15);
            ctx.lineTo(15, -5);
            ctx.stroke();
            ctx.restore();
        }

        // Bag of gold
        if (this.carryingGold) {
            ctx.fillStyle = '#ffd700';
            ctx.beginPath();
            ctx.arc(this.x - 8, this.y - 35 + breathe, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.lineWidth = 1;
            ctx.stroke();
        }

        ctx.restore();
    }
}

export class Swordsman extends Unit {
    constructor(x, y, team) {
        super(x, y, team);
        this.type = 'swordsman';
        this.moveSpeed = 2;
        this.damage = 10;
        this.attackRange = 30;
        this.attackCooldown = 0;
        this.attackSpeed = 30;
        this.abilities = ['rage'];
        this.isRaged = false;
    }

    getIcon() { return '⚔️'; }

    update(enemies, particles) {
        // Raged logic
        if (this.isRaged) {
            this.attackSpeed = 15; // Faster attack
            this.moveSpeed = 3;
            // Drain health or timer? stick empires rage is temporary or toggle? usually temporary.
            // Let's say it's a temporary boost handled by game loop or timer
        } else {
            this.attackSpeed = 30;
            this.moveSpeed = 2;
        }

        // Find nearest enemy
        if (enemies.length > 0 && (!this.targetEnemy || this.targetEnemy.health <= 0)) {
             // Simple auto-acquire if idle
             this.targetEnemy = enemies.reduce((nearest, enemy) => {
                const dist = distance(this.x, this.y, enemy.x, enemy.y);
                const nearestDist = nearest ? distance(this.x, this.y, nearest.x, nearest.y) : Infinity;
                return dist < nearestDist ? enemy : nearest;
            }, null);
        }

        const prevX = this.x;
        const prevY = this.y;

        // Attack or move towards enemy
        if (this.targetEnemy && this.targetEnemy.health > 0) {
            const dist = distance(this.x, this.y, this.targetEnemy.x, this.targetEnemy.y);
            if (dist < this.attackRange) {
                if (this.attackCooldown <= 0) {
                    this.attackCooldown = this.attackSpeed;
                    const angle = Math.atan2(this.targetEnemy.y - this.y, this.targetEnemy.x - this.x);
                    particles.emitSwordSlash(this.x + 10, this.y - 30, angle);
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

        // Animation
        if (Math.abs(this.x - prevX) > 0.1 || Math.abs(this.y - prevY) > 0.1) {
            this.walkCycle++;
            if (this.walkCycle % 15 === 0) {
                particles.emitDust(this.x, this.y);
            }
        }

        if (this.attackCooldown > 0) this.attackCooldown--;
        return null;
    }

    draw(ctx) {
        super.draw(ctx);

        const breathe = Math.sin(this.breathePhase) * 0.5;
        const walkOffset = Math.sin(this.walkCycle * 0.2) * 5;
        const attacking = this.attackCooldown > this.attackSpeed - 10;

        ctx.save();
        ctx.strokeStyle = 'black';
        ctx.fillStyle = 'black';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Legs
        ctx.beginPath();
        ctx.moveTo(this.x, this.y - 20);
        ctx.lineTo(this.x - 8 + walkOffset, this.y);
        ctx.moveTo(this.x, this.y - 20);
        ctx.lineTo(this.x + 8 - walkOffset, this.y);
        ctx.stroke();

        // Body
        ctx.beginPath();
        ctx.moveTo(this.x, this.y - 20);
        ctx.lineTo(this.x, this.y - 45 + breathe);
        ctx.stroke();

        // Head
        ctx.beginPath();
        ctx.arc(this.x, this.y - 52 + breathe, 7, 0, Math.PI * 2);
        ctx.fill();

        if (this.isRaged) {
            // Red eyes
            ctx.fillStyle = 'red';
            ctx.beginPath();
            ctx.arc(this.x + 2, this.y - 53 + breathe, 1, 0, Math.PI * 2);
            ctx.arc(this.x - 2, this.y - 53 + breathe, 1, 0, Math.PI * 2);
            ctx.fill();
        }

        // Sword Arm
        const armAngle = attacking ? Math.PI / 4 : 0;
        ctx.save();
        ctx.translate(this.x, this.y - 40 + breathe);
        ctx.rotate(armAngle);

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(15, 5);
        ctx.stroke();

        // Sword
        ctx.translate(15, 5);
        ctx.rotate(-Math.PI / 4);

        // Hilt
        ctx.strokeStyle = '#5c4033';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -5);
        ctx.stroke();

        // Guard
        ctx.strokeStyle = '#888';
        ctx.beginPath();
        ctx.moveTo(-5, -5);
        ctx.lineTo(5, -5);
        ctx.stroke();

        // Blade
        ctx.strokeStyle = '#ccc';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, -5);
        ctx.lineTo(0, -30);
        ctx.stroke();

        ctx.restore();
        ctx.restore();
    }
}

export class Archer extends Unit {
    constructor(x, y, team) {
        super(x, y, team);
        this.type = 'archer';
        this.moveSpeed = 1.8;
        this.damage = 8;
        this.attackRange = 250;
        this.attackCooldown = 0;
        this.attackSpeed = 40;
    }

    getIcon() { return '🏹'; }

    update(enemies, particles) {
        if (enemies.length > 0 && (!this.targetEnemy || this.targetEnemy.health <= 0)) {
            // Find nearest enemy
            this.targetEnemy = enemies.reduce((nearest, enemy) => {
                const dist = distance(this.x, this.y, enemy.x, enemy.y);
                if (dist > this.attackRange + 100) return nearest; // Too far
                const nearestDist = nearest ? distance(this.x, this.y, nearest.x, nearest.y) : Infinity;
                return dist < nearestDist ? enemy : nearest;
            }, null);
        }

        const prevX = this.x;
        const prevY = this.y;

        if (this.targetEnemy && this.targetEnemy.health > 0) {
            const dist = distance(this.x, this.y, this.targetEnemy.x, this.targetEnemy.y);
            if (dist < this.attackRange && dist > 80) {
                if (this.attackCooldown <= 0) {
                    this.attackCooldown = this.attackSpeed;
                    const steps = 10;
                    for (let i = 0; i < steps; i++) {
                        const t = i / steps;
                        const arrowX = this.x + (this.targetEnemy.x - this.x) * t;
                        const arrowY = (this.y - 30) + (this.targetEnemy.y - 30 - (this.y - 30)) * t - Math.sin(t * Math.PI) * 20; // Arc
                        particles.emitArrowTrail(arrowX, arrowY);
                    }
                    return { target: this.targetEnemy, damage: this.damage };
                }
            } else if (dist < 80) {
                // Kiting (Move Away)
                this.moveAway(this.targetEnemy.x, this.targetEnemy.y);
            } else {
                this.moveTowards(this.targetEnemy.x, this.targetEnemy.y);
            }
        } else if (this.targetX !== null) {
            if (!this.moveTowards(this.targetX, this.targetY)) {
                this.targetX = null;
            }
        }

         // Animation
         if (Math.abs(this.x - prevX) > 0.1 || Math.abs(this.y - prevY) > 0.1) {
            this.walkCycle++;
            if (this.walkCycle % 15 === 0) {
                particles.emitDust(this.x, this.y);
            }
        }

        if (this.attackCooldown > 0) this.attackCooldown--;
        return null;
    }

    moveAway(targetX, targetY) {
        const dx = this.x - targetX;
        const dy = this.y - targetY;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > 0) {
            this.x += (dx / dist) * this.moveSpeed;
            this.y += (dy / dist) * this.moveSpeed;
        }
    }

    draw(ctx) {
        super.draw(ctx);
        // Draw Archer Logic (Same as before)
        const breathe = Math.sin(this.breathePhase) * 0.5;
        const walkOffset = Math.sin(this.walkCycle * 0.2) * 5;

        ctx.save();
        ctx.strokeStyle = 'black';
        ctx.fillStyle = 'black';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Legs
        ctx.beginPath();
        ctx.moveTo(this.x, this.y - 20);
        ctx.lineTo(this.x - 8 + walkOffset, this.y);
        ctx.moveTo(this.x, this.y - 20);
        ctx.lineTo(this.x + 8 - walkOffset, this.y);
        ctx.stroke();

        // Body
        ctx.beginPath();
        ctx.moveTo(this.x, this.y - 20);
        ctx.lineTo(this.x, this.y - 45 + breathe);
        ctx.stroke();

        // Head
        ctx.beginPath();
        ctx.arc(this.x, this.y - 52 + breathe, 7, 0, Math.PI * 2);
        ctx.fill();

        // Bow Arm
        ctx.beginPath();
        ctx.moveTo(this.x, this.y - 40 + breathe);
        ctx.lineTo(this.x + 15, this.y - 40 + breathe);
        ctx.stroke();

        // Bow
        ctx.strokeStyle = '#5c4033';
        ctx.beginPath();
        ctx.arc(this.x + 15, this.y - 40 + breathe, 15, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();

        // String
        ctx.strokeStyle = '#ccc';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(this.x + 15, this.y - 55 + breathe);
        ctx.lineTo(this.x + 15, this.y - 25 + breathe);
        ctx.stroke();

        ctx.restore();
    }
}

export class Spearton extends Unit {
    constructor(x, y, team) {
        super(x, y, team);
        this.type = 'spearton';
        this.health = 300;
        this.maxHealth = 300;
        this.damage = 20;
        this.attackRange = 50;
        this.attackSpeed = 60;
        this.shieldWall = false;
        this.abilities = ['shield_wall'];
    }

    getIcon() { return '🛡️'; }

    takeDamage(amount) {
        if (this.shieldWall) {
            super.takeDamage(amount * 0.3);
        } else {
            super.takeDamage(amount);
        }
    }

    update(enemies, particles) {
        // Spearton logic (similar to Swordsman but checks shield wall)
        if (this.shieldWall) {
            this.moveSpeed = 0.5; // Slow move in shield wall
        } else {
            this.moveSpeed = 1.5;
        }

        // Attack logic same as swordsman mostly
        return super.update ? super.update(enemies, particles) : null; // Need to implement generic update if using inheritance or copy paste
    }

    draw(ctx) {
        super.draw(ctx);
        ctx.save();
        ctx.translate(this.x, this.y - 25);

        // Helmet
        ctx.fillStyle = '#C0C0C0';
        ctx.beginPath();
        ctx.moveTo(-5, -10);
        ctx.lineTo(5, -10);
        ctx.lineTo(0, -20);
        ctx.fill();

        // Spear
        ctx.strokeStyle = '#8b4513';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(5, 5);
        ctx.lineTo(25, -15);
        ctx.stroke();
        ctx.fillStyle = '#C0C0C0'; // Spear tip
        ctx.beginPath();
        ctx.moveTo(25, -15);
        ctx.lineTo(30, -20);
        ctx.lineTo(28, -12);
        ctx.fill();

        // Shield
        ctx.fillStyle = '#555';
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2;
        if (this.shieldWall) {
            // Shield in front
            ctx.fillRect(5, -5, 10, 30);
            ctx.strokeRect(5, -5, 10, 30);
        } else {
            // Shield at side
            ctx.fillRect(-10, 0, 10, 25);
            ctx.strokeRect(-10, 0, 10, 25);
        }
        ctx.restore();
    }
}

export class Magikill extends Unit {
    constructor(x, y, team) {
        super(x, y, team);
        this.type = 'magikill';
        this.health = 100;
        this.maxHealth = 100;
        this.damage = 40;
        this.attackRange = 200;
        this.attackSpeed = 120;
    }

    getIcon() { return '🧙‍♂️'; }

    draw(ctx) {
        super.draw(ctx);
        ctx.save();
        ctx.translate(this.x, this.y - 30);

        // Robe/Hat
        ctx.fillStyle = this.team === 'player' ? '#4169e1' : '#8b0000';
        ctx.beginPath();
        ctx.moveTo(-10, 10);
        ctx.lineTo(0, -20);
        ctx.lineTo(10, 10);
        ctx.fill();

        // Staff
        ctx.strokeStyle = '#8b4513';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(10, 10);
        ctx.lineTo(15, -20);
        ctx.stroke();

        // Orb
        ctx.fillStyle = '#00ffff';
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#00ffff';
        ctx.beginPath();
        ctx.arc(15, -20, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}

export class Merrick extends Unit {
    constructor(x, y, team) {
        super(x, y, team);
        this.type = 'merrick';
        this.health = 80;
        this.maxHealth = 80;
        this.healAmount = 15;
        this.healRange = 100;
        this.healCooldown = 0;
        this.healSpeed = 90;
        this.abilities = ['heal'];
    }

    getIcon() { return '💊'; }

    update(allies, particles) {
        if (this.healCooldown > 0) this.healCooldown--;

        // Find injured ally
        let target = allies.find(u => u.health < u.maxHealth && distance(this.x, this.y, u.x, u.y) < this.healRange);

        if (target) {
            if (this.healCooldown <= 0) {
                this.healCooldown = this.healSpeed;
                target.health = Math.min(target.health + this.healAmount, target.maxHealth);
                // Heal effect
                particles.emit(target.x, target.y, 5, { color: '#00ff00', speed: 1, size: 2 });
            }
        } else {
             // Follow damaged allies? or just idle
        }

        // Move logic similar to others
         if (this.targetX !== null) {
            if (!this.moveTowards(this.targetX, this.targetY)) {
                this.targetX = null;
            }
        }

        return null;
    }

    draw(ctx) {
        super.draw(ctx);
        ctx.save();
        ctx.translate(this.x, this.y - 30);

        // Merrick visual (White robe)
        ctx.fillStyle = '#fff';
        ctx.strokeStyle = '#ccc';
        ctx.beginPath();
        ctx.moveTo(-10, 10);
        ctx.lineTo(0, -20);
        ctx.lineTo(10, 10);
        ctx.fill();
        ctx.stroke();

        // Red cross
        ctx.fillStyle = 'red';
        ctx.fillRect(-3, -10, 6, 15);
        ctx.fillRect(-7, -6, 14, 7);

        ctx.restore();
    }
}

export class Giant extends Unit {
    constructor(x, y, team) {
        super(x, y, team);
        this.type = 'giant';
        this.health = 800;
        this.maxHealth = 800;
        this.damage = 40;
        this.attackRange = 60;
        this.attackSpeed = 120;
        this.radius = 30;
        this.moveSpeed = 0.8;
    }

    getIcon() { return '👹'; }

    update(enemies, particles) {
        // Giant logic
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
                    // Giant Smash (AoE?)
                    particles.emitExplosion(this.targetEnemy.x, this.targetEnemy.y); // Dust effect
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

        if (this.attackCooldown > 0) this.attackCooldown--;
        return null;
    }

    draw(ctx) {
        super.draw(ctx);

        const breathe = Math.sin(this.breathePhase) * 1;

        ctx.save();
        ctx.translate(this.x, this.y);

        // Huge Body
        ctx.fillStyle = '#8b4513'; // Skin color
        ctx.beginPath();
        ctx.ellipse(0, -40 + breathe, 20, 35, 0, 0, Math.PI * 2);
        ctx.fill();

        // Head
        ctx.beginPath();
        ctx.arc(0, -85 + breathe, 15, 0, Math.PI * 2);
        ctx.fill();

        // Club
        ctx.fillStyle = '#5c4033';
        ctx.beginPath();
        ctx.moveTo(20, -40);
        ctx.lineTo(40, -20);
        ctx.lineTo(50, -70);
        ctx.lineTo(30, -80);
        ctx.fill();

        ctx.restore();
    }
}
