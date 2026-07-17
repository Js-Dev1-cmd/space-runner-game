const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const restartBtn = document.getElementById('restartBtn');
const scoreBadge = document.getElementById('scoreBadge');
const bestBadge = document.getElementById('bestBadge');

const keys = {};
let stars = [];
let bullets = [];
let enemies = [];
let particles = [];
let player;
let score = 0;
let bestScore = 0;
let gameOver = false;
let spawnTimer = 0;
let lastTime = 0;
let animationFrameId = null;

function resizeCanvas() {
  const ratio = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * ratio;
  canvas.height = rect.height * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  createStars(rect.width, rect.height);
  if (player) {
    player.x = Math.min(Math.max(player.x, 26), rect.width - 26);
    player.y = Math.min(Math.max(player.y, 26), rect.height - 26);
  }
}

function createStars(width, height) {
  stars = [];
  const count = Math.floor((width * height) / 8500);
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * 1.8 + 0.4,
      speed: Math.random() * 0.6 + 0.15,
      alpha: Math.random() * 0.8 + 0.2
    });
  }
}

function resetGame() {
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId);
  }

  const rect = canvas.getBoundingClientRect();
  player = {
    x: rect.width / 2,
    y: rect.height - 60,
    width: 30,
    height: 34,
    speed: 300,
    cooldown: 0,
  };
  bullets = [];
  enemies = [];
  particles = [];
  score = 0;
  gameOver = false;
  spawnTimer = 0;
  lastTime = 0;
  scoreBadge.textContent = `Score: ${score}`;
  bestBadge.textContent = `Best: ${bestScore}`;
  animationFrameId = requestAnimationFrame(loop);
}

function updateScore(delta) {
  if (!gameOver) {
    score += delta;
    scoreBadge.textContent = `Score: ${Math.floor(score)}`;
  }
}

function spawnEnemy() {
  const rect = canvas.getBoundingClientRect();
  const size = 18 + Math.random() * 12;
  enemies.push({
    x: Math.random() * (rect.width - size * 2) + size,
    y: -size,
    size,
    speed: 110 + Math.random() * 90,
    drift: (Math.random() - 0.5) * 85,
    hue: 16 + Math.random() * 45,
  });
}

function shoot() {
  if (gameOver) return;
  if (player.cooldown > 0) return;
  player.cooldown = 0.18;
  bullets.push({ x: player.x, y: player.y - 14, radius: 3, speed: 450 });
  bullets.push({ x: player.x - 10, y: player.y - 8, radius: 2.4, speed: 450 });
  bullets.push({ x: player.x + 10, y: player.y - 8, radius: 2.4, speed: 450 });
  makeBurst(player.x, player.y - 10, 3, '#7dd3fc');
}

function makeBurst(x, y, count, color) {
  for (let i = 0; i < count; i += 1) {
    particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 140,
      vy: Math.random() * -140,
      life: 0.4 + Math.random() * 0.25,
      size: 2 + Math.random() * 2,
      color
    });
  }
}

function handleInput(dt) {
  let dx = 0;
  let dy = 0;
  if (keys['ArrowLeft'] || keys['a'] || keys['A']) dx -= 1;
  if (keys['ArrowRight'] || keys['d'] || keys['D']) dx += 1;
  if (keys['ArrowUp'] || keys['w'] || keys['W']) dy -= 1;
  if (keys['ArrowDown'] || keys['s'] || keys['S']) dy += 1;

  if (dx || dy) {
    const mag = Math.hypot(dx, dy) || 1;
    player.x += (dx / mag) * player.speed * dt;
    player.y += (dy / mag) * player.speed * dt;
  }

  const rect = canvas.getBoundingClientRect();
  player.x = Math.min(Math.max(player.x, 28), rect.width - 28);
  player.y = Math.min(Math.max(player.y, 28), rect.height - 28);

  if (keys[' '] || keys['Spacebar']) {
    shoot();
  }
  player.cooldown = Math.max(0, player.cooldown - dt);
}

function updateBullets(dt) {
  for (let i = bullets.length - 1; i >= 0; i -= 1) {
    const bullet = bullets[i];
    bullet.y -= bullet.speed * dt;
    if (bullet.y < -10) {
      bullets.splice(i, 1);
    }
  }
}

function updateEnemies(dt) {
  const rect = canvas.getBoundingClientRect();
  for (let i = enemies.length - 1; i >= 0; i -= 1) {
    const enemy = enemies[i];
    enemy.y += enemy.speed * dt;
    enemy.x += enemy.drift * dt;
    if (enemy.x < enemy.size || enemy.x > rect.width - enemy.size) {
      enemy.drift *= -1;
    }
    if (enemy.y > rect.height + enemy.size) {
      enemies.splice(i, 1);
      continue;
    }

    const hitPlayer = Math.hypot(player.x - enemy.x, player.y - enemy.y) < enemy.size + 18;
    if (hitPlayer) {
      gameOver = true;
      bestScore = Math.max(bestScore, score);
      bestBadge.textContent = `Best: ${bestScore}`;
      makeBurst(enemy.x, enemy.y, 24, '#fb7185');
      enemies.splice(i, 1);
      break;
    }

    for (let j = bullets.length - 1; j >= 0; j -= 1) {
      const bullet = bullets[j];
      if (Math.hypot(bullet.x - enemy.x, bullet.y - enemy.y) < bullet.radius + enemy.size * 0.8) {
        bullets.splice(j, 1);
        enemies.splice(i, 1);
        score += 100;
        scoreBadge.textContent = `Score: ${score}`;
        bestScore = Math.max(bestScore, score);
        bestBadge.textContent = `Best: ${bestScore}`;
        makeBurst(enemy.x, enemy.y, 12, `hsl(${enemy.hue}, 90%, 70%)`);
        break;
      }
    }
  }
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.94;
    p.vy *= 0.94;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

function drawBackground() {
  const rect = canvas.getBoundingClientRect();
  const gradient = ctx.createLinearGradient(0, 0, 0, rect.height);
  gradient.addColorStop(0, '#020617');
  gradient.addColorStop(1, '#050816');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, rect.width, rect.height);

  for (const star of stars) {
    star.y += star.speed;
    if (star.y > rect.height + 2) {
      star.y = -2;
      star.x = Math.random() * rect.width;
    }
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,255,255,${star.alpha})`;
    ctx.fill();
  }

  ctx.save();
  ctx.globalAlpha = 0.16;
  const nebula = ctx.createRadialGradient(rect.width * 0.2, rect.height * 0.2, 20, rect.width * 0.2, rect.height * 0.2, rect.width * 0.45);
  nebula.addColorStop(0, '#8b5cf6');
  nebula.addColorStop(0.45, '#1d4ed8');
  nebula.addColorStop(1, 'transparent');
  ctx.fillStyle = nebula;
  ctx.fillRect(0, 0, rect.width, rect.height);
  ctx.restore();
}

function drawPlayer() {
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(Math.PI / 2);
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(12, 14);
  ctx.lineTo(0, 8);
  ctx.lineTo(-12, 14);
  ctx.closePath();
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(8, 10);
  ctx.lineTo(0, 5);
  ctx.lineTo(-8, 10);
  ctx.closePath();
  ctx.fillStyle = '#7dd3fc';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#38bdf8';
  ctx.fill();
  ctx.restore();
}

function drawBullets() {
  for (const bullet of bullets) {
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#fef3c7';
    ctx.fill();
  }
}

function drawEnemies() {
  for (const enemy of enemies) {
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    ctx.fillStyle = `hsl(${enemy.hue}, 85%, 64%)`;
    ctx.beginPath();
    ctx.moveTo(0, -enemy.size);
    ctx.lineTo(enemy.size * 0.8, -enemy.size * 0.4);
    ctx.lineTo(enemy.size * 0.6, enemy.size * 0.7);
    ctx.lineTo(0, enemy.size * 0.5);
    ctx.lineTo(-enemy.size * 0.6, enemy.size * 0.7);
    ctx.lineTo(-enemy.size * 0.8, -enemy.size * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, enemy.size * 0.35, 0, Math.PI * 2);
    ctx.fillStyle = '#fef2f2';
    ctx.fill();
    ctx.restore();
  }
}

function drawParticles() {
  for (const p of particles) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.max(0, p.life / 0.7);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawOverlay() {
  if (!gameOver) return;
  ctx.save();
  ctx.fillStyle = 'rgba(2, 8, 23, 0.72)';
  ctx.fillRect(0, 0, canvas.clientWidth, canvas.clientHeight);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px Inter, sans-serif';
  ctx.fillText('Mission Failed', canvas.clientWidth / 2, canvas.clientHeight / 2 - 18);
  ctx.font = '18px Inter, sans-serif';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(`Final Score: ${score}`, canvas.clientWidth / 2, canvas.clientHeight / 2 + 14);
  ctx.fillText('Press the restart button to try again.', canvas.clientWidth / 2, canvas.clientHeight / 2 + 42);
  ctx.restore();
}

function loop(timestamp) {
  if (!lastTime) lastTime = timestamp;
  const dt = Math.min(0.025, (timestamp - lastTime) / 1000);
  lastTime = timestamp;

  const rect = canvas.getBoundingClientRect();
  drawBackground();

  if (!gameOver) {
    handleInput(dt);
    spawnTimer += dt;
    if (spawnTimer > 0.75) {
      spawnEnemy();
      spawnTimer = 0;
    }
    updateBullets(dt);
    updateEnemies(dt);
    updateParticles(dt);
    updateScore(dt * 8);
  }

  drawParticles();
  drawBullets();
  drawEnemies();
  if (player) drawPlayer();
  drawOverlay();

  if (!gameOver) {
    animationFrameId = requestAnimationFrame(loop);
  }
}

window.addEventListener('keydown', (event) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Spacebar'].includes(event.key)) {
    event.preventDefault();
  }
  keys[event.key] = true;
  if (gameOver && event.key === 'Enter') {
    resetGame();
  }
});

window.addEventListener('keyup', (event) => {
  keys[event.key] = false;
});

restartBtn.addEventListener('click', resetGame);
window.addEventListener('resize', resizeCanvas);

resizeCanvas();
resetGame();
