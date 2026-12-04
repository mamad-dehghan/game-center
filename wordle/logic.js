export const WORD_LENGTH = 5;
export const MAX_GUESSES = 6;

const WORD_SOURCE = `
aback abase abate abbey abbot abhor abide abode abort about above abuse
abyss acorn actor acute adage adapt adder adept admit adobe adopt adore
adieu adult after again agent agile aging agree ahead aisle alarm album alert
algae alias alibi alien align alike alive alley allow alloy alone along
aloud alpha altar alter amass amaze amber amble amend among ample amuse
angel anger angle angry anime ankle annex annoy apart apple apply apron
arena argue arise armor aroma array arrow aside asset atlas attic audio
audit avoid await awake award aware awful bacon badge badly bagel baker
bases basic basil basin basis batch beach beard beast began begin begun
being belly below bench berry birth black blade blame bland blank blast
blaze bleak blend bless blind block blood bloom blown blues blunt blush
board boast bonus boost booth bound brain brand brass brave bread break
breed brick bride brief bring brisk broad broke brown brush build built
buyer cabin cable cache camel candy canon canoe carry carve catch cause
chain chair chalk charm chart chase cheap check chess chest chief child
chill choir chose chunk civic civil claim clamp clash clasp class clean
clear clerk click cliff climb clock close cloth cloud clown coach coast
cobra cocoa colon color comic coral couch cough could count court cover
crack craft crane crash crate crawl crazy cream creek crest crime crisp
cross crowd crown crude cruel crush crust curve cycle daily dairy dance
dated dealt death debut delay delta dense depth devil diary digit diver
dizzy doing donor doubt dozen draft drain drama drank drawn dream dress
drift drill drink drive drove drown dying eager eagle early earth easel
eerie eight elbow elder elect elite email empty enemy enjoy enter entry equal
error essay event every exact exist extra fable faced fairy faith false
fancy fatal fault feast fence ferry fever fiber field fifth fifty fight
final first fixed flame flash fleet flesh float flock flood floor flour
fluid flush focus force forge forth forty forum found frame fraud fresh
front frost fruit fully funny gauge ghost giant given glass globe glory
glove going grace grade grain grand grant grape graph grass grave great
green greet grief grill grind groan gross group grove grown guard guess
guest guide happy harsh haste hatch haunt heart heavy hedge hello hence
hobby honey horse hotel house human humid humor hurry ideal image imply
index inner input irony issue ivory jeans jelly jewel joint jolly judge
juice jumbo knack kneel knife knock known label labor large laser later
laugh layer learn lease least leave legal lemon level light limit linen
liver lobby local lodge logic loose lorry lower loyal lucky lunch lyric
magic major maker maple march match maybe mayor medal media melon mercy
merge merit metal meter midst might minor minus mixed model money month
moral motor mount mouse mouth movie mural music naive nerve never newly
night noise north noted novel nurse occur ocean offer often olive opera
orbit order organ other ought ounce outer owner paint panel paper party
pasta patch pause peace peach pearl pedal penny phase phone photo piano
piece pilot pitch place plain plane plant plate plaza point polar pound
power press price pride prime print prior prize proof proud prove pulse
queen query quest quick quiet quilt quite quota radio raise range rapid
ratio reach ready realm rebel refer reign relax relay renew repay reply
right rival river roast robin robot rocky rough round route royal rural
salad sauce scale scarf scene scent scope score scout sense serve seven
shade shake shall shape share shark sharp sheep sheet shelf shell shift
shirt shock shoot short shown sight since sixth sixty sized skill slate sleep
slice slide small smart smile smoke solid solve sorry sound south space
spare speak speed spend spent spice spike split spoke sport spray staff
stage stake stand start state steam steel stick still stock stone stood
store storm story strip stuck study stuff style sugar suite super surge
sweet table taken taste taxes teach teeth thank theft their theme there
these thick thing think third those three threw throw tight times tired
title today topic total touch tough tower track trade train treat trend
trial tribe trick tried truck truly trust truth twice under union unity
until upper upset urban usage usual valid value video virus visit vital
voice waste watch water wheel where which while white whole whose woman
women world worry worse worst worth would wound write wrong wrote yield
young youth
`;

export const WORDS = [...new Set(WORD_SOURCE.trim().split(/\s+/))];
const WORD_SET = new Set(WORDS);

export function isValidWord(word) {
  return WORD_SET.has(String(word).toLowerCase());
}

export function pickTarget(rng = Math.random) {
  return WORDS[Math.floor(rng() * WORDS.length)];
}

export function createGame(target = pickTarget()) {
  return {
    target: String(target).toLowerCase(),
    guesses: [],
    current: '',
    status: 'playing',
  };
}

export function evaluateGuess(target, guess) {
  const answer = String(target).toLowerCase();
  const attempt = String(guess).toLowerCase();
  const states = Array(WORD_LENGTH).fill('absent');
  const consumed = Array(WORD_LENGTH).fill(false);

  for (let i = 0; i < WORD_LENGTH; i += 1) {
    if (attempt[i] === answer[i]) {
      states[i] = 'exact';
      consumed[i] = true;
    }
  }

  const remaining = new Map();
  for (let i = 0; i < WORD_LENGTH; i += 1) {
    if (!consumed[i]) {
      remaining.set(answer[i], (remaining.get(answer[i]) ?? 0) + 1);
    }
  }

  for (let i = 0; i < WORD_LENGTH; i += 1) {
    if (states[i] === 'exact') continue;
    const count = remaining.get(attempt[i]) ?? 0;
    if (count > 0) {
      states[i] = 'present';
      remaining.set(attempt[i], count - 1);
    }
  }

  return states;
}

export function typeLetter(game, letter) {
  if (game.status !== 'playing' || game.current.length >= WORD_LENGTH) {
    return game;
  }
  const char = String(letter).toLowerCase();
  if (!/^[a-z]$/.test(char)) return game;
  return { ...game, current: game.current + char };
}

export function backspace(game) {
  if (game.status !== 'playing' || game.current.length === 0) return game;
  return { ...game, current: game.current.slice(0, -1) };
}

export function submitGuess(game) {
  if (game.status !== 'playing') return { game, error: 'over' };

  if (game.current.length !== WORD_LENGTH) {
    return { game, error: 'short' };
  }
  if (!isValidWord(game.current)) {
    return { game, error: 'unknown' };
  }

  const score = evaluateGuess(game.target, game.current);
  const guesses = [...game.guesses, { word: game.current, score }];
  const won = score.every((state) => state === 'exact');
  const lost = !won && guesses.length >= MAX_GUESSES;
  const next = {
    ...game,
    guesses,
    current: '',
    status: won ? 'won' : lost ? 'lost' : 'playing',
  };
  return { game: next, error: null };
}

export function keyboardStates(guesses) {
  const rank = { absent: 0, present: 1, exact: 2 };
  const states = {};

  for (const { word, score } of guesses) {
    for (let i = 0; i < WORD_LENGTH; i += 1) {
      const letter = word[i];
      const state = score[i];
      if (!states[letter] || rank[state] > rank[states[letter]]) {
        states[letter] = state;
      }
    }
  }

  return states;
}
