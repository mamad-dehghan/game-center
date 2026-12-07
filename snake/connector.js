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
const pauseEl = document.querySelector('#pause');
const newGameEl = document.querySelector('#new-game');

const CELL = 20;
const TICK_MS = 130;
const SWIPE_MIN = 24;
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

let state = createGame();
let running = false;
let started = false;
let timer = null;
let dragStart = null;

function drawBoard() {
  ctx.fillStyle = '#0f1115';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#1b2029';
  ctx.lineWidth = 1;
  for (let i = 0; i <= COLS; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * CELL + 0.5, 0);
    ctx.lineTo(i * CELL + 0.5, ROWS * CELL);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * CELL + 0.5);
    ctx.lineTo(COLS * CELL, i * CELL + 0.5);
    ctx.stroke();
  }

  if (state.food) {
    ctx.beginPath();
    ctx.arc(
      state.food.x * CELL + CELL / 2,
      state.food.y * CELL + CELL / 2,
      CELL * 0.3,
      0,
      Math.PI * 2,
    );
    ctx.fillStyle = '#ff7b6b';
    ctx.fill();
  }

  state.snake.forEach((part, index) => {
    ctx.fillStyle = index === 0 ? '#8db4ff' : '#4d76b8';
    ctx.fillRect(
      part.x * CELL + 1,
      part.y * CELL + 1,
      CELL - 2,
      CELL - 2,
    );
  });

  for (const index of state.pellets ?? []) {
    const part = state.snake[index];
    if (!part) continue;
    ctx.beginPath();
    ctx.arc(
      part.x * CELL + CELL / 2,
      part.y * CELL + CELL / 2,
      CELL * 0.23,
      0,
      Math.PI * 2,
    );
    ctx.fillStyle = '#ffd27a';
    ctx.shadowColor = 'rgba(255, 210, 122, 0.8)';
    ctx.shadowBlur = 8;
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  if (state.status !== 'playing') {
    ctx.fillStyle = 'rgba(8, 11, 16, 0.72)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#e8eaf0';
    ctx.font = '700 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      state.status === 'won' ? 'YOU WIN!' : 'GAME OVER',
      canvas.width / 2,
      canvas.height / 2 - 6,
    );
    ctx.fillStyle = '#9aa0ad';
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText(
      `Score ${state.score}`,
      canvas.width / 2,
      canvas.height / 2 + 24,
    );
  }
}

function updateUi() {
  let text;
  if (state.status === 'over') text = `Game over · Score ${state.score}`;
  else if (state.status === 'won') text = `You win! · Score ${state.score}`;
  else {
    const digesting = state.pellets?.length ?? 0;
    text = `${running ? 'Running' : 'Paused'} · Score ${state.score} · Length ${state.snake.length}${
      digesting > 0 ? ` · Digesting ${digesting}` : ''
    }`;
  }
  statusEl.textContent = text;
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

function tick() {
  state = step(state);
  if (state.status !== 'playing') stopTimer();
  drawBoard();
  updateUi();
}

function startRunning() {
  if (state.status !== 'playing' || running) return;
  running = true;
  started = true;
  timer = setInterval(tick, TICK_MS);
  updateUi();
}

function pauseRunning() {
  stopTimer();
  drawBoard();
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
  drawBoard();
  updateUi();
}

function handleDirection(direction) {
  if (state.status !== 'playing') return;
  const next = turn(state, direction);
  const valid = next !== state || direction === state.direction;
  if (!valid) return;

  state = next;
  if (!running) startRunning();
}

function isControl(target) {
  return target instanceof Element && target.closest('button, a, input, select');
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

pauseEl.addEventListener('click', () => {
  togglePause();
  pauseEl.blur();
});

newGameEl.addEventListener('click', () => {
  newGame();
  newGameEl.blur();
});

drawBoard();
updateUi();
