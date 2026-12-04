export const SIZE = 4;

const DIRECTIONS = {
  up: [-1, 0],
  down: [1, 0],
  left: [0, -1],
  right: [0, 1],
};

export function solvedBoard() {
  const board = [];
  for (let value = 1; value < SIZE * SIZE; value += 1) {
    board.push(value);
  }
  board.push(0);
  return Array.from({ length: SIZE }, (_, r) =>
    board.slice(r * SIZE, r * SIZE + SIZE),
  );
}

export function isSolved(board) {
  const target = solvedBoard();
  return board.every((row, r) =>
    row.every((value, c) => value === target[r][c]),
  );
}

export function emptyCell(board) {
  for (let r = 0; r < board.length; r += 1) {
    for (let c = 0; c < board[r].length; c += 1) {
      if (board[r][c] === 0) return [r, c];
    }
  }
  return null;
}

function inBounds(r, c) {
  return r >= 0 && r < SIZE && c >= 0 && c < SIZE;
}

export function canSlide(board, r, c) {
  const empty = emptyCell(board);
  if (!empty || !inBounds(r, c) || board[r][c] === 0) return false;
  const [er, ec] = empty;
  return Math.abs(er - r) + Math.abs(ec - c) === 1;
}

export function canSlideTo(board, r, c) {
  const empty = emptyCell(board);
  if (!empty || !inBounds(r, c) || board[r][c] === 0) return false;
  const [er, ec] = empty;
  return r === er || c === ec;
}

export function slideTo(board, r, c) {
  if (!canSlideTo(board, r, c)) return board;

  const [er, ec] = emptyCell(board);
  const next = board.map((row) => [...row]);

  if (r === er) {
    const step = Math.sign(c - ec);
    for (let cc = ec; cc !== c; cc += step) {
      next[er][cc] = board[er][cc + step];
    }
    next[er][c] = 0;
  } else {
    const step = Math.sign(r - er);
    for (let rr = er; rr !== r; rr += step) {
      next[rr][ec] = board[rr + step][ec];
    }
    next[r][ec] = 0;
  }

  return next;
}

export function slide(board, r, c) {
  if (!canSlide(board, r, c)) return board;
  return slideTo(board, r, c);
}

export function swipeDirection(dx, dy, min = 24) {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < min) return null;
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
}

export function moveBlank(board, direction) {
  const delta = DIRECTIONS[direction];
  if (!delta) throw new Error(`Unknown direction: ${direction}`);

  const empty = emptyCell(board);
  if (!empty) return board;

  const r = empty[0] + delta[0];
  const c = empty[1] + delta[1];
  if (!inBounds(r, c)) return board;
  return slide(board, r, c);
}

// Apply random legal moves from the solved state, so the result is always solvable.
export function shuffle(rng = Math.random, steps = 200) {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    let board = solvedBoard();

    for (let i = 0; i < steps; i += 1) {
      const [er, ec] = emptyCell(board);
      const options = [];
      for (const [direction, [dr, dc]] of Object.entries(DIRECTIONS)) {
        if (inBounds(er + dr, ec + dc)) options.push(direction);
      }
      const direction = options[Math.floor(rng() * options.length)];
      board = moveBlank(board, direction);
    }

    if (!isSolved(board)) return board;
  }

  // Practically unreachable; still solvable and not solved.
  return [
    [1, 2, 3, 4],
    [5, 6, 7, 8],
    [9, 10, 11, 12],
    [13, 14, 0, 15],
  ];
}
