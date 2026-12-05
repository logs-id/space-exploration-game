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
