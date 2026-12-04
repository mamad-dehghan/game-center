export const SIZE = 5;

const CROSS = [
  [0, 0],
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

export function solvedBoard() {
  return Array.from({ length: SIZE }, () => Array(SIZE).fill(false));
}

export function inBounds(r, c) {
  return r >= 0 && r < SIZE && c >= 0 && c < SIZE;
}

export function countLit(board) {
  return board.reduce(
    (total, row) => total + row.filter((lit) => lit).length,
    0,
  );
}

export function isSolved(board) {
  return board.every((row) => row.every((lit) => !lit));
}

export function affectedCells(r, c) {
  if (!inBounds(r, c)) throw new RangeError(`Cell out of bounds: ${r},${c}`);
  return CROSS.map(([dr, dc]) => [r + dr, c + dc]).filter(([rr, cc]) =>
    inBounds(rr, cc),
  );
}

export function toggle(board, r, c) {
  const next = board.map((row) => [...row]);
  for (const [rr, cc] of affectedCells(r, c)) {
    next[rr][cc] = !next[rr][cc];
  }
  return next;
}

// Builds a puzzle by clicking a solved board, so the returned solution always works.
export function generatePuzzle(rng = Math.random) {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const indices = Array.from({ length: SIZE * SIZE }, (_, i) => i);
    for (let i = indices.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }

    const clickCount = 8 + Math.floor(rng() * 5);
    const solution = indices
      .slice(0, clickCount)
      .map((index) => [Math.floor(index / SIZE), index % SIZE]);
    const board = solution.reduce(
      (state, [r, c]) => toggle(state, r, c),
      solvedBoard(),
    );

    if (!isSolved(board) && countLit(board) >= 5) {
      return { board, solution };
    }
  }

  // Practically unreachable; guarantees a solvable, non-trivial puzzle.
  return { board: toggle(solvedBoard(), 2, 2), solution: [[2, 2]] };
}
