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
const newGameEl = document.querySelector('#new-game');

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

function cardLabel(card, r, c) {
  const position = `Row ${r + 1}, column ${c + 1}`;
  const name = NAMES[card.symbol] ?? card.symbol;
  if (card.matched) return `${position}, matched ${name}`;
  if (card.faceUp) return `${position}, face up ${name}`;
  return `${position}, face down`;
}

function render() {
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

      if (card.matched) {
        cell.classList.add('card--matched');
        cell.textContent = card.symbol;
      } else if (card.faceUp) {
        cell.classList.add('card--face');
        cell.textContent = card.symbol;
      } else {
        cell.classList.add('card--back');
        cell.textContent = '?';
      }

      if (keyboardMode && r === cursor.r && c === cursor.c) {
        cell.classList.add('card--cursor');
      }
      cell.setAttribute('aria-label', cardLabel(card, r, c));
      row.append(cell);
    }

    rows.push(row);
  }

  boardEl.replaceChildren(...rows);
  boardEl.setAttribute(
    'aria-activedescendant',
    `card-${cursor.r}-${cursor.c}`,
  );
  boardEl.classList.toggle('board--won', isWon(game));

  if (isWon(game)) {
    statusEl.textContent = `You found all pairs in ${game.moves} moves!`;
  } else {
    statusEl.textContent = `Moves ${game.moves} · Pairs ${matchedPairs(game)}/${PAIRS}`;
  }
}

function flip(index) {
  if (isWon(game) || game.locked) return;

  const next = flipCard(game, index);
  if (next === game) return;
  game = next;
  render();

  if (game.locked) {
    mismatchTimer = setTimeout(() => {
      mismatchTimer = null;
      game = hideMismatch(game);
      render();
    }, 750);
  }
}

function start() {
  if (mismatchTimer !== null) clearTimeout(mismatchTimer);
  mismatchTimer = null;
  game = createGame();
  cursor = { r: 0, c: 0 };
  keyboardMode = false;
  render();
}

function isControl(target) {
  return target instanceof Element && target.closest('button, a');
}

boardEl.addEventListener('click', (event) => {
  if (isWon(game) || game.locked) return;
  const cell = event.target.closest('.card');
  if (!cell) return;

  keyboardMode = false;
  cursor = { r: Number(cell.dataset.row), c: Number(cell.dataset.col) };
  flip(cursor.r * COLS + cursor.c);
});

window.addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;

  if (event.key === 'Enter' || event.key === ' ') {
    if (isControl(event.target)) return;
    event.preventDefault();
    keyboardMode = true;
    flip(cursor.r * COLS + cursor.c);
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

newGameEl.addEventListener('click', start);

start();
