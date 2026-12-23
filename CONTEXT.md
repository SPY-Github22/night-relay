# Night Relay — Context & Checks

One job: serve a zero-dependency, offline six-chart lighthouse mirror puzzle in the browser.

## Inputs
- Project rules: [AGENTS.md](AGENTS.md)
- Public usage: [README.md](README.md)

Do NOT load: unrelated repos or parent project directories.

## Architecture Invariants
- Zero runtime dependencies and no build step; opening `index.html` must work offline.
- `levels.js` defines chart grids; par/target counts under the map are derived from the starting layout.
- All chart controls remain keyboard-accessible HTML buttons (`Tab`, `Enter`/`Space`) and respect `prefers-reduced-motion`.
- Browser `localStorage` access must tolerate unavailable storage gracefully.

## Verification Checks
```bash
for f in levels.js optics.js chart.js game.js; do node --check "$f"; done
```
Every JS file must pass syntax checking, and all 6 charts remain playable in `index.html`.
