import {
  COLS,
  ROWS,
  createEmptyBoard,
  createPuzzle,
  isSolved,
  toggleFill,
  toggleMark,
} from './logic.js';

const boardEl = document.querySelector('#board');
const rowCluesEl = document.querySelector('#row-clues');
const colCluesEl = document.querySelector('#col-clues');
const statusEl = document.querySelector('#status');
const modeEl = document.querySelector('#mode');
const newGameEl = document.querySelector('#new-game');

const DELTAS = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

let puzzle;
let player;
let moves = 0;
let solved = false;
let cursor = { r: 0, c: 0 };
let keyboardMode = false;
let markMode = false;

function updateMode() {
  modeEl.textContent = `Mark X: ${markMode ? 'on' : 'off'}`;
  modeEl.setAttribute('aria-pressed', String(markMode));
  modeEl.classList.toggle('mode--on', markMode);
}

function renderClues() {
  const rowClues = puzzle.clues.rows.map((clues, r) => {
    const clue = document.createElement('div');
    clue.className = 'clue clue--row';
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

function renderBoard() {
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
  statusEl.classList.toggle('status--solved', solved);
  statusEl.textContent = solved
    ? `Solved in ${moves} ${moves === 1 ? 'move' : 'moves'}!`
    : `Moves: ${moves}`;
}

function render() {
  renderClues();
  renderBoard();
}

function apply(kind) {
  if (solved) return;

  const next =
    kind === 'mark'
      ? toggleMark(player, cursor.r, cursor.c)
      : toggleFill(player, cursor.r, cursor.c);
  if (next === player) return;

  player = next;
  moves += 1;
  solved = isSolved(player, puzzle.clues);
  render();
}

function start() {
  puzzle = createPuzzle();
  player = createEmptyBoard();
  moves = 0;
  solved = false;
  cursor = { r: 0, c: 0 };
  keyboardMode = false;
  markMode = false;
  updateMode();
  render();
}

function isControl(target) {
  return target instanceof Element && target.closest('button, a');
}

boardEl.addEventListener('click', (event) => {
  if (solved) return;
  const cell = event.target.closest('.cell');
  if (!cell) return;

  keyboardMode = false;
  cursor = { r: Number(cell.dataset.row), c: Number(cell.dataset.col) };
  apply(markMode ? 'mark' : 'fill');
});

boardEl.addEventListener('contextmenu', (event) => {
  event.preventDefault();
  if (solved) return;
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
    if (event.repeat || isControl(event.target) || solved) return;
    event.preventDefault();
    keyboardMode = true;
    apply('mark');
    boardEl.focus({ preventScroll: true });
    return;
  }

  if (event.key === 'Enter' || event.key === ' ') {
    if (event.repeat || isControl(event.target) || solved) return;
    event.preventDefault();
    keyboardMode = true;
    apply('fill');
    boardEl.focus({ preventScroll: true });
    return;
  }

  const delta = DELTAS[event.key];
  if (!delta) return;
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

newGameEl.addEventListener('click', () => {
  start();
  newGameEl.blur();
});

start();
