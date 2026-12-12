const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const stage = document.getElementById("stage");
const overlay = document.getElementById("overlay");
const title = document.getElementById("title");
const message = document.getElementById("message");
const startButton = document.getElementById("start");
const scoreElement = document.getElementById("score");
const levelElement = document.getElementById("level");
const powerElement = document.getElementById("power");
const bestElement = document.getElementById("best");
const terrainElement = document.getElementById("terrain-label");
const bossMeter = document.getElementById("boss-meter");
const bossHealthBar = document.getElementById("boss-health");

const LEVEL_ENEMIES = 6;
const MAX_LEVEL = 100;
const POWER_DURATION = 8;
const SHIELD_DURATION = 7;
const TERRAINS = [
  { name: "EARTH ORBIT", top: "#061327", bottom: "#102e4c", glow: "#58c7ff", grid: "rgba(77, 200, 255, 0.16)", ground: "rgba(39, 105, 117, 0.24)", planet: "#3274c4", land: "#49a66b", planetX: 0.82, planetY: 0.3, planetSize: 0.15 },
  { name: "LUNAR FRONTIER", top: "#111827", bottom: "#303448", glow: "#b9d8ee", grid: "rgba(174, 218, 241, 0.17)", ground: "rgba(113, 123, 145, 0.24)", planet: "#a9b5c8", land: "#7d8799", planetX: 0.18, planetY: 0.27, planetSize: 0.13 },
  { name: "MARS CANYONS", top: "#250d19", bottom: "#542125", glow: "#ff795e", grid: "rgba(255, 113, 87, 0.16)", ground: "rgba(156, 63, 52, 0.25)", planet: "#ba503b", land: "#82372e", planetX: 0.8, planetY: 0.25, planetSize: 0.12 },
  { name: "NEBULA CLOUD", top: "#100b2e", bottom: "#341947", glow: "#d278ff", grid: "rgba(186, 128, 255, 0.16)", ground: "rgba(112, 67, 166, 0.25)", planet: "#7045a8", land: "#b06dc4", planetX: 0.2, planetY: 0.28, planetSize: 0.14 },
  { name: "SATURN RINGS", top: "#171426", bottom: "#403146", glow: "#f4c778", grid: "rgba(245, 196, 120, 0.16)", ground: "rgba(151, 110, 82, 0.24)", planet: "#c5a36d", land: "#a77d5d", planetX: 0.8, planetY: 0.28, planetSize: 0.13, rings: true },
  { name: "DEEP SPACE", top: "#08091f", bottom: "#20153d", glow: "#897dff", grid: "rgba(137, 125, 255, 0.16)", ground: "rgba(72, 62, 129, 0.24)", planet: "#514fa0", land: "#7772c7", planetX: 0.2, planetY: 0.3, planetSize: 0.12 },
];
const stars = Array.from({ length: 72 }, () => ({
  x: Math.random(),
  y: Math.random(),
  radius: 0.5 + Math.random() * 1.2,
  phase: Math.random() * Math.PI * 2,
}));
let width = 0;
let height = 0;
let animationId = 0;
let running = false;
let lastTime = 0;
let score = 0;
let level = 1;
let best = Number(localStorage.getItem("neon-drift-best") || 0);
let enemiesDefeated = 0;
let spawnTimer = 0;
let terrainHazardTimer = 5.5;
let fireTimer = 0;
let powerTimer = 0;
let shieldTimer = 0;
let roadOffset = 0;
let boss = null;
let asteroids = [];
let enemies = [];
let bossMinions = [];
let bullets = [];
let enemyBullets = [];
let explosions = [];
let terrainWells = [];
let powerups = [];
let canyonGates = [];
let particles = [];
const keys = { left: false, right: false, up: false, down: false };
const player = { x: 0, y: 0, width: 30, height: 42, speed: 390 };

bestElement.textContent = formatScore(best);
updateTerrainLabel();

function terrainForLevel() {
  return TERRAINS[Math.floor((level - 1) / 5) % TERRAINS.length];
}

function updateTerrainLabel() {
  const sector = Math.floor((level - 1) / 5) + 1;
  const terrain = terrainForLevel();
  terrainElement.textContent = `${terrain.name} · SECTOR ${sector}`;
  terrainElement.style.color = terrain.glow;
}

function addBurst(x, y, color, count = 10) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 35 + Math.random() * 170;
    const life = 0.25 + Math.random() * 0.4;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life,
      maxLife: life,
      radius: 1.5 + Math.random() * 2.5,
      color,
    });
  }
}

function formatScore(value) {
  return String(Math.floor(value)).padStart(4, "0");
}

function resize() {
  const rect = stage.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  width = rect.width;
  height = rect.height;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  if (!player.x) player.x = width / 2 - player.width / 2;
  player.y = Math.min(player.y || height - 76, height - player.height - 12);
}

function reset() {
  asteroids = [];
  enemies = [];
  bossMinions = [];
  bullets = [];
  enemyBullets = [];
  explosions = [];
  terrainWells = [];
  powerups = [];
  canyonGates = [];
  particles = [];
  score = 0;
  level = 1;
  enemiesDefeated = 0;
  spawnTimer = 0.5;
  terrainHazardTimer = 5.5;
  fireTimer = 0;
  powerTimer = 0;
  shieldTimer = 0;
  roadOffset = 0;
  boss = null;
  player.x = width / 2 - player.width / 2;
  player.y = height - 76;
  scoreElement.textContent = "0000";
  levelElement.textContent = `01 / ${MAX_LEVEL}`;
  powerElement.textContent = "---";
  updateTerrainLabel();
  bossMeter.classList.remove("active");
}

function start() {
  resize();
  reset();
  running = true;
  title.innerHTML = "NEON<br />DRIFT";
  startButton.textContent = "START RUN";
  overlay.classList.add("hidden");
  lastTime = performance.now();
  cancelAnimationFrame(animationId);
  animationId = requestAnimationFrame(loop);
}

function end() {
  running = false;
  cancelAnimationFrame(animationId);
  addBurst(player.x + player.width / 2, player.y + player.height / 2, "#70eaff", 22);
  if (score > best) {
    best = Math.floor(score);
    localStorage.setItem("neon-drift-best", best);
    bestElement.textContent = formatScore(best);
  }
  title.innerHTML = "RUN<br />OVER";
  message.textContent = `Level ${level} · Score ${formatScore(score)} · Try again`;
  startButton.textContent = "RUN AGAIN";
  overlay.classList.remove("hidden");
}

function win() {
  running = false;
  cancelAnimationFrame(animationId);
  if (score > best) {
    best = Math.floor(score);
    localStorage.setItem("neon-drift-best", best);
    bestElement.textContent = formatScore(best);
  }
  title.innerHTML = "YOU<br />WIN";
  message.textContent = `All ${MAX_LEVEL} levels cleared · Score ${formatScore(score)}`;
  startButton.textContent = "PLAY AGAIN";
  overlay.classList.remove("hidden");
}

function spawnAsteroid() {
  const radius = 14 + Math.random() * 12;
  const vertexCount = 8 + Math.floor(Math.random() * 4);
  const vertices = Array.from({ length: vertexCount }, () => 0.72 + Math.random() * 0.4);
  asteroids.push({
    x: Math.random() * Math.max(1, width - radius * 2),
    y: -radius * 2,
    radius,
    width: radius * 2,
    height: radius * 2,
    speed: 185 + level * 4.2,
    drift: (Math.random() - 0.5) * (25 + level * 0.4),
    rotation: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 2.5,
    vertices,
  });
}

function spawnEnemy() {
  const size = 28;
  enemies.push({
    x: 18 + Math.random() * Math.max(1, width - size - 36),
    y: -45,
    width: size,
    height: size,
    speed: 110 + level * 4,
    phase: Math.random() * Math.PI * 2,
  });
}

function spawnPowerup() {
  powerups.push({
    type: "triple",
    x: 22 + Math.random() * Math.max(1, width - 44),
    y: -30,
    radius: 12,
    speed: 120,
    phase: 0,
  });
}

function spawnStar() {
  powerups.push({
    type: "star",
    x: 22 + Math.random() * Math.max(1, width - 44),
    y: -30,
    radius: 14,
    speed: 115,
    phase: 0,
  });
}

function spawnCanyonGate() {
  const gapWidth = Math.max(105, width * 0.25);
  const gapX = gapWidth / 2 + Math.random() * Math.max(1, width - gapWidth);
  canyonGates.push({
    gapX,
    gapWidth,
    y: -38,
    height: 34,
    speed: 135 + level * 1.2,
    phase: 0,
  });
}

function spawnAsteroidBelt() {
  const laneCount = 6;
  const laneWidth = width / laneCount;
  const safeLane = Math.floor(Math.random() * laneCount);
  for (let lane = 0; lane < laneCount; lane++) {
    if (lane === safeLane) continue;
    const radius = 12 + Math.random() * 5;
    const vertexCount = 8 + Math.floor(Math.random() * 4);
    asteroids.push({
      x: lane * laneWidth + (laneWidth - radius * 2) / 2,
      y: -radius * 2 - Math.random() * 10,
      radius,
      width: radius * 2,
      height: radius * 2,
      speed: 190 + level * 3.8,
      drift: (Math.random() - 0.5) * 18,
      rotation: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 2,
      vertices: Array.from({ length: vertexCount }, () => 0.75 + Math.random() * 0.35),
    });
  }
}

function beginBoss() {
  enemies = [];
  bossMinions = [];
  asteroids = [];
  canyonGates = [];
  const hp = 14 + level * 4 + Math.floor(level * level * 0.1);
  boss = {
    x: width / 2 - 48,
    y: 65,
    width: 96,
    height: 54,
    baseY: 65,
    phase: Math.random() * Math.PI * 2,
    hp,
    maxHp: hp,
    speed: 110 + level * 4,
    direction: 1,
    fireTimer: 1,
    shotsFired: 0,
    minionTimer: 2.2,
  };
  bossMeter.classList.add("active");
  bossHealthBar.style.width = "100%";
  document.getElementById("boss-name").textContent = `BOSS — LEVEL ${level}`;
  message.textContent = `LEVEL ${level} BOSS`;
}

function deployBossMinions() {
  if (!boss) return;
  const count = Math.min(1 + Math.floor(Math.random() * 2), 4 - bossMinions.length);
  for (let i = 0; i < count; i++) {
    const x = boss.x + boss.width / 2 - 12 + (Math.random() - 0.5) * 56;
    const y = boss.y + boss.height;
    bossMinions.push({
      x,
      y,
      previousX: x,
      previousY: y,
      width: 24,
      height: 26,
      age: 0,
      jumpTimer: 0.28 + Math.random() * 0.24,
      chargeTimer: null,
      flicker: 0.18,
      phase: Math.random() * Math.PI * 2,
    });
  }
}

function defeatBoss() {
  if (boss) addBurst(boss.x + boss.width / 2, boss.y + boss.height / 2, "#ff55bf", 40);
  boss = null;
  bossMinions = [];
  bossMeter.classList.remove("active");
  score += 100;
  if (level >= MAX_LEVEL) {
    win();
    return;
  }
  level += 1;
  enemiesDefeated = 0;
  levelElement.textContent = `${String(level).padStart(2, "0")} / ${MAX_LEVEL}`;
  updateTerrainLabel();
  powerups.push({
    type: "star",
    x: width / 2,
    y: height * 0.35,
    radius: 14,
    speed: 0,
    phase: 0,
  });
  spawnTimer = 1.2;
}

function fire() {
  if (fireTimer > 0) return;
  const centerX = player.x + player.width / 2;
  const rapid = powerTimer > 0;
  const offsets = rapid ? [-10, 0, 10] : [0];
  for (const offset of offsets) {
    bullets.push({
      x: centerX + offset - 2,
      y: player.y - 7,
      width: 4,
      height: 14,
      speed: 510,
    });
  }
  fireTimer = rapid ? 0.16 : 0.32;
}

function overlaps(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function absorbShield(x, y) {
  if (shieldTimer <= 0) return false;
  shieldTimer = 0;
  powerElement.textContent = "---";
  addBurst(x, y, "#f7ff84", 20);
  return true;
}

function detonateBlackHole(shot) {
  const x = shot.x + shot.width / 2;
  const y = shot.y + shot.height / 2;
  const maxRadius = shot.mini ? 58 : 112;
  explosions.push({
    x,
    y,
    radius: 8,
    previousRadius: 8,
    maxRadius,
    life: shot.mini ? 0.38 : 0.52,
    maxLife: shot.mini ? 0.38 : 0.52,
    hit: false,
  });
  terrainWells.push({
    x,
    y,
    life: 1.1,
    maxLife: 1.1,
    phase: Math.random() * Math.PI * 2,
  });
  if (terrainWells.length > 3) terrainWells.shift();
  addBurst(x, y, "#be8cff", 30);
  if (shot.canSplit && Math.random() < 0.32) {
    const childCount = 2 + Math.floor(Math.random() * 9);
    for (let i = 0; i < childCount; i++) {
      const angle = (i / childCount) * Math.PI * 2;
      const speed = 80 + Math.random() * 45;
      enemyBullets.push({
        type: "blackhole",
        x: x - 11,
        y: y - 11,
        width: 22,
        height: 22,
        speed: 105 + level * 0.7,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        age: 0,
        targetX: player.x + player.width / 2,
        warning: 0.48,
        detonationTimer: null,
        pullRadius: 100,
        phase: angle,
        canSplit: false,
        mini: true,
      });
    }
  }
}

function updateBossMinions(dt) {
  for (let i = bossMinions.length - 1; i >= 0; i--) {
    const minion = bossMinions[i];
    minion.age += dt;
    minion.flicker = Math.max(0, minion.flicker - dt);

    if (typeof minion.chargeTimer === "number") {
      minion.chargeTimer -= dt;
      if (minion.chargeTimer <= 0) {
        explosions.push({
          x: minion.x + minion.width / 2,
          y: minion.y + minion.height / 2,
          radius: 5,
          previousRadius: 5,
          maxRadius: 82,
          life: 0.42,
          maxLife: 0.42,
          hit: false,
          kind: "minion",
        });
        addBurst(minion.x + minion.width / 2, minion.y + minion.height / 2, "#ff815e", 20);
        bossMinions.splice(i, 1);
      }
      continue;
    }

    minion.jumpTimer -= dt;
    if (minion.jumpTimer <= 0) {
      minion.previousX = minion.x;
      minion.previousY = minion.y;
      const angle = Math.random() * Math.PI * 2;
      const distance = 65 + Math.random() * 65;
      const targetX = player.x + player.width / 2 + Math.cos(angle) * distance;
      const targetY = player.y + player.height / 2 + Math.sin(angle) * distance;
      minion.x = Math.max(10, Math.min(width - minion.width - 10, targetX - minion.width / 2));
      minion.y = Math.max(
        height * 0.18,
        Math.min(height - minion.height - 12, targetY - minion.height / 2),
      );
      minion.phase = Math.atan2(targetY - minion.y, targetX - minion.x);
      minion.jumpTimer = 0.22 + Math.random() * 0.3;
      minion.flicker = 0.16;
      addBurst(minion.previousX + minion.width / 2, minion.previousY + minion.height / 2, "#ff65a8", 5);
    }

    if (minion.age >= 1.55) {
      minion.chargeTimer = 0.48;
      minion.flicker = 0.48;
      addBurst(minion.x + minion.width / 2, minion.y + minion.height / 2, "#ffe49a", 9);
    }
  }
}

function update(dt) {
  let horizontal = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  let vertical = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
  const movementLength = Math.hypot(horizontal, vertical);
  if (movementLength > 0) {
    horizontal /= movementLength;
    vertical /= movementLength;
  }
  player.x += horizontal * player.speed * dt;
  player.y += vertical * player.speed * dt;
  player.x = Math.max(12, Math.min(width - player.width - 12, player.x));
  player.y = Math.max(Math.max(16, height * 0.18), Math.min(height - player.height - 12, player.y));
  score += dt * 10;
  scoreElement.textContent = formatScore(score);
  roadOffset = (roadOffset + dt * (250 + Math.min(score, 180))) % 48;

  fireTimer = Math.max(0, fireTimer - dt);
  fire();
  if (powerTimer > 0) {
    powerTimer = Math.max(0, powerTimer - dt);
  }
  if (shieldTimer > 0) shieldTimer = Math.max(0, shieldTimer - dt);
  powerElement.textContent = shieldTimer > 0
    ? `STAR ${shieldTimer.toFixed(1)}s`
    : powerTimer > 0
      ? `TRI ${powerTimer.toFixed(1)}s`
      : "---";

  if (!boss) {
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnEnemy();
      if (Math.random() < Math.min(0.36 + level * 0.0035, 0.71)) spawnAsteroid();
      if (Math.random() < 0.12) spawnPowerup();
      if (Math.random() < 0.07) spawnStar();
      spawnTimer = Math.max(0.42, 0.88 - level * 0.0046);
    }
    terrainHazardTimer -= dt;
    if (terrainHazardTimer <= 0) {
      const terrainIndex = Math.floor((level - 1) / 5) % TERRAINS.length;
      if (terrainIndex === 2) spawnCanyonGate();
      if (terrainIndex === 4) spawnAsteroidBelt();
      terrainHazardTimer = Math.max(5.5, 7.5 - level * 0.015);
    }
  }

  for (const particle of particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= 0.98;
    particle.vy *= 0.98;
    particle.life -= dt;
  }
  particles = particles.filter((particle) => particle.life > 0);
  for (const well of terrainWells) {
    well.life -= dt;
    well.phase += dt * 2.5;
  }
  terrainWells = terrainWells.filter((well) => well.life > 0);

  for (const bullet of bullets) bullet.y -= bullet.speed * dt;
  for (let i = enemyBullets.length - 1; i >= 0; i--) {
    const shot = enemyBullets[i];
    shot.phase += dt * 5;
    if (shot.warning > 0) {
      shot.warning = Math.max(0, shot.warning - dt);
      continue;
    }
    if (shot.type === "blackhole") {
      if (typeof shot.detonationTimer === "number") {
        shot.detonationTimer -= dt;
        if (shot.detonationTimer <= 0) {
          detonateBlackHole(shot);
          enemyBullets.splice(i, 1);
        }
        continue;
      }

      shot.age += dt;
      const dx = player.x + player.width / 2 - (shot.x + shot.width / 2);
      const dy = player.y + player.height / 2 - (shot.y + shot.height / 2);
      const distance = Math.hypot(dx, dy);
      let desiredVx = dx * 1.8;
      let desiredVy = dy * 1.8;
      const desiredSpeed = Math.hypot(desiredVx, desiredVy);
      if (desiredSpeed > shot.speed) {
        desiredVx = (desiredVx / desiredSpeed) * shot.speed;
        desiredVy = (desiredVy / desiredSpeed) * shot.speed;
      }
      const steering = Math.min(1, dt * 2.4);
      shot.vx += (desiredVx - shot.vx) * steering;
      shot.vy += (desiredVy - shot.vy) * steering;
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;

      const nextDx = player.x + player.width / 2 - (shot.x + shot.width / 2);
      const nextDy = player.y + player.height / 2 - (shot.y + shot.height / 2);
      const nextDistance = Math.hypot(nextDx, nextDy);
      if (nextDistance < shot.pullRadius && nextDistance > 0) {
        const pull = 85 * (1 - nextDistance / shot.pullRadius) * dt;
        player.x -= (nextDx / nextDistance) * pull;
        player.y -= (nextDy / nextDistance) * pull;
      }
      if (nextDistance < (shot.mini ? 34 : 52) || shot.age >= (shot.mini ? 1.5 : 2.8)) {
        shot.detonationTimer = 0.52;
        shot.vx = 0;
        shot.vy = 0;
      }
    } else {
      shot.y += shot.speed * dt;
      shot.x += (shot.vx || 0) * dt;
    }
  }

  for (let i = explosions.length - 1; i >= 0; i--) {
    const explosion = explosions[i];
    explosion.previousRadius = explosion.radius;
    explosion.radius = Math.min(
      explosion.maxRadius,
      explosion.radius + (explosion.maxRadius / explosion.maxLife) * dt,
    );
    explosion.life -= dt;
    const dx = player.x + player.width / 2 - explosion.x;
    const dy = player.y + player.height / 2 - explosion.y;
    const distance = Math.hypot(dx, dy);
    if (!explosion.hit && distance <= explosion.radius + 16) {
      explosion.hit = true;
      if (!absorbShield(player.x + player.width / 2, player.y + player.height / 2)) {
        end();
        return;
      }
    }
    if (explosion.life <= 0) explosions.splice(i, 1);
  }
  player.x = Math.max(12, Math.min(width - player.width - 12, player.x));
  player.y = Math.max(Math.max(16, height * 0.18), Math.min(height - player.height - 12, player.y));
  const playerHitbox = {
    x: player.x + 7,
    y: player.y + 8,
    width: player.width - 14,
    height: player.height - 16,
  };
  for (let i = asteroids.length - 1; i >= 0; i--) {
    const asteroid = asteroids[i];
    asteroid.y += asteroid.speed * dt;
    asteroid.x = Math.max(0, Math.min(width - asteroid.width, asteroid.x + asteroid.drift * dt));
    asteroid.rotation += asteroid.spin * dt;
    if (overlaps(playerHitbox, asteroid)) {
      if (absorbShield(player.x + player.width / 2, player.y + player.height / 2)) {
        asteroids.splice(i, 1);
      } else {
        end();
        return;
      }
    }
  }
  for (let i = canyonGates.length - 1; i >= 0; i--) {
    const gate = canyonGates[i];
    gate.y += gate.speed * dt;
    gate.phase += dt * 4;
    const hitHeight =
      playerHitbox.y < gate.y + gate.height &&
      playerHitbox.y + playerHitbox.height > gate.y;
    const gapLeft = gate.gapX - gate.gapWidth / 2;
    const gapRight = gate.gapX + gate.gapWidth / 2;
    const insideGap =
      playerHitbox.x >= gapLeft &&
      playerHitbox.x + playerHitbox.width <= gapRight;
    if (hitHeight && !insideGap) {
      if (absorbShield(player.x + player.width / 2, player.y + player.height / 2)) {
        addBurst(player.x + player.width / 2, gate.y + gate.height / 2, "#ff795e", 18);
        canyonGates.splice(i, 1);
      } else {
        end();
        return;
      }
    }
  }
  for (let i = enemies.length - 1; i >= 0; i--) {
    const enemy = enemies[i];
    enemy.y += enemy.speed * dt;
    enemy.x += Math.sin(performance.now() / 220 + enemy.phase) * 30 * dt;
    if (overlaps(playerHitbox, enemy)) {
      if (absorbShield(player.x + player.width / 2, player.y + player.height / 2)) {
        addBurst(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, "#ff557a", 9);
        enemies.splice(i, 1);
      } else {
        end();
        return;
      }
    }
  }
  for (let i = enemyBullets.length - 1; i >= 0; i--) {
    const shot = enemyBullets[i];
    if (shot.type === "blackhole") continue;
    if (overlaps(playerHitbox, shot)) {
      if (absorbShield(player.x + player.width / 2, player.y + player.height / 2)) {
        enemyBullets.splice(i, 1);
      } else {
        end();
        return;
      }
    }
  }
  for (const powerup of powerups) {
    powerup.y += powerup.speed * dt;
    powerup.phase += dt * 5;
    const pickup = {
      x: powerup.x - powerup.radius,
      y: powerup.y - powerup.radius,
      width: powerup.radius * 2,
      height: powerup.radius * 2,
    };
    if (overlaps(playerHitbox, pickup)) {
      if (powerup.type === "star") {
        shieldTimer = Math.min(shieldTimer + SHIELD_DURATION, SHIELD_DURATION * 2);
        powerElement.textContent = `STAR ${shieldTimer.toFixed(1)}s`;
        addBurst(powerup.x, powerup.y, "#f7ff84", 20);
      } else {
        powerTimer = POWER_DURATION;
        powerElement.textContent = `TRI ${powerTimer.toFixed(1)}s`;
        addBurst(powerup.x, powerup.y, "#ffe66d", 16);
      }
      powerups.splice(powerups.indexOf(powerup), 1);
      break;
    }
  }

  for (let i = bullets.length - 1; i >= 0; i--) {
    const bullet = bullets[i];
    let hit = false;
    if (boss && overlaps(bullet, boss)) {
      boss.hp -= 1 + Math.floor((level - 1) / 10);
      bossHealthBar.style.width = `${Math.max(0, boss.hp / boss.maxHp) * 100}%`;
      if (boss.hp % 4 === 0) {
        addBurst(bullet.x, bullet.y, "#ff80cf", 4);
      }
      hit = true;
      if (boss.hp <= 0) defeatBoss();
    } else {
      for (let j = enemies.length - 1; j >= 0; j--) {
        if (overlaps(bullet, enemies[j])) {
          addBurst(enemies[j].x + enemies[j].width / 2, enemies[j].y + enemies[j].height / 2, "#ff557a", 9);
          enemies.splice(j, 1);
          enemiesDefeated += 1;
          score += 25;
          hit = true;
          if (enemiesDefeated >= LEVEL_ENEMIES && !boss) beginBoss();
          break;
        }
      }
      if (!hit) {
        for (let j = bossMinions.length - 1; j >= 0; j--) {
          if (overlaps(bullet, bossMinions[j])) {
            addBurst(
              bossMinions[j].x + bossMinions[j].width / 2,
              bossMinions[j].y + bossMinions[j].height / 2,
              "#ff65a8",
              12,
            );
            bossMinions.splice(j, 1);
            score += 15;
            hit = true;
            break;
          }
        }
      }
      if (!hit) {
        for (let j = asteroids.length - 1; j >= 0; j--) {
          if (overlaps(bullet, asteroids[j])) {
            addBurst(asteroids[j].x + asteroids[j].radius, asteroids[j].y + asteroids[j].radius, "#d5b9c9", 11);
            asteroids.splice(j, 1);
            score += 10;
            hit = true;
            break;
          }
        }
      }
    }
    if (hit) bullets.splice(i, 1);
  }

  if (boss) {
    boss.x += boss.direction * boss.speed * dt;
    if (boss.x < 12 || boss.x + boss.width > width - 12) boss.direction *= -1;
    boss.phase += dt * (0.9 + level * 0.006);
    boss.y = boss.baseY + Math.sin(boss.phase) * Math.min(28, height * 0.05);
    boss.fireTimer -= dt;
    if (boss.fireTimer <= 0) {
      boss.shotsFired += 1;
      const blackhole = boss.shotsFired % 4 === 0;
      const shotWidth = blackhole ? 38 : 8;
      const targetX = player.x + player.width / 2;
      const originX = boss.x + boss.width / 2;
      enemyBullets.push({
        type: blackhole ? "blackhole" : "bolt",
        x: originX - shotWidth / 2,
        y: boss.y + boss.height,
        width: shotWidth,
        height: blackhole ? 38 : 14,
        speed: blackhole ? 145 + level * 1.4 : 250 + level * 4,
        vx: 0,
        vy: 0,
        age: 0,
        targetX,
        warning: blackhole ? 0.55 : 0,
        detonationTimer: null,
        pullRadius: 155,
        phase: 0,
        canSplit: blackhole,
        mini: false,
      });
      boss.fireTimer = Math.max(0.55, 1.05 - level * 0.005);
    }
    boss.minionTimer -= dt;
    if (boss.minionTimer <= 0) {
      deployBossMinions();
      boss.minionTimer = Math.max(2.8, 5.2 - level * 0.012);
    }
  }
  updateBossMinions(dt);

  asteroids = asteroids.filter((item) => item.y < height + item.radius * 2);
  canyonGates = canyonGates.filter((gate) => gate.y < height + gate.height);
  enemies = enemies.filter((item) => item.y < height + 50);
  bullets = bullets.filter((item) => item.y + item.height > 0);
  enemyBullets = enemyBullets.filter((item) => item.y < height + 30);
  powerups = powerups.filter((item) => item.y < height + 30);
}

function warpTerrainPoint(x, y) {
  const well = terrainWells[terrainWells.length - 1];
  if (!well) return { x, y };
  const progress = 1 - well.life / well.maxLife;
  const strength = Math.sin(progress * Math.PI) * 0.88;
  const dx = well.x - x;
  const dy = well.y - y;
  const distance = Math.hypot(dx, dy);
  const range = Math.max(width, height) * 0.95;
  const influence = 0.28 + 0.72 * Math.exp(-(distance * distance) / (2 * range * range));
  const pull = strength * influence;
  return { x: x + dx * pull, y: y + dy * pull };
}

function drawWarpedTerrainLine(x1, y1, x2, y2, segments = 16) {
  for (let i = 0; i <= segments; i++) {
    const progress = i / segments;
    const point = warpTerrainPoint(
      x1 + (x2 - x1) * progress,
      y1 + (y2 - y1) * progress,
    );
    if (i === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  }
}

function drawSuctionWells() {
  const well = terrainWells[terrainWells.length - 1];
  if (!well) return;
  const progress = 1 - well.life / well.maxLife;
  const pulse = 1 + Math.sin(well.phase * 2) * 0.08;
  const alpha = Math.sin(progress * Math.PI);
  const radius = Math.min(width, height) * 0.11 * pulse;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(well.x, well.y);
  ctx.rotate(well.phase);
  ctx.strokeStyle = "#d7b4ff";
  ctx.lineWidth = 2;
  ctx.shadowBlur = 24;
  ctx.shadowColor = "#8c43ff";
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * (1.3 + i * 0.38), radius * (0.32 + i * 0.1), i * 0.45, 0, Math.PI * 2);
    ctx.stroke();
  }
  const core = ctx.createRadialGradient(0, 0, 2, 0, 0, radius * 0.75);
  core.addColorStop(0, "#020108");
  core.addColorStop(0.7, "#17082d");
  core.addColorStop(1, "rgba(151, 92, 255, 0.2)");
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.75, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRoad() {
  const terrain = terrainForLevel();
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, terrain.top);
  sky.addColorStop(1, terrain.bottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  const horizon = height * 0.18;
  const center = width / 2;
  const glow = ctx.createRadialGradient(center, horizon, 0, center, horizon, width * 0.72);
  glow.addColorStop(0, `${terrain.glow}26`);
  glow.addColorStop(1, `${terrain.glow}00`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  const planetRadius = Math.min(width, height) * terrain.planetSize;
  const planetPoint = warpTerrainPoint(width * terrain.planetX, height * terrain.planetY);
  const planetX = planetPoint.x;
  const planetY = planetPoint.y;
  ctx.save();
  ctx.globalAlpha = 0.42;
  if (terrain.rings) {
    ctx.strokeStyle = terrain.glow;
    ctx.lineWidth = Math.max(2, planetRadius * 0.09);
    ctx.beginPath();
    ctx.ellipse(planetX, planetY, planetRadius * 1.65, planetRadius * 0.48, -0.22, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(planetX, planetY, planetRadius, 0, Math.PI * 2);
  ctx.clip();
  const planetGradient = ctx.createRadialGradient(
    planetX - planetRadius * 0.35,
    planetY - planetRadius * 0.4,
    planetRadius * 0.08,
    planetX,
    planetY,
    planetRadius * 1.2,
  );
  planetGradient.addColorStop(0, terrain.land);
  planetGradient.addColorStop(1, terrain.planet);
  ctx.fillStyle = planetGradient;
  ctx.fillRect(planetX - planetRadius, planetY - planetRadius, planetRadius * 2, planetRadius * 2);
  ctx.fillStyle = "rgba(231, 245, 255, 0.16)";
  ctx.beginPath();
  ctx.ellipse(planetX - planetRadius * 0.12, planetY + planetRadius * 0.08, planetRadius * 0.72, planetRadius * 0.16, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const now = performance.now() / 1000;
  for (const star of stars) {
    const alpha = 0.18 + (Math.sin(now * 2 + star.phase) + 1) * 0.2;
    const point = warpTerrainPoint(star.x * width, star.y * height * 0.8);
    ctx.fillStyle = `rgba(218, 241, 255, ${alpha})`;
    ctx.fillRect(point.x, point.y, star.radius, star.radius);
  }

  const ridgeStart = warpTerrainPoint(0, height * 0.78);
  ctx.beginPath();
  ctx.moveTo(ridgeStart.x, ridgeStart.y);
  for (let x = 0; x <= width + 40; x += 40) {
    const ridge = height * 0.78 + Math.sin(x * 0.025 + level) * height * 0.035;
    const point = warpTerrainPoint(x, ridge);
    ctx.lineTo(point.x, point.y);
  }
  const bottomRight = warpTerrainPoint(width, height);
  const bottomLeft = warpTerrainPoint(0, height);
  ctx.lineTo(bottomRight.x, bottomRight.y);
  ctx.lineTo(bottomLeft.x, bottomLeft.y);
  ctx.closePath();
  ctx.fillStyle = terrain.ground;
  ctx.fill();

  ctx.strokeStyle = terrain.grid;
  ctx.lineWidth = 1;
  for (let i = -6; i <= 6; i++) {
    ctx.beginPath();
    drawWarpedTerrainLine(center + i * 18, horizon, center + i * 84, height);
    ctx.stroke();
  }
  ctx.strokeStyle = `${terrain.glow}36`;
  for (let y = roadOffset - 48; y < height; y += 48) {
    ctx.beginPath();
    drawWarpedTerrainLine(0, y, width, y, 24);
    ctx.stroke();
  }
}

function drawPlayer() {
  ctx.save();
  ctx.translate(player.x + player.width / 2, player.y + player.height / 2);
  const flameLength = 8 + Math.sin(performance.now() / 38) * 3;
  ctx.fillStyle = "#ff9b5b";
  ctx.beginPath();
  ctx.moveTo(-5, player.height / 3);
  ctx.lineTo(0, player.height / 2 + flameLength);
  ctx.lineTo(5, player.height / 3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#d8fcff";
  ctx.beginPath();
  ctx.moveTo(-2, player.height / 3);
  ctx.lineTo(0, player.height / 2 + flameLength * 0.65);
  ctx.lineTo(2, player.height / 3);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 20;
  ctx.shadowColor = "#54eaff";
  ctx.fillStyle = "#72edff";
  ctx.beginPath();
  ctx.moveTo(0, -player.height / 2);
  ctx.lineTo(player.width / 2, player.height / 2);
  ctx.lineTo(0, player.height / 4);
  ctx.lineTo(-player.width / 2, player.height / 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#d8fcff";
  ctx.fillRect(-3, -player.height / 2 - 8, 6, 12);
  if (shieldTimer > 0) {
    const pulse = 1 + Math.sin(performance.now() / 90) * 0.06;
    ctx.strokeStyle = "rgba(247, 255, 132, 0.85)";
    ctx.lineWidth = 2;
    ctx.shadowBlur = 18;
    ctx.shadowColor = "#f7ff84";
    ctx.fillStyle = "#f7ff84";
    ctx.beginPath();
    ctx.ellipse(0, 0, 25 * pulse, 31 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      const angle = performance.now() / 360 + (i * Math.PI * 2) / 3;
      drawStarShape(Math.cos(angle) * 27, Math.sin(angle) * 32, 5, 2.2);
    }
  }
  ctx.restore();
}

function drawStarShape(x, y, outerRadius, innerRadius) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? outerRadius : innerRadius;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const pointX = x + Math.cos(angle) * radius;
    const pointY = y + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(pointX, pointY);
    else ctx.lineTo(pointX, pointY);
  }
  ctx.closePath();
  ctx.fill();
}

function drawAsteroids() {
  for (const asteroid of asteroids) {
    ctx.save();
    ctx.translate(asteroid.x + asteroid.radius, asteroid.y + asteroid.radius);
    ctx.rotate(asteroid.rotation);
    ctx.shadowBlur = 12;
    ctx.shadowColor = "#c98fa9";
    ctx.fillStyle = "#786879";
    ctx.strokeStyle = "#d5b9c9";
    ctx.lineWidth = 2;
    ctx.beginPath();
    asteroid.vertices.forEach((scale, index) => {
      const angle = (index / asteroid.vertices.length) * Math.PI * 2;
      const x = Math.cos(angle) * asteroid.radius * scale;
      const y = Math.sin(angle) * asteroid.radius * scale;
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(35, 25, 45, 0.5)";
    ctx.beginPath();
    ctx.arc(-asteroid.radius * 0.25, -asteroid.radius * 0.15, asteroid.radius * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(asteroid.radius * 0.3, asteroid.radius * 0.22, asteroid.radius * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawCanyonGates() {
  const glow = terrainForLevel().glow;
  for (const gate of canyonGates) {
    const gapLeft = gate.gapX - gate.gapWidth / 2;
    const gapRight = gate.gapX + gate.gapWidth / 2;
    const pulse = 0.65 + Math.sin(gate.phase) * 0.2;
    ctx.save();
    ctx.shadowBlur = 18;
    ctx.shadowColor = glow;
    const wall = ctx.createLinearGradient(0, gate.y, 0, gate.y + gate.height);
    wall.addColorStop(0, "rgba(255, 139, 94, 0.9)");
    wall.addColorStop(0.5, "rgba(132, 47, 54, 0.95)");
    wall.addColorStop(1, "rgba(255, 139, 94, 0.9)");
    ctx.fillStyle = wall;
    ctx.fillRect(0, gate.y, gapLeft, gate.height);
    ctx.fillRect(gapRight, gate.y, width - gapRight, gate.height);
    ctx.strokeStyle = glow;
    ctx.lineWidth = 2;
    ctx.strokeRect(0, gate.y, gapLeft, gate.height);
    ctx.strokeRect(gapRight, gate.y, width - gapRight, gate.height);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = "#fff2c4";
    for (const side of [-1, 1]) {
      const x = gate.gapX + side * gate.gapWidth * 0.37;
      ctx.beginPath();
      ctx.moveTo(x - side * 8, gate.y + gate.height / 2 - 7);
      ctx.lineTo(x + side * 1, gate.y + gate.height / 2);
      ctx.lineTo(x - side * 8, gate.y + gate.height / 2 + 7);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawEnemies() {
  for (const enemy of enemies) {
    ctx.save();
    ctx.translate(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
    ctx.shadowBlur = 12;
    ctx.shadowColor = "#ff557a";
    ctx.fillStyle = "#ff557a";
    ctx.beginPath();
    ctx.moveTo(-enemy.width / 2, -enemy.height / 3);
    ctx.lineTo(0, enemy.height / 2);
    ctx.lineTo(enemy.width / 2, -enemy.height / 3);
    ctx.lineTo(0, -enemy.height / 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawBoss() {
  if (!boss) return;
  ctx.save();
  ctx.shadowBlur = 24;
  ctx.shadowColor = "#ff37a7";
  ctx.fillStyle = "#c52c92";
  ctx.beginPath();
  ctx.moveTo(boss.x + boss.width / 2, boss.y + boss.height);
  ctx.lineTo(boss.x, boss.y + 14);
  ctx.lineTo(boss.x + 15, boss.y);
  ctx.lineTo(boss.x + boss.width - 15, boss.y);
  ctx.lineTo(boss.x + boss.width, boss.y + 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffe6f4";
  ctx.fillRect(boss.x + 23, boss.y + 17, 12, 6);
  ctx.fillRect(boss.x + boss.width - 35, boss.y + 17, 12, 6);
  ctx.restore();
}

function drawBossMinions() {
  for (const minion of bossMinions) {
    const charging = typeof minion.chargeTimer === "number";
    const blinkOff = minion.flicker > 0 && Math.floor(performance.now() / 35) % 2 === 0;
    if (minion.flicker > 0) {
      ctx.save();
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = "#ff65a8";
      ctx.beginPath();
      ctx.arc(minion.previousX + minion.width / 2, minion.previousY + minion.height / 2, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.globalAlpha = blinkOff ? 0.2 : 1;
    ctx.translate(minion.x + minion.width / 2, minion.y + minion.height / 2);
    ctx.rotate(minion.phase);
    ctx.shadowBlur = charging ? 25 : 16;
    ctx.shadowColor = charging ? "#ffc76a" : "#ff4f9d";
    ctx.fillStyle = charging ? "#ffd889" : "#ff5b9e";
    ctx.beginPath();
    ctx.moveTo(0, -minion.height / 2);
    ctx.lineTo(minion.width / 2, minion.height / 3);
    ctx.lineTo(0, minion.height / 2);
    ctx.lineTo(-minion.width / 2, minion.height / 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fff0ce";
    ctx.fillRect(-2, -3, 4, 6);
    if (charging) {
      const progress = 1 - minion.chargeTimer / 0.48;
      ctx.strokeStyle = "#ffe49a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, minion.width * (0.7 + progress * 1.7), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawBlackHole(shot) {
  const centerX = shot.x + shot.width / 2;
  const centerY = shot.y + shot.height / 2;
  if (shot.warning > 0) {
    ctx.save();
    ctx.globalAlpha = 0.3 + Math.sin(performance.now() / 45) * 0.12;
    ctx.strokeStyle = "#be8cff";
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.moveTo(shot.targetX, shot.y + shot.height);
    ctx.lineTo(shot.targetX, height);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(shot.targetX, height - 24, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if (typeof shot.detonationTimer === "number") {
    ctx.save();
    ctx.globalAlpha = 0.45 + Math.sin(performance.now() / 35) * 0.3;
    ctx.strokeStyle = "#ffb5ff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(centerX, centerY, shot.width * (0.65 + (0.52 - shot.detonationTimer) * 1.4), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(shot.phase);
  ctx.shadowBlur = 26;
  ctx.shadowColor = "#9c59ff";
  ctx.fillStyle = "rgba(127, 61, 207, 0.48)";
  ctx.beginPath();
  ctx.arc(0, 0, shot.width * 0.48, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#d5a5ff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, shot.width * 0.62, shot.height * 0.28, 0.35, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(220, 188, 255, 0.8)";
  ctx.beginPath();
  ctx.ellipse(0, 0, shot.width * 0.62, shot.height * 0.28, -0.5, 0, Math.PI * 2);
  ctx.stroke();
  const core = ctx.createRadialGradient(0, 0, 2, 0, 0, shot.width * 0.34);
  core.addColorStop(0, "#05030c");
  core.addColorStop(0.7, "#160a2c");
  core.addColorStop(1, "rgba(45, 18, 83, 0.85)");
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, shot.width * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawExplosions() {
  for (const explosion of explosions) {
    const alpha = Math.max(0, explosion.life / explosion.maxLife);
    const minionBlast = explosion.kind === "minion";
    ctx.save();
    ctx.globalAlpha = alpha * 0.55;
    const blast = ctx.createRadialGradient(
      explosion.x,
      explosion.y,
      Math.max(1, explosion.radius * 0.25),
      explosion.x,
      explosion.y,
      explosion.radius,
    );
    blast.addColorStop(
      0,
      minionBlast ? "rgba(255, 209, 137, 0.15)" : "rgba(201, 140, 255, 0.15)",
    );
    blast.addColorStop(
      0.75,
      minionBlast ? "rgba(255, 101, 100, 0.28)" : "rgba(143, 75, 255, 0.28)",
    );
    blast.addColorStop(
      1,
      minionBlast ? "rgba(255, 232, 179, 0.78)" : "rgba(240, 198, 255, 0.72)",
    );
    ctx.fillStyle = blast;
    ctx.beginPath();
    ctx.arc(explosion.x, explosion.y, explosion.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = minionBlast ? "#ffe8b3" : "#e3c2ff";
    ctx.lineWidth = 3;
    ctx.shadowBlur = 18;
    ctx.shadowColor = minionBlast ? "#ff655e" : "#a85cff";
    ctx.beginPath();
    ctx.arc(explosion.x, explosion.y, explosion.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawItems() {
  for (const bullet of bullets) {
    ctx.fillStyle = "#a9f8ff";
    ctx.shadowBlur = 12;
    ctx.shadowColor = "#54eaff";
    ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);
  }
  ctx.shadowBlur = 0;
  for (const shot of enemyBullets) {
    if (shot.type === "blackhole") {
      drawBlackHole(shot);
    } else {
      ctx.fillStyle = "#ff6dba";
      ctx.shadowBlur = 12;
      ctx.shadowColor = "#ff6dba";
      ctx.fillRect(shot.x, shot.y, shot.width, shot.height);
      ctx.shadowBlur = 0;
    }
  }
  for (const powerup of powerups) {
    ctx.save();
    ctx.translate(powerup.x, powerup.y);
    ctx.rotate(powerup.phase);
    if (powerup.type === "star") {
      ctx.shadowBlur = 22;
      ctx.shadowColor = "#f7ff84";
      ctx.fillStyle = "#fff68a";
      drawStarShape(0, 0, powerup.radius, powerup.radius * 0.48);
      ctx.fillStyle = "#ffffff";
      drawStarShape(0, 0, powerup.radius * 0.42, powerup.radius * 0.2);
    } else {
      ctx.shadowBlur = 18;
      ctx.shadowColor = "#ffe66d";
      ctx.fillStyle = "#ffe66d";
      ctx.fillRect(-powerup.radius, -powerup.radius, powerup.radius * 2, powerup.radius * 2);
      ctx.fillStyle = "#30264b";
      ctx.font = "bold 16px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("+", 0, 0);
    }
    ctx.restore();
  }
  ctx.shadowBlur = 0;
}

function drawParticles() {
  ctx.save();
  for (const particle of particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.shadowBlur = 12;
    ctx.shadowColor = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function draw() {
  drawRoad();
  drawSuctionWells();
  drawAsteroids();
  drawCanyonGates();
  drawEnemies();
  drawBoss();
  drawBossMinions();
  drawItems();
  drawExplosions();
  drawParticles();
  drawPlayer();
}

function loop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.032);
  lastTime = now;
  update(dt);
  draw();
  if (running) animationId = requestAnimationFrame(loop);
}

window.addEventListener("resize", resize);
window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (key === "arrowleft" || key === "a") keys.left = true;
  if (key === "arrowright" || key === "d") keys.right = true;
  if (key === "arrowup" || key === "w") keys.up = true;
  if (key === "arrowdown" || key === "s") keys.down = true;
  if (key.startsWith("arrow")) event.preventDefault();
  if ((key === "enter" || key === " ") && !running) start();
});
window.addEventListener("keyup", (event) => {
  const key = event.key.toLowerCase();
  if (key === "arrowleft" || key === "a") keys.left = false;
  if (key === "arrowright" || key === "d") keys.right = false;
  if (key === "arrowup" || key === "w") keys.up = false;
  if (key === "arrowdown" || key === "s") keys.down = false;
});

document.querySelectorAll("[data-key]").forEach((button) => {
  const key = button.dataset.key;
  const press = (event) => {
    event.preventDefault();
    keys[key] = true;
  };
  const release = (event) => {
    event.preventDefault();
    keys[key] = false;
  };
  button.addEventListener("pointerdown", press);
  button.addEventListener("pointerup", release);
  button.addEventListener("pointerleave", release);
  button.addEventListener("pointercancel", release);
});

startButton.addEventListener("click", start);
resize();
draw();
