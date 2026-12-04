# voidlight-expedition

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/sandiwahyudi19/voidlight-expedition/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/sandiwahyudi19/voidlight-expedition/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

VOIDLIGHT EXPEDITION is a top-down space exploration game: pilot a survey
ship across a seeded star sector, chart seven original worlds, scan
anomalies, mine asteroids, trade at stations, and find the Starfall Relic.
Thrust is real physics — cut the engine and you keep drifting — and fuel is
life: every burn costs, stations sell it, and running dry strands you.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. WASD / arrows thrust
and steer, Shift boosts, E scans, SPACE mines ore, F docks at stations,
click a point in space to plot a course, P pauses, M mutes, R calls a
rescue tug when you are out of fuel.

## What is in here

- `game/index.html` + `game/src/*.js` — the whole game, plain static files,
  no library and no network request. `config.js` holds the tuning, planets
  and upgrades; `world.js` builds the deterministic sector; `ship.js` is
  the drift physics; `scan.js` is scanning, mining, surveying and trading;
  `render.js` draws the sector, ship, HUD, minimap and log; `game.js` runs
  the screens and the loop; `audio.js` synthesises every sound; `shots.js`
  stages the deterministic screenshot scenes.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json`.
- `screenshots/` — four captures of the game itself: mid-flight at Ember,
  the title, a deep scan landing on the Whisper Signal, and mission
  complete with the relic recovered.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
