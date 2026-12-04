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
const SWIPE_MIN = 24;

let board;
let moves = 0;
let solved = false;
let dragStart = null;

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
  statusEl.classList.toggle('status--solved', solved);
  statusEl.textContent = solved ? `Solved in ${moves} moves!` : `Moves: ${moves}`;
}

function applyMove(next) {
  if (solved || next === board) return false;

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
  return true;
}

function moveGap(direction) {
  if (solved) return;
  applyMove(moveBlank(board, direction));
}

function tapTile(r, c) {
  if (solved) return;
  applyMove(slideTo(board, r, c));
}

function start() {
  board = shuffle();
  moves = 0;
  solved = false;
  dragStart = null;
  render();
}

boardEl.addEventListener('pointerdown', (event) => {
  if (solved) return;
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
  if (!direction || solved) return;

  event.preventDefault();
  moveGap(direction);
  boardEl.focus({ preventScroll: true });
});

newGameEl.addEventListener('click', start);

start();
