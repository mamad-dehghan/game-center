import {
  SIZE,
  affectedCells,
  countLit,
  generatePuzzle,
  isSolved,
  toggle,
} from './logic.js';

const boardEl = document.querySelector('#board');
const statusEl = document.querySelector('#status');
const movesEl = document.querySelector('#moves');
const bestEl = document.querySelector('#best');
const newGameEl = document.querySelector('#new-game');
const overlayEl = document.querySelector('#overlay');
const overlayTextEl = document.querySelector('#overlay-text');
const restartOverlayEl = document.querySelector('#restart-overlay');

const BEST_KEY = 'games.lights-out.best';

let board;
let moves = 0;
let best = loadBest();
let cursor = { r: 2, c: 2 };
let overlayOpen = false;
let keyboardMode = false;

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
    // Storage can be blocked; the session still works.
  }
}

function moveWord(count = moves) {
  return count === 1 ? 'move' : 'moves';
}

function render({ flipped = [] } = {}) {
  const flippedKeys = new Set(flipped.map(([r, c]) => `${r}-${c}`));
  const solved = isSolved(board);
  const rows = [];

  for (let r = 0; r < SIZE; r += 1) {
    const row = document.createElement('div');
    row.className = 'row';
    row.setAttribute('role', 'row');

    for (let c = 0; c < SIZE; c += 1) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.id = `cell-${r}-${c}`;
      cell.setAttribute('role', 'gridcell');
      cell.dataset.row = String(r);
      cell.dataset.col = String(c);
      cell.dataset.lit = String(board[r][c]);
      cell.setAttribute(
        'aria-label',
        `Row ${r + 1}, column ${c + 1}, ${board[r][c] ? 'on' : 'off'}`,
      );
      if (keyboardMode && r === cursor.r && c === cursor.c) {
        cell.classList.add('cell--cursor');
      }
      if (flippedKeys.has(`${r}-${c}`)) cell.classList.add('cell--flip');
      row.append(cell);
    }

    rows.push(row);
  }

  boardEl.replaceChildren(...rows);
  boardEl.classList.toggle('board--solved', solved);
  boardEl.setAttribute(
    'aria-activedescendant',
    `cell-${cursor.r}-${cursor.c}`,
  );

  movesEl.textContent = String(moves);
  bestEl.textContent = best > 0 ? String(best) : '—';
  statusEl.classList.toggle('status--solved', solved);
  statusEl.textContent = solved
    ? `Solved in ${moves} ${moveWord()}!`
    : `${countLit(board)} lights on`;
}

function updateOverlay() {
  if (!isSolved(board)) {
    if (overlayOpen) {
      overlayEl.hidden = true;
      overlayOpen = false;
      boardEl.focus({ preventScroll: true });
    }
    return;
  }

  overlayTextEl.textContent = `Solved in ${moves} ${moveWord()}.`;
  overlayEl.hidden = false;

  if (!overlayOpen) {
    overlayOpen = true;
    restartOverlayEl.focus();
  }
}

function bump(el) {
  el.classList.remove('stat--bump');
  void el.offsetWidth;
  el.classList.add('stat--bump');
}

function flip() {
  if (overlayOpen || isSolved(board)) return;

  const flipped = affectedCells(cursor.r, cursor.c);
  board = toggle(board, cursor.r, cursor.c);
  moves += 1;

  const newBest = isSolved(board) && (best === 0 || moves < best);
  if (newBest) {
    best = moves;
    saveBest(best);
  }

  render({ flipped });
  if (newBest) bump(bestEl);
  updateOverlay();
}

function start() {
  board = generatePuzzle().board;
  moves = 0;
  cursor = { r: 2, c: 2 };
  overlayEl.hidden = true;
  overlayOpen = false;
  keyboardMode = false;
  render();
}

function newGame() {
  const fromOverlay = overlayOpen;
  start();
  if (fromOverlay) newGameEl.focus();
}

function isControl(target) {
  return target instanceof Element && target.closest('button, a');
}

const DELTAS = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

boardEl.addEventListener('click', (event) => {
  if (overlayOpen) return;
  const cell = event.target.closest('.cell');
  if (!cell) return;

  keyboardMode = false;
  cursor = { r: Number(cell.dataset.row), c: Number(cell.dataset.col) };
  flip();
});

window.addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;

  if (event.key === 'Enter' || event.key === ' ') {
    if (event.repeat || isControl(event.target) || overlayOpen) return;
    event.preventDefault();
    keyboardMode = true;
    flip();
    if (!overlayOpen) boardEl.focus({ preventScroll: true });
    return;
  }

  const delta = DELTAS[event.key];
  if (!delta || overlayOpen) return;
  event.preventDefault();
  keyboardMode = true;
  cursor = {
    r: Math.max(0, Math.min(SIZE - 1, cursor.r + delta[0])),
    c: Math.max(0, Math.min(SIZE - 1, cursor.c + delta[1])),
  };
  render();
  boardEl.focus({ preventScroll: true });
});

newGameEl.addEventListener('click', newGame);
restartOverlayEl.addEventListener('click', newGame);

start();
