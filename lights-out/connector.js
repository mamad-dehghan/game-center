import { SIZE, countLit, generatePuzzle, isSolved, toggle } from './logic.js';

const boardEl = document.querySelector('#board');
const statusEl = document.querySelector('#status');
const newGameEl = document.querySelector('#new-game');

let board;
let moves = 0;
let cursor = { r: 2, c: 2 };

const DELTAS = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

function render() {
  const cells = [];

  for (let r = 0; r < SIZE; r += 1) {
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
      if (r === cursor.r && c === cursor.c) cell.classList.add('cell--cursor');
      cells.push(cell);
    }
  }

  boardEl.replaceChildren(...cells);
  boardEl.setAttribute(
    'aria-activedescendant',
    `cell-${cursor.r}-${cursor.c}`,
  );

  const moveWord = moves === 1 ? 'move' : 'moves';
  statusEl.textContent = isSolved(board)
    ? `Solved in ${moves} ${moveWord}!`
    : `${countLit(board)} lights on · ${moves} ${moveWord}`;
}

function flip() {
  if (isSolved(board)) return;
  board = toggle(board, cursor.r, cursor.c);
  moves += 1;
  render();
}

function start() {
  board = generatePuzzle().board;
  moves = 0;
  cursor = { r: 2, c: 2 };
  render();
}

function isControl(target) {
  return target instanceof Element && target.closest('button, a');
}

boardEl.addEventListener('click', (event) => {
  const cell = event.target.closest('.cell');
  if (!cell) return;

  cursor = { r: Number(cell.dataset.row), c: Number(cell.dataset.col) };
  boardEl.focus({ preventScroll: true });
  flip();
});

window.addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;

  if (event.key === 'Enter' || event.key === ' ') {
    if (isControl(event.target)) return;
    event.preventDefault();
    flip();
    boardEl.focus({ preventScroll: true });
    return;
  }

  const delta = DELTAS[event.key];
  if (!delta) return;
  event.preventDefault();
  cursor = {
    r: Math.max(0, Math.min(SIZE - 1, cursor.r + delta[0])),
    c: Math.max(0, Math.min(SIZE - 1, cursor.c + delta[1])),
  };
  render();
  boardEl.focus({ preventScroll: true });
});

newGameEl.addEventListener('click', () => {
  start();
  boardEl.focus({ preventScroll: true });
});

start();
