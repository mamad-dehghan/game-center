export const COLS = 20;
export const ROWS = 20;

export const DIRECTIONS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const OPPOSITE = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};

export function placeFood(snake, rng = Math.random) {
  const occupied = new Set(snake.map(({ x, y }) => `${x},${y}`));
  const cells = [];

  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      if (!occupied.has(`${x},${y}`)) cells.push({ x, y });
    }
  }

  if (cells.length === 0) return null;
  return cells[Math.floor(rng() * cells.length)];
}

export function createGame(rng = Math.random) {
  const y = Math.floor(ROWS / 2);
  const x = Math.floor(COLS / 2);
  const snake = [
    { x, y },
    { x: x - 1, y },
    { x: x - 2, y },
  ];

  return {
    snake,
    direction: 'right',
    pendingDirection: null,
    food: placeFood(snake, rng),
    pellets: [],
    score: 0,
    status: 'playing',
  };
}

export function turn(state, direction) {
  if (
    state.status !== 'playing' ||
    !DIRECTIONS[direction] ||
    state.pendingDirection ||
    direction === state.direction ||
    OPPOSITE[state.direction] === direction
  ) {
    return state;
  }
  return { ...state, pendingDirection: direction };
}

export function step(state, rng = Math.random) {
  if (state.status !== 'playing') return state;

  const direction = state.pendingDirection ?? state.direction;
  const delta = DIRECTIONS[direction];
  const head = state.snake[0];
  const next = { x: head.x + delta.x, y: head.y + delta.y };
  const eats =
    state.food !== null &&
    next.x === state.food.x &&
    next.y === state.food.y;

  const pellets = state.pellets ?? [];
  const tailIndex = state.snake.length - 1;
  const willGrow = pellets.includes(tailIndex);
  const body = willGrow ? state.snake : state.snake.slice(0, -1);
  const hitsWall =
    next.x < 0 || next.x >= COLS || next.y < 0 || next.y >= ROWS;
  const hitsSelf = body.some((part) => part.x === next.x && part.y === next.y);

  if (hitsWall || hitsSelf) {
    return { ...state, direction, pendingDirection: null, status: 'over' };
  }

  const snake = [next, ...state.snake];
  if (!willGrow) snake.pop();

  let nextPellets = [...pellets];
  if (willGrow) {
    const digested = nextPellets.indexOf(tailIndex);
    if (digested >= 0) nextPellets.splice(digested, 1);
  }
  nextPellets = nextPellets.map((index) => index + 1);
  if (eats) nextPellets.push(1);

  const food = eats ? placeFood(snake, rng) : state.food;
  return {
    ...state,
    snake,
    direction,
    pendingDirection: null,
    food,
    pellets: nextPellets,
    score: state.score + (eats ? 1 : 0),
    status: eats && food === null ? 'won' : 'playing',
  };
}

export function swipeDirection(dx, dy, min = 24) {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < min) return null;
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
}
