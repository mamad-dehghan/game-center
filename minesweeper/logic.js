export const ROWS = 8;
export const COLS = 8;
export const MINES = 10;

export function createBoard(rows = ROWS, cols = COLS) {
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({
      mine: false,
      revealed: false,
      flagged: false,
      adjacent: 0,
    })),
  );
}

function cloneBoard(board) {
  return board.map((row) => row.map((cell) => ({ ...cell })));
}

function assertCell(board, r, c) {
  if (!board[r] || !board[r][c]) {
    throw new RangeError(`Cell out of bounds: ${r},${c}`);
  }
}

export function neighbors(board, r, c) {
  assertCell(board, r, c);
  const coords = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const rr = r + dr;
      const cc = c + dc;
      if (board[rr]?.[cc]) coords.push([rr, cc]);
    }
  }
  return coords;
}

export function countMines(board) {
  return board.reduce(
    (total, row) => total + row.filter((cell) => cell.mine).length,
    0,
  );
}

export function countFlags(board) {
  return board.reduce(
    (total, row) => total + row.filter((cell) => cell.flagged).length,
    0,
  );
}

// Places mines only after the first click, keeping the clicked 3x3 area clear.
export function placeMines(board, count, safeR, safeC, rng = Math.random) {
  assertCell(board, safeR, safeC);
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError(`Invalid mine count: ${count}`);
  }

  const rows = board.length;
  const cols = board[0].length;
  const all = [];
  const safe = new Set();
  for (let r = safeR - 1; r <= safeR + 1; r += 1) {
    for (let c = safeC - 1; c <= safeC + 1; c += 1) {
      if (board[r]?.[c]) safe.add(`${r},${c}`);
    }
  }
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (!safe.has(`${r},${c}`)) all.push([r, c]);
    }
  }

  let candidates = all;
  if (candidates.length < count) {
    // Tiny boards may not afford a 3x3 opening; guarantee the clicked cell only.
    candidates = [];
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        if (r !== safeR || c !== safeC) candidates.push([r, c]);
      }
    }
  }
  if (candidates.length < count) {
    throw new RangeError(`Cannot place ${count} mines on ${rows}x${cols}`);
  }

  for (let i = candidates.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }

  const next = cloneBoard(board);
  next.forEach((row) => {
    row.forEach((cell) => {
      cell.mine = false;
      cell.adjacent = 0;
    });
  });
  for (let i = 0; i < count; i += 1) {
    const [r, c] = candidates[i];
    next[r][c].mine = true;
  }
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      next[r][c].adjacent = neighbors(next, r, c).filter(
        ([rr, cc]) => next[rr][cc].mine,
      ).length;
    }
  }
  return next;
}

export function reveal(board, r, c) {
  assertCell(board, r, c);
  const target = board[r][c];
  if (target.revealed || target.flagged) return board;

  const next = cloneBoard(board);
  if (target.mine) {
    next.forEach((row) => {
      row.forEach((cell) => {
        if (cell.mine) cell.revealed = true;
      });
    });
    return next;
  }

  const stack = [[r, c]];
  while (stack.length > 0) {
    const [rr, cc] = stack.pop();
    const cell = next[rr][cc];
    if (cell.revealed || cell.flagged || cell.mine) continue;

    cell.revealed = true;
    if (cell.adjacent === 0) {
      for (const [nr, nc] of neighbors(next, rr, cc)) stack.push([nr, nc]);
    }
  }
  return next;
}

export function toggleFlag(board, r, c) {
  assertCell(board, r, c);
  if (board[r][c].revealed) return board;

  const next = cloneBoard(board);
  next[r][c].flagged = !next[r][c].flagged;
  return next;
}

export function isLost(board) {
  return board.some((row) => row.some((cell) => cell.mine && cell.revealed));
}

export function isWon(board) {
  return board.every((row) =>
    row.every((cell) => cell.mine || cell.revealed),
  );
}
