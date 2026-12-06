const canvas = document.querySelector('#game-canvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.querySelector('#score');
const bestScoreElement = document.querySelector('#best-score');
const overlay = document.querySelector('#game-overlay');
const overlayIcon = document.querySelector('#overlay-icon');
const overlayKicker = document.querySelector('#overlay-kicker');
const overlayTitle = document.querySelector('#overlay-title');
const overlayDescription = document.querySelector('#overlay-description');
const startButton = document.querySelector('#start-button');
const buttonLabel = document.querySelector('#button-label');
const playHint = document.querySelector('#play-hint');

const world = { width: 900, height: 330, ground: 267 };
const dinosaur = {
  x: 104,
  y: world.ground,
  width: 48,
  height: 55,
  velocityY: 0,
  jumping: false,
};

let obstacles = [];
let fireballs = [];
let clouds = [
  { x: 166, y: 76, size: 1 },
  { x: 531, y: 113, size: 0.72 },
  { x: 793, y: 62, size: 0.88 },
];
let gameState = 'ready';
let score = 0;
let bestScore = Number(localStorage.getItem('dino-best-score')) || 0;
let elapsed = 0;
let lastFrame = 0;
let animationFrame = 0;
let obstacleTimer = 0;
const fireballSpeed = 720;

bestScoreElement.textContent = formatScore(bestScore);

function formatScore(value) {
  return String(Math.floor(value)).padStart(5, '0');
}

function resizeCanvas() {
  const bounds = canvas.getBoundingClientRect();
  const pixelRatio = window.devicePixelRatio || 1;
  canvas.width = Math.round(bounds.width * pixelRatio);
  canvas.height = Math.round(bounds.height * pixelRatio);
  ctx.setTransform(
    (canvas.width / world.width),
    0,
    0,
    (canvas.height / world.height),
    0,
    0,
  );
  drawScene(0);
}

function roundedRect(x, y, width, height, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
}

function drawCloud(x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(255, 253, 245, 0.68)';
  ctx.beginPath();
  ctx.ellipse(0, 7, 24, 8, 0, 0, Math.PI * 2);
  ctx.ellipse(-11, 3, 10, 9, 0, 0, Math.PI * 2);
  ctx.ellipse(1, -2, 13, 13, 0, 0, Math.PI * 2);
  ctx.ellipse(14, 4, 10, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDinosaur(time) {
  const step = dinosaur.jumping ? 0 : Math.sin(time * 17) * 2;
  const frontFootLift = Math.max(0, step);
  const rearFootLift = Math.max(0, -step);

  ctx.save();
  ctx.translate(dinosaur.x, dinosaur.y);

  ctx.fillStyle = 'rgba(76, 82, 50, 0.13)';
  ctx.beginPath();
  ctx.ellipse(25, 4, dinosaur.jumping ? 17 : 24, dinosaur.jumping ? 4 : 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#607b4e';
  ctx.beginPath();
  ctx.moveTo(12, -20);
  ctx.lineTo(-1, -13);
  ctx.lineTo(9, -8);
  ctx.closePath();
  ctx.fill();

  roundedRect(9, -36, 30, 30, 8);
  ctx.fill();
  roundedRect(25, -54, 27, 24, 8);
  ctx.fill();

  ctx.fillStyle = '#71895a';
  ctx.beginPath();
  ctx.moveTo(26, -48);
  ctx.lineTo(32, -58);
  ctx.lineTo(37, -49);
  ctx.moveTo(37, -49);
  ctx.lineTo(43, -59);
  ctx.lineTo(47, -48);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#f9f4dc';
  ctx.beginPath();
  ctx.ellipse(47, -35, 7, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#26392c';
  ctx.beginPath();
  ctx.arc(44, -47, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#425c3b';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(15, -9);
  ctx.lineTo(15, -3 - frontFootLift);
  ctx.lineTo(9, -1 - frontFootLift);
  ctx.moveTo(32, -9);
  ctx.lineTo(32, -3 - rearFootLift);
  ctx.lineTo(38, -1 - rearFootLift);
  ctx.stroke();
  ctx.restore();
}

function drawCactus(obstacle) {
  const { x, width, height } = obstacle;
  const baseY = world.ground;
  const stemX = x + width * 0.34;
  const stemWidth = width * 0.36;
  const topY = baseY - height;

  ctx.fillStyle = '#55734e';
  roundedRect(stemX, topY, stemWidth, height, 5);
  ctx.fill();

  ctx.lineWidth = Math.max(5, width * 0.2);
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#55734e';
  ctx.beginPath();
  ctx.moveTo(stemX + 1, baseY - height * 0.49);
  ctx.lineTo(x + 2, baseY - height * 0.49);
  ctx.lineTo(x + 2, baseY - height * 0.68);
  ctx.moveTo(stemX + stemWidth - 1, baseY - height * 0.35);
  ctx.lineTo(x + width - 2, baseY - height * 0.35);
  ctx.lineTo(x + width - 2, baseY - height * 0.57);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(232, 237, 211, 0.62)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(stemX + stemWidth * 0.35, topY + 9);
  ctx.lineTo(stemX + stemWidth * 0.35, baseY - 7);
  ctx.stroke();
}

function drawTree(obstacle) {
  const { x, width, height } = obstacle;
  const top = world.ground - height;
  const center = x + width / 2;

  ctx.fillStyle = '#795a3a';
  roundedRect(center - 6, top + height * 0.67, 12, height * 0.33, 3);
  ctx.fill();

  ctx.fillStyle = '#4f704b';
  ctx.beginPath();
  ctx.moveTo(center, top);
  ctx.lineTo(x + width - 2, top + height * 0.48);
  ctx.lineTo(x + width * 0.72, top + height * 0.48);
  ctx.lineTo(center, top + height * 0.73);
  ctx.lineTo(x + width * 0.28, top + height * 0.48);
  ctx.lineTo(x + 2, top + height * 0.48);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#628151';
  ctx.beginPath();
  ctx.moveTo(center, top + height * 0.2);
  ctx.lineTo(x + width * 0.86, top + height * 0.62);
  ctx.lineTo(x + width * 0.14, top + height * 0.62);
  ctx.closePath();
  ctx.fill();
}

function drawFireball(fireball) {
  ctx.save();
  ctx.translate(fireball.x, fireball.y);
  ctx.fillStyle = '#e96c36';
  ctx.beginPath();
  ctx.moveTo(-11, 0);
  ctx.lineTo(-3, -7);
  ctx.lineTo(1, -4);
  ctx.arc(2, 0, 8, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(-3, 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd36e';
  ctx.beginPath();
  ctx.arc(4, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawScene(time) {
  ctx.clearRect(0, 0, world.width, world.height);

  clouds.forEach((cloud) => drawCloud(cloud.x, cloud.y, cloud.size));

  ctx.fillStyle = 'rgba(209, 178, 126, 0.14)';
  ctx.beginPath();
  ctx.ellipse(180, world.ground + 2, 220, 22, 0, Math.PI, Math.PI * 2);
  ctx.ellipse(610, world.ground + 2, 290, 28, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#b7a778';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, world.ground);
  ctx.lineTo(world.width, world.ground);
  ctx.stroke();

  const groundShift = (elapsed * (gameState === 'running' ? 210 : 0)) % 70;
  ctx.fillStyle = 'rgba(151, 129, 89, 0.43)';
  for (let x = -groundShift; x < world.width; x += 70) {
    ctx.beginPath();
    ctx.ellipse(x, world.ground + 13, 2, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  obstacles.forEach((obstacle) => {
    if (obstacle.type === 'tree') {
      drawTree(obstacle);
    } else {
      drawCactus(obstacle);
    }
  });
  fireballs.forEach(drawFireball);
  drawDinosaur(time);
}

function createObstacle() {
  if (Math.random() < 0.18) {
    const height = 88 + Math.random() * 12;
    const width = 46 + Math.random() * 12;
    obstacles.push({ type: 'tree', x: world.width + 10, width, height });
    return;
  }

  const height = 43 + Math.random() * 23;
  const width = 25 + Math.random() * 12;
  obstacles.push({ type: 'cactus', x: world.width + 10, width, height });
}

function jump() {
  if (gameState !== 'running' || dinosaur.jumping) return;
  dinosaur.velocityY = -590;
  dinosaur.jumping = true;
}

function shootFire() {
  if (gameState !== 'running') return;
  fireballs.push({
    x: dinosaur.x + dinosaur.width + 6,
    y: dinosaur.y - 36,
    radius: 8,
  });
}

function startGame() {
  score = 0;
  elapsed = 0;
  obstacleTimer = 0.85;
  obstacles = [];
  fireballs = [];
  dinosaur.y = world.ground;
  dinosaur.velocityY = 0;
  dinosaur.jumping = false;
  gameState = 'running';
  lastFrame = 0;
  overlay.classList.add('is-hidden');
  playHint.classList.add('is-visible');
  scoreElement.textContent = formatScore(score);
  cancelAnimationFrame(animationFrame);
  animationFrame = requestAnimationFrame(gameLoop);
}

function endGame() {
  gameState = 'over';
  playHint.classList.remove('is-visible');
  overlayIcon.textContent = '🌵';
  overlayKicker.textContent = 'სირბილი დასრულდა';
  overlayTitle.textContent = 'კარგად ირბინე!';
  overlayDescription.textContent = `შენი ქულა: ${formatScore(score)}. კიდევ ერთხელ სცდი?`;
  buttonLabel.textContent = 'თავიდან დაწყება';
  overlay.classList.remove('is-hidden');
}

function checkCollision(obstacle) {
  const dinosaurBox = {
    left: dinosaur.x + 8,
    right: dinosaur.x + dinosaur.width - 3,
    top: dinosaur.y - dinosaur.height + 5,
    bottom: dinosaur.y - 2,
  };
  const cactusBox = {
    left: obstacle.x + 2,
    right: obstacle.x + obstacle.width - 2,
    top: world.ground - obstacle.height + 5,
    bottom: world.ground,
  };
  if (obstacle.type === 'tree') {
    return dinosaurBox.left < cactusBox.right
      && dinosaurBox.right > cactusBox.left;
  }
  return dinosaurBox.left < cactusBox.right
    && dinosaurBox.right > cactusBox.left
    && dinosaurBox.top < cactusBox.bottom
    && dinosaurBox.bottom > cactusBox.top;
}

function gameLoop(timestamp) {
  if (gameState !== 'running') return;
  const delta = lastFrame ? Math.min((timestamp - lastFrame) / 1000, 0.035) : 0;
  lastFrame = timestamp;
  elapsed += delta;
  score += delta * 10;

  const speed = 330 + Math.min(score * 1.15, 210);
  dinosaur.velocityY += 1550 * delta;
  dinosaur.y += dinosaur.velocityY * delta;
  if (dinosaur.y >= world.ground) {
    dinosaur.y = world.ground;
    dinosaur.velocityY = 0;
    dinosaur.jumping = false;
  }

  obstacleTimer -= delta;
  if (obstacleTimer <= 0) {
    createObstacle();
    obstacleTimer = 1.15 + Math.random() * 0.6;
  }

  obstacles.forEach((obstacle) => {
    obstacle.x -= speed * delta;
  });
  fireballs.forEach((fireball) => {
    fireball.x += fireballSpeed * delta;
  });
  fireballs = fireballs.filter((fireball) => {
    const target = obstacles.find((obstacle) => (
      obstacle.type === 'tree'
      && fireball.x + fireball.radius > obstacle.x
      && fireball.x - fireball.radius < obstacle.x + obstacle.width
      && fireball.y + fireball.radius > world.ground - obstacle.height
      && fireball.y - fireball.radius < world.ground
    ));
    if (target) {
      target.destroyed = true;
      return false;
    }
    return fireball.x - fireball.radius < world.width;
  });
  obstacles = obstacles.filter((obstacle) => !obstacle.destroyed);
  obstacles.forEach((obstacle) => {
    if (checkCollision(obstacle)) endGame();
  });
  obstacles = obstacles.filter((obstacle) => obstacle.x + obstacle.width > -10);

  clouds.forEach((cloud) => {
    cloud.x -= 13 * cloud.size * delta;
    if (cloud.x < -40) cloud.x = world.width + 35;
  });

  const displayedScore = Math.floor(score);
  scoreElement.textContent = formatScore(displayedScore);
  if (displayedScore > bestScore) {
    bestScore = displayedScore;
    bestScoreElement.textContent = formatScore(bestScore);
    localStorage.setItem('dino-best-score', String(bestScore));
  }

  drawScene(timestamp / 1000);
  if (gameState === 'running') {
    animationFrame = requestAnimationFrame(gameLoop);
  }
}

startButton.addEventListener('click', startGame);

window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyZ') {
    event.preventDefault();
    if (!event.repeat) shootFire();
    return;
  }
  if (event.code !== 'Space' && event.code !== 'ArrowUp') return;
  event.preventDefault();
  if (event.repeat) return;
  if (gameState === 'running') {
    jump();
  } else {
    startGame();
  }
});

canvas.addEventListener('pointerdown', () => {
  if (gameState === 'running') jump();
});

window.addEventListener('resize', resizeCanvas);
resizeCanvas();
