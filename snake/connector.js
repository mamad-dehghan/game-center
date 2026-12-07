import {
  COLS,
  ROWS,
  createGame,
  step,
  swipeDirection,
  turn,
} from './logic.js';

const canvas = document.querySelector('#board');
const ctx = canvas.getContext('2d');
const statusEl = document.querySelector('#status');
const scoreEl = document.querySelector('#score');
const bestEl = document.querySelector('#best');
const pauseEl = document.querySelector('#pause');
const newGameEl = document.querySelector('#new-game');
const speedEl = document.querySelector('#speed');
const speedLabelEl = document.querySelector('#speed-label');

const CELL = 20;
const BOARD_PX = COLS * CELL;
const SWIPE_MIN = 24;
const IMMEDIATE_COOLDOWN_MS = 60;
const BEST_KEY = 'games.snake.best';
const KEYS = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  w: 'up',
  s: 'down',
  a: 'left',
  d: 'right',
};
const DPAD = document.querySelectorAll('.dpad-btn');
const dpr = Math.min(window.devicePixelRatio || 1, 2);
const reducedMotion = window.matchMedia(
  '(prefers-reduced-motion: reduce)',
).matches;

canvas.width = BOARD_PX * dpr;
canvas.height = BOARD_PX * dpr;
ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

let state = createGame();
let running = false;
let started = false;
let timer = null;
let tickMs = Number(speedEl.value);
let best = loadBest();
let fromSnake = state.snake;
let toSnake = state.snake;
let tickStart = performance.now();
let lastStepAt = -Infinity;
let dragStart = null;

function loadBest() {
  try {
    const stored = Number(localStorage.getItem(BEST_KEY));
    return Number.isFinite(stored) && stored > 0 ? stored : null;
  } catch {
    return null;
  }
}

function saveBest(value) {
  try {
    localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be blocked; the session still works.
  }
}

function bump(el) {
  el.classList.remove('stat--bump');
  void el.offsetWidth;
  el.classList.add('stat--bump');
}

function updateBest() {
  if (state.score > (best ?? 0)) {
    best = state.score;
    saveBest(best);
    bump(bestEl);
  }
}

function updateUi() {
  scoreEl.textContent = String(state.score);
  bestEl.textContent = best === null ? '—' : String(best);
  speedLabelEl.textContent = `${tickMs}ms`;

  let text;
  if (state.status === 'over') text = 'Game over';
  else if (state.status === 'won') text = 'You win!';
  else {
    const digesting = state.pellets?.length ?? 0;
    text = `${running ? 'Running' : 'Paused'} · Length ${state.snake.length}${
      digesting > 0 ? ` · Digesting ${digesting}` : ''
    }`;
  }
  statusEl.textContent = text;
  statusEl.classList.toggle('status--running', running);
  canvas.setAttribute('aria-label', `Snake board. ${text}`);

  pauseEl.textContent = running
    ? 'Pause'
    : state.status === 'playing'
      ? started
        ? 'Resume'
        : 'Start'
      : 'Restart';
}

function stopTimer() {
  if (timer !== null) clearInterval(timer);
  timer = null;
  running = false;
}

function advance() {
  const before = state;
  state = step(state);
  if (state !== before) {
    fromSnake = before.snake;
    toSnake = state.snake;
    tickStart = performance.now();
  }
  lastStepAt = performance.now();
  updateBest();
  if (state.status !== 'playing') stopTimer();
  updateUi();
}

function tick() {
  advance();
}

function startRunning() {
  if (state.status !== 'playing' || running) return;
  running = true;
  started = true;
  fromSnake = state.snake;
  toSnake = state.snake;
  tickStart = performance.now();
  timer = setInterval(tick, tickMs);
  updateUi();
}

function pauseRunning() {
  stopTimer();
  fromSnake = state.snake;
  toSnake = state.snake;
  updateUi();
}

function togglePause() {
  if (state.status !== 'playing') {
    newGame();
    return;
  }
  if (running) pauseRunning();
  else startRunning();
}

function newGame() {
  stopTimer();
  started = false;
  state = createGame();
  fromSnake = state.snake;
  toSnake = state.snake;
  tickStart = performance.now();
  lastStepAt = -Infinity;
  updateUi();
}

function handleDirection(direction) {
  if (state.status !== 'playing') return;

  const next = turn(state, direction);
  const changed = next !== state;
  if (!changed && direction !== state.direction) return;
  if (running && !changed) return;

  state = next;
  const canStep =
    !running ||
    performance.now() - lastStepAt >= IMMEDIATE_COOLDOWN_MS;
  const stepped = canStep;

  if (canStep) advance();
  if (state.status !== 'playing') return;

  if (!running) {
    running = true;
    started = true;
    timer = setInterval(tick, tickMs);
  } else if (stepped) {
    clearInterval(timer);
    timer = setInterval(tick, tickMs);
  }
  updateUi();
}

function isControl(target) {
  return target instanceof Element && target.closest('button, a, input, select');
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.rect(x, y, w, h);
  }
  ctx.fill();
}

function draw(now) {
  const progress =
    running && !reducedMotion
      ? Math.min(1, (now - tickStart) / tickMs)
      : 1;

  const bg = ctx.createRadialGradient(110, 80, 20, 200, 200, 300);
  bg.addColorStop(0, '#122029');
  bg.addColorStop(1, '#080c11');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, BOARD_PX, BOARD_PX);

  ctx.strokeStyle = 'rgba(88, 145, 155, 0.12)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= COLS; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * CELL + 0.5, 0);
    ctx.lineTo(i * CELL + 0.5, BOARD_PX);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * CELL + 0.5);
    ctx.lineTo(BOARD_PX, i * CELL + 0.5);
    ctx.stroke();
  }

  if (state.food) {
    const pulse = reducedMotion ? 0 : Math.sin(now / 220) * 1.5;
    ctx.beginPath();
    ctx.arc(
      state.food.x * CELL + CELL / 2,
      state.food.y * CELL + CELL / 2,
      CELL * 0.28 + pulse,
      0,
      Math.PI * 2,
    );
    ctx.fillStyle = '#ff7b6b';
    ctx.shadowColor = 'rgba(255, 100, 85, 0.8)';
    ctx.shadowBlur = 14;
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  const segments = toSnake.map((part, index) => {
    const from =
      fromSnake[index] ?? fromSnake[fromSnake.length - 1] ?? part;
    return {
      x: from.x + (part.x - from.x) * progress,
      y: from.y + (part.y - from.y) * progress,
    };
  });

  for (let i = segments.length - 1; i >= 0; i -= 1) {
    const segment = segments[i];
    const t = segments.length > 1 ? i / (segments.length - 1) : 0;
    ctx.fillStyle =
      i === 0
        ? '#a8ffd0'
        : `hsl(${158 - t * 24} 72% ${58 - t * 20}%)`;
    ctx.shadowColor = 'rgba(80, 230, 165, 0.45)';
    ctx.shadowBlur = i === 0 ? 14 : 7;
    roundRect(
      segment.x * CELL + 2,
      segment.y * CELL + 2,
      CELL - 4,
      CELL - 4,
      6,
    );
    ctx.shadowBlur = 0;
  }

  for (const index of state.pellets ?? []) {
    const segment = segments[index];
    if (!segment) continue;
    ctx.beginPath();
    ctx.arc(
      segment.x * CELL + CELL / 2,
      segment.y * CELL + CELL / 2,
      CELL * 0.23,
      0,
      Math.PI * 2,
    );
    ctx.fillStyle = '#ffd27a';
    ctx.shadowColor = 'rgba(255, 210, 122, 0.85)';
    ctx.shadowBlur = 9;
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  const head = segments[0];
  if (head) {
    const delta = {
      up: [0, -1],
      down: [0, 1],
      left: [-1, 0],
      right: [1, 0],
    }[state.direction];
    const cx = head.x * CELL + CELL / 2;
    const cy = head.y * CELL + CELL / 2;
    const px = -delta[1];
    const py = delta[0];
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(
        cx + px * side * 3.5 + delta[0] * 3,
        cy + py * side * 3.5 + delta[1] * 3,
        2.2,
        0,
        Math.PI * 2,
      );
      ctx.fillStyle = '#07130e';
      ctx.fill();
    }
  }

  if (state.status !== 'playing') {
    ctx.fillStyle = 'rgba(6, 10, 15, 0.74)';
    ctx.fillRect(0, 0, BOARD_PX, BOARD_PX);
    ctx.fillStyle = '#e8f6ee';
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      state.status === 'won' ? 'YOU WIN!' : 'GAME OVER',
      BOARD_PX / 2,
      BOARD_PX / 2 - 6,
    );
    ctx.fillStyle = '#9fb3aa';
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText(
      `Score ${state.score}`,
      BOARD_PX / 2,
      BOARD_PX / 2 + 24,
    );
  }
}

function frame(now) {
  draw(now);
  requestAnimationFrame(frame);
}

canvas.addEventListener('pointerdown', (event) => {
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  event.preventDefault();
  dragStart = {
    id: event.pointerId,
    x: event.clientX,
    y: event.clientY,
  };
});

window.addEventListener('pointerup', (event) => {
  if (!dragStart || event.pointerId !== dragStart.id) return;

  const dx = event.clientX - dragStart.x;
  const dy = event.clientY - dragStart.y;
  dragStart = null;
  const direction = swipeDirection(dx, dy, SWIPE_MIN);
  if (direction) handleDirection(direction);
});

window.addEventListener('pointercancel', () => {
  dragStart = null;
});

window.addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (isControl(event.target)) return;

  if (event.key === ' ') {
    event.preventDefault();
    togglePause();
    return;
  }

  const direction = KEYS[event.key] ?? KEYS[event.key.toLowerCase()];
  if (!direction) return;
  event.preventDefault();
  handleDirection(direction);
});

speedEl.addEventListener('input', () => {
  tickMs = Number(speedEl.value);
  speedLabelEl.textContent = `${tickMs}ms`;
  if (running) {
    clearInterval(timer);
    timer = setInterval(tick, tickMs);
    fromSnake = state.snake;
    toSnake = state.snake;
    tickStart = performance.now();
  }
});

pauseEl.addEventListener('click', () => {
  togglePause();
  pauseEl.blur();
});

newGameEl.addEventListener('click', () => {
  newGame();
  newGameEl.blur();
});

DPAD.forEach((button) => {
  button.addEventListener('click', () => {
    handleDirection(button.dataset.dir);
    button.blur();
  });
});

updateUi();
requestAnimationFrame(frame);
