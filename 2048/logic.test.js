import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyMove,
  canMove,
  emptyBoard,
  hasWon,
  move,
  newBoard,
  rotateCCW,
  rotateCW,
  slideLine,
  spawn,
  swipeDirection,
} from './logic.js';

const tileCount = (board) => board.flat().filter(Boolean).length;

test('slideLine slides, merges each pair once, and pads', () => {
  const cases = [
    [[2, 2, 2, 2], [4, 4, 0, 0], 8],
    [[4, 2, 2, 0], [4, 4, 0, 0], 4],
    [[2, 2, 4, 0], [4, 4, 0, 0], 4],
    [[4, 4, 4, 0], [8, 4, 0, 0], 8],
    [[2, 2, 2, 0], [4, 2, 0, 0], 4],
    [[2, 0, 2, 4], [4, 4, 0, 0], 4],
    [[2, 4, 2, 4], [2, 4, 2, 4], 0],
    [[0, 0, 0, 2], [2, 0, 0, 0], 0],
    [[0, 0, 0, 0], [0, 0, 0, 0], 0],
  ];

  for (const [input, line, gained] of cases) {
    assert.deepEqual(slideLine(input), { line, gained }, `slide ${input}`);
  }
});

test('rotations are inverses and rotate the right way', () => {
  const board = [
    [1, 2],
    [3, 4],
  ];

  assert.deepEqual(rotateCW(board), [
    [3, 1],
    [4, 2],
  ]);
  assert.deepEqual(rotateCCW(board), [
    [2, 4],
    [1, 3],
  ]);

  let turned = board;
  for (let i = 0; i < 4; i += 1) turned = rotateCW(turned);
  assert.deepEqual(turned, board);
});

test('move handles all four directions', () => {
  const vertical = [
    [2, 0, 0, 0],
    [2, 0, 0, 0],
    [4, 0, 0, 0],
    [4, 0, 0, 0],
  ];

  const up = move(vertical, 'up');
  assert.equal(up.moved, true);
  assert.equal(up.gained, 12);
  assert.deepEqual(up.board, [
    [4, 0, 0, 0],
    [8, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ]);

  const down = move(vertical, 'down');
  assert.equal(down.moved, true);
  assert.equal(down.gained, 12);
  assert.deepEqual(down.board, [
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [4, 0, 0, 0],
    [8, 0, 0, 0],
  ]);

  const horizontal = [
    [2, 0, 0, 2],
    [0, 2, 2, 0],
    [4, 4, 4, 4],
    [0, 0, 0, 0],
  ];

  const left = move(horizontal, 'left');
  assert.equal(left.gained, 24);
  assert.deepEqual(left.board, [
    [4, 0, 0, 0],
    [4, 0, 0, 0],
    [8, 8, 0, 0],
    [0, 0, 0, 0],
  ]);

  const right = move(horizontal, 'right');
  assert.equal(right.gained, 24);
  assert.deepEqual(right.board, [
    [0, 0, 0, 4],
    [0, 0, 0, 4],
    [0, 0, 8, 8],
    [0, 0, 0, 0],
  ]);
});

test('move reports no change without mutating the board', () => {
  const board = [
    [2, 4, 8, 16],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ];
  const snapshot = structuredClone(board);

  const result = move(board, 'left');
  assert.equal(result.moved, false);
  assert.equal(result.gained, 0);
  assert.deepEqual(result.board, snapshot);
  assert.deepEqual(board, snapshot);
});

test('spawn adds one tile in a random empty cell without mutating', () => {
  const board = emptyBoard();
  let calls = 0;
  const two = spawn(board, () => (calls += 1, 0));

  assert.equal(tileCount(two), 1);
  assert.equal(two[0][0], 2);
  assert.equal(tileCount(board), 0);
  assert.equal(calls, 2);

  calls = 0;
  const four = spawn(board, () => [15 / 16, 0.95][calls++]);
  assert.equal(tileCount(four), 1);
  assert.equal(four[3][3], 4);
});

test('spawn leaves a full board alone', () => {
  const full = Array.from({ length: 4 }, (_, r) =>
    Array.from({ length: 4 }, (_, c) => (r + c) % 2 ? 2 : 4),
  );
  const result = spawn(full, () => {
    throw new Error('rng should not be called');
  });
  assert.equal(result, full);
});

test('newBoard starts with two tiles', () => {
  const board = newBoard(() => 0);
  assert.equal(tileCount(board), 2);
  assert.deepEqual(board[0].slice(0, 2), [2, 2]);
});

test('applyMove only spawns after a real move', () => {
  const still = [
    [2, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ];
  let calls = 0;
  const rng = () => (calls += 1, 0);

  const noMove = applyMove(still, 'left', rng);
  assert.equal(noMove.moved, false);
  assert.equal(calls, 0);
  assert.equal(noMove.spawned, undefined);

  const moved = applyMove(still, 'right', rng);
  assert.equal(moved.moved, true);
  assert.equal(calls, 2);
  assert.equal(tileCount(moved.board), 2);
  assert.deepEqual(moved.spawned, [0, 0]);
  assert.equal(moved.board[0][0], 2);
});

test('move reports slide metadata in board coordinates', () => {
  const board = emptyBoard();
  board[3][0] = 2;

  const up = move(board, 'up');
  assert.deepEqual(up.slides, [
    { from: [3, 0], to: [0, 0], value: 2, merged: false },
  ]);

  const mergedBoard = emptyBoard();
  mergedBoard[1][0] = 4;
  mergedBoard[1][1] = 4;

  const right = move(mergedBoard, 'right');
  const merge = right.slides.find((slide) => slide.merged);
  assert.equal(merge.value, 8);
  assert.deepEqual(merge.to, [1, 3]);
  assert.equal(merge.from[0], 1);
  assert.equal(right.gained, 8);
});

test('canMove and hasWon detect end states', () => {
  assert.equal(hasWon([[2048, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]), true);
  assert.equal(hasWon(emptyBoard()), false);

  const locked = [
    [2, 4, 2, 4],
    [4, 2, 4, 2],
    [2, 4, 2, 4],
    [4, 2, 4, 2],
  ];
  assert.equal(canMove(locked), false);
  assert.equal(canMove([[0, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]]), true);

  const mergeable = structuredClone(locked);
  mergeable[0][0] = 4;
  assert.equal(canMove(mergeable), true);
});

test('swipeDirection picks the dominant axis and ignores tiny drags', () => {
  assert.equal(swipeDirection(60, 10), 'right');
  assert.equal(swipeDirection(-60, 10), 'left');
  assert.equal(swipeDirection(10, 60), 'down');
  assert.equal(swipeDirection(10, -60), 'up');
  assert.equal(swipeDirection(23, 23), null);
  assert.equal(swipeDirection(0, 24), 'down');
});
