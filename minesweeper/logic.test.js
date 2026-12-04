import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COLS,
  MINES,
  ROWS,
  countFlags,
  countMines,
  createBoard,
  isLost,
  isWon,
  neighbors,
  placeMines,
  reveal,
  toggleFlag,
} from './logic.js';

function lcg(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function boardWithMines(rows, cols, mineCoords) {
  const board = createBoard(rows, cols);
  for (const [r, c] of mineCoords) board[r][c].mine = true;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      board[r][c].adjacent = neighbors(board, r, c).filter(
        ([rr, cc]) => board[rr][cc].mine,
      ).length;
    }
  }
  return board;
}

const revealedCount = (board) =>
  board.flat().filter((cell) => cell.revealed).length;

test('createBoard builds the requested grid', () => {
  const board = createBoard(3, 4);
  assert.equal(board.length, 3);
  assert.equal(board[0].length, 4);
  assert.equal(createBoard().length, ROWS);
  assert.equal(createBoard()[0].length, COLS);
  assert.deepEqual(board[1][2], {
    mine: false,
    revealed: false,
    flagged: false,
    adjacent: 0,
  });
});

test('neighbors counts corners, edges, and centers', () => {
  const board = createBoard(5, 5);
  assert.equal(neighbors(board, 0, 0).length, 3);
  assert.equal(neighbors(board, 0, 2).length, 5);
  assert.equal(neighbors(board, 2, 2).length, 8);
});

test('placeMines keeps the 3x3 first-click area clear', () => {
  const board = createBoard(8, 8);
  const placed = placeMines(board, MINES, 4, 4, lcg(1));

  assert.equal(countMines(placed), MINES);
  assert.equal(countMines(board), 0);
  assert.equal(placed[4][4].adjacent, 0);

  for (let r = 3; r <= 5; r += 1) {
    for (let c = 3; c <= 5; c += 1) {
      assert.equal(placed[r][c].mine, false, `safe cell ${r},${c}`);
    }
  }

  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const expected = neighbors(placed, r, c).filter(
        ([rr, cc]) => placed[rr][cc].mine,
      ).length;
      assert.equal(placed[r][c].adjacent, expected);
    }
  }
});

test('placeMines falls back to a one-cell safe zone on tiny boards', () => {
  const placed = placeMines(createBoard(3, 3), 1, 1, 1, () => 0);
  assert.equal(countMines(placed), 1);
  assert.equal(placed[1][1].mine, false);
});

test('placeMines rejects impossible mine counts', () => {
  assert.throws(
    () => placeMines(createBoard(2, 2), 4, 0, 0, () => 0),
    RangeError,
  );
});

test('revealing a zero cell flood-fills the connected area', () => {
  const board = boardWithMines(5, 5, [[4, 4]]);
  const opened = reveal(board, 0, 0);

  assert.equal(opened[4][4].revealed, false);
  assert.equal(revealedCount(opened), 24);
  assert.equal(isWon(opened), true);
});

test('revealing a number reveals only that cell', () => {
  const board = boardWithMines(3, 3, [[0, 0]]);
  const opened = reveal(board, 0, 1);

  assert.equal(opened[0][1].revealed, true);
  assert.equal(opened[0][1].adjacent, 1);
  assert.equal(revealedCount(opened), 1);
});

test('flags block flood fill and cannot be revealed', () => {
  let board = boardWithMines(5, 5, [[4, 4]]);
  board = toggleFlag(board, 4, 3);
  const opened = reveal(board, 0, 0);

  assert.equal(opened[4][3].flagged, true);
  assert.equal(opened[4][3].revealed, false);
  assert.equal(isWon(opened), false);

  const clicked = reveal(opened, 4, 3);
  assert.equal(clicked[4][3].revealed, false);
  assert.equal(isLost(clicked), false);
});

test('revealing a mine loses and exposes every mine', () => {
  const board = boardWithMines(3, 3, [
    [0, 0],
    [2, 2],
  ]);
  const lost = reveal(board, 0, 0);

  assert.equal(isLost(lost), true);
  assert.equal(lost[0][0].revealed, true);
  assert.equal(lost[2][2].revealed, true);
  assert.equal(revealedCount(lost), 2);
});

test('toggleFlag is immutable, reversible, and ignores revealed cells', () => {
  const board = createBoard(3, 3);
  const flagged = toggleFlag(board, 1, 1);

  assert.equal(flagged[1][1].flagged, true);
  assert.equal(countFlags(flagged), 1);
  assert.equal(board[1][1].flagged, false);

  const unflagged = toggleFlag(flagged, 1, 1);
  assert.equal(unflagged[1][1].flagged, false);

  const opened = reveal(board, 1, 1);
  assert.equal(toggleFlag(opened, 1, 1), opened);
});

test('isWon is true once every safe cell is revealed', () => {
  const board = boardWithMines(3, 3, [[0, 0]]);
  let opened = board;
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      if (!board[r][c].mine) opened = reveal(opened, r, c);
    }
  }
  assert.equal(isWon(opened), true);
  assert.equal(isLost(opened), false);
});

test('fresh boards are neither won nor lost', () => {
  const board = createBoard();
  assert.equal(isWon(board), false);
  assert.equal(isLost(board), false);
});
