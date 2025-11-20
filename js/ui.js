export class UI {
    constructor(game) {
        this.game = game;
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Train Buttons
        const trainMinerBtn = document.getElementById('train-miner');
        if (trainMinerBtn) trainMinerBtn.onclick = () => this.game.trainUnit('miner');

        const trainSwordBtn = document.getElementById('train-swordsman');
        if (trainSwordBtn) trainSwordBtn.onclick = () => this.game.trainUnit('swordsman');

        const trainArcherBtn = document.getElementById('train-archer');
        if (trainArcherBtn) trainArcherBtn.onclick = () => this.game.trainUnit('archer');

        const trainSpeartonBtn = document.getElementById('train-spearton');
        if (trainSpeartonBtn) trainSpeartonBtn.onclick = () => this.game.trainUnit('spearton');

        const trainMagikillBtn = document.getElementById('train-magikill');
        if (trainMagikillBtn) trainMagikillBtn.onclick = () => this.game.trainUnit('magikill');

        const garrisonBtn = document.getElementById('btn-garrison');
        if (garrisonBtn) garrisonBtn.onclick = () => this.game.garrisonSelectedUnits();

        // Ability buttons (Need to be generated dynamically or hooked up)
        // For now, assume a container exists
        this.commandCard = document.getElementById('command-card');
    }

    update() {
        this.updateResources();
        this.updateSelection();
    }

    updateResources() {
        document.getElementById('gold-display').textContent = Math.floor(this.game.playerGold);
        document.getElementById('mana-display').textContent = Math.floor(this.game.playerMana);
        document.getElementById('population-display').textContent = `${this.game.playerUnits.length}/${this.game.maxPopulation}`;

        // Enable/Disable buttons
        // This logic could be more generic but hardcoded for now based on CONFIG
        // Access CONFIG via game instance or import? Better import in UI if needed, or pass data.
        // Assuming simple check:
    }

    updateSelection(unit) {
        const portraitEl = document.getElementById('selected-portrait');
        const nameEl = document.getElementById('selected-name');
        const statsEl = document.getElementById('selected-stats');
        const healthBar = document.querySelector('#selected-health .health-bar-fill');

        // Handle null unit (game.js logic might pass it, or we query game.selectedUnits)
        // Let's rely on game.js calling this or we pull from game state.
        // Actually, game.js calls updateSelectionUI. I should probably move that logic here.

        const selectedUnits = this.game.playerUnits.filter(u => u.selected);
        const selectedBuildings = this.game.buildings.filter(b => b.selected);
        const selection = [...selectedUnits, ...selectedBuildings];

        if (selection.length === 1) {
            const u = selection[0];
            portraitEl.textContent = u.getIcon();
            nameEl.textContent = u.type.toUpperCase();

            let statsText = `HP: ${Math.floor(u.health)}/${u.maxHealth}`;
            if (u.damage) statsText += ` | DMG: ${u.damage}`;
            if (u.gold) statsText += ` | Gold: ${Math.floor(u.gold)}`;

            statsEl.textContent = statsText;

            const healthPercent = (u.health / u.maxHealth) * 100;
            healthBar.style.width = `${healthPercent}%`;
            healthBar.style.backgroundColor = healthPercent > 50 ? '#43e97b' : (healthPercent > 25 ? '#ffd700' : '#f5576c');

            // Update Command Card based on selection
            this.updateCommandCard(u);

        } else if (selection.length > 1) {
            portraitEl.textContent = '👥';
            nameEl.textContent = `${selection.length} UNITS`;
            statsEl.textContent = 'Multiple Selection';
            healthBar.style.width = '100%';
            healthBar.style.backgroundColor = '#ccc';
            this.updateCommandCard(null); // Or shared commands
        } else {
            portraitEl.textContent = '?';
            nameEl.textContent = 'No Selection';
            statsEl.textContent = '';
            healthBar.style.width = '0%';
            this.updateCommandCard(null);
        }
    }

    updateCommandCard(unit) {
        if (!this.commandCard) return;
        this.commandCard.innerHTML = ''; // Clear

        if (!unit) return;

        if (unit.abilities) {
            unit.abilities.forEach(ability => {
                const btn = document.createElement('button');
                btn.className = 'command-btn';
                btn.textContent = ability; // Replace with icon later
                btn.onclick = () => this.game.executeAbility(unit, ability);
                this.commandCard.appendChild(btn);
            });
        }
    }
}
