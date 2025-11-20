import { Game } from './game.js';

export class SceneManager {
    constructor() {
        this.currentScene = null;
        this.container = document.getElementById('game-container');
        this.setupMenu();
    }

    setupMenu() {
        // Create Menu Elements
        const menu = document.createElement('div');
        menu.id = 'main-menu';
        menu.innerHTML = `
            <div class="menu-content">
                <h1>STICK EMPIRES REMASTERED</h1>
                <div class="menu-buttons">
                    <button id="play-btn" class="menu-btn">PLAY GAME</button>
                    <button id="multiplayer-btn" class="menu-btn">MULTIPLAYER</button>
                    <button id="options-btn" class="menu-btn">OPTIONS</button>
                </div>
            </div>
        `;
        this.container.appendChild(menu);

        // Create CSS for Menu (Injecting here for simplicity, or add to style.css)
        const style = document.createElement('style');
        style.textContent = `
            #main-menu {
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: linear-gradient(rgba(0,0,0,0.5), rgba(0,0,0,0.8)), url('https://th.bing.com/th/id/R.2726440040324448448?rik=2726440040324448448&pid=ImgRaw&r=0') no-repeat center center/cover;
                background-color: #222;
                display: flex;
                justify-content: center;
                align-items: center;
                z-index: 1000;
            }
            .menu-content {
                text-align: center;
                color: white;
            }
            h1 {
                font-size: 60px;
                margin-bottom: 50px;
                text-shadow: 0 0 20px #ffd700;
                font-family: 'Arial Black', sans-serif;
                letter-spacing: -2px;
            }
            .menu-buttons {
                display: flex;
                flex-direction: column;
                gap: 20px;
                width: 300px;
                margin: 0 auto;
            }
            .menu-btn {
                padding: 15px 30px;
                font-size: 24px;
                background: linear-gradient(to bottom, #ffd700, #b8860b);
                border: 2px solid #fff;
                color: #000;
                font-weight: bold;
                cursor: pointer;
                border-radius: 8px;
                transition: transform 0.1s;
                box-shadow: 0 5px 15px rgba(0,0,0,0.5);
            }
            .menu-btn:hover {
                transform: scale(1.05);
                background: linear-gradient(to bottom, #ffe033, #d4a017);
            }
            #loading-screen {
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: #000;
                z-index: 2000;
                display: flex;
                flex-direction: column;
                justify-content: center;
                align-items: center;
                color: #fff;
            }
            .loader {
                border: 8px solid #333;
                border-top: 8px solid #ffd700;
                border-radius: 50%;
                width: 60px;
                height: 60px;
                animation: spin 1s linear infinite;
                margin-bottom: 20px;
            }
            @keyframes spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
            }
        `;
        document.head.appendChild(style);

        document.getElementById('play-btn').onclick = () => this.showFactionSelect();
        document.getElementById('multiplayer-btn').onclick = () => this.showLobby();
    }

    showFactionSelect() {
        const menu = document.getElementById('main-menu');
        menu.innerHTML = `
            <div class="menu-content">
                <h1>CHOOSE YOUR EMPIRE</h1>
                <div style="display: flex; gap: 50px; justify-content: center;">
                    <div class="faction-card" id="choose-order">
                        <h2>ORDER EMPIRE</h2>
                        <div style="font-size: 50px;">🛡️</div>
                        <p>Defensive, Balanced, Magic</p>
                    </div>
                    <div class="faction-card" id="choose-chaos">
                        <h2>CHAOS EMPIRE</h2>
                        <div style="font-size: 50px;">💀</div>
                        <p>Aggressive, Swarm, Dark</p>
                    </div>
                </div>
            </div>
        `;

        // Add faction card styles
        const style = document.createElement('style');
        style.textContent = `
            .faction-card {
                background: rgba(0,0,0,0.8);
                padding: 30px;
                border: 3px solid #555;
                border-radius: 10px;
                cursor: pointer;
                width: 250px;
                transition: all 0.2s;
            }
            .faction-card:hover {
                border-color: #ffd700;
                transform: translateY(-10px);
                background: rgba(50,50,50,0.9);
            }
            #choose-order:hover { border-color: #4facfe; }
            #choose-chaos:hover { border-color: #f5576c; }
        `;
        document.head.appendChild(style);

        document.getElementById('choose-order').onclick = () => this.startGame('order');
        document.getElementById('choose-chaos').onclick = () => this.startGame('chaos');
    }

    showLobby() {
         const menu = document.getElementById('main-menu');
         menu.innerHTML = `
            <div class="menu-content">
                <h1>MULTIPLAYER LOBBY</h1>
                <p>Searching for opponent...</p>
                <div class="loader"></div>
                <button id="cancel-btn" class="menu-btn" style="margin-top: 20px;">CANCEL</button>
            </div>
         `;

         document.getElementById('cancel-btn').onclick = () => {
             document.getElementById('main-menu').remove();
             this.setupMenu();
         }

         // Simulate finding match
         setTimeout(() => {
             menu.innerHTML = `
                <div class="menu-content">
                    <h1>MATCH FOUND!</h1>
                    <h2>Player 1 vs xX_DarkLord_Xx</h2>
                    <p>Starting in 3...</p>
                </div>
             `;
             setTimeout(() => this.startGame('order'), 3000);
         }, 2000);
    }

    startGame(faction) {
        // Show loading
        const loading = document.createElement('div');
        loading.id = 'loading-screen';
        loading.innerHTML = `<div class="loader"></div><h2>Loading World...</h2>`;
        this.container.appendChild(loading);

        // Remove menu
        const menu = document.getElementById('main-menu');
        if (menu) menu.remove();

        // Initialize Game
        setTimeout(() => {
            loading.remove();
            this.currentGame = new Game(faction);
        }, 1000);
    }
}
