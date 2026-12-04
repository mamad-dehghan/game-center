import {
  SIZE,
  canSlideTo,
  emptyCell,
  isSolved,
  moveBlank,
  shuffle,
  slideTo,
  swipeDirection,
} from './logic.js';

const boardEl = document.querySelector('#board');
const statusEl = document.querySelector('#status');
const movesEl = document.querySelector('#moves');
const bestEl = document.querySelector('#best');
const newGameEl = document.querySelector('#new-game');
const overlayEl = document.querySelector('#overlay');
const overlayTextEl = document.querySelector('#overlay-text');
const restartOverlayEl = document.querySelector('#restart-overlay');

const BEST_KEY = 'games.15-puzzle.best';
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
const SWIPE_MIN = 24;

let board;
let moves = 0;
let best = loadBest();
let solved = false;
let overlayOpen = false;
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

function moveWord(count = moves) {
  return count === 1 ? 'move' : 'moves';
}

function bump(el) {
  el.classList.remove('stat--bump');
  void el.offsetWidth;
  el.classList.add('stat--bump');
}

function render({ dr = 0, dc = 0, changed = [] } = {}) {
  const changedKeys = new Set(changed.map(([r, c]) => `${r}-${c}`));
  const rows = [];

  for (let r = 0; r < SIZE; r += 1) {
    const row = document.createElement('div');
    row.className = 'row';
    row.setAttribute('role', 'row');

    for (let c = 0; c < SIZE; c += 1) {
      const value = board[r][c];
      const cell = document.createElement('div');
      cell.className = 'tile';
      cell.id = `tile-${r}-${c}`;
      cell.setAttribute('role', 'gridcell');
      cell.dataset.row = String(r);
      cell.dataset.col = String(c);

      if (value === 0) {
        cell.classList.add('tile--empty');
        cell.setAttribute('aria-label', `Row ${r + 1}, column ${c + 1}, empty`);
      } else {
        cell.classList.add('tile--number');
        cell.textContent = String(value);
        if (!solved && canSlideTo(board, r, c)) {
          cell.classList.add('tile--movable');
        }
        cell.setAttribute('aria-label', `Row ${r + 1}, column ${c + 1}, tile ${value}`);

        if (changedKeys.has(`${r}-${c}`)) {
          cell.classList.add('tile--slide');
          cell.style.setProperty('--dx', String(dc));
          cell.style.setProperty('--dy', String(dr));
        }
      }

      row.append(cell);
    }

    rows.push(row);
  }

  boardEl.replaceChildren(...rows);
  boardEl.classList.toggle('board--solved', solved);
  movesEl.textContent = String(moves);
  bestEl.textContent = best === null ? '—' : String(best);
  statusEl.classList.toggle('status--solved', solved);
  statusEl.textContent = solved
    ? `Solved in ${moves} ${moveWord()}!`
    : '';
}

function finishGame() {
  const improved = best === null || moves < best;
  if (improved) {
    best = moves;
    saveBest(best);
    bump(bestEl);
  }

  bestEl.textContent = best === null ? '—' : String(best);
  overlayTextEl.textContent = `Solved in ${moves} ${moveWord()}.${
    improved ? ' New best!' : ''
  }`;
  overlayEl.hidden = false;
  overlayOpen = true;
  restartOverlayEl.focus();
}

function applyMove(next) {
  if (solved || overlayOpen || next === board) return false;

  const oldGap = emptyCell(board);
  const newGap = emptyCell(next);
  if (!oldGap || !newGap) return false;

  const dr = Math.sign(newGap[0] - oldGap[0]);
  const dc = Math.sign(newGap[1] - oldGap[1]);
  const changed = [];
  for (let r = 0; r < SIZE; r += 1) {
    for (let c = 0; c < SIZE; c += 1) {
      if (board[r][c] !== next[r][c] && next[r][c] !== 0) {
        changed.push([r, c]);
      }
    }
  }

  const distance =
    Math.abs(newGap[0] - oldGap[0]) + Math.abs(newGap[1] - oldGap[1]);
  board = next;
  moves += distance;
  solved = isSolved(board);
  render({ dr, dc, changed });
  if (solved) finishGame();
  return true;
}

function moveGap(direction) {
  applyMove(moveBlank(board, direction));
}

function tapTile(r, c) {
  applyMove(slideTo(board, r, c));
}

function start() {
  board = shuffle();
  moves = 0;
  solved = false;
  overlayOpen = false;
  overlayEl.hidden = true;
  dragStart = null;
  render();
}

function newGame() {
  const fromOverlay = overlayOpen;
  start();
  if (fromOverlay) newGameEl.focus();
}

boardEl.addEventListener('pointerdown', (event) => {
  if (solved || overlayOpen) return;
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  event.preventDefault();

  const cell = event.target.closest('.tile--number');
  dragStart = {
    id: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    cell: cell
      ? { r: Number(cell.dataset.row), c: Number(cell.dataset.col) }
      : null,
  };
});

window.addEventListener('pointerup', (event) => {
  if (!dragStart || event.pointerId !== dragStart.id) return;

  const { x, y, cell } = dragStart;
  dragStart = null;
  const dx = event.clientX - x;
  const dy = event.clientY - y;
  const direction = swipeDirection(dx, dy, SWIPE_MIN);

  if (direction) {
    moveGap(direction);
    return;
  }
  if (cell && boardEl.contains(event.target)) {
    tapTile(cell.r, cell.c);
  }
});

window.addEventListener('pointercancel', () => {
  dragStart = null;
});

window.addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const direction = KEYS[event.key] ?? KEYS[event.key.toLowerCase()];
  if (!direction || solved || overlayOpen) return;

  event.preventDefault();
  moveGap(direction);
  boardEl.focus({ preventScroll: true });
});

newGameEl.addEventListener('click', newGame);
restartOverlayEl.addEventListener('click', newGame);

start();
