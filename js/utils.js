export function distance(x1, y1, x2, y2) {
    return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
}

export function showMessage(text, type = 'info') {
    const container = document.getElementById('message-container');
    if (!container) return; // UI might not be ready
    const message = document.createElement('div');
    message.className = `game-message ${type}`;
    message.textContent = text;
    container.appendChild(message);

    setTimeout(() => {
        message.remove();
    }, 3000);
}
