import { applyMove, canMove, hasWon, newBoard, swipeDirection } from './logic.js';

const boardEl = document.querySelector('#board');
const scoreEl = document.querySelector('#score');
const bestEl = document.querySelector('#best');
const statusEl = document.querySelector('#status');
const newGameEl = document.querySelector('#new-game');
const overlayEl = document.querySelector('#overlay');
const overlayTitleEl = document.querySelector('#overlay-title');
const overlayTextEl = document.querySelector('#overlay-text');
const keepGoingEl = document.querySelector('#keep-going');
const restartOverlayEl = document.querySelector('#restart-overlay');

const BEST_KEY = 'games.2048.best';
const SWIPE_MIN = 24;

let board;
let score = 0;
let best = loadBest();
let reached2048 = false;
let keepPlaying = false;
let gameOver = false;
let overlayOpen = false;
let dragStart = null;

function loadBest() {
  try {
    const stored = Number(localStorage.getItem(BEST_KEY));
    return Number.isFinite(stored) && stored > 0 ? stored : 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be blocked; the session score still works.
  }
}

// Continuous cool-to-warm range as tile values grow: 2 is blue, 2048 is gold.
function paintTile(cell, value) {
  const step = Math.min(Math.max(Math.log2(value) - 1, 0), 11);
  const hue = Math.round(208 - step * 17);
  const saturation = Math.round(38 + Math.min(step, 7) * 3.5);
  const lightness = (23 + step * 1.2).toFixed(1);

  cell.style.setProperty('--tile-h', String(hue));
  cell.style.setProperty('--tile-s', `${saturation}%`);
  cell.style.setProperty('--tile-l', `${lightness}%`);
  if (value >= 1024) cell.classList.add('tile--high');
  if (value >= 2048) cell.classList.add('tile--max');
}

function updateStatus() {
  if (gameOver) {
    statusEl.textContent = `Game over. Final score ${score}.`;
  } else if (reached2048 && !keepPlaying) {
    statusEl.textContent = 'You reached 2048!';
  } else {
    statusEl.textContent = '';
  }
}

function render({ slides = [], spawned = null, initial = false } = {}) {
  const byTarget = new Map(slides.map((slide) => [slide.to.join(','), slide]));
  const cells = [];

  board.forEach((row, r) => {
    row.forEach((value, c) => {
      const cell = document.createElement('div');
      cell.className = 'tile';

      if (value === 0) {
        cell.classList.add('tile--empty');
        cells.push(cell);
        return;
      }

      cell.classList.add(
        'tile--filled',
        `tile--len-${Math.min(String(value).length, 5)}`,
      );
      cell.dataset.value = String(value);
      paintTile(cell, value);

      const face = document.createElement('div');
      face.className = 'tile-face';
      face.textContent = String(value);
      cell.append(face);

      if (initial || (spawned && spawned[0] === r && spawned[1] === c)) {
        cell.classList.add('tile--spawn');
      }

      const slide = byTarget.get(`${r},${c}`);
      if (slide) {
        const dx = slide.from[1] - c;
        const dy = slide.from[0] - r;
        if (dx !== 0 || dy !== 0) {
          cell.style.setProperty('--dx', String(dx));
          cell.style.setProperty('--dy', String(dy));
          cell.classList.add('tile--slide');
        }
        if (slide.merged) cell.classList.add('tile--merge');
      }

      cells.push(cell);
    });
  });

  boardEl.replaceChildren(...cells);
  scoreEl.textContent = String(score);
  bestEl.textContent = String(best);
  updateStatus();
}

function updateOverlay() {
  const winning = reached2048 && !keepPlaying;

  if (!gameOver && !winning) {
    if (overlayOpen) {
      overlayEl.hidden = true;
      overlayOpen = false;
      boardEl.focus();
    }
    return;
  }

  overlayTitleEl.textContent = gameOver ? 'Game over' : 'You win!';
  overlayTextEl.textContent = gameOver
    ? `Final score ${score}. Start a new run?`
    : `You made 2048 with ${score} points. Keep going for a higher score.`;
  keepGoingEl.hidden = gameOver;
  restartOverlayEl.classList.toggle('btn--primary', gameOver);
  overlayEl.hidden = false;

  if (!overlayOpen) {
    overlayOpen = true;
    (gameOver ? restartOverlayEl : keepGoingEl).focus();
  }
}

function closeOverlay(restoreFocus = false) {
  if (!overlayOpen) {
    overlayEl.hidden = true;
    return;
  }
  overlayEl.hidden = true;
  overlayOpen = false;
  if (restoreFocus) boardEl.focus();
}

function nudge() {
  boardEl.classList.remove('board--nudge');
  void boardEl.offsetWidth;
  boardEl.classList.add('board--nudge');
}

function bumpScore() {
  scoreEl.classList.remove('score--bump');
  void scoreEl.offsetWidth;
  scoreEl.classList.add('score--bump');
}

function play(direction) {
  if (gameOver || overlayOpen) return;

  const result = applyMove(board, direction);
  if (!result.moved) {
    nudge();
    return;
  }

  board = result.board;
  score += result.gained;
  if (score > best) {
    best = score;
    saveBest(best);
  }
  if (hasWon(board)) reached2048 = true;
  gameOver = !canMove(board);

  render({ slides: result.slides, spawned: result.spawned });
  if (result.gained > 0) bumpScore();
  updateOverlay();
}

function start() {
  board = newBoard();
  score = 0;
  reached2048 = false;
  keepPlaying = false;
  gameOver = false;
  closeOverlay(true);
  render({ initial: true });
}

const KEYS = {
  arrowleft: 'left',
  arrowright: 'right',
  arrowup: 'up',
  arrowdown: 'down',
  a: 'left',
  d: 'right',
  w: 'up',
  s: 'down',
};

window.addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const direction = KEYS[event.key.toLowerCase()];
  if (!direction) return;
  event.preventDefault();
  play(direction);
});

boardEl.addEventListener('pointerdown', (event) => {
  if (overlayOpen) return;
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  event.preventDefault();
  dragStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
});

window.addEventListener('pointerup', (event) => {
  if (!dragStart || event.pointerId !== dragStart.id) return;
  const dx = event.clientX - dragStart.x;
  const dy = event.clientY - dragStart.y;
  dragStart = null;
  const direction = swipeDirection(dx, dy, SWIPE_MIN);
  if (direction) play(direction);
});

window.addEventListener('pointercancel', () => {
  dragStart = null;
});

newGameEl.addEventListener('click', start);
restartOverlayEl.addEventListener('click', start);
keepGoingEl.addEventListener('click', () => {
  keepPlaying = true;
  closeOverlay(true);
  updateStatus();
  updateOverlay();
});

start();
