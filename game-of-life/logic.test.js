import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COLS,
  ROWS,
  countNeighbors,
  createEmptyGrid,
  nextGeneration,
  population,
  randomGrid,
  toggleCell,
} from './logic.js';

function lcg(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function gridFrom(rows) {
  return rows.map((row) => [...row]);
}

test('createEmptyGrid is empty and correctly sized', () => {
  const grid = createEmptyGrid(4, 5);
  assert.equal(grid.length, 4);
  assert.equal(grid[0].length, 5);
  assert.equal(population(grid), 0);
  assert.equal(createEmptyGrid().length, ROWS);
  assert.equal(createEmptyGrid()[0].length, COLS);
});

test('countNeighbors handles corners, edges, and centers', () => {
  const grid = gridFrom([
    [true, true, true, true],
    [true, false, true, false],
    [true, true, true, true],
    [false, true, false, true],
  ]);

  assert.equal(countNeighbors(grid, 0, 0), 2);
  assert.equal(countNeighbors(grid, 0, 1), 4);
  assert.equal(countNeighbors(grid, 1, 1), 8);
  assert.equal(countNeighbors(grid, 3, 3), 2);
});

test('toggleCell flips one cell without mutating', () => {
  const grid = createEmptyGrid(3, 3);
  const toggled = toggleCell(grid, 1, 1);
  assert.equal(toggled[1][1], true);
  assert.equal(grid[1][1], false);
  assert.equal(toggleCell(toggled, 1, 1)[1][1], false);
  assert.equal(toggleCell(grid, 9, 9), grid);
});

test('a block is a still life', () => {
  const block = gridFrom([
    [false, false, false, false, false],
    [false, true, true, false, false],
    [false, true, true, false, false],
    [false, false, false, false, false],
    [false, false, false, false, false],
  ]);
  assert.deepEqual(nextGeneration(block), block);
});

test('a blinker oscillates', () => {
  const horizontal = gridFrom([
    [false, false, false, false, false],
    [false, false, false, false, false],
    [false, true, true, true, false],
    [false, false, false, false, false],
    [false, false, false, false, false],
  ]);
  const vertical = gridFrom([
    [false, false, false, false, false],
    [false, false, true, false, false],
    [false, false, true, false, false],
    [false, false, true, false, false],
    [false, false, false, false, false],
  ]);

  assert.deepEqual(nextGeneration(horizontal), vertical);
  assert.deepEqual(nextGeneration(vertical), horizontal);
});

test('birth and death follow the standard rules', () => {
  const birth = gridFrom([
    [true, true, false],
    [true, false, false],
    [false, false, false],
  ]);
  assert.equal(nextGeneration(birth)[1][1], true);

  const lone = gridFrom([
    [false, false, false],
    [false, true, false],
    [false, false, false],
  ]);
  assert.equal(nextGeneration(lone)[1][1], false);

  const overcrowded = gridFrom([
    [true, true, true],
    [true, true, false],
    [false, false, false],
  ]);
  assert.equal(nextGeneration(overcrowded)[1][1], false);
});

test('empty grids stay empty', () => {
  const empty = createEmptyGrid(10, 10);
  assert.deepEqual(nextGeneration(empty), empty);
});

test('randomGrid is deterministic and populated', () => {
  const first = randomGrid(lcg(3));
  const second = randomGrid(lcg(3));
  assert.deepEqual(first, second);
  assert.equal(first.length, ROWS);
  assert.equal(first[0].length, COLS);
  assert.ok(population(first) > 0);
  assert.ok(population(first) < ROWS * COLS);
});
