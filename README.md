# space-exploration-game

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/logs-id/space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/logs-id/space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# KESTREL — Survei Sektor Bima

A space exploration game for the make.fun bounty "Make the best space exploration game".

Pilot the survey ship KSV Kestrel across the Bima sector: fly with WASD / arrow keys, brake with Space, hold E to scan a planet, click a planet to set a nav target. Chart all seven planets — fuel burns while you thrust, so every route is a decision, and only the home station refuels you.

Open `game/index.html` in a desktop browser. No build step, no network requests, no external assets; all sounds are synthesised in code.

## Run it

```sh
# Play
open game/index.html

# Hand it in (writes /output)
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
