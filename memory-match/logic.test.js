import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COLS,
  PAIRS,
  ROWS,
  createGame,
  flipCard,
  hideMismatch,
  isWon,
  matchedPairs,
} from './logic.js';

function lcg(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function pairIndices(game, symbol) {
  return game.cards
    .map((card, index) => (card.symbol === symbol ? index : -1))
    .filter((index) => index >= 0);
}

function twoDifferentSymbols(game) {
  for (let i = 0; i < game.cards.length; i += 1) {
    for (let j = i + 1; j < game.cards.length; j += 1) {
      if (game.cards[i].symbol !== game.cards[j].symbol) return [i, j];
    }
  }
  return null;
}

test('createGame builds a shuffled board of eight pairs', () => {
  const game = createGame(lcg(1));

  assert.equal(game.cards.length, ROWS * COLS);
  assert.equal(PAIRS, 8);
  assert.equal(game.flipped.length, 0);
  assert.equal(game.locked, false);
  assert.equal(game.moves, 0);
  assert.equal(isWon(game), false);
  assert.equal(matchedPairs(game), 0);

  const counts = new Map();
  for (const card of game.cards) {
    assert.equal(card.faceUp, false);
    assert.equal(card.matched, false);
    counts.set(card.symbol, (counts.get(card.symbol) ?? 0) + 1);
  }
  assert.equal(counts.size, PAIRS);
  assert.ok([...counts.values()].every((count) => count === 2));
});

test('createGame is deterministic for a given rng', () => {
  assert.deepEqual(createGame(lcg(7)), createGame(lcg(7)));
});

test('flipping one card reveals it without spending a move', () => {
  const game = createGame(lcg(2));
  const next = flipCard(game, 0);

  assert.equal(next.cards[0].faceUp, true);
  assert.equal(next.flipped.length, 1);
  assert.equal(next.locked, false);
  assert.equal(next.moves, 0);
  assert.equal(game.cards[0].faceUp, false);
});

test('matching a pair marks both cards and spends one move', () => {
  const game = createGame(lcg(3));
  const [a, b] = pairIndices(game, game.cards[0].symbol);

  const next = flipCard(flipCard(game, a), b);
  assert.equal(next.cards[a].matched, true);
  assert.equal(next.cards[b].matched, true);
  assert.equal(next.cards[a].faceUp, true);
  assert.equal(next.flipped.length, 0);
  assert.equal(next.locked, false);
  assert.equal(next.moves, 1);
  assert.equal(matchedPairs(next), 1);
});

test('a mismatch locks the board until it is hidden', () => {
  const game = createGame(lcg(4));
  const [a, b] = twoDifferentSymbols(game);

  const revealed = flipCard(flipCard(game, a), b);
  assert.equal(revealed.locked, true);
  assert.equal(revealed.flipped.length, 2);
  assert.equal(revealed.moves, 1);
  assert.equal(revealed.cards[a].faceUp, true);
  assert.equal(revealed.cards[b].faceUp, true);

  const blocked = flipCard(revealed, 0);
  assert.equal(blocked, revealed);

  const hidden = hideMismatch(revealed);
  assert.equal(hidden.cards[a].faceUp, false);
  assert.equal(hidden.cards[b].faceUp, false);
  assert.equal(hidden.flipped.length, 0);
  assert.equal(hidden.locked, false);
  assert.equal(hidden.moves, 1);
});

test('revealed and matched cards cannot be flipped again', () => {
  const game = createGame(lcg(5));
  const first = flipCard(game, 0);
  assert.equal(flipCard(first, 0), first);

  const [a, b] = pairIndices(game, game.cards[0].symbol);
  const matched = flipCard(flipCard(game, a), b);
  assert.equal(flipCard(matched, a), matched);
});

test('out-of-range flips are ignored', () => {
  const game = createGame(lcg(6));
  assert.equal(flipCard(game, -1), game);
  assert.equal(flipCard(game, 999), game);
});

test('hideMismatch is a no-op when only one card is up', () => {
  const game = createGame(lcg(7));
  const first = flipCard(game, 0);
  assert.equal(hideMismatch(first), first);
});

test('the game is won after every pair is matched', () => {
  let game = createGame(lcg(8));
  const symbols = [...new Set(game.cards.map((card) => card.symbol))];

  for (const symbol of symbols) {
    const [a, b] = pairIndices(game, symbol);
    game = flipCard(flipCard(game, a), b);
  }

  assert.equal(isWon(game), true);
  assert.equal(matchedPairs(game), PAIRS);
  assert.equal(game.moves, PAIRS);
  assert.equal(flipCard(game, 0), game);
});
