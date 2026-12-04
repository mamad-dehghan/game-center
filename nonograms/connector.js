import {
  COLS,
  ROWS,
  createEmptyBoard,
  createPuzzle,
  isSolved,
  playerClues,
  toggleFill,
  toggleMark,
} from './logic.js';

const boardEl = document.querySelector('#board');
const rowCluesEl = document.querySelector('#row-clues');
const colCluesEl = document.querySelector('#col-clues');
const statusEl = document.querySelector('#status');
const movesEl = document.querySelector('#moves');
const bestEl = document.querySelector('#best');
const modeEl = document.querySelector('#mode');
const newGameEl = document.querySelector('#new-game');
const overlayEl = document.querySelector('#overlay');
const overlayTextEl = document.querySelector('#overlay-text');
const restartOverlayEl = document.querySelector('#restart-overlay');

const BEST_KEY = 'games.nonograms.best';
const DELTAS = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

let puzzle;
let player;
let moves = 0;
let best = loadBest();
let solved = false;
let cursor = { r: 0, c: 0 };
let keyboardMode = false;
let markMode = false;
let overlayOpen = false;
let endTimer = null;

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

function sameClues(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function updateMode() {
  modeEl.textContent = `Mark X: ${markMode ? 'on' : 'off'}`;
  modeEl.setAttribute('aria-pressed', String(markMode));
  modeEl.classList.toggle('mode--on', markMode);
}

function renderClues() {
  const current = playerClues(player);

  const rowClues = puzzle.clues.rows.map((clues, r) => {
    const clue = document.createElement('div');
    clue.className = 'clue clue--row';
    if (sameClues(clues, current.rows[r])) clue.classList.add('clue--done');
    clue.setAttribute('aria-label', `Row ${r + 1} clues: ${clues.join(', ')}`);
    for (const number of clues) {
      const span = document.createElement('span');
      span.textContent = String(number);
      clue.append(span);
    }
    return clue;
  });

  const colClues = puzzle.clues.cols.map((clues, c) => {
    const clue = document.createElement('div');
    clue.className = 'clue clue--col';
    if (sameClues(clues, current.cols[c])) clue.classList.add('clue--done');
    clue.setAttribute(
      'aria-label',
      `Column ${c + 1} clues: ${clues.join(', ')}`,
    );
    for (const number of clues) {
      const span = document.createElement('span');
      span.textContent = String(number);
      clue.append(span);
    }
    return clue;
  });

  rowCluesEl.replaceChildren(...rowClues);
  colCluesEl.replaceChildren(...colClues);
}

function renderBoard(changed = null) {
  const rows = [];

  for (let r = 0; r < ROWS; r += 1) {
    const row = document.createElement('div');
    row.className = 'row';
    row.setAttribute('role', 'row');

    for (let c = 0; c < COLS; c += 1) {
      const state = player[r][c];
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.id = `cell-${r}-${c}`;
      cell.setAttribute('role', 'gridcell');
      cell.dataset.row = String(r);
      cell.dataset.col = String(c);
      cell.classList.add(`cell--${state}`);
      if (state === 'marked') cell.textContent = '×';
      if (changed && changed[0] === r && changed[1] === c) {
        cell.classList.add('cell--pop');
      }
      if (keyboardMode && r === cursor.r && c === cursor.c) {
        cell.classList.add('cell--cursor');
      }
      cell.setAttribute(
        'aria-label',
        `Row ${r + 1}, column ${c + 1}, ${state}`,
      );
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
  bestEl.textContent = best === null ? '—' : String(best);
  statusEl.classList.toggle('status--solved', solved);
  statusEl.textContent = solved ? 'Picture complete!' : '';
}

function render({ changed = null } = {}) {
  renderClues();
  renderBoard(changed);
}

function finishGame() {
  if (overlayOpen) return;

  const improved = best === null || moves < best;
  if (improved) {
    best = moves;
    saveBest(best);
    bump(bestEl);
  }

  bestEl.textContent = best === null ? '—' : String(best);
  overlayTextEl.textContent = `Picture revealed in ${moves} ${
    moves === 1 ? 'move' : 'moves'
  }.${improved ? ' New best!' : ''}`;
  overlayEl.hidden = false;
  overlayOpen = true;
  restartOverlayEl.focus();
}

function apply(kind) {
  if (solved || overlayOpen) return;

  const next =
    kind === 'mark'
      ? toggleMark(player, cursor.r, cursor.c)
      : toggleFill(player, cursor.r, cursor.c);
  if (next === player) return;

  player = next;
  moves += 1;
  solved = isSolved(player, puzzle.clues);
  render({ changed: [cursor.r, cursor.c] });

  if (solved) {
    if (endTimer !== null) clearTimeout(endTimer);
    endTimer = setTimeout(() => {
      endTimer = null;
      finishGame();
    }, 260);
  }
}

function start() {
  if (endTimer !== null) clearTimeout(endTimer);
  endTimer = null;
  puzzle = createPuzzle();
  player = createEmptyBoard();
  moves = 0;
  solved = false;
  cursor = { r: 0, c: 0 };
  keyboardMode = false;
  markMode = false;
  overlayOpen = false;
  overlayEl.hidden = true;
  updateMode();
  render();
}

function newGame() {
  const fromOverlay = overlayOpen;
  start();
  newGameEl.blur();
  if (fromOverlay) newGameEl.focus();
}

function isControl(target) {
  return target instanceof Element && target.closest('button, a');
}

boardEl.addEventListener('click', (event) => {
  if (solved || overlayOpen) return;
  const cell = event.target.closest('.cell');
  if (!cell) return;

  keyboardMode = false;
  cursor = { r: Number(cell.dataset.row), c: Number(cell.dataset.col) };
  apply(markMode ? 'mark' : 'fill');
});

boardEl.addEventListener('contextmenu', (event) => {
  event.preventDefault();
  if (solved || overlayOpen) return;
  const cell = event.target.closest('.cell');
  if (!cell) return;

  keyboardMode = false;
  cursor = { r: Number(cell.dataset.row), c: Number(cell.dataset.col) };
  apply('mark');
});

window.addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;

  const lower = event.key.toLowerCase();
  if (lower === 'x') {
    if (event.repeat || isControl(event.target) || solved || overlayOpen) {
      return;
    }
    event.preventDefault();
    keyboardMode = true;
    apply('mark');
    boardEl.focus({ preventScroll: true });
    return;
  }

  if (event.key === 'Enter' || event.key === ' ') {
    if (event.repeat || isControl(event.target) || solved || overlayOpen) {
      return;
    }
    event.preventDefault();
    keyboardMode = true;
    apply('fill');
    boardEl.focus({ preventScroll: true });
    return;
  }

  const delta = DELTAS[event.key];
  if (!delta || overlayOpen) return;
  event.preventDefault();
  keyboardMode = true;
  cursor = {
    r: Math.max(0, Math.min(ROWS - 1, cursor.r + delta[0])),
    c: Math.max(0, Math.min(COLS - 1, cursor.c + delta[1])),
  };
  render();
  boardEl.focus({ preventScroll: true });
});

modeEl.addEventListener('click', () => {
  markMode = !markMode;
  updateMode();
  modeEl.blur();
});

newGameEl.addEventListener('click', newGame);
restartOverlayEl.addEventListener('click', newGame);

start();
