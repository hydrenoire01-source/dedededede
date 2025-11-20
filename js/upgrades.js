import { CONFIG } from './constants.js';
import { showMessage } from './utils.js';

export class UpgradeManager {
    constructor(game) {
        this.game = game;
        this.upgrades = {
            'miner_hustle': { name: 'Miner Hustle', cost: 150, description: 'Miners move and mine faster.', researched: false },
            'swordwrath_rage': { name: 'Rage', cost: 200, description: 'Unlock Rage ability for Swordwrath.', researched: false },
            'spearton_shield': { name: 'Shield Wall', cost: 300, description: 'Unlock Shield Wall ability for Speartons.', researched: false },
            'archidon_fire': { name: 'Fire Arrows', cost: 400, description: 'Archers deal fire damage.', researched: false },
            'castle_archer': { name: 'Castle Archer', cost: 500, description: 'Spawns a castle archer.', researched: false }
        };

        this.setupUI();
    }

    setupUI() {
        // Add Shop Button to Top Bar
        const topBar = document.getElementById('top-bar');
        const shopBtn = document.createElement('div');
        shopBtn.id = 'shop-btn';
        shopBtn.textContent = '🛒 SHOP';
        shopBtn.style.cssText = 'cursor: pointer; font-weight: bold; background: #d4af37; color: black; padding: 5px 10px; border-radius: 4px;';
        shopBtn.onclick = () => this.toggleShop();
        topBar.insertBefore(shopBtn, topBar.lastElementChild);

        // Create Shop UI
        const shop = document.createElement('div');
        shop.id = 'shop-panel';
        shop.style.display = 'none';
        shop.innerHTML = `
            <h2>ARMORY & UPGRADES</h2>
            <div id="upgrade-list"></div>
            <button id="close-shop">CLOSE</button>
        `;
        document.getElementById('game-container').appendChild(shop);

        // Style Shop
        const style = document.createElement('style');
        style.textContent = `
            #shop-panel {
                position: absolute;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                width: 600px;
                height: 400px;
                background: rgba(20, 20, 20, 0.95);
                border: 2px solid #ffd700;
                color: white;
                padding: 20px;
                z-index: 2000;
                display: flex;
                flex-direction: column;
                gap: 10px;
                border-radius: 10px;
                box-shadow: 0 0 20px rgba(0,0,0,0.8);
            }
            #upgrade-list {
                flex: 1;
                overflow-y: auto;
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 10px;
            }
            .upgrade-item {
                background: #333;
                padding: 10px;
                border: 1px solid #555;
                cursor: pointer;
                transition: all 0.2s;
            }
            .upgrade-item:hover {
                background: #444;
                border-color: #ffd700;
            }
            .upgrade-item.researched {
                background: #2d442d;
                border-color: #00ff00;
                opacity: 0.7;
                cursor: default;
            }
            .upgrade-item.disabled {
                opacity: 0.5;
                filter: grayscale(100%);
            }
            #close-shop {
                padding: 10px;
                background: #d4af37;
                border: none;
                cursor: pointer;
                font-weight: bold;
            }
        `;
        document.head.appendChild(style);

        document.getElementById('close-shop').onclick = () => this.toggleShop();

        this.renderUpgrades();
    }

    toggleShop() {
        const shop = document.getElementById('shop-panel');
        shop.style.display = shop.style.display === 'none' ? 'flex' : 'none';
        if (shop.style.display === 'flex') {
            this.renderUpgrades();
        }
    }

    renderUpgrades() {
        const list = document.getElementById('upgrade-list');
        list.innerHTML = '';

        for (let [key, upgrade] of Object.entries(this.upgrades)) {
            const div = document.createElement('div');
            div.className = `upgrade-item ${upgrade.researched ? 'researched' : ''}`;

            // Check if affordable
            const affordable = this.game.playerGold >= upgrade.cost;
            if (!affordable && !upgrade.researched) {
                div.classList.add('disabled');
            }

            div.innerHTML = `
                <div style="font-weight: bold; color: #ffd700;">${upgrade.name}</div>
                <div style="font-size: 12px; margin: 5px 0;">${upgrade.description}</div>
                <div style="color: #aaa;">Cost: ${upgrade.cost} Gold</div>
                ${upgrade.researched ? '<div style="color: #00ff00; font-weight: bold;">RESEARCHED</div>' : ''}
            `;

            if (!upgrade.researched) {
                div.onclick = () => this.buyUpgrade(key);
            }

            list.appendChild(div);
        }
    }

    buyUpgrade(key) {
        const upgrade = this.upgrades[key];
        if (upgrade.researched) return;

        if (this.game.playerGold >= upgrade.cost) {
            this.game.playerGold -= upgrade.cost;
            upgrade.researched = true;
            this.applyUpgrade(key);
            this.game.ui.update(); // Update UI gold
            this.renderUpgrades(); // Update shop UI
            showMessage(`Researched ${upgrade.name}!`, 'success');
        } else {
            showMessage('Not enough gold!', 'error');
        }
    }

    applyUpgrade(key) {
        // Apply logic
        if (key === 'miner_hustle') {
            this.game.tech.minerHustle = true;
            // Apply to existing miners
            this.game.playerUnits.forEach(u => {
                if (u.type === 'miner') {
                    u.moveSpeed = 2.5; // Boost speed
                    u.gatherRate = 1.0;
                }
            });
        } else if (key === 'swordwrath_rage') {
            this.game.tech.swordwrathRage = true;
            // Enable ability
        } else if (key === 'spearton_shield') {
            this.game.tech.speartonShield = true;
        }
    }
}
