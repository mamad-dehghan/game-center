import {
  MAX_GUESSES,
  WORD_LENGTH,
  backspace,
  createGame,
  keyboardStates,
  submitGuess,
  typeLetter,
} from './logic.js';

const gridEl = document.querySelector('#grid');
const keyboardEl = document.querySelector('#keyboard');
const statusEl = document.querySelector('#status');
const bestEl = document.querySelector('#best');
const newGameEl = document.querySelector('#new-game');
const overlayEl = document.querySelector('#overlay');
const overlayTitleEl = document.querySelector('#overlay-title');
const overlayTextEl = document.querySelector('#overlay-text');
const restartOverlayEl = document.querySelector('#restart-overlay');

const KEY_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const ERROR_MESSAGES = {
  short: 'Not enough letters.',
  unknown: 'Not in word list.',
};
const BEST_KEY = 'games.wordle.best';
const REVEAL_STEP_MS = 110;
const REVEAL_MS = 300;
const END_DELAY_MS =
  (WORD_LENGTH - 1) * REVEAL_STEP_MS + REVEAL_MS + 120;

let game = createGame();
let error = '';
let best = loadBest();
let overlayOpen = false;
let endTimer = null;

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

function renderGrid(revealRow = null) {
  const rows = [];

  for (let r = 0; r < MAX_GUESSES; r += 1) {
    const row = document.createElement('div');
    row.className = 'row';
    row.setAttribute('role', 'row');

    const guess = game.guesses[r];
    for (let c = 0; c < WORD_LENGTH; c += 1) {
      const tile = document.createElement('div');
      tile.className = 'tile';
      tile.setAttribute('role', 'gridcell');

      let letter = '';
      let status = null;
      if (guess) {
        letter = guess.word[c];
        status = guess.score[c];
      } else if (r === game.guesses.length && game.status === 'playing') {
        letter = game.current[c] ?? '';
      }

      if (letter) tile.classList.add('tile--filled');
      if (status) tile.classList.add(`tile--${status}`);
      if (letter) tile.textContent = letter.toUpperCase();

      if (r === revealRow && status) {
        tile.classList.add('tile--reveal');
        tile.style.setProperty(
          '--reveal-delay',
          `${c * REVEAL_STEP_MS}ms`,
        );
      }

      tile.setAttribute(
        'aria-label',
        `Row ${r + 1}, column ${c + 1}, ${
          letter ? letter.toUpperCase() : 'empty'
        }${status ? `, ${status}` : ''}`,
      );
      row.append(tile);
    }

    rows.push(row);
  }

  gridEl.replaceChildren(...rows);
  gridEl.classList.toggle('grid--won', game.status === 'won');
  gridEl.classList.toggle('grid--lost', game.status === 'lost');
}

function renderKeyboard() {
  const statuses = keyboardStates(game.guesses);
  const rows = [];

  KEY_ROWS.forEach((letters, index) => {
    const row = document.createElement('div');
    row.className = 'key-row';

    if (index === 2) {
      const enter = document.createElement('button');
      enter.type = 'button';
      enter.className = 'key key--wide';
      enter.dataset.key = 'enter';
      enter.textContent = 'Enter';
      enter.setAttribute('aria-label', 'Enter: submit guess');
      row.append(enter);
    }

    for (const letter of letters) {
      const key = document.createElement('button');
      key.type = 'button';
      key.className = 'key';
      key.dataset.key = letter;
      key.textContent = letter.toUpperCase();
      const state = statuses[letter];
      if (state) key.classList.add(`key--${state}`);
      key.setAttribute(
        'aria-label',
        `${letter.toUpperCase()}${state ? `, ${state}` : ''}`,
      );
      row.append(key);
    }

    if (index === 2) {
      const erase = document.createElement('button');
      erase.type = 'button';
      erase.className = 'key key--wide';
      erase.dataset.key = 'back';
      erase.textContent = '⌫';
      erase.setAttribute('aria-label', '⌫ Backspace');
      row.append(erase);
    }

    rows.push(row);
  });

  keyboardEl.replaceChildren(...rows);
}

function render({ revealRow = null } = {}) {
  renderGrid(revealRow);
  renderKeyboard();

  bestEl.textContent = best === null ? '—' : `${best}/6`;
  statusEl.classList.toggle('status--error', Boolean(error));
  statusEl.classList.toggle('status--won', !error && game.status === 'won');
  statusEl.classList.toggle('status--lost', !error && game.status === 'lost');

  if (error) {
    statusEl.textContent = error;
  } else if (game.status === 'won') {
    statusEl.textContent = `Solved in ${game.guesses.length}/${MAX_GUESSES}!`;
  } else if (game.status === 'lost') {
    statusEl.textContent = `Out of guesses. The word was ${game.target.toUpperCase()}.`;
  } else {
    statusEl.textContent = `Guess ${game.guesses.length + 1} of ${MAX_GUESSES}`;
  }
}

function finishGame() {
  if (overlayOpen) return;

  const won = game.status === 'won';
  let improved = false;
  if (won) {
    improved = best === null || game.guesses.length < best;
    if (improved) {
      best = game.guesses.length;
      saveBest(best);
      bump(bestEl);
    }
    bestEl.textContent = best === null ? '—' : `${best}/6`;
    overlayTitleEl.textContent = 'Solved!';
    overlayTextEl.textContent = `Got it in ${game.guesses.length}/${MAX_GUESSES}.${
      improved ? ' New best!' : ''
    }`;
  } else {
    overlayTitleEl.textContent = 'Out of guesses';
    overlayTextEl.textContent = `The word was ${game.target.toUpperCase()}.`;
  }

  overlayEl.classList.toggle('overlay--won', won);
  overlayEl.classList.toggle('overlay--lost', !won);
  overlayEl.hidden = false;
  overlayOpen = true;
  restartOverlayEl.focus();
}

function submit() {
  if (game.status !== 'playing' || overlayOpen) return;
  const result = submitGuess(game);
  if (result.error) {
    error = ERROR_MESSAGES[result.error] ?? '';
    render();
    return;
  }

  game = result.game;
  error = '';
  const revealRow = game.guesses.length - 1;
  render({ revealRow });

  if (game.status !== 'playing') {
    if (endTimer !== null) clearTimeout(endTimer);
    endTimer = setTimeout(() => {
      endTimer = null;
      finishGame();
    }, END_DELAY_MS);
  }
}

function type(letter) {
  if (game.status !== 'playing' || overlayOpen) return;
  const next = typeLetter(game, letter);
  if (next === game) return;
  game = next;
  error = '';
  render();
}

function erase() {
  if (game.status !== 'playing' || overlayOpen) return;
  const next = backspace(game);
  if (next === game) return;
  game = next;
  error = '';
  render();
}

function activate(key) {
  if (key === 'enter') submit();
  else if (key === 'back') erase();
  else type(key);
}

function start() {
  if (endTimer !== null) clearTimeout(endTimer);
  endTimer = null;
  game = createGame();
  error = '';
  overlayOpen = false;
  overlayEl.hidden = true;
  render();
}

function newGame() {
  const fromOverlay = overlayOpen;
  start();
  newGameEl.blur();
  if (fromOverlay) newGameEl.focus();
}

function isControl(target) {
  return target instanceof Element && target.closest('button, a');
}

keyboardEl.addEventListener('click', (event) => {
  const key = event.target.closest('.key');
  if (!key) return;
  activate(key.dataset.key);
});

window.addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (overlayOpen) return;

  if (event.key === 'Enter') {
    if (isControl(event.target)) return;
    event.preventDefault();
    submit();
    return;
  }

  if (event.key === 'Backspace') {
    event.preventDefault();
    erase();
    return;
  }

  if (/^[a-zA-Z]$/.test(event.key)) {
    event.preventDefault();
    type(event.key.toLowerCase());
  }
});

newGameEl.addEventListener('click', newGame);
restartOverlayEl.addEventListener('click', newGame);

start();
