# The Keeper's Light

[![make.fun](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/Lhj1-552/point-and-click-game-20261206/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/Lhj1-552/point-and-click-game-20261206/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)

An entry for [best-point-and-click-game-20261206-2000](https://make.fun/bounty/best-point-and-click-game-20261206-2000) — "Make the best point and click game".

**The Keeper's Light** is a complete point-and-click adventure, painted in one dusk scene on canvas. Mara the traveller walks the cliff road to a lighthouse keeper's cottage as night falls. The great lamp is out, three ships are waiting past the point, and old Bram the keeper cannot fix it alone.

Solve the chain from the story: talk to Bram, find the spare key under the doormat, unlock the sea-chest, fill the lamp with oil, and tell Bram the light is back. Bram remembers everything you did — his lines change after the key, after the oil, and after the lamp burns. Wrong uses get their own answers: the key does not fit a lamp, and lamp oil is not for old men.

## How to play

| Action | How |
| --- | --- |
| Walk | Click the ground |
| Look / take / talk | Click a hotspot (doormat, sea-chest, lamp, Bram, door, window, gull, signpost) |
| Use an item | Click it in the inventory strip, then click a hotspot |
| Read an item | Click it again while it is selected |
| Advance dialogue | Click the dialogue box |
| Mute | M |
| Restart | R |

Hover a hotspot and it glows with a hand icon and a label; the cursor answers at once. The goal line at the top always shows the next step. All sound is synthesized live with WebAudio — footsteps, the key turning, the lamp catching, the sea — no audio files.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Plain static files under `game/` — no build step, no libraries, no network requests. `?seed=N` seeds the stars, gulls and waves; `?shot=start|play|late|end&seed=1` stages a deterministic screenshot state (see `shots.json`).

## Layout

- `game/index.html` — page and styles
- `game/src/config.js` — tuning, palette, hotspots, dialogue lines, objectives
- `game/src/random.js` — seeded deterministic RNG
- `game/src/audio.js` — WebAudio synth sounds and the ambient sea
- `game/src/world.js` — game state, walking, walk-to-then-act, hover
- `game/src/input.js` — mouse + keyboard input, logical coordinates
- `game/src/dialogue.js` — typewriter dialogue box
- `game/src/inventory.js` — inventory model and selection
- `game/src/puzzles.js` — the puzzle chain and Bram's memory
- `game/src/render.js` — canvas painting: dusk scene, people, hotspots, HUD
- `game/src/shots.js` — autopilot that stages the 4 screenshots
- `game/src/main.js` — bootstrap and game loop
- `main.ts` — hands the game in (copies `game/` + `screenshots/` to `/output`, writes `dossier.json`)
- `serve.ts` — local static server

## License

MIT — see [LICENSE](LICENSE).
