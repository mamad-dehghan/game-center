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
const generationEl = document.querySelector('#generation');
const aliveEl = document.querySelector('#alive');
const runEl = document.querySelector('#run');
const stepEl = document.querySelector('#step');
const randomEl = document.querySelector('#random');
const clearEl = document.querySelector('#clear');
const speedEl = document.querySelector('#speed');
const speedLabelEl = document.querySelector('#speed-label');
const presetEl = document.querySelector('#preset');

const DELTAS = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};
const PATTERNS = {
  glider: [
    [0, 1],
    [1, 2],
    [2, 0],
    [2, 1],
    [2, 2],
  ],
  blinker: [
    [0, 0],
    [0, 1],
    [0, 2],
  ],
  rpentomino: [
    [0, 1],
    [0, 2],
    [1, 0],
    [1, 1],
    [2, 1],
  ],
  pulsar: [
    [0, 2], [0, 3], [0, 4], [0, 8], [0, 9], [0, 10],
    [2, 0], [2, 5], [2, 7], [2, 12],
    [3, 0], [3, 5], [3, 7], [3, 12],
    [4, 0], [4, 5], [4, 7], [4, 12],
    [5, 2], [5, 3], [5, 4], [5, 8], [5, 9], [5, 10],
    [7, 2], [7, 3], [7, 4], [7, 8], [7, 9], [7, 10],
    [8, 0], [8, 5], [8, 7], [8, 12],
    [9, 0], [9, 5], [9, 7], [9, 12],
    [10, 0], [10, 5], [10, 7], [10, 12],
    [12, 2], [12, 3], [12, 4], [12, 8], [12, 9], [12, 10],
  ],
};

let grid = randomGrid();
let ages = makeAges(grid);
let generation = 0;
let running = false;
let tickMs = Number(speedEl.value);
let cursor = { r: 0, c: 0 };
let keyboardMode = false;
let timer = null;

function makeAges(source) {
  return source.map((row) => row.map((alive) => (alive ? 1 : 0)));
}

function stopTimer() {
  if (timer !== null) clearInterval(timer);
  timer = null;
  running = false;
}

function bornCells(previous, next) {
  const born = [];
  next.forEach((row, r) => {
    row.forEach((alive, c) => {
      if (alive && !previous[r][c]) born.push([r, c]);
    });
  });
  return born;
}

function advance() {
  const previous = grid;
  const next = nextGeneration(previous);
  const nextAges = next.map((row, r) =>
    row.map((alive, c) =>
      alive ? (previous[r][c] ? Math.min(ages[r][c] + 1, 5) : 1) : 0,
    ),
  );
  const born = bornCells(previous, next);

  grid = next;
  ages = nextAges;
  generation += 1;
  render({ born });
}

function render({ born = [] } = {}) {
  const bornSet = new Set(born.map(([r, c]) => `${r}-${c}`));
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

      if (grid[r][c]) {
        const age = Math.min(ages[r][c] || 1, 5);
        cell.classList.add('cell--alive', `cell--age-${age}`);
        if (bornSet.has(`${r}-${c}`)) cell.classList.add('cell--born');
      }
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

  generationEl.textContent = String(generation);
  aliveEl.textContent = String(population(grid));
  statusEl.textContent = running ? 'Running' : 'Paused';
  statusEl.classList.toggle('status--running', running);
  runEl.textContent = running ? 'Pause' : 'Run';
  runEl.setAttribute('aria-pressed', String(running));
  runEl.classList.toggle('run--active', running);
  speedLabelEl.textContent = `${tickMs}ms`;
}

function toggleRun() {
  if (running) {
    stopTimer();
    render();
    return;
  }

  running = true;
  timer = setInterval(advance, tickMs);
  render();
}

function step() {
  stopTimer();
  advance();
}

function randomize() {
  stopTimer();
  grid = randomGrid();
  ages = makeAges(grid);
  generation = 0;
  render();
}

function clear() {
  stopTimer();
  grid = createEmptyGrid();
  ages = makeAges(grid);
  generation = 0;
  render();
}

function loadPreset(name) {
  const pattern = PATTERNS[name];
  if (!pattern) return;

  stopTimer();
  const patternRows = pattern.map(([r]) => r);
  const patternCols = pattern.map(([, c]) => c);
  const minR = Math.min(...patternRows);
  const minC = Math.min(...patternCols);
  const height = Math.max(...patternRows) - minR + 1;
  const width = Math.max(...patternCols) - minC + 1;
  const offsetR = Math.floor((ROWS - height) / 2);
  const offsetC = Math.floor((COLS - width) / 2);

  grid = createEmptyGrid();
  for (const [r, c] of pattern) {
    grid[offsetR + r - minR][offsetC + c - minC] = true;
  }
  ages = makeAges(grid);
  generation = 0;
  presetEl.value = '';
  presetEl.blur();
  render();
}

function editCell(r, c) {
  stopTimer();
  const alive = !grid[r][c];
  grid = toggleCell(grid, r, c);
  ages = ages.map((row) => [...row]);
  ages[r][c] = alive ? 1 : 0;
  render({ born: alive ? [[r, c]] : [] });
}

function isControl(target) {
  return target instanceof Element && target.closest('button, a, input, select');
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
  if (isControl(event.target)) return;

  if (event.key === ' ') {
    event.preventDefault();
    toggleRun();
    return;
  }

  if (event.key === 'Enter') {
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

speedEl.addEventListener('input', () => {
  tickMs = Number(speedEl.value);
  speedLabelEl.textContent = `${tickMs}ms`;
  if (running) {
    clearInterval(timer);
    timer = setInterval(advance, tickMs);
  }
});

presetEl.addEventListener('change', () => {
  loadPreset(presetEl.value);
});

runEl.addEventListener('click', () => {
  toggleRun();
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
