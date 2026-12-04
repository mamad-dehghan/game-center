export const ROWS = 4;
export const COLS = 4;
export const PAIRS = 8;

const SYMBOLS = ['🍒', '🍋', '🍇', '🍉', '🍊', '🥝', '🍓', '🍍'];

export function createGame(rng = Math.random) {
  const deck = [];
  for (const symbol of SYMBOLS.slice(0, PAIRS)) deck.push(symbol, symbol);

  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }

  return {
    cards: deck.map((symbol) => ({
      symbol,
      faceUp: false,
      matched: false,
    })),
    flipped: [],
    locked: false,
    moves: 0,
  };
}

export function matchedPairs(state) {
  return state.cards.filter((card) => card.matched).length / 2;
}

export function isWon(state) {
  return state.cards.every((card) => card.matched);
}

export function flipCard(state, index) {
  if (state.locked || state.flipped.length === 2) return state;

  const card = state.cards[index];
  if (!card || card.matched || card.faceUp) return state;

  const cards = state.cards.map((item, i) =>
    i === index ? { ...item, faceUp: true } : item,
  );
  const flipped = [...state.flipped, index];

  if (flipped.length === 1) {
    return { ...state, cards, flipped };
  }

  const [a, b] = flipped;
  const moves = state.moves + 1;

  if (cards[a].symbol === cards[b].symbol) {
    const matched = cards.map((item, i) =>
      i === a || i === b ? { ...item, matched: true } : item,
    );
    return { ...state, cards: matched, flipped: [], locked: false, moves };
  }

  return { ...state, cards, flipped, locked: true, moves };
}

export function hideMismatch(state) {
  if (state.flipped.length !== 2) return state;

  const flipped = new Set(state.flipped);
  const cards = state.cards.map((card, i) =>
    flipped.has(i) && !card.matched ? { ...card, faceUp: false } : card,
  );
  return { ...state, cards, flipped: [], locked: false };
}
