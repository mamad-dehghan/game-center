export const ROWS = 18;
export const COLS = 18;
export const DENSITY = 0.3;

export function createEmptyGrid(rows = ROWS, cols = COLS) {
  return Array.from({ length: rows }, () => Array(cols).fill(false));
}

export function randomGrid(rng = Math.random, density = DENSITY) {
  return Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => rng() < density),
  );
}

export function toggleCell(grid, r, c) {
  if (!grid[r] || grid[r][c] === undefined) return grid;
  const next = grid.map((row) => [...row]);
  next[r][c] = !next[r][c];
  return next;
}

export function countNeighbors(grid, r, c) {
  let count = 0;
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const rr = r + dr;
      const cc = c + dc;
      if (rr >= 0 && rr < grid.length && cc >= 0 && cc < grid[0].length) {
        if (grid[rr][cc]) count += 1;
      }
    }
  }
  return count;
}

export function nextGeneration(grid) {
  return grid.map((row, r) =>
    row.map((alive, c) => {
      const neighbors = countNeighbors(grid, r, c);
      return alive ? neighbors === 2 || neighbors === 3 : neighbors === 3;
    }),
  );
}

export function population(grid) {
  return grid.reduce(
    (total, row) => total + row.filter((alive) => alive).length,
    0,
  );
}
