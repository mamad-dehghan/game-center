import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SIZE,
  canSlide,
  canSlideTo,
  emptyCell,
  isSolved,
  moveBlank,
  shuffle,
  slide,
  slideTo,
  solvedBoard,
  swipeDirection,
} from './logic.js';

function lcg(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function isSolvable(board) {
  const flat = board.flat();
  const blankIndex = flat.indexOf(0);
  const blankRowFromBottom = SIZE - Math.floor(blankIndex / SIZE);
  const values = flat.filter((value) => value !== 0);

  let inversions = 0;
  for (let i = 0; i < values.length; i += 1) {
    for (let j = i + 1; j < values.length; j += 1) {
      if (values[i] > values[j]) inversions += 1;
    }
  }
  return (inversions + blankRowFromBottom) % 2 === 1;
}

const centeredBlank = [
  [1, 2, 3, 4],
  [5, 6, 7, 8],
  [9, 10, 0, 11],
  [12, 13, 14, 15],
];

test('solvedBoard is ordered with the gap at the end', () => {
  const board = solvedBoard();
  assert.equal(board.length, SIZE);
  assert.equal(board[0].length, SIZE);
  assert.deepEqual(board, [
    [1, 2, 3, 4],
    [5, 6, 7, 8],
    [9, 10, 11, 12],
    [13, 14, 15, 0],
  ]);
  assert.equal(isSolved(board), true);
});

test('emptyCell finds the gap', () => {
  assert.deepEqual(emptyCell(solvedBoard()), [3, 3]);
  assert.deepEqual(emptyCell(centeredBlank), [2, 2]);
});

test('canSlide accepts only orthogonal neighbors of the gap', () => {
  assert.equal(canSlide(centeredBlank, 1, 2), true);
  assert.equal(canSlide(centeredBlank, 3, 2), true);
  assert.equal(canSlide(centeredBlank, 2, 1), true);
  assert.equal(canSlide(centeredBlank, 2, 3), true);
  assert.equal(canSlide(centeredBlank, 1, 1), false);
  assert.equal(canSlide(centeredBlank, 2, 2), false);
  assert.equal(canSlide(centeredBlank, 0, 0), false);
});

test('slide swaps a neighbor into the gap without mutating', () => {
  const snapshot = structuredClone(centeredBlank);
  const moved = slide(centeredBlank, 1, 2);

  assert.equal(moved[1][2], 0);
  assert.equal(moved[2][2], 7);
  assert.equal(centeredBlank[1][2], 7);
  assert.equal(centeredBlank[2][2], 0);
  assert.deepEqual(centeredBlank, snapshot);

  assert.equal(slide(centeredBlank, 0, 0), centeredBlank);
});

test('moveBlank moves the gap in every direction', () => {
  const board = centeredBlank;

  assert.deepEqual(emptyCell(moveBlank(board, 'up')), [1, 2]);
  assert.deepEqual(emptyCell(moveBlank(board, 'down')), [3, 2]);
  assert.deepEqual(emptyCell(moveBlank(board, 'left')), [2, 1]);
  assert.deepEqual(emptyCell(moveBlank(board, 'right')), [2, 3]);

  assert.equal(moveBlank(board, 'up')[2][2], 7);
  assert.equal(moveBlank(board, 'down')[2][2], 14);
});

test('canSlideTo accepts any tile aligned with the gap', () => {
  assert.equal(canSlideTo(centeredBlank, 2, 0), true);
  assert.equal(canSlideTo(centeredBlank, 2, 3), true);
  assert.equal(canSlideTo(centeredBlank, 0, 2), true);
  assert.equal(canSlideTo(centeredBlank, 3, 2), true);
  assert.equal(canSlideTo(centeredBlank, 1, 1), false);
  assert.equal(canSlideTo(centeredBlank, 2, 2), false);
});

test('slideTo shifts a whole row or column toward the gap', () => {
  const rowMoved = slideTo(centeredBlank, 2, 0);
  assert.deepEqual(rowMoved[2], [0, 9, 10, 11]);
  assert.equal(centeredBlank[2][0], 9);

  const colMoved = slideTo(centeredBlank, 0, 2);
  assert.deepEqual(colMoved.map((row) => row[2]), [0, 3, 7, 14]);

  assert.equal(slideTo(centeredBlank, 1, 1), centeredBlank);
  assert.equal(slideTo(centeredBlank, 2, 2), centeredBlank);
});

test('swipeDirection picks the dominant axis and ignores tiny drags', () => {
  assert.equal(swipeDirection(60, 10), 'right');
  assert.equal(swipeDirection(-60, 10), 'left');
  assert.equal(swipeDirection(10, 60), 'down');
  assert.equal(swipeDirection(10, -60), 'up');
  assert.equal(swipeDirection(23, 23), null);
  assert.equal(swipeDirection(24, 0), 'right');
});

test('moveBlank stops at the edges and rejects unknown directions', () => {
  const solved = solvedBoard();
  assert.equal(moveBlank(solved, 'down'), solved);
  assert.equal(moveBlank(solved, 'right'), solved);
  assert.throws(() => moveBlank(solved, 'sideways'), Error);
});

test('shuffle produces a solvable, unfinished permutation', () => {
  const board = shuffle(lcg(9));
  const flat = board.flat().sort((a, b) => a - b);

  assert.deepEqual(flat, Array.from({ length: 16 }, (_, i) => i));
  assert.equal(isSolved(board), false);
  assert.equal(isSolvable(board), true);
});

test('shuffle is deterministic for a given rng', () => {
  assert.deepEqual(shuffle(lcg(4)), shuffle(lcg(4)));
});
