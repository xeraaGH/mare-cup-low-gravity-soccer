# Mare Cup — Low-Gravity Moon Soccer

[![make.fun bounty](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/xeraaGH/mare-cup-low-gravity-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/xeraaGH/mare-cup-low-gravity-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

Six-a-side soccer in a lunar crater, under a huge blue Earth. Tranquility
(cyan) against Tycho (orange), astronaut crews bounding across raked
regolith at one-sixth gravity: passes float, charged shots keep rising for
seconds, headers hang in the black sky, and regolith dust falls slower than
the ball. Built for the make.fun bounty
[Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600).

## Play

Open `game/index.html` in desktop Chrome, or serve the folder:

```sh
python3 -m http.server 8080 --directory game
```

No build step, no network, no libraries — plain canvas and synthesized audio.

- **WASD / arrows** move, **Shift** bound (sprint, drains suit oxygen)
- **J** ground pass, **K** through-ball into orbit, **click** pass to aim
- **Hold Space** charged rising shot (too much sails over the bar);
  tap Space under a hanging ball for a floating header
- **E** press and tackle, **Q** switch astronaut, **mouse** aims
- **P** pause, **M** mute, **R** restart

Two halves with ends swapped, pressing traps and support runs from both
crews, a goalkeeper who reads the arc and dives in slow motion, corners,
throw-ins, free kicks and goal kicks, golden goal if level, and full match
stats (possession, shots, passes, floating headers, saves) at full time.

## Layout

- `game/` — the static game; `game/src/` splits one job per file:
  pitch geometry, match state, low-gravity ball physics, player actions,
  team AI (pressing, support runs, keeper), input, two renderers
  (moon pitch, astronauts), HUD scoreboard, crowd and synth audio.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`.
- `screenshots/` — four real renders of the game (cover first).
- `tools/sim-test.mjs` — headless simulation checks (`node tools/sim-test.mjs`).

MIT licensed; see `LICENSE`.
