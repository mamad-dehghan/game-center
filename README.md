# Game Center

Nine classic games in plain HTML, CSS and vanilla JavaScript. No frameworks, no build step, no dependencies — just static files.

Every game is fully playable with a keyboard, works on touch screens, and keeps its best score in `localStorage`.

**Demos:** [Vercel demo](https://game-center-zeta-two.vercel.app/) · [GitHub Pages demo](https://mamad-deghan.github.io/game-center/)

## Games

| Game | What it is | Controls |
| --- | --- | --- |
| [2048](https://mamad-deghan.github.io/game-center/2048/) | Slide and merge tiles to reach 2048 | Arrows / WASD, swipe |
| [Lights Out](https://mamad-deghan.github.io/game-center/lights-out/) | Flip every light off | Arrows + Enter/Space, click |
| [Minesweeper](https://mamad-deghan.github.io/game-center/minesweeper/) | Clear the field without hitting a mine | Arrows + Enter/Space, `F` to flag |
| [15-Puzzle](https://mamad-deghan.github.io/game-center/15-puzzle/) | Slide the tiles back into order | Arrows / WASD, swipe, click a tile |
| [Memory Match](https://mamad-deghan.github.io/game-center/memory-match/) | Find all the pairs | Arrows + Enter/Space, click |
| [Wordle](https://mamad-deghan.github.io/game-center/wordle/) | Guess the word in six tries | Letters, Enter, Backspace |
| [Nonograms](https://mamad-deghan.github.io/game-center/nonograms/) | Reveal the picture from number clues | Arrows + Enter/Space, click, drag |
| [Game of Life](https://mamad-deghan.github.io/game-center/game-of-life/) | Conway's cellular automaton | Space to play/pause, presets |
| [Snake](https://mamad-deghan.github.io/game-center/snake/) | Eat, grow, don't crash | Arrows / WASD, swipe, D-pad |

Tetris and Flappy Block are planned.

## Design notes

- **Zero dependencies.** Nothing to install, nothing to audit, nothing to upgrade.
- **Accessibility.** Keyboard-first controls, ARIA labels, visible focus, Lighthouse accessibility 100 on every page.
- **Reduced motion.** Animations are disabled when the OS asks for it.
- **Honest state.** Pure logic modules are the source of truth; the DOM layer only renders them.

See [DEVELOPMENT.md](DEVELOPMENT.md) to run, test or extend the project.
