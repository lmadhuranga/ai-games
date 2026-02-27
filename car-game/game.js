const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const overlay = document.getElementById('start-overlay');
const startBtn = document.getElementById('start-btn');
const gameWrap = document.getElementById('game-wrap');

const WIDTH = 960;
const HEIGHT = 540;
const DT = 1 / 60;
const ROAD_X = 220;
const ROAD_W = 520;
const LANE_COUNT = 4;
const LANE_W = ROAD_W / LANE_COUNT;
const LANE_CENTERS = Array.from({ length: LANE_COUNT }, (_, i) => ROAD_X + LANE_W * (i + 0.5));

const state = {
  mode: 'menu',
  score: 0,
  targetScore: 8,
  timeLeft: 60,
  roadOffset: 0,
  keys: new Set(),
  player: {
    lane: 1,
    x: LANE_CENTERS[1],
    y: 448,
    w: 64,
    h: 96,
    speedY: 0,
    boostCooldown: 0,
    boostWindow: 0,
  },
  traffic: [],
  fuel: [],
  trafficCooldown: 0,
  fuelCooldown: 0,
  trafficPatternIndex: 0,
  fuelPatternIndex: 0,
};

const trafficPattern = [2, 0, 3, 1, 2, 3, 0, 1, 2, 0];
const fuelPattern = [1, 2, 1, 3, 0, 2, 1, 0, 3, 2];

function resetGame() {
  state.mode = 'playing';
  state.score = 0;
  state.timeLeft = 60;
  state.roadOffset = 0;
  state.keys.clear();
  state.player.lane = 1;
  state.player.x = LANE_CENTERS[1];
  state.player.y = 448;
  state.player.boostCooldown = 0;
  state.player.boostWindow = 0;
  state.traffic = [];
  state.fuel = [];
  state.trafficCooldown = 0.4;
  state.fuelCooldown = 0.7;
  state.trafficPatternIndex = 0;
  state.fuelPatternIndex = 0;
}

function laneToX(lane) {
  const safeLane = Math.max(0, Math.min(LANE_COUNT - 1, lane));
  return LANE_CENTERS[safeLane];
}

function spawnTraffic() {
  let lane = trafficPattern[state.trafficPatternIndex % trafficPattern.length];
  if (lane === state.player.lane) {
    lane = (lane + 1) % LANE_COUNT;
  }
  state.trafficPatternIndex += 1;
  state.traffic.push({
    lane,
    x: laneToX(lane),
    y: -120,
    w: 62,
    h: 98,
    speed: 270 + (state.score % 4) * 12,
  });
}

function spawnFuel() {
  const lane = fuelPattern[state.fuelPatternIndex % fuelPattern.length];
  state.fuelPatternIndex += 1;
  state.fuel.push({
    lane,
    x: laneToX(lane),
    y: -60,
    r: 18,
    speed: 240,
  });
}

function overlapRect(a, b) {
  return (
    Math.abs(a.x - b.x) * 2 < a.w + b.w &&
    Math.abs(a.y - b.y) * 2 < a.h + b.h
  );
}

function overlapFuel(car, fuel) {
  const dx = Math.abs(car.x - fuel.x);
  const dy = Math.abs(car.y - fuel.y);
  return dx < car.w * 0.42 + fuel.r && dy < car.h * 0.45 + fuel.r;
}

function updatePlayer(dt) {
  if (state.keys.has('ArrowLeft') || state.keys.has('KeyA')) {
    state.player.lane -= 1;
    state.keys.delete('ArrowLeft');
    state.keys.delete('KeyA');
  }
  if (state.keys.has('ArrowRight') || state.keys.has('KeyD')) {
    state.player.lane += 1;
    state.keys.delete('ArrowRight');
    state.keys.delete('KeyD');
  }
  state.player.lane = Math.max(0, Math.min(LANE_COUNT - 1, state.player.lane));
  const targetX = laneToX(state.player.lane);
  state.player.x += (targetX - state.player.x) * Math.min(1, dt * 22);

  state.player.boostCooldown = Math.max(0, state.player.boostCooldown - dt);
  state.player.boostWindow = Math.max(0, state.player.boostWindow - dt);
}

function updateWorld(dt) {
  const boostFactor = state.player.boostWindow > 0 ? 1.35 : 1;
  state.roadOffset += 360 * boostFactor * dt;
  if (state.roadOffset > 42) state.roadOffset -= 42;

  state.trafficCooldown -= dt;
  if (state.trafficCooldown <= 0) {
    spawnTraffic();
    state.trafficCooldown = 0.58;
  }

  state.fuelCooldown -= dt;
  if (state.fuelCooldown <= 0) {
    spawnFuel();
    state.fuelCooldown = 1.25;
  }

  for (const car of state.traffic) {
    car.y += car.speed * boostFactor * dt;
  }
  for (const fuel of state.fuel) {
    fuel.y += fuel.speed * boostFactor * dt;
  }

  const remainingTraffic = [];
  for (const car of state.traffic) {
    if (car.y < HEIGHT + 130) {
      remainingTraffic.push(car);
    } else {
      state.score += 1;
    }
  }
  state.traffic = remainingTraffic;
  state.fuel = state.fuel.filter((item) => item.y < HEIGHT + 80);
}

function checkCollisions() {
  const playerBox = { x: state.player.x, y: state.player.y, w: state.player.w, h: state.player.h };

  for (const enemy of state.traffic) {
    const enemyBox = { x: enemy.x, y: enemy.y, w: enemy.w, h: enemy.h };
    if (overlapRect(playerBox, enemyBox)) {
      state.mode = 'lose';
      overlay.style.display = 'grid';
      startBtn.textContent = 'Retry Race';
      return;
    }
  }

  const remainingFuel = [];
  for (const item of state.fuel) {
    if (overlapFuel(playerBox, item)) {
      state.score += 1;
    } else {
      remainingFuel.push(item);
    }
  }
  state.fuel = remainingFuel;

  if (state.score >= state.targetScore) {
    state.mode = 'win';
    overlay.style.display = 'grid';
    startBtn.textContent = 'Race Again';
  }
}

function update(dt) {
  if (state.mode !== 'playing') return;

  updatePlayer(dt);
  updateWorld(dt);
  checkCollisions();

  state.timeLeft = Math.max(0, state.timeLeft - dt);
  if (state.timeLeft === 0 && state.mode === 'playing') {
    state.mode = 'lose';
    overlay.style.display = 'grid';
    startBtn.textContent = 'Retry Race';
  }
}

function drawBackground() {
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, '#89d0ff');
  sky.addColorStop(1, '#d6f0ff');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.fillStyle = '#7bc17e';
  ctx.fillRect(0, 0, ROAD_X, HEIGHT);
  ctx.fillRect(ROAD_X + ROAD_W, 0, WIDTH - (ROAD_X + ROAD_W), HEIGHT);

  ctx.fillStyle = '#3a3f47';
  ctx.fillRect(ROAD_X, 0, ROAD_W, HEIGHT);

  ctx.strokeStyle = '#dce6ef';
  ctx.lineWidth = 3;
  for (let lane = 1; lane < LANE_COUNT; lane++) {
    const x = ROAD_X + lane * LANE_W;
    for (let y = -42 + state.roadOffset; y < HEIGHT + 42; y += 42) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 24);
      ctx.stroke();
    }
  }
}

function drawCarBody(x, y, w, h, color, accent) {
  ctx.fillStyle = color;
  ctx.fillRect(x - w / 2, y - h / 2, w, h);
  ctx.fillStyle = accent;
  ctx.fillRect(x - w * 0.3, y - h * 0.28, w * 0.6, h * 0.2);
  ctx.fillStyle = '#1a222f';
  ctx.fillRect(x - w * 0.44, y - h * 0.38, w * 0.18, h * 0.16);
  ctx.fillRect(x + w * 0.26, y - h * 0.38, w * 0.18, h * 0.16);
  ctx.fillRect(x - w * 0.44, y + h * 0.22, w * 0.18, h * 0.16);
  ctx.fillRect(x + w * 0.26, y + h * 0.22, w * 0.18, h * 0.16);
}

function drawFuel(item) {
  ctx.fillStyle = '#f6bd2c';
  ctx.beginPath();
  ctx.arc(item.x, item.y, item.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7f5a0a';
  ctx.fillRect(item.x - 6, item.y - 4, 12, 8);
}

function drawEntities() {
  for (const enemy of state.traffic) {
    drawCarBody(enemy.x, enemy.y, enemy.w, enemy.h, '#d74d4d', '#ffd7d7');
  }
  for (const item of state.fuel) {
    drawFuel(item);
  }

  const playerColor = state.player.boostWindow > 0 ? '#2aa0f6' : '#1a65cc';
  drawCarBody(state.player.x, state.player.y, state.player.w, state.player.h, playerColor, '#daf0ff');
}

function drawHud() {
  ctx.fillStyle = 'rgba(12, 37, 62, 0.86)';
  ctx.fillRect(16, 14, 290, 92);
  ctx.fillStyle = '#eef8ff';
  ctx.font = 'bold 30px Trebuchet MS';
  ctx.fillText(`Score: ${state.score}/${state.targetScore}`, 24, 52);
  ctx.font = '26px Trebuchet MS';
  ctx.fillText(`Time: ${state.timeLeft.toFixed(1)}s`, 24, 86);
}

function drawEndMessage() {
  if (state.mode === 'playing' || state.mode === 'menu') return;
  ctx.fillStyle = 'rgba(7, 27, 44, 0.78)';
  ctx.fillRect(260, 180, 440, 180);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 56px Trebuchet MS';
  ctx.fillText(state.mode === 'win' ? 'Race Clear' : 'Crashed', WIDTH / 2, 258);
  ctx.font = '33px Trebuchet MS';
  ctx.fillText('Press Start to race again', WIDTH / 2, 308);
  ctx.textAlign = 'left';
}

function render() {
  drawBackground();
  drawEntities();
  drawHud();
  drawEndMessage();
}

function tick() {
  update(DT);
  render();
  requestAnimationFrame(tick);
}

function triggerBoost() {
  if (state.mode !== 'playing') return;
  if (state.player.boostCooldown > 0) return;
  state.player.boostWindow = 0.65;
  state.player.boostCooldown = 2;
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    gameWrap.requestFullscreen?.();
  } else {
    document.exitFullscreen?.();
  }
}

window.addEventListener('keydown', (event) => {
  state.keys.add(event.code);
  if (event.code === 'Space') {
    triggerBoost();
    event.preventDefault();
  }
  if (event.code === 'KeyF') {
    toggleFullscreen();
  }
  if (event.code === 'Escape' && document.fullscreenElement) {
    document.exitFullscreen?.();
  }
});

window.addEventListener('keyup', (event) => {
  state.keys.delete(event.code);
});

startBtn.addEventListener('click', () => {
  resetGame();
  overlay.style.display = 'none';
});

function renderGameToText() {
  const payload = {
    coordinateSystem: 'origin=(0,0) top-left, +x right, +y down, units are canvas pixels',
    mode: state.mode,
    score: state.score,
    targetScore: state.targetScore,
    timeLeft: Number(state.timeLeft.toFixed(2)),
    player: {
      lane: state.player.lane,
      x: Number(state.player.x.toFixed(1)),
      y: Number(state.player.y.toFixed(1)),
      width: state.player.w,
      height: state.player.h,
      boostCooldown: Number(state.player.boostCooldown.toFixed(2)),
      boostWindow: Number(state.player.boostWindow.toFixed(2)),
    },
    traffic: state.traffic.map((car) => ({
      lane: car.lane,
      x: Number(car.x.toFixed(1)),
      y: Number(car.y.toFixed(1)),
      width: car.w,
      height: car.h,
      speed: car.speed,
    })),
    fuel: state.fuel.map((item) => ({
      lane: item.lane,
      x: Number(item.x.toFixed(1)),
      y: Number(item.y.toFixed(1)),
      radius: item.r,
      speed: item.speed,
    })),
    controls: 'move=left/right arrows or a/d, boost=space, fullscreen=f',
  };
  return JSON.stringify(payload);
}

window.render_game_to_text = renderGameToText;
window.advanceTime = (ms) => {
  const steps = Math.max(1, Math.round(ms / (1000 / 60)));
  for (let i = 0; i < steps; i++) {
    update(DT);
  }
  render();
};

render();
requestAnimationFrame(tick);
