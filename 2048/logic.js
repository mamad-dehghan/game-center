export const SIZE = 4;
export const WINNING_TILE = 2048;

const DIRECTION_TURNS = { left: 0, down: 1, right: 2, up: 3 };

export function emptyBoard() {
  return Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
}

// Slides one line toward index 0, merging each pair at most once.
export function slideLine(line) {
  const tiles = line.filter((value) => value !== 0);
  const merged = [];
  let gained = 0;

  for (let i = 0; i < tiles.length; i += 1) {
    if (tiles[i] === tiles[i + 1]) {
      const value = tiles[i] * 2;
      merged.push(value);
      gained += value;
      i += 1;
    } else {
      merged.push(tiles[i]);
    }
  }

  while (merged.length < line.length) merged.push(0);
  return { line: merged, gained };
}

export function rotateCW(board) {
  return board[0].map((_, col) => board.map((row) => row[col]).reverse());
}

export function rotateCCW(board) {
  return board[0].map((_, col) => board.map((row) => row[col])).reverse();
}

// Rotate the move direction into a left slide, then rotate the result back.
export function move(board, direction) {
  const turns = DIRECTION_TURNS[direction];
  if (turns === undefined) throw new Error(`Unknown direction: ${direction}`);

  let working = board;
  for (let i = 0; i < turns; i += 1) working = rotateCW(working);

  let gained = 0;
  working = working.map((line) => {
    const result = slideLine(line);
    gained += result.gained;
    return result.line;
  });

  for (let i = 0; i < turns; i += 1) working = rotateCCW(working);

  const moved = working.some((row, r) =>
    row.some((value, c) => value !== board[r][c]),
  );
  return { board: working, moved, gained };
}

export function spawn(board, rng = Math.random) {
  const cells = [];
  board.forEach((row, r) => {
    row.forEach((value, c) => {
      if (value === 0) cells.push([r, c]);
    });
  });
  if (cells.length === 0) return board;

  const [r, c] = cells[Math.floor(rng() * cells.length)];
  const next = board.map((row) => [...row]);
  next[r][c] = rng() < 0.9 ? 2 : 4;
  return next;
}

export function applyMove(board, direction, rng = Math.random) {
  const result = move(board, direction);
  if (!result.moved) return result;
  return { ...result, board: spawn(result.board, rng) };
}

export function newBoard(rng = Math.random) {
  return spawn(spawn(emptyBoard(), rng), rng);
}

export function canMove(board) {
  for (let r = 0; r < board.length; r += 1) {
    for (let c = 0; c < board[r].length; c += 1) {
      const value = board[r][c];
      if (value === 0) return true;
      if (c + 1 < board[r].length && value === board[r][c + 1]) return true;
      if (r + 1 < board.length && value === board[r + 1][c]) return true;
    }
  }
  return false;
}

export function hasWon(board) {
  return board.some((row) => row.some((value) => value >= WINNING_TILE));
}

export function swipeDirection(dx, dy, min = 24) {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < min) return null;
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
}
