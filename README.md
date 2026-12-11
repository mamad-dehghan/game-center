# Game Center

Nine classic games in plain HTML, CSS and vanilla JavaScript. No frameworks, no build step, no dependencies — just static files you can open from any server.

Every game is fully playable with a keyboard, works on touch screens, and keeps its best score in `localStorage`.

**Live demo:** <https://game-center-zeta-two.vercel.app/>

## Games

| Game | What it is | Controls |
| --- | --- | --- |
| [2048](2048/) | Slide and merge tiles to reach 2048 | Arrows / WASD, swipe |
| [Lights Out](lights-out/) | Flip every light off | Arrows + Enter/Space, click |
| [Minesweeper](minesweeper/) | Clear the field without hitting a mine | Arrows + Enter/Space, `F` to flag |
| [15-Puzzle](15-puzzle/) | Slide the tiles back into order | Arrows / WASD, swipe, click a tile |
| [Memory Match](memory-match/) | Find all the pairs | Arrows + Enter/Space, click |
| [Wordle](wordle/) | Guess the word in six tries | Letters, Enter, Backspace |
| [Nonograms](nonograms/) | Reveal the picture from number clues | Arrows + Enter/Space, click, drag |
| [Game of Life](game-of-life/) | Conway's cellular automaton | Space to play/pause, presets |
| [Snake](snake/) | Eat, grow, don't crash | Arrows / WASD, swipe, D-pad |

Tetris and Flappy Block are planned.

## Run locally

Requires Node 22+ (ES modules do not load over `file://`, so a server is needed).

```bash
npm start
```

Open <http://localhost:7000>. The port can be overridden with `PORT` in a `.env` file.

## Tests

Game rules live in pure `logic.js` modules with no DOM access, tested with Node's built-in test runner:

```bash
npm test
```

91 tests covering movement, collision, win/lose states, scoring and edge cases.

## Project layout

```
index.html          dashboard / game index
shared/base.css     shared theme tokens and buttons
serve.js            tiny static server for local play
<slug>/logic.js     pure game rules (no DOM)
<slug>/logic.test.js
<slug>/connector.js DOM wiring: rendering and input
<slug>/index.html
<slug>/style.css
```

Each game is self-contained: add a folder, add an entry to the `games` array in the root `index.html`, done. `.opencode/skills/add-game/SKILL.md` documents the pattern.

## Design notes

- **Zero dependencies.** Nothing to install, nothing to audit, nothing to upgrade.
- **Accessibility.** Keyboard-first controls, ARIA labels, visible focus, Lighthouse accessibility 100 on every page.
- **Reduced motion.** Animations are disabled when the OS asks for it.
- **Honest state.** Pure logic modules are the source of truth; the DOM layer only renders them.
