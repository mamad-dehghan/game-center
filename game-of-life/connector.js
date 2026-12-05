import {
  COLS,
  ROWS,
  createEmptyGrid,
  nextGeneration,
  population,
  randomGrid,
  toggleCell,
} from './logic.js';

const boardEl = document.querySelector('#board');
const statusEl = document.querySelector('#status');
const runEl = document.querySelector('#run');
const stepEl = document.querySelector('#step');
const randomEl = document.querySelector('#random');
const clearEl = document.querySelector('#clear');

const TICK_MS = 300;
const DELTAS = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

let grid = randomGrid();
let generation = 0;
let running = false;
let cursor = { r: 0, c: 0 };
let keyboardMode = false;
let timer = null;

function render() {
  const rows = [];

  for (let r = 0; r < ROWS; r += 1) {
    const row = document.createElement('div');
    row.className = 'row';
    row.setAttribute('role', 'row');

    for (let c = 0; c < COLS; c += 1) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.id = `cell-${r}-${c}`;
      cell.setAttribute('role', 'gridcell');
      cell.dataset.row = String(r);
      cell.dataset.col = String(c);
      if (grid[r][c]) cell.classList.add('cell--alive');
      if (keyboardMode && r === cursor.r && c === cursor.c) {
        cell.classList.add('cell--cursor');
      }
      cell.setAttribute(
        'aria-label',
        `Row ${r + 1}, column ${c + 1}, ${grid[r][c] ? 'alive' : 'dead'}`,
      );
      row.append(cell);
    }

    rows.push(row);
  }

  boardEl.replaceChildren(...rows);
  boardEl.setAttribute(
    'aria-activedescendant',
    `cell-${cursor.r}-${cursor.c}`,
  );
  runEl.textContent = running ? 'Pause' : 'Run';
  runEl.setAttribute('aria-pressed', String(running));
  runEl.classList.toggle('run--active', running);
  statusEl.textContent = `${running ? 'Running' : 'Paused'} · Generation ${generation} · ${population(grid)} alive`;
}

function stopTimer() {
  if (timer !== null) clearInterval(timer);
  timer = null;
  running = false;
}

function tick() {
  grid = nextGeneration(grid);
  generation += 1;
  render();
}

function run() {
  if (running) {
    stopTimer();
    render();
    return;
  }

  running = true;
  timer = setInterval(tick, TICK_MS);
  render();
}

function step() {
  stopTimer();
  grid = nextGeneration(grid);
  generation += 1;
  render();
}

function randomize() {
  stopTimer();
  grid = randomGrid();
  generation = 0;
  render();
}

function clear() {
  stopTimer();
  grid = createEmptyGrid();
  generation = 0;
  render();
}

function editCell(r, c) {
  stopTimer();
  grid = toggleCell(grid, r, c);
  render();
}

function isControl(target) {
  return target instanceof Element && target.closest('button, a');
}

boardEl.addEventListener('click', (event) => {
  const cell = event.target.closest('.cell');
  if (!cell) return;

  keyboardMode = false;
  cursor = { r: Number(cell.dataset.row), c: Number(cell.dataset.col) };
  editCell(cursor.r, cursor.c);
});

window.addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;

  if (event.key === ' ') {
    if (isControl(event.target)) return;
    event.preventDefault();
    run();
    return;
  }

  if (event.key === 'Enter') {
    if (isControl(event.target)) return;
    event.preventDefault();
    keyboardMode = true;
    editCell(cursor.r, cursor.c);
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

runEl.addEventListener('click', () => {
  run();
  runEl.blur();
});

stepEl.addEventListener('click', () => {
  step();
  stepEl.blur();
});

randomEl.addEventListener('click', () => {
  randomize();
  randomEl.blur();
});

clearEl.addEventListener('click', () => {
  clear();
  clearEl.blur();
});

render();
