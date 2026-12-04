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
const minesEl = document.querySelector('#mines');
const timeEl = document.querySelector('#time');
const bestEl = document.querySelector('#best');
const newGameEl = document.querySelector('#new-game');
const modeEl = document.querySelector('#mode');
const overlayEl = document.querySelector('#overlay');
const overlayTitleEl = document.querySelector('#overlay-title');
const overlayTextEl = document.querySelector('#overlay-text');
const restartOverlayEl = document.querySelector('#restart-overlay');

const BEST_KEY = 'games.minesweeper.best';
const RIPPLE_STEP_MS = 64;
const RIPPLE_MAX_RINGS = 8;
const DELTAS = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

let board = createBoard();
let minesPlaced = false;
let phase = 'playing';
let cursor = { r: 0, c: 0 };
let flagMode = false;
let keyboardMode = false;
let overlayOpen = false;
let best = loadBest();
let startedAt = null;
let elapsed = 0;
let timerId = null;

function loadBest() {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    if (raw === null) return null;
    const value = Number(raw);
    return Number.isFinite(value) && value >= 0 ? value : null;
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

function formatTime(seconds) {
  const safe = Math.max(0, Math.floor(seconds));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`;
}

function updateStats() {
  const flags = countFlags(board);
  minesEl.textContent = String(Math.max(0, MINES - flags));
  timeEl.textContent = formatTime(elapsed);
  bestEl.textContent = best === null ? '—' : formatTime(best);
}

function startTimer() {
  if (timerId !== null) return;
  startedAt = Date.now();
  elapsed = 0;
  timeEl.textContent = formatTime(0);
  timerId = setInterval(() => {
    if (startedAt === null) return;
    elapsed = Math.floor((Date.now() - startedAt) / 1000);
    timeEl.textContent = formatTime(elapsed);
  }, 250);
}

function stopTimer() {
  if (startedAt !== null) {
    elapsed = Math.floor((Date.now() - startedAt) / 1000);
  }
  if (timerId !== null) clearInterval(timerId);
  timerId = null;
  startedAt = null;
  timeEl.textContent = formatTime(elapsed);
}

function resetTimer() {
  if (timerId !== null) clearInterval(timerId);
  timerId = null;
  startedAt = null;
  elapsed = 0;
  timeEl.textContent = formatTime(0);
}

function bump(el) {
  el.classList.remove('stat--bump');
  void el.offsetWidth;
  el.classList.add('stat--bump');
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

function render({ revealed = [], flagged = [], origin = null } = {}) {
  const revealedKeys = new Set(revealed.map(([r, c]) => `${r}-${c}`));
  const flaggedKeys = new Set(flagged.map(([r, c]) => `${r}-${c}`));
  const rows = [];

  for (let r = 0; r < ROWS; r += 1) {
    const row = document.createElement('div');
    row.className = 'row';
    row.setAttribute('role', 'row');

    for (let c = 0; c < COLS; c += 1) {
      const data = board[r][c];
      const key = `${r}-${c}`;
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
        if (revealedKeys.has(key)) {
          if (phase === 'lost' && data.mine) {
            cell.classList.add('cell--boom');
          } else {
            cell.classList.add('cell--reveal');
            if (origin) {
              const ring = Math.min(
                Math.max(Math.abs(r - origin[0]), Math.abs(c - origin[1])),
                RIPPLE_MAX_RINGS,
              );
              cell.style.setProperty(
                '--reveal-delay',
                `${ring * RIPPLE_STEP_MS}ms`,
              );
            }
          }
        }
      } else if (data.flagged) {
        cell.classList.add('cell--flag');
        cell.textContent = '⚑';
        if (flaggedKeys.has(key)) cell.classList.add('cell--flag-pop');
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
    statusEl.textContent = 'Field cleared.';
  } else if (phase === 'lost') {
    statusEl.textContent = 'Boom! You hit a mine.';
  } else {
    statusEl.textContent = '';
  }

  updateStats();
}

function finishGame() {
  stopTimer();

  const won = phase === 'won';
  const improved = won && (best === null || elapsed < best);
  if (improved) {
    best = elapsed;
    saveBest(best);
    bump(bestEl);
  }

  timeEl.textContent = formatTime(elapsed);
  bestEl.textContent = best === null ? '—' : formatTime(best);

  overlayEl.classList.toggle('overlay--won', won);
  overlayEl.classList.toggle('overlay--lost', !won);
  overlayTitleEl.textContent = won ? 'Field cleared!' : 'Boom!';
  overlayTextEl.textContent = won
    ? `Cleared in ${formatTime(elapsed)}.${improved ? ' New best time!' : ''}`
    : `Hit a mine after ${formatTime(elapsed)}.`;
  overlayEl.hidden = false;
  overlayOpen = true;
  restartOverlayEl.focus();
}

function revealAt(r, c) {
  if (phase !== 'playing' || overlayOpen) return;
  const target = board[r][c];
  if (target.flagged || target.revealed) return;

  if (!minesPlaced) {
    board = placeMines(board, MINES, r, c);
    minesPlaced = true;
    startTimer();
  }

  const before = board;
  board = reveal(board, r, c);

  const revealed = [];
  for (let rr = 0; rr < ROWS; rr += 1) {
    for (let cc = 0; cc < COLS; cc += 1) {
      if (!before[rr][cc].revealed && board[rr][cc].revealed) {
        revealed.push([rr, cc]);
      }
    }
  }

  if (isLost(board)) phase = 'lost';
  else if (isWon(board)) phase = 'won';

  render({ revealed, origin: [r, c] });
  if (phase !== 'playing') finishGame();
}

function flagAt(r, c) {
  if (phase !== 'playing' || overlayOpen || board[r][c].revealed) return;

  const before = board[r][c];
  board = toggleFlag(board, r, c);
  const newlyFlagged = !before.flagged && board[r][c].flagged;
  render({ flagged: newlyFlagged ? [[r, c]] : [] });
}

function setMode(on) {
  flagMode = on;
  modeEl.textContent = `Flag mode: ${on ? 'on' : 'off'}`;
  modeEl.setAttribute('aria-pressed', String(on));
  modeEl.classList.toggle('mode--on', on);
}

function start() {
  resetTimer();
  board = createBoard();
  minesPlaced = false;
  phase = 'playing';
  cursor = { r: 0, c: 0 };
  keyboardMode = false;
  overlayOpen = false;
  overlayEl.hidden = true;
  setMode(false);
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

boardEl.addEventListener('click', (event) => {
  if (phase !== 'playing' || overlayOpen) return;
  const cell = event.target.closest('.cell');
  if (!cell) return;

  keyboardMode = false;
  cursor = { r: Number(cell.dataset.row), c: Number(cell.dataset.col) };
  if (flagMode) flagAt(cursor.r, cursor.c);
  else revealAt(cursor.r, cursor.c);
});

boardEl.addEventListener('contextmenu', (event) => {
  event.preventDefault();
  if (phase !== 'playing' || overlayOpen) return;
  const cell = event.target.closest('.cell');
  if (!cell) return;

  keyboardMode = false;
  cursor = { r: Number(cell.dataset.row), c: Number(cell.dataset.col) };
  flagAt(cursor.r, cursor.c);
});

window.addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;

  if (event.key.toLowerCase() === 'f') {
    if (event.repeat || isControl(event.target) || overlayOpen) return;
    event.preventDefault();
    keyboardMode = true;
    flagAt(cursor.r, cursor.c);
    boardEl.focus({ preventScroll: true });
    return;
  }

  if (event.key === 'Enter' || event.key === ' ') {
    if (event.repeat || isControl(event.target) || overlayOpen) return;
    event.preventDefault();
    keyboardMode = true;
    revealAt(cursor.r, cursor.c);
    if (!overlayOpen) boardEl.focus({ preventScroll: true });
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
  setMode(!flagMode);
});

newGameEl.addEventListener('click', newGame);
restartOverlayEl.addEventListener('click', newGame);

start();
