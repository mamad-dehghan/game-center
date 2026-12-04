import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COLS,
  ROWS,
  cluesFor,
  createEmptyBoard,
  createPuzzle,
  isSolved,
  playerClues,
  rowClues,
  toggleFill,
  toggleMark,
} from './logic.js';

function lcg(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

test('rowClues counts consecutive runs', () => {
  assert.deepEqual(rowClues([true, true, false, true]), [2, 1]);
  assert.deepEqual(rowClues([true, true, true]), [3]);
  assert.deepEqual(rowClues([false, false, false]), [0]);
  assert.deepEqual(rowClues([true, false, true, true, false, true]), [1, 2, 1]);
});

test('cluesFor computes row and column clues', () => {
  const solution = [
    [true, true, false],
    [false, true, false],
    [true, false, true],
  ];
  assert.deepEqual(cluesFor(solution), {
    rows: [[2], [1], [1, 1]],
    cols: [[1, 1], [2], [1]],
  });
});

test('createPuzzle is deterministic and non-trivial', () => {
  const puzzle = createPuzzle(lcg(5));
  assert.equal(puzzle.solution.length, ROWS);
  assert.equal(puzzle.solution[0].length, COLS);

  const filled = puzzle.solution.flat().filter(Boolean).length;
  assert.ok(filled >= 8 && filled <= ROWS * COLS - 8);
  assert.deepEqual(puzzle.clues, cluesFor(puzzle.solution));
});

test('an impossible all-or-nothing rng falls back to a solvable board', () => {
  const emptyAttempt = createPuzzle(() => 0);
  const fullAttempt = createPuzzle(() => 1);

  assert.ok(emptyAttempt.solution.flat().some(Boolean));
  assert.ok(fullAttempt.solution.flat().some((cell) => !cell));
  assert.equal(emptyAttempt.solution.length, ROWS);
});

test('toggleFill and toggleMark are immutable and replace each other', () => {
  const board = createEmptyBoard(3, 3);

  const filled = toggleFill(board, 1, 1);
  assert.equal(filled[1][1], 'filled');
  assert.equal(board[1][1], 'empty');

  const markedFromFill = toggleMark(filled, 1, 1);
  assert.equal(markedFromFill[1][1], 'marked');

  const filledFromMark = toggleFill(markedFromFill, 1, 1);
  assert.equal(filledFromMark[1][1], 'filled');

  assert.equal(toggleFill(filled, 1, 1)[1][1], 'empty');
  assert.equal(toggleMark(markedFromFill, 1, 1)[1][1], 'empty');
  assert.equal(toggleFill(board, 9, 9), board);
});

test('empty boards do not solve a real puzzle', () => {
  const puzzle = createPuzzle(lcg(2));
  const player = createEmptyBoard();
  assert.equal(isSolved(player, puzzle.clues), false);
  assert.deepEqual(playerClues(player), cluesFor(
    Array.from({ length: ROWS }, () => Array(COLS).fill(false)),
  ));
});

test('a board is solved when its clues match, including alternatives', () => {
  const clues = {
    rows: [[1], [1]],
    cols: [[1], [1]],
  };
  const diagonal = [
    ['filled', 'empty'],
    ['empty', 'filled'],
  ];
  const antiDiagonal = [
    ['empty', 'filled'],
    ['filled', 'empty'],
  ];

  assert.equal(isSolved(diagonal, clues), true);
  assert.equal(isSolved(antiDiagonal, clues), true);
  assert.equal(
    isSolved(
      [
        ['filled', 'empty'],
        ['filled', 'empty'],
      ],
      clues,
    ),
    false,
  );
});

test('marks do not count as filled cells', () => {
  const clues = {
    rows: [[1], [0]],
    cols: [[1], [0]],
  };
  const marked = [
    ['marked', 'marked'],
    ['marked', 'marked'],
  ];
  assert.equal(isSolved(marked, clues), false);
});

test('filling a generated solution wins', () => {
  const puzzle = createPuzzle(lcg(11));
  const player = puzzle.solution.map((row) =>
    row.map((filled) => (filled ? 'filled' : 'empty')),
  );
  assert.equal(isSolved(player, puzzle.clues), true);
});
