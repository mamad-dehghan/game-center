import { SIZE, canSlide, isSolved, moveBlank, shuffle, slide } from './logic.js';

const boardEl = document.querySelector('#board');
const statusEl = document.querySelector('#status');
const newGameEl = document.querySelector('#new-game');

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

let board;
let moves = 0;
let solved = false;

function render() {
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
        if (!solved && canSlide(board, r, c)) {
          cell.classList.add('tile--movable');
        }
        cell.setAttribute('aria-label', `Row ${r + 1}, column ${c + 1}, tile ${value}`);
      }

      row.append(cell);
    }

    rows.push(row);
  }

  boardEl.replaceChildren(...rows);
  boardEl.classList.toggle('board--solved', solved);
  statusEl.classList.toggle('status--solved', solved);
  statusEl.textContent = solved ? `Solved in ${moves} moves!` : `Moves: ${moves}`;
}

function attemptSlide(r, c) {
  if (solved || !canSlide(board, r, c)) return;
  board = slide(board, r, c);
  moves += 1;
  solved = isSolved(board);
  render();
}

function start() {
  board = shuffle();
  moves = 0;
  solved = false;
  render();
}

boardEl.addEventListener('click', (event) => {
  if (solved) return;
  const cell = event.target.closest('.tile--number');
  if (!cell) return;
  attemptSlide(Number(cell.dataset.row), Number(cell.dataset.col));
});

window.addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const direction = KEYS[event.key] ?? KEYS[event.key.toLowerCase()];
  if (!direction || solved) return;

  event.preventDefault();
  const next = moveBlank(board, direction);
  if (next === board) return;
  board = next;
  moves += 1;
  solved = isSolved(board);
  render();
  boardEl.focus({ preventScroll: true });
});

newGameEl.addEventListener('click', start);

start();
