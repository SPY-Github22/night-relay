# Night Relay

Offline six-chart lighthouse optics puzzle built with vanilla JavaScript and HTML5 Canvas (zero dependencies).

## Where things live

| Path | What it holds |
|---|---|
| `index.html` | Entry point and chart controls UI |
| `style.css` | Layout, theme, and reduced-motion styles |
| `levels.js` | Six-chart grid layouts and starting mirror angles |
| `optics.js` | Beam tracing and buoy/harbor intersection logic |
| `chart.js` | Canvas sea chart and beam renderer |
| `game.js` | Game state, input handling, sound toggle, and localStorage persistence |
| [CONTEXT.md](CONTEXT.md) | Inputs, architecture invariants, and verification checks |
| [README.md](README.md) | How to play and edit charts |

## Route by task

| If | Go to | Then stop at |
|---|---|---|
| Editing or adding puzzle charts | `levels.js` | optics check + browser playtest |
| Changing beam reflection logic | `optics.js` | browser playtest across all 6 charts |
| Changing canvas rendering | `chart.js`, `style.css` | browser check (with reduced motion) |
| Changing controls, audio, or saves | `game.js`, `index.html` | browser check |
| Checking invariants or rules | [CONTEXT.md](CONTEXT.md) | all checks pass |

## The one rule

Keep `optics.js` and `levels.js` free of DOM dependencies so puzzle logic stays pure and offline-safe.
