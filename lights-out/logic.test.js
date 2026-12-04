import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SIZE,
  affectedCells,
  countLit,
  generatePuzzle,
  isSolved,
  solvedBoard,
  toggle,
} from './logic.js';

function lcg(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

test('solvedBoard is empty and already solved', () => {
  const board = solvedBoard();
  assert.equal(board.length, SIZE);
  assert.equal(board[0].length, SIZE);
  assert.equal(countLit(board), 0);
  assert.equal(isSolved(board), true);
});

test('toggle flips the center and its four orthogonal neighbors', () => {
  const board = solvedBoard();
  const next = toggle(board, 2, 2);

  assert.deepEqual(next[2], [false, true, true, true, false]);
  assert.equal(next[1][2], true);
  assert.equal(next[3][2], true);
  assert.equal(next[2][1], true);
  assert.equal(next[2][3], true);
  assert.equal(countLit(next), 5);
  assert.equal(next[0][0], false);
  assert.equal(countLit(board), 0);
});

test('corners flip three cells and edges flip four', () => {
  assert.equal(countLit(toggle(solvedBoard(), 0, 0)), 3);
  assert.equal(countLit(toggle(solvedBoard(), 0, 2)), 4);
});

test('toggle is its own inverse and does not mutate the input', () => {
  const board = solvedBoard();
  board[1][3] = true;
  const snapshot = structuredClone(board);
  const once = toggle(board, 1, 2);
  const twice = toggle(once, 1, 2);

  assert.deepEqual(twice, snapshot);
  assert.deepEqual(board, snapshot);
});

test('toggle rejects out-of-bounds cells', () => {
  assert.throws(() => toggle(solvedBoard(), -1, 0), RangeError);
  assert.throws(() => toggle(solvedBoard(), 0, 5), RangeError);
});

test('affectedCells returns the in-bounds cross', () => {
  assert.deepEqual(affectedCells(2, 2), [
    [2, 2],
    [1, 2],
    [3, 2],
    [2, 1],
    [2, 3],
  ]);
  assert.equal(affectedCells(0, 0).length, 3);
  assert.equal(affectedCells(0, 2).length, 4);
});

test('isSolved and countLit recognize lit cells', () => {
  const board = solvedBoard();
  board[4][0] = true;
  assert.equal(isSolved(board), false);
  assert.equal(countLit(board), 1);
});

test('generated puzzles are non-trivial and solvable by replaying the solution', () => {
  const { board, solution } = generatePuzzle(lcg(42));

  assert.equal(board.length, SIZE);
  assert.equal(isSolved(board), false);
  assert.ok(countLit(board) >= 5);
  assert.ok(solution.length >= 1 && solution.length <= 12);

  const unique = new Set(solution.map(([r, c]) => r * SIZE + c));
  assert.equal(unique.size, solution.length);

  const replayed = solution.reduce(
    (state, [r, c]) => toggle(state, r, c),
    board,
  );
  assert.equal(isSolved(replayed), true);
});

test('generation is deterministic for a given rng', () => {
  const first = generatePuzzle(lcg(7));
  const second = generatePuzzle(lcg(7));
  assert.deepEqual(first, second);
});
