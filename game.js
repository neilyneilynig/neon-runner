const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Set canvas size
canvas.width = 800;
canvas.height = 600;

// Game state
let gameRunning = false;
let score = 0;
let highScore = localStorage.getItem('highScore') || 0;
let lives = 3;
let gameSpeed = 2;
let frameCount = 0;

// Player
const player = {
    x: 100,
    y: canvas.height / 2,
    width: 30,
    height: 30,
    speed: 5,
    shield: false,
    shieldTime: 0,
    speedBoost: false,
    speedBoostTime: 0
};

// Arrays
let obstacles = [];
let powerups = [];
let particles = [];

// Controls
const keys = {};

// Event listeners
document.addEventListener('keydown', (e) => {
    keys[e.key] = true;
    if (e.key === ' ' && gameRunning) {
        // Pause logic could go here
    }
});

document.addEventListener('keyup', (e) => {
    keys[e.key] = false;
});

// Update high score display
document.getElementById('highscore').textContent = highScore;

// Start game
function startGame() {
    document.getElementById('startScreen').classList.add('hidden');
    gameRunning = true;
    score = 0;
    lives = 3;
    gameSpeed = 2;
    obstacles = [];
    powerups = [];
    particles = [];
    player.x = 100;
    player.y = canvas.height / 2;
    player.shield = false;
    player.speedBoost = false;
    updateHUD();
    gameLoop();
}

// Restart game
function restartGame() {
    document.getElementById('gameOver').classList.add('hidden');
    startGame();
}

// Update HUD
function updateHUD() {
    document.getElementById('score').textContent = Math.floor(score);
    document.getElementById('highscore').textContent = highScore;
    document.getElementById('lives').textContent = '❤️'.repeat(Math.max(0, lives));
}

// Player movement
function movePlayer() {
    const speed = player.speedBoost ? player.speed * 1.5 : player.speed;
    
    if (keys['ArrowUp'] || keys['w'] || keys['W']) {
        player.y = Math.max(player.height / 2, player.y - speed);
    }
    if (keys['ArrowDown'] || keys['s'] || keys['S']) {
        player.y = Math.min(canvas.height - player.height / 2, player.y + speed);
    }
    if (keys['ArrowLeft'] || keys['a'] || keys['A']) {
        player.x = Math.max(player.width / 2, player.x - speed);
    }
    if (keys['ArrowRight'] || keys['d'] || keys['D']) {
        player.x = Math.min(canvas.width - player.width / 2, player.x + speed);
    }
    
    // Update power-up timers
    if (player.shield && frameCount > player.shieldTime) {
        player.shield = false;
    }
    if (player.speedBoost && frameCount > player.speedBoostTime) {
        player.speedBoost = false;
    }
}

// Draw player
function drawPlayer() {
    ctx.save();
    
    // Draw shield if active
    if (player.shield) {
        ctx.strokeStyle = '#00ff00';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(player.x, player.y, player.width, 0, Math.PI * 2);
        ctx.stroke();
    }
    
    // Draw player
    ctx.fillStyle = player.speedBoost ? '#ffff00' : '#00ffff';
    ctx.shadowBlur = 20;
    ctx.shadowColor = player.speedBoost ? '#ffff00' : '#00ffff';
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.width / 2, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw trail effect
    ctx.fillStyle = player.speedBoost ? 'rgba(255, 255, 0, 0.3)' : 'rgba(0, 255, 255, 0.3)';
    ctx.beginPath();
    ctx.arc(player.x - 10, player.y, player.width / 3, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.restore();
}

// Spawn obstacles
function spawnObstacle() {
    if (frameCount % Math.floor(60 / gameSpeed) === 0) {
        const size = Math.random() * 30 + 20;
        obstacles.push({
            x: canvas.width + size,
            y: Math.random() * (canvas.height - size * 2) + size,
            width: size,
            height: size,
            speed: gameSpeed + Math.random()
        });
    }
}

// Spawn power-ups
function spawnPowerup() {
    if (frameCount % 180 === 0 && Math.random() > 0.3) {
        const types = ['shield', 'speed', 'life'];
        const type = types[Math.floor(Math.random() * types.length)];
        powerups.push({
            x: canvas.width + 20,
            y: Math.random() * (canvas.height - 40) + 20,
            size: 20,
            type: type,
            speed: gameSpeed
        });
    }
}

// Update obstacles
function updateObstacles() {
    for (let i = obstacles.length - 1; i >= 0; i--) {
        obstacles[i].x -= obstacles[i].speed;
        
        // Remove off-screen obstacles
        if (obstacles[i].x + obstacles[i].width < 0) {
            obstacles.splice(i, 1);
            score += 10;
            continue;
        }
        
        // Collision detection
        if (!player.shield && checkCollision(player, obstacles[i])) {
            lives--;
            createExplosion(player.x, player.y, '#ff0000');
            obstacles.splice(i, 1);
            
            if (lives <= 0) {
                gameOver();
            }
            updateHUD();
        }
    }
}

// Update power-ups
function updatePowerups() {
    for (let i = powerups.length - 1; i >= 0; i--) {
        powerups[i].x -= powerups[i].speed;
        
        // Remove off-screen power-ups
        if (powerups[i].x + powerups[i].size < 0) {
            powerups.splice(i, 1);
            continue;
        }
        
        // Collision detection
        if (checkCollision(player, powerups[i])) {
            const powerup = powerups[i];
            
            if (powerup.type === 'shield') {
                player.shield = true;
                player.shieldTime = frameCount + 180;
                createExplosion(powerup.x, powerup.y, '#00ff00');
            } else if (powerup.type === 'speed') {
                player.speedBoost = true;
                player.speedBoostTime = frameCount + 120;
                createExplosion(powerup.x, powerup.y, '#ffff00');
            } else if (powerup.type === 'life') {
                lives = Math.min(lives + 1, 5);
                createExplosion(powerup.x, powerup.y, '#00ffff');
                updateHUD();
            }
            
            powerups.splice(i, 1);
            score += 50;
        }
    }
}

// Check collision
function checkCollision(obj1, obj2) {
    const dist = Math.sqrt(
        Math.pow(obj1.x - obj2.x, 2) + 
        Math.pow(obj1.y - obj2.y, 2)
    );
    return dist < (obj1.width || obj1.size) / 2 + (obj2.width || obj2.size) / 2;
}

// Draw obstacles
function drawObstacles() {
    obstacles.forEach(obs => {
        ctx.fillStyle = '#ff0000';
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#ff0000';
        ctx.fillRect(
            obs.x - obs.width / 2,
            obs.y - obs.height / 2,
            obs.width,
            obs.height
        );
    });
}

// Draw power-ups
function drawPowerups() {
    powerups.forEach(pu => {
        ctx.save();
        let color = '';
        let symbol = '';
        
        if (pu.type === 'shield') {
            color = '#00ff00';
            symbol = '🛡️';
        } else if (pu.type === 'speed') {
            color = '#ffff00';
            symbol = '⚡';
        } else if (pu.type === 'life') {
            color = '#00ffff';
            symbol = '💎';
        }
        
        ctx.fillStyle = color;
        ctx.shadowBlur = 15;
        ctx.shadowColor = color;
        ctx.beginPath();
        ctx.arc(pu.x, pu.y, pu.size, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.font = '20px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(symbol, pu.x, pu.y);
        
        ctx.restore();
    });
}

// Create explosion effect
function createExplosion(x, y, color) {
    for (let i = 0; i < 15; i++) {
        particles.push({
            x: x,
            y: y,
            vx: (Math.random() - 0.5) * 8,
            vy: (Math.random() - 0.5) * 8,
            life: 30,
            color: color
        });
    }
}

// Update particles
function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life--;
        
        if (p.life <= 0) {
            particles.splice(i, 1);
        }
    }
}

// Draw particles
function drawParticles() {
    particles.forEach(p => {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.life / 30;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.globalAlpha = 1;
}

// Game over
function gameOver() {
    gameRunning = false;
    
    if (score > highScore) {
        highScore = Math.floor(score);
        localStorage.setItem('highScore', highScore);
        document.getElementById('newHighScore').style.display = 'block';
    } else {
        document.getElementById('newHighScore').style.display = 'none';
    }
    
    document.getElementById('finalScore').textContent = Math.floor(score);
    document.getElementById('gameOver').classList.remove('hidden');
}

// Draw background
function drawBackground() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Stars
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    for (let i = 0; i < 50; i++) {
        const x = (i * 173 + frameCount * 2) % canvas.width;
        const y = (i * 197) % canvas.height;
        ctx.fillRect(x, y, 2, 2);
    }
}

// Main game loop
function gameLoop() {
    if (!gameRunning) return;
    
    frameCount++;
    score += 0.1;
    gameSpeed = 2 + score / 1000;
    
    // Clear canvas
    drawBackground();
    
    // Update
    movePlayer();
    spawnObstacle();
    spawnPowerup();
    updateObstacles();
    updatePowerups();
    updateParticles();
    
    // Draw
    drawObstacles();
    drawPowerups();
    drawPlayer();
    drawParticles();
    
    updateHUD();
    
    requestAnimationFrame(gameLoop);
}
