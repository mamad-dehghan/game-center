import {
  COLS,
  MINES,
  ROWS,
  countFlags,
  createBoard,
  isLost,
  isWon,
  placeMines,
  reveal,
  toggleFlag,
} from './logic.js';

const boardEl = document.querySelector('#board');
const statusEl = document.querySelector('#status');
const newGameEl = document.querySelector('#new-game');
const modeEl = document.querySelector('#mode');

let board = createBoard();
let minesPlaced = false;
let phase = 'playing';
let cursor = { r: 0, c: 0 };
let flagMode = false;
let keyboardMode = false;

const DELTAS = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

function setMode(on) {
  flagMode = on;
  modeEl.textContent = `Flag mode: ${on ? 'on' : 'off'}`;
  modeEl.setAttribute('aria-pressed', String(on));
  modeEl.classList.toggle('mode--on', on);
}

function cellLabel(cell, r, c) {
  const position = `Row ${r + 1}, column ${c + 1}`;
  if (cell.revealed) {
    if (cell.mine) return `${position}, mine`;
    return cell.adjacent > 0
      ? `${position}, ${cell.adjacent} adjacent mines`
      : `${position}, empty`;
  }
  if (cell.flagged) return `${position}, flagged`;
  return `${position}, hidden`;
}

function render() {
  const flags = countFlags(board);
  const rows = [];

  for (let r = 0; r < ROWS; r += 1) {
    const row = document.createElement('div');
    row.className = 'row';
    row.setAttribute('role', 'row');

    for (let c = 0; c < COLS; c += 1) {
      const data = board[r][c];
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.id = `cell-${r}-${c}`;
      cell.setAttribute('role', 'gridcell');
      cell.dataset.row = String(r);
      cell.dataset.col = String(c);

      if (data.revealed) {
        if (data.mine) {
          cell.classList.add('cell--mine');
          cell.textContent = '✸';
        } else {
          cell.classList.add('cell--open');
          if (data.adjacent > 0) {
            cell.textContent = String(data.adjacent);
            cell.dataset.adjacent = String(data.adjacent);
          }
        }
      } else if (data.flagged) {
        cell.classList.add('cell--flag');
        cell.textContent = '⚑';
      } else {
        cell.classList.add('cell--hidden');
      }

      if (keyboardMode && r === cursor.r && c === cursor.c) {
        cell.classList.add('cell--cursor');
      }
      cell.setAttribute('aria-label', cellLabel(data, r, c));
      row.append(cell);
    }

    rows.push(row);
  }

  boardEl.replaceChildren(...rows);
  boardEl.setAttribute(
    'aria-activedescendant',
    `cell-${cursor.r}-${cursor.c}`,
  );
  boardEl.classList.toggle('board--won', phase === 'won');
  boardEl.classList.toggle('board--lost', phase === 'lost');
  statusEl.classList.toggle('status--won', phase === 'won');
  statusEl.classList.toggle('status--lost', phase === 'lost');

  if (phase === 'won') {
    statusEl.textContent = 'Cleared! Every safe tile is open.';
  } else if (phase === 'lost') {
    statusEl.textContent = 'Boom! You hit a mine. Start a new game.';
  } else {
    const flagWord = flags === 1 ? 'flag' : 'flags';
    statusEl.textContent = `${MINES} mines · ${flags} ${flagWord}`;
  }
}

function revealAt(r, c) {
  if (phase !== 'playing') return;
  const cell = board[r][c];
  if (cell.flagged || cell.revealed) return;

  if (!minesPlaced) {
    board = placeMines(board, MINES, r, c);
    minesPlaced = true;
  }
  board = reveal(board, r, c);

  if (isLost(board)) phase = 'lost';
  else if (isWon(board)) phase = 'won';
  render();
}

function flagAt(r, c) {
  if (phase !== 'playing' || board[r][c].revealed) return;
  board = toggleFlag(board, r, c);
  render();
}

function start() {
  board = createBoard();
  minesPlaced = false;
  phase = 'playing';
  cursor = { r: 0, c: 0 };
  keyboardMode = false;
  setMode(false);
  render();
}

function isControl(target) {
  return target instanceof Element && target.closest('button, a');
}

boardEl.addEventListener('click', (event) => {
  if (phase !== 'playing') return;
  const cell = event.target.closest('.cell');
  if (!cell) return;

  keyboardMode = false;
  cursor = { r: Number(cell.dataset.row), c: Number(cell.dataset.col) };
  if (flagMode) flagAt(cursor.r, cursor.c);
  else revealAt(cursor.r, cursor.c);
});

boardEl.addEventListener('contextmenu', (event) => {
  event.preventDefault();
  if (phase !== 'playing') return;
  const cell = event.target.closest('.cell');
  if (!cell) return;

  keyboardMode = false;
  cursor = { r: Number(cell.dataset.row), c: Number(cell.dataset.col) };
  flagAt(cursor.r, cursor.c);
});

window.addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;

  if (event.key.toLowerCase() === 'f') {
    if (isControl(event.target)) return;
    event.preventDefault();
    keyboardMode = true;
    flagAt(cursor.r, cursor.c);
    boardEl.focus({ preventScroll: true });
    return;
  }

  if (event.key === 'Enter' || event.key === ' ') {
    if (isControl(event.target)) return;
    event.preventDefault();
    keyboardMode = true;
    revealAt(cursor.r, cursor.c);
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
  setMode(!flagMode);
});

newGameEl.addEventListener('click', start);

start();
