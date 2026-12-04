import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_GUESSES,
  WORD_LENGTH,
  WORDS,
  backspace,
  createGame,
  evaluateGuess,
  isValidWord,
  keyboardStates,
  pickTarget,
  submitGuess,
  typeLetter,
} from './logic.js';

function lcg(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function playWord(game, word) {
  let next = game;
  for (const letter of word) next = typeLetter(next, letter);
  return submitGuess(next).game;
}

test('the embedded word list is clean', () => {
  assert.ok(WORDS.length >= 300);
  assert.equal(new Set(WORDS).size, WORDS.length);
  for (const word of WORDS) {
    assert.match(word, /^[a-z]{5}$/);
  }
});

test('evaluateGuess marks exact, present, and absent letters', () => {
  assert.deepEqual(evaluateGuess('crane', 'crane'), [
    'exact',
    'exact',
    'exact',
    'exact',
    'exact',
  ]);
  assert.deepEqual(evaluateGuess('crane', 'slate'), [
    'absent',
    'absent',
    'exact',
    'absent',
    'exact',
  ]);
  assert.deepEqual(evaluateGuess('crane', 'nacre'), [
    'present',
    'present',
    'present',
    'present',
    'exact',
  ]);
});

test('evaluateGuess respects duplicate letter counts', () => {
  assert.deepEqual(evaluateGuess('apple', 'puppy'), [
    'present',
    'absent',
    'exact',
    'absent',
    'absent',
  ]);
  assert.deepEqual(evaluateGuess('crane', 'eerie'), [
    'absent',
    'absent',
    'present',
    'absent',
    'exact',
  ]);
});

test('typing adds valid letters, normalizes case, and stops at five', () => {
  let game = createGame('crane');
  game = typeLetter(game, 'C');
  game = typeLetter(game, 'r');
  game = typeLetter(game, 'a');
  game = typeLetter(game, 'n');
  game = typeLetter(game, 'e');
  assert.equal(game.current, 'crane');

  const full = typeLetter(game, 'x');
  assert.equal(full, game);

  const number = typeLetter(createGame('crane'), '1');
  const symbol = typeLetter(createGame('crane'), '?');
  assert.equal(number.current, '');
  assert.equal(symbol.current, '');
});

test('backspace removes one letter and is immutable', () => {
  const game = createGame('crane');
  const typed = typeLetter(typeLetter(game, 'a'), 'b');
  const deleted = backspace(typed);

  assert.equal(typed.current, 'ab');
  assert.equal(deleted.current, 'a');
  assert.equal(game.current, '');
  assert.equal(backspace(game), game);
});

test('submitGuess rejects short and unknown words', () => {
  const game = createGame('crane');
  const typed = typeLetter(game, 'a');
  const short = submitGuess(typed);
  assert.equal(short.error, 'short');
  assert.equal(short.game, typed);

  let unknown = game;
  for (const letter of 'zzzzz') unknown = typeLetter(unknown, letter);
  const result = submitGuess(unknown);
  assert.equal(result.error, 'unknown');
  assert.equal(result.game, unknown);
  assert.equal(isValidWord('zzzzz'), false);
  assert.equal(isValidWord('CRANE'), true);
});

test('a correct guess wins the game', () => {
  let game = createGame('crane');
  for (const letter of 'crane') game = typeLetter(game, letter);
  const result = submitGuess(game);

  assert.equal(result.error, null);
  assert.equal(result.game.status, 'won');
  assert.equal(result.game.guesses.length, 1);
  assert.equal(result.game.guesses[0].word, 'crane');
  assert.equal(typeLetter(result.game, 'a'), result.game);
  assert.equal(submitGuess(result.game).error, 'over');
});

test('six valid wrong guesses lose the game', () => {
  const target = 'crane';
  const words = ['about', 'above', 'abuse', 'actor', 'acute', 'adopt'];
  let game = createGame(target);

  for (const word of words) {
    assert.equal(game.status, 'playing');
    game = playWord(game, word);
  }

  assert.equal(game.status, 'lost');
  assert.equal(game.guesses.length, MAX_GUESSES);
  assert.equal(game.target, target);
  assert.equal(backspace(game), game);
});

test('a valid guess records its score and clears the current row', () => {
  const game = playWord(createGame('crane'), 'slate');
  assert.equal(game.guesses.length, 1);
  assert.equal(game.current, '');
  assert.equal(game.status, 'playing');
  assert.deepEqual(game.guesses[0].score, evaluateGuess('crane', 'slate'));
});

test('keyboardStates keeps the best known state per letter', () => {
  const game = createGame('crane');
  const first = playWord(game, 'eerie');
  const states = keyboardStates(first.guesses);

  assert.equal(states.e, 'exact');
  assert.equal(states.r, 'present');
  assert.equal(states.i, 'absent');
  assert.equal(states.e, 'exact');
});

test('pickTarget is deterministic and returns a listed word', () => {
  const target = pickTarget(() => 0);
  assert.equal(target, WORDS[0]);
  assert.ok(WORDS.includes(target));
  assert.equal(target.length, WORD_LENGTH);
  assert.equal(pickTarget(lcg(3)), pickTarget(lcg(3)));
});
