export const ROWS = 8;
export const COLS = 8;
const DENSITY = 0.45;
const MIN_FILLED = 8;

export function createEmptyBoard(rows = ROWS, cols = COLS) {
  return Array.from({ length: rows }, () => Array(cols).fill('empty'));
}

export function rowClues(line) {
  const clues = [];
  let run = 0;

  for (const filled of line) {
    if (filled) {
      run += 1;
    } else if (run > 0) {
      clues.push(run);
      run = 0;
    }
  }
  if (run > 0) clues.push(run);
  return clues.length > 0 ? clues : [0];
}

export function cluesFor(solution) {
  const rows = solution.map(rowClues);
  const cols = Array.from({ length: solution[0].length }, (_, c) =>
    rowClues(solution.map((row) => row[c])),
  );
  return { rows, cols };
}

export function createPuzzle(rng = Math.random) {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const solution = Array.from({ length: ROWS }, () =>
      Array.from({ length: COLS }, () => rng() < DENSITY),
    );
    const filled = solution.flat().filter(Boolean).length;

    if (filled >= MIN_FILLED && filled <= ROWS * COLS - MIN_FILLED) {
      return { solution, clues: cluesFor(solution) };
    }
  }

  const fallback = Array.from({ length: ROWS }, (_, r) =>
    Array.from({ length: COLS }, (_, c) => (r + c) % 3 === 0),
  );
  return { solution: fallback, clues: cluesFor(fallback) };
}

export function toggleFill(board, r, c) {
  if (!board[r] || !board[r][c]) return board;
  const next = board.map((row) => [...row]);
  next[r][c] = next[r][c] === 'filled' ? 'empty' : 'filled';
  return next;
}

export function toggleMark(board, r, c) {
  if (!board[r] || !board[r][c]) return board;
  const next = board.map((row) => [...row]);
  next[r][c] = next[r][c] === 'marked' ? 'empty' : 'marked';
  return next;
}

export function playerClues(board) {
  return cluesFor(board.map((row) => row.map((cell) => cell === 'filled')));
}

export function isSolved(player, clues) {
  const current = playerClues(player);
  return JSON.stringify(current) === JSON.stringify(clues);
}
