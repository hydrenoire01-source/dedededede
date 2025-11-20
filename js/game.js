import { CONFIG } from './constants.js';
import { ParticleSystem } from './particles.js';
import { distance, showMessage } from './utils.js';
import { Miner, Swordsman, Archer, Spearton, Magikill, Merrick, Giant } from './entities/units.js';
import { Dead, Crawler, Bomber } from './entities/chaos_units.js';
import { Statue, GoldMine } from './entities/buildings.js';
import { UI } from './ui.js';
import { UpgradeManager } from './upgrades.js';

export class Game {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');

        // Minimap setup
        this.minimapContainer = document.getElementById('hud-minimap');
        this.minimapCanvas = document.createElement('canvas');
        this.minimapCanvas.width = 200;
        this.minimapCanvas.height = 100;
        this.minimapCanvas.style.width = '100%';
        this.minimapCanvas.style.height = '100%';
        this.minimapContainer.appendChild(this.minimapCanvas);
        this.minimapCtx = this.minimapCanvas.getContext('2d');

        // Game state
        this.playerGold = 500;
        this.playerMana = 0;
        this.maxMana = 1000;
        this.population = 0;
        this.maxPopulation = 20;

        this.playerUnits = [];
        this.enemyUnits = [];
        this.buildings = [];
        this.goldMines = [];
        this.particles = new ParticleSystem();

        this.lastTime = 0;
        this.spawnTimer = 0;
        this.manaTimer = 0;

        this.tech = {
            minerHustle: false,
            swordwrathRage: false,
            speartonShield: false
        };

        // Camera/View
        this.cameraX = 0;
        this.groundLevel = 0;

        this.ui = new UI(this);
        this.upgrades = new UpgradeManager(this);

        this.resize(); // Call resize first to set dimensions
        this.init();   // Then init to place entities
        this.setupEventListeners();
        this.gameLoop();
    }

    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        this.groundLevel = this.canvas.height - 100; // Ground is 100px from bottom
    }

    init() {
        // Create player statue
        this.playerStatue = new Statue(150, this.groundLevel, 'player');
        this.buildings.push(this.playerStatue);

        // Create enemy statue
        this.enemyStatue = new Statue(this.canvas.width - 150, this.groundLevel, 'enemy');
        this.buildings.push(this.enemyStatue);

        // Create gold mines
        this.goldMines.push(new GoldMine(400, this.groundLevel));
        this.goldMines.push(new GoldMine(this.canvas.width - 400, this.groundLevel));
        this.goldMines.push(new GoldMine(this.canvas.width / 2, this.groundLevel));

        // Starting units
        this.playerUnits.push(new Miner(220, this.groundLevel, 'player'));
        this.enemyUnits.push(new Miner(this.canvas.width - 220, this.groundLevel, 'enemy'));

        this.ui.update();
        showMessage('⚔️ Battle Begins! Gather gold and build your army!', 'success');
    }

    setupEventListeners() {
        window.addEventListener('resize', () => this.resize());

        this.canvas.addEventListener('mousedown', (e) => this.handleClick(e));

        // Right click for move/attack (RTS standard)
        this.canvas.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            this.handleRightClick(e);
        });

        // Minimap interaction
        this.minimapCanvas.addEventListener('mousedown', (e) => {
            // Placeholder for camera movement
        });
    }

    // RTS controls usually: Left click select, Right click move/action
    handleClick(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        // Handle selection
        let clickedUnit = null;

        // Check player units
        for (let unit of this.playerUnits) {
            if (unit.isClicked(x, y)) {
                clickedUnit = unit;
                break;
            }
        }

        // Check buildings
        if (!clickedUnit) {
            for (let building of this.buildings) {
                if (building.isClicked(x, y)) {
                    clickedUnit = building;
                    break;
                }
            }
        }

        if (clickedUnit) {
            if (!e.shiftKey) {
                this.playerUnits.forEach(u => u.selected = false);
                this.buildings.forEach(b => b.selected = false);
            }
            clickedUnit.selected = true;
            this.ui.updateSelection(clickedUnit);
        } else {
            // Clicked empty space with left click -> Deselect
             if (!e.shiftKey) {
                this.playerUnits.forEach(u => u.selected = false);
                this.buildings.forEach(b => b.selected = false);
                this.ui.updateSelection(null);
            }
        }
    }

    handleRightClick(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        // Issue move command to selected units
        let selectedUnits = this.playerUnits.filter(u => u.selected);
        if (selectedUnits.length > 0) {
            // Check if clicked on enemy
            let targetEnemy = null;
            for (let enemy of this.enemyUnits) {
                if (enemy.isClicked(x, y)) {
                    targetEnemy = enemy;
                    break;
                }
            }

            // Check if clicked on gold mine
            let targetMine = null;
            for (let mine of this.goldMines) {
                if (distance(x, y, mine.x, mine.y) < mine.radius + 10) {
                    targetMine = mine;
                    break;
                }
            }

            // Check if clicked on statue
            let targetStatue = null;
            if (this.playerStatue.isClicked(x, y)) targetStatue = this.playerStatue;
            // Enemy statue?
             if (this.enemyStatue.isClicked(x, y)) targetEnemy = this.enemyStatue; // Treat as enemy

            selectedUnits.forEach((unit, index) => {
                // Add some randomness to target to prevent stacking
                const spread = selectedUnits.length > 1 ? (Math.random() - 0.5) * 40 : 0;

                if (targetEnemy) {
                    // Attack command
                    // if (['swordsman', 'archer', 'spearton', 'magikill'].includes(unit.type)) {
                        unit.targetEnemy = targetEnemy;
                        unit.targetMine = null;
                    // }
                } else if (targetMine && unit.type === 'miner') {
                    // Mine command
                    unit.targetMine = targetMine;
                    unit.targetEnemy = null;
                    unit.carryingGold = false; // Reset state to go to mine
                    unit.isPraying = false;
                } else if (targetStatue && unit.type === 'miner') {
                     // If carrying gold, default behavior handles it.
                     // If not carrying gold, maybe pray?
                     // For now, let's say right click on statue = pray if miner
                     if (!unit.carryingGold) {
                         unit.isPraying = true;
                         unit.targetMine = null;
                     }
                } else {
                    // Move command
                    unit.targetX = x + spread;
                    unit.targetY = Math.min(y, this.groundLevel + 20); // Clamp to ground area
                    unit.targetEnemy = null;
                    unit.targetMine = null;
                    unit.isPraying = false;
                }
            });

            // Visual feedback
            this.particles.emit(x, y, 5, {
                speed: 2,
                life: 15,
                color: '#00ff00',
                size: 2
            });
        }
    }

    garrisonSelectedUnits() {
        const selectedUnits = this.playerUnits.filter(u => u.selected);
        if (selectedUnits.length === 0) {
            showMessage('No units selected!', 'error');
            return;
        }

        // Remove selected units and add to garrison
        for (let unit of selectedUnits) {
            this.playerStatue.garrisonUnit(unit);
            this.particles.emit(unit.x, unit.y, 10, { color: '#00ff00', speed: 2 });
        }

        // Remove from playerUnits array
        this.playerUnits = this.playerUnits.filter(u => !u.selected);

        showMessage(`${selectedUnits.length} unit(s) garrisoned!`, 'success');
        this.ui.updateSelection(null);
        this.ui.update();
    }

    executeAbility(unit, ability) {
        if (ability === 'pray') {
            unit.isPraying = !unit.isPraying;
            unit.targetMine = null;
        } else if (ability === 'rage') {
            // Check mana cost?
            if (this.playerMana >= 50) {
                this.playerMana -= 50;
                unit.isRaged = true;
                setTimeout(() => { unit.isRaged = false; }, 5000); // 5s rage
            } else {
                showMessage("Not enough mana!", 'error');
            }
        } else if (ability === 'shield_wall') {
            unit.shieldWall = !unit.shieldWall;
        }
        this.ui.update();
    }

    trainUnit(type) {
        const cost = CONFIG.UNIT_COSTS[type];
        if (this.playerGold >= cost) {
            this.playerGold -= cost;

            // Spawn near statue
            const spawnX = this.playerStatue.x + 50 + Math.random() * 50;
            const spawnY = this.groundLevel - 20; // Spawn on ground

            let unit;
            if (type === 'miner') {
                unit = new Miner(spawnX, spawnY, 'player');
                if (this.tech.minerHustle) {
                    unit.moveSpeed = 2.5;
                    unit.gatherRate = 1.0;
                }
            }
            else if (type === 'swordsman') unit = new Swordsman(spawnX, spawnY, 'player');
            else if (type === 'archer') unit = new Archer(spawnX, spawnY, 'player');
            else if (type === 'spearton') unit = new Spearton(spawnX, spawnY, 'player');
            else if (type === 'magikill') unit = new Magikill(spawnX, spawnY, 'player');
            else if (type === 'merrick') unit = new Merrick(spawnX, spawnY, 'player');
            else if (type === 'giant') unit = new Giant(spawnX, spawnY, 'player');

            this.playerUnits.push(unit);
            this.particles.emit(spawnX, spawnY, 10, { color: '#fff', speed: 2 });
            this.ui.update();
        } else {
            showMessage('Not enough gold!', 'error');
        }
    }

    update() {
        // Mana Regeneration
        this.manaTimer++;
        if (this.manaTimer > 60) { // Every second
            this.manaTimer = 0;
            if (this.playerMana < this.maxMana) {
                // Passive small regen, main source should be miners
                this.playerMana += 0.5;
                this.ui.update();
            }
        }

        // Update entities
        this.playerUnits = this.playerUnits.filter(u => u.health > 0);
        this.enemyUnits = this.enemyUnits.filter(u => u.health > 0);
        this.buildings = this.buildings.filter(b => b.health > 0);

        // Update Player Units
        for (let unit of this.playerUnits) {
            if (unit.type === 'miner') {
                const resource = unit.update(this.goldMines, this.playerStatue, this.particles);
                if (resource) {
                    if (resource.gold) this.playerGold += resource.gold;
                    if (resource.mana) this.playerMana += resource.mana;
                    this.ui.update();
                }
            } else {
                const attack = unit.update(this.enemyUnits, this.particles);
                if (attack) {
                    // Handle AoE attacks (Bomber)
                    if (attack.aoe) {
                        for (let dmg of attack.aoe) {
                            if (dmg.target.takeDamage(dmg.damage)) {
                                this.particles.emitBlood(dmg.target.x, dmg.target.y);
                            }
                        }
                    } else if (attack.target) {
                        if (attack.target.takeDamage(attack.damage)) {
                            // Enemy killed
                            this.particles.emitBlood(attack.target.x, attack.target.y);
                        }
                    }
                }
            }
        }

        // Update Statues (Garrison archery)
        const playerArchery = this.playerStatue.update(this.enemyUnits, this.particles);
        if (playerArchery && playerArchery.target) {
            if (playerArchery.target.takeDamage(playerArchery.damage)) {
                this.particles.emitBlood(playerArchery.target.x, playerArchery.target.y);
            }
        }

        const enemyArchery = this.enemyStatue.update(this.playerUnits, this.particles);
        if (enemyArchery && enemyArchery.target) {
            if (enemyArchery.target.takeDamage(enemyArchery.damage)) {
                this.particles.emitBlood(enemyArchery.target.x, enemyArchery.target.y);
            }
        }

        // Update Enemy Units (Simple AI)
        this.updateAI();

        this.particles.update();

        // Update selection UI if a unit is selected and taking damage/moving
        // Optimize: only update if changed? UI.updateSelection handles it.
        const selectedUnit = this.playerUnits.find(u => u.selected) || this.buildings.find(b => b.selected);
        if (selectedUnit) {
            this.ui.updateSelection(selectedUnit);
        }
    }

    updateAI() {
        // Simple enemy AI
        this.spawnTimer++;
        if (this.spawnTimer > 300) { // Spawn every ~5 seconds
            this.spawnTimer = 0;
            if (this.enemyUnits.length < 8) {
                // Chaos Faction spawns
                const types = ['dead', 'crawler', 'bomber', 'dead']; // Weighted toward Dead
                const type = types[Math.floor(Math.random() * types.length)];
                const spawnX = this.enemyStatue.x - 50 - Math.random() * 50;
                const spawnY = this.groundLevel - 20;

                let unit;
                if (type === 'dead') unit = new Dead(spawnX, spawnY, 'enemy');
                else if (type === 'crawler') unit = new Crawler(spawnX, spawnY, 'enemy');
                else if (type === 'bomber') unit = new Bomber(spawnX, spawnY, 'enemy');

                this.enemyUnits.push(unit);
            }
        }

        for (let unit of this.enemyUnits) {
            if (unit.type === 'miner') {
                unit.update(this.goldMines, this.enemyStatue, this.particles);
            } else {
                const attack = unit.update(this.playerUnits, this.particles);
                if (attack) {
                    // Handle AoE (Bomber)
                    if (attack.aoe) {
                        for (let dmg of attack.aoe) {
                            if (dmg.target.takeDamage(dmg.damage)) {
                                this.particles.emitBlood(dmg.target.x, dmg.target.y);
                            }
                        }
                    } else if (attack.target) {
                        if (attack.target.takeDamage(attack.damage)) {
                            this.particles.emitBlood(attack.target.x, attack.target.y);
                        }
                    }
                } else if (!unit.targetEnemy && unit.type !== 'bomber') {
                    // Attack statue if no units (except Bomber which only explodes on contact)
                    const dist = distance(unit.x, unit.y, this.playerStatue.x, this.playerStatue.y);
                    if (dist < unit.attackRange) {
                        if (unit.attackCooldown <= 0) {
                            unit.attackCooldown = unit.attackSpeed;
                            this.playerStatue.takeDamage(unit.damage);
                            this.particles.emitSwordSlash(this.playerStatue.x, this.playerStatue.y, 0);
                        }
                    } else {
                        unit.moveTowards(this.playerStatue.x, this.playerStatue.y);
                    }
                }
            }
        }
    }

    drawBackground() {
        const w = this.canvas.width;
        const h = this.canvas.height;
        const groundY = this.groundLevel;

        // 1. Sky (Blue Gradient)
        const skyGrad = this.ctx.createLinearGradient(0, 0, 0, groundY);
        skyGrad.addColorStop(0, '#4a90e2'); // Deep Blue
        skyGrad.addColorStop(1, '#87ceeb'); // Sky Blue
        this.ctx.fillStyle = skyGrad;
        this.ctx.fillRect(0, 0, w, groundY);

        // 2. Mountains (Background)
        this.ctx.fillStyle = '#5d5b5b'; // Grey mountains
        this.ctx.beginPath();
        this.ctx.moveTo(0, groundY);
        this.ctx.lineTo(w * 0.2, groundY - 150);
        this.ctx.lineTo(w * 0.4, groundY - 50);
        this.ctx.lineTo(w * 0.6, groundY - 200);
        this.ctx.lineTo(w * 0.8, groundY - 80);
        this.ctx.lineTo(w, groundY - 180);
        this.ctx.lineTo(w, groundY);
        this.ctx.fill();

        // 3. Sand (Ground)
        const sandGrad = this.ctx.createLinearGradient(0, groundY, 0, h);
        sandGrad.addColorStop(0, '#e6c288'); // Light Sand
        sandGrad.addColorStop(1, '#d2a668'); // Darker Sand
        this.ctx.fillStyle = sandGrad;
        this.ctx.fillRect(0, groundY, w, h - groundY);

        // 4. Sun
        this.ctx.fillStyle = '#ffd700';
        this.ctx.shadowBlur = 20;
        this.ctx.shadowColor = '#ffd700';
        this.ctx.beginPath();
        this.ctx.arc(w - 100, 80, 40, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.shadowBlur = 0;
    }

    drawMinimap() {
        const ctx = this.minimapCtx;
        const width = this.minimapCanvas.width;
        const height = this.minimapCanvas.height;

        // Clear
        ctx.fillStyle = '#222';
        ctx.fillRect(0, 0, width, height);

        // Map scale (Game world is roughly 0-1500 width)
        const scaleX = width / this.canvas.width; // Assuming canvas width is world width for now
        const scaleY = height / this.canvas.height;

        // Draw Ground
        ctx.fillStyle = '#3d3d3d';
        ctx.fillRect(0, this.groundLevel * scaleY, width, height - (this.groundLevel * scaleY));

        // Draw Entities
        const drawDot = (e, color) => {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(e.x * scaleX, e.y * scaleY, 3, 0, Math.PI * 2);
            ctx.fill();
        };

        this.goldMines.forEach(m => drawDot(m, '#ffd700'));
        this.buildings.forEach(b => drawDot(b, b.team === 'player' ? '#00ff00' : '#ff0000'));
        this.playerUnits.forEach(u => drawDot(u, '#00ff00'));
        this.enemyUnits.forEach(u => drawDot(u, '#ff0000'));

        // Viewport Rectangle
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.strokeRect(0, 0, width, height); // Full view for now
    }

    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        this.drawBackground();

        // Sort all entities by Y for depth
        const allEntities = [
            ...this.buildings,
            ...this.goldMines,
            ...this.playerUnits,
            ...this.enemyUnits
        ].sort((a, b) => a.y - b.y);

        for (let entity of allEntities) {
            entity.draw(this.ctx);
        }

        this.particles.draw(this.ctx);

        // Fog of War Overlay
        this.drawFogOfWar();

        this.drawMinimap();
    }

    drawFogOfWar() {
        // Create offscreen canvas for fog if not exists
        if (!this.fogCanvas) {
            this.fogCanvas = document.createElement('canvas');
            this.fogCanvas.width = this.canvas.width;
            this.fogCanvas.height = this.canvas.height;
            this.fogCtx = this.fogCanvas.getContext('2d');
        }

        // Resize if needed
        if (this.fogCanvas.width !== this.canvas.width) {
            this.fogCanvas.width = this.canvas.width;
            this.fogCanvas.height = this.canvas.height;
        }

        const ctx = this.fogCtx;

        // Fill black
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'; // More transparent darkness (was 0.8)
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Cut holes for vision
        ctx.globalCompositeOperation = 'destination-out';

        // Vision for Buildings
        for (let b of this.buildings) {
            if (b.team === 'player') {
                this.drawVisionCircle(ctx, b.x, b.y, 300);
            }
        }

        // Vision for Units
        for (let u of this.playerUnits) {
            this.drawVisionCircle(ctx, u.x, u.y, 200);
        }

        // Render fog to main canvas
        this.ctx.drawImage(this.fogCanvas, 0, 0);
    }

    drawVisionCircle(ctx, x, y, radius) {
        const grad = ctx.createRadialGradient(x, y, radius * 0.5, x, y, radius);
        grad.addColorStop(0, 'rgba(0,0,0,1)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
    }

    gameLoop() {
        this.update();
        this.draw();
        requestAnimationFrame(() => this.gameLoop());
    }
}
