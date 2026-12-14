# Development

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

All links are relative so the site works from any base path (GitHub Pages `/game-center/`, Vercel root, local server).
