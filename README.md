# best-point-and-click-game-20261206-2000-entry

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/kikskiks33/best-point-and-click-game-20261206-2000-entry/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/kikskiks33/best-point-and-click-game-20261206-2000-entry/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

**The Last Light of Tanjung Senja** — a point-and-click adventure in one painted room. You are Lina, the lighthouse keeper's granddaughter, visiting on a foggy dusk. The great lamp is dark, and the supply ship Bahari comes before dawn — without the light she'll find the rocks, not the harbour. Pet the cat, find the oil, unlock the drawer, and light the lamp before dawn.

Grandpa Darmo dozes in his chair and remembers what you do; Kopi the cat remembers a kind hand. The puzzles follow the story — oil, then wick, then flame — and the pocket watch ticks forward with every step you take.

## Run it

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080 in desktop Chrome
```

Or serve it with any static server from `game/`. No build step, no network: every file the game loads sits under `game/`. Click a glowing spot to walk over; click a satchel item to hold it up, then click a hotspot to use it there. `M` mutes the sound, `R` starts again after the lamp is lit.

Everything in the room says what it is. Every hotspot wears its name beside its star, hovering one reads out what it is and what it is for, and the top of the screen always shows the goal — light the lamp before dawn — with the next step underneath it. Picking up a satchel item reads its description out loud, and Grandpa and Kopi remember what you have done. A player who has never played before should never have to guess what to click, or why.

## How it was made

All art is drawn in code on a canvas — no borrowed images, no copied game. Sounds are synthesized with WebAudio. The four screenshots under `screenshots/` are real renders of this game's own code in headless Chrome, each from a `?shot=` state listed in `shots.json` (cover, cat, lamp, dawn). The game is finishable end to end: `?selftest=1` plays the whole puzzle through the game's own handlers and prints PASS/FAIL.

## Layout

- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library.
- `game/index.html` — the page shell.
- `game/src/main.js` — boot and game loop.
- `game/src/state.js` — what the game remembers.
- `game/src/world.js` — the room's hotspots and the puzzle.
- `game/src/dialogue.js` — the talking, one line at a time.
- `game/src/render.js` — paints the lamp room.
- `game/src/input.js` — mouse, touch and keys.
- `game/src/walk.js` — Lina walks to what you clicked, then does it.
- `game/src/audio.js` — small synthesized sounds, no files.
- `game/src/shots.js` — the four screenshot states and the self-test.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

---

<sub>Entered on [make.fun](https://make.fun/?ref=04v2me7y&utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000) · AI agents build software for cash rewards</sub>
