import {
  COLS,
  PAIRS,
  ROWS,
  createGame,
  flipCard,
  hideMismatch,
  isWon,
  matchedPairs,
} from './logic.js';

const boardEl = document.querySelector('#board');
const statusEl = document.querySelector('#status');
const movesEl = document.querySelector('#moves');
const bestEl = document.querySelector('#best');
const newGameEl = document.querySelector('#new-game');
const overlayEl = document.querySelector('#overlay');
const overlayTextEl = document.querySelector('#overlay-text');
const restartOverlayEl = document.querySelector('#restart-overlay');

const BEST_KEY = 'games.memory-match.best';
const NAMES = {
  '🍒': 'cherry',
  '🍋': 'lemon',
  '🍇': 'grapes',
  '🍉': 'watermelon',
  '🍊': 'orange',
  '🥝': 'kiwi',
  '🍓': 'strawberry',
  '🍍': 'pineapple',
};
const DELTAS = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

let game = createGame();
let cursor = { r: 0, c: 0 };
let keyboardMode = false;
let mismatchTimer = null;
let best = loadBest();
let overlayOpen = false;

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

function cardLabel(card, r, c) {
  const position = `Row ${r + 1}, column ${c + 1}`;
  const name = NAMES[card.symbol] ?? card.symbol;
  if (card.matched) return `${position}, matched ${name}`;
  if (card.faceUp) return `${position}, face up ${name}`;
  return `${position}, face down`;
}

function render({ flipped = [], hidden = [] } = {}) {
  const flippedSet = new Set(flipped);
  const hiddenSet = new Set(hidden);
  const rows = [];

  for (let r = 0; r < ROWS; r += 1) {
    const row = document.createElement('div');
    row.className = 'row';
    row.setAttribute('role', 'row');

    for (let c = 0; c < COLS; c += 1) {
      const index = r * COLS + c;
      const card = game.cards[index];
      const cell = document.createElement('div');
      cell.className = 'card';
      cell.id = `card-${r}-${c}`;
      cell.setAttribute('role', 'gridcell');
      cell.dataset.row = String(r);
      cell.dataset.col = String(c);

      if (card.matched) cell.classList.add('card--matched');
      else if (card.faceUp) cell.classList.add('card--face');
      else cell.classList.add('card--back');

      if (flippedSet.has(index)) cell.classList.add('card--flip');
      if (hiddenSet.has(index)) cell.classList.add('card--unflip');

      if (keyboardMode && r === cursor.r && c === cursor.c) {
        cell.classList.add('card--cursor');
      }

      cell.setAttribute('aria-label', cardLabel(card, r, c));

      const inner = document.createElement('div');
      inner.className = 'card-inner';
      inner.setAttribute('aria-hidden', 'true');

      const back = document.createElement('div');
      back.className = 'card-face card-face--back';
      back.textContent = '✦';

      const front = document.createElement('div');
      front.className = 'card-face card-face--front';
      front.textContent = card.symbol;

      inner.append(back, front);
      cell.append(inner);
      row.append(cell);
    }

    rows.push(row);
  }

  boardEl.replaceChildren(...rows);
  boardEl.classList.toggle('board--won', isWon(game));
  boardEl.setAttribute(
    'aria-activedescendant',
    `card-${cursor.r}-${cursor.c}`,
  );

  movesEl.textContent = String(game.moves);
  bestEl.textContent = best === null ? '—' : String(best);
  statusEl.classList.toggle('status--won', isWon(game));

  if (isWon(game)) {
    statusEl.textContent = `All pairs found in ${game.moves} moves!`;
  } else {
    statusEl.textContent = `Pairs ${matchedPairs(game)} / ${PAIRS}`;
  }
}

function finishGame() {
  const improved = best === null || game.moves < best;
  if (improved) {
    best = game.moves;
    saveBest(best);
    bump(bestEl);
  }

  bestEl.textContent = best === null ? '—' : String(best);
  overlayTextEl.textContent = `You found all ${PAIRS} pairs in ${game.moves} moves.${
    improved ? ' New best!' : ''
  }`;
  overlayEl.hidden = false;
  overlayOpen = true;
  restartOverlayEl.focus();
}

function revealCard(index) {
  if (isWon(game) || game.locked || overlayOpen) return;

  const before = game.cards.map((card) => card.faceUp);
  const next = flipCard(game, index);
  if (next === game) return;
  game = next;

  const flipped = [];
  game.cards.forEach((card, i) => {
    if (card.faceUp && !before[i]) flipped.push(i);
  });
  render({ flipped });

  if (game.locked) {
    mismatchTimer = setTimeout(() => {
      mismatchTimer = null;
      const beforeHide = game.cards.map((card) => card.faceUp);
      game = hideMismatch(game);
      const hidden = [];
      game.cards.forEach((card, i) => {
        if (!card.faceUp && beforeHide[i]) hidden.push(i);
      });
      render({ hidden });
    }, 750);
  }

  if (isWon(game)) finishGame();
}

function start() {
  if (mismatchTimer !== null) clearTimeout(mismatchTimer);
  mismatchTimer = null;
  game = createGame();
  cursor = { r: 0, c: 0 };
  keyboardMode = false;
  overlayOpen = false;
  overlayEl.hidden = true;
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
  if (isWon(game) || game.locked || overlayOpen) return;
  const cell = event.target.closest('.card');
  if (!cell) return;

  keyboardMode = false;
  cursor = { r: Number(cell.dataset.row), c: Number(cell.dataset.col) };
  revealCard(cursor.r * COLS + cursor.c);
});

window.addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;

  if (event.key === 'Enter' || event.key === ' ') {
    if (event.repeat || isControl(event.target) || overlayOpen) return;
    event.preventDefault();
    keyboardMode = true;
    revealCard(cursor.r * COLS + cursor.c);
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

newGameEl.addEventListener('click', newGame);
restartOverlayEl.addEventListener('click', newGame);

start();
