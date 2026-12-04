export const SIZE = 4;
export const WINNING_TILE = 2048;

const DIRECTION_TURNS = { left: 0, down: 1, right: 2, up: 3 };

export function emptyBoard() {
  return Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
}

// Slides one line toward index 0, merging each pair at most once.
// Also records which source indices produced each output slot, for animation.
function slideDetailed(line) {
  const tiles = line
    .map((value, index) => ({ value, index }))
    .filter((tile) => tile.value !== 0);
  const merged = [];
  const sources = [];
  let gained = 0;

  for (let i = 0; i < tiles.length; i += 1) {
    if (tiles[i].value === tiles[i + 1]?.value) {
      const value = tiles[i].value * 2;
      merged.push(value);
      sources.push([tiles[i].index, tiles[i + 1].index]);
      gained += value;
      i += 1;
    } else {
      merged.push(tiles[i].value);
      sources.push([tiles[i].index]);
    }
  }

  while (merged.length < line.length) {
    merged.push(0);
    sources.push([]);
  }
  return { line: merged, gained, sources };
}

export function slideLine(line) {
  const { line: merged, gained } = slideDetailed(line);
  return { line: merged, gained };
}

function mapBack(r, c, turns) {
  for (let i = 0; i < turns; i += 1) [r, c] = [SIZE - 1 - c, r];
  return [r, c];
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
  const slides = [];
  working = working.map((line, row) => {
    const result = slideDetailed(line);
    gained += result.gained;

    result.sources.forEach((sources, col) => {
      if (sources.length === 0) return;
      // For a merge, animate from the source that actually travels.
      const source = sources.find((index) => index !== col) ?? sources[0];
      slides.push({
        from: mapBack(row, source, turns),
        to: mapBack(row, col, turns),
        value: result.line[col],
        merged: sources.length > 1,
      });
    });

    return result.line;
  });

  for (let i = 0; i < turns; i += 1) working = rotateCCW(working);

  const moved = working.some((row, r) =>
    row.some((value, c) => value !== board[r][c]),
  );
  return { board: working, moved, gained, slides };
}

export function spawnTile(board, rng = Math.random) {
  const cells = [];
  board.forEach((row, r) => {
    row.forEach((value, c) => {
      if (value === 0) cells.push([r, c]);
    });
  });
  if (cells.length === 0) return { board, cell: null };

  const [r, c] = cells[Math.floor(rng() * cells.length)];
  const next = board.map((row) => [...row]);
  next[r][c] = rng() < 0.9 ? 2 : 4;
  return { board: next, cell: [r, c] };
}

export function spawn(board, rng = Math.random) {
  return spawnTile(board, rng).board;
}

export function applyMove(board, direction, rng = Math.random) {
  const result = move(board, direction);
  if (!result.moved) return result;

  const spawned = spawnTile(result.board, rng);
  return { ...result, board: spawned.board, spawned: spawned.cell };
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
