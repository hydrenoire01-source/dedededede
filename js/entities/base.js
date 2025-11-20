import { CONFIG } from '../constants.js';

export class Entity {
    constructor(x, y, team) {
        this.x = x;
        this.y = y;
        this.team = team;
        this.selected = false;
        this.health = 100;
        this.maxHealth = 100;
        this.radius = 15;
        this.animationFrame = 0;
        this.breathePhase = Math.random() * Math.PI * 2;
        this.selectionRotation = 0;
    }

    getIcon() {
        return '?';
    }

    drawShadow(ctx) {
        if (!CONFIG.SHADOWS_ENABLED) return;

        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.beginPath();
        ctx.ellipse(this.x, this.y, this.radius, this.radius / 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    drawSelection(ctx) {
        if (!this.selected) return;

        ctx.save();
        ctx.strokeStyle = '#00ff00'; // Classic green selection
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(this.x, this.y, this.radius, this.radius / 3, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Health bar above unit
        const barWidth = 30;
        const barHeight = 4;
        const yOffset = -50;

        ctx.fillStyle = 'red';
        ctx.fillRect(this.x - barWidth / 2, this.y + yOffset, barWidth, barHeight);

        ctx.fillStyle = '#00ff00';
        ctx.fillRect(this.x - barWidth / 2, this.y + yOffset, barWidth * (this.health / this.maxHealth), barHeight);

        ctx.strokeStyle = 'black';
        ctx.lineWidth = 1;
        ctx.strokeRect(this.x - barWidth / 2, this.y + yOffset, barWidth, barHeight);

        ctx.restore();
    }

    draw(ctx) {
        this.animationFrame++;
        this.breathePhase += 0.05;

        this.drawShadow(ctx);
        this.drawSelection(ctx);
    }

    isClicked(mouseX, mouseY) {
        // Simple bounding box for clicking
        return Math.abs(mouseX - this.x) < 20 && Math.abs(mouseY - (this.y - 25)) < 30;
    }

    takeDamage(amount) {
        this.health -= amount;
        return this.health <= 0;
    }
}
