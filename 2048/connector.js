import { applyMove, canMove, hasWon, newBoard, swipeDirection } from './logic.js';

const boardEl = document.querySelector('#board');
const scoreEl = document.querySelector('#score');
const statusEl = document.querySelector('#status');
const newGameEl = document.querySelector('#new-game');

let board;
let score = 0;
let reached2048 = false;

function render() {
  const tiles = board.flat().map((value) => {
    const cell = document.createElement('div');
    cell.className = 'tile';
    cell.dataset.value = String(value);
    cell.textContent = value === 0 ? '' : String(value);
    return cell;
  });
  boardEl.replaceChildren(...tiles);
  scoreEl.textContent = String(score);

  if (!canMove(board)) {
    statusEl.textContent = `Game over. Final score ${score}. Start a new game.`;
  } else if (reached2048) {
    statusEl.textContent = 'You reached 2048. Keep going for a higher score.';
  } else {
    statusEl.textContent = '';
  }
}

function play(direction) {
  if (!canMove(board)) return;
  const result = applyMove(board, direction);
  if (!result.moved) return;

  board = result.board;
  score += result.gained;
  if (hasWon(board)) reached2048 = true;
  render();
}

function start() {
  board = newBoard();
  score = 0;
  reached2048 = false;
  render();
}

const KEYS = {
  arrowleft: 'left',
  arrowright: 'right',
  arrowup: 'up',
  arrowdown: 'down',
  a: 'left',
  d: 'right',
  w: 'up',
  s: 'down',
};

window.addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const direction = KEYS[event.key.toLowerCase()];
  if (!direction) return;
  event.preventDefault();
  play(direction);
});

const SWIPE_MIN = 24;
let dragStart = null;

boardEl.addEventListener('pointerdown', (event) => {
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  event.preventDefault();
  dragStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
});

window.addEventListener('pointerup', (event) => {
  if (!dragStart || event.pointerId !== dragStart.id) return;
  const dx = event.clientX - dragStart.x;
  const dy = event.clientY - dragStart.y;
  dragStart = null;
  const direction = swipeDirection(dx, dy, SWIPE_MIN);
  if (direction) play(direction);
});

window.addEventListener('pointercancel', () => {
  dragStart = null;
});

newGameEl.addEventListener('click', start);
start();
