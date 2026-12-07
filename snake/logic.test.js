import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COLS,
  ROWS,
  createGame,
  placeFood,
  step,
  swipeDirection,
  turn,
} from './logic.js';

const fixedFood = { x: 0, y: 0 };

function stateWith(snake, direction, food = fixedFood) {
  return {
    snake,
    direction,
    pendingDirection: null,
    food,
    pellets: [],
    score: 0,
    status: 'playing',
  };
}

test('createGame builds a centered snake and food away from it', () => {
  const game = createGame(() => 0);
  assert.equal(game.snake.length, 3);
  assert.deepEqual(game.snake[0], { x: 10, y: 10 });
  assert.equal(game.direction, 'right');
  assert.equal(game.score, 0);
  assert.deepEqual(game.pellets, []);
  assert.equal(game.status, 'playing');
  assert.ok(game.food);
  assert.ok(
    !game.snake.some((part) => part.x === game.food.x && part.y === game.food.y),
  );
});

test('placeFood avoids the snake and handles a full board', () => {
  const snake = [{ x: 0, y: 0 }];
  const food = placeFood(snake, () => 0);
  assert.ok(!(food.x === 0 && food.y === 0));

  const full = [];
  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) full.push({ x, y });
  }
  assert.equal(placeFood(full), null);
});

test('turn accepts a new direction once and rejects reversals', () => {
  const game = createGame(() => 0);
  const turned = turn(game, 'up');
  assert.equal(turned.pendingDirection, 'up');
  assert.equal(turn(turned, 'left'), turned);
  assert.equal(turn(game, 'left'), game);
  assert.equal(turn(game, 'right'), game);
});

test('step moves the snake and clears the pending turn', () => {
  const game = createGame(() => 0);
  const turned = turn(game, 'up');
  const moved = step(turned, () => 0);

  assert.deepEqual(moved.snake[0], { x: 10, y: 9 });
  assert.equal(moved.snake.length, 3);
  assert.equal(moved.direction, 'up');
  assert.equal(moved.pendingDirection, null);
});

test('eating food starts digestion without immediate growth', () => {
  const state = stateWith(
    [
      { x: 2, y: 2 },
      { x: 1, y: 2 },
      { x: 0, y: 2 },
    ],
    'right',
    { x: 3, y: 2 },
  );
  const moved = step(state, () => 0);

  assert.equal(moved.score, 1);
  assert.equal(moved.snake.length, 3);
  assert.deepEqual(moved.pellets, [1]);
  assert.equal(moved.status, 'playing');
  assert.ok(
    !moved.snake.some(
      (part) => part.x === moved.food.x && part.y === moved.food.y,
    ),
  );
});

test('a swallowed pellet travels to the tail and then grows the snake', () => {
  let game = stateWith(
    [
      { x: 2, y: 2 },
      { x: 1, y: 2 },
      { x: 0, y: 2 },
    ],
    'right',
    { x: 3, y: 2 },
  );

  game = step(game, () => 0);
  assert.equal(game.snake.length, 3);
  assert.deepEqual(game.pellets, [1]);

  game = step(game, () => 0);
  assert.equal(game.snake.length, 3);
  assert.deepEqual(game.pellets, [2]);

  game = step(game, () => 0);
  assert.equal(game.snake.length, 4);
  assert.deepEqual(game.pellets, []);
});

test('a growing tail stays occupied for collision checks', () => {
  const snake = [
    { x: 1, y: 1 },
    { x: 0, y: 1 },
    { x: 0, y: 2 },
    { x: 1, y: 2 },
  ];
  const base = stateWith(snake, 'down', { x: 5, y: 5 });

  const safe = step(base, () => 0);
  assert.equal(safe.status, 'playing');

  const growing = { ...base, pellets: [3] };
  const collision = step(growing, () => 0);
  assert.equal(collision.status, 'over');
});

test('hitting a wall ends the game', () => {
  const state = stateWith(
    [
      { x: COLS - 1, y: 4 },
      { x: COLS - 2, y: 4 },
      { x: COLS - 3, y: 4 },
    ],
    'right',
    { x: 0, y: 0 },
  );
  const moved = step(state);

  assert.equal(moved.status, 'over');
  assert.equal(step(moved), moved);
});

test('hitting the body ends the game', () => {
  const state = stateWith(
    [
      { x: 2, y: 2 },
      { x: 3, y: 2 },
      { x: 3, y: 3 },
      { x: 2, y: 3 },
      { x: 1, y: 3 },
    ],
    'down',
    { x: 0, y: 0 },
  );
  const moved = step(state);
  assert.equal(moved.status, 'over');
});

test('swipeDirection picks the dominant axis and ignores tiny drags', () => {
  assert.equal(swipeDirection(60, 10), 'right');
  assert.equal(swipeDirection(-60, 10), 'left');
  assert.equal(swipeDirection(10, 60), 'down');
  assert.equal(swipeDirection(10, -60), 'up');
  assert.equal(swipeDirection(20, 20), null);
  assert.equal(swipeDirection(24, 0), 'right');
});

test('createGame is deterministic for a given rng', () => {
  assert.deepEqual(createGame(() => 0.5), createGame(() => 0.5));
});
