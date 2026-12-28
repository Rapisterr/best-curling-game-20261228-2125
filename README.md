# Granite Glow Curling Club

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/Rapisterr/best-curling-game-20261228-2125/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/Rapisterr/best-curling-game-20261228-2125/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

A complete top-down curling game in the browser: four ends, eight stones a
side, against Skip Vessa of the Glacier rink. You play Ember, in red, under
the aurora at the Granite Glow Curling Club — an original club with its own
name, art and sounds, built from static files with no network requests.

![Mid-end at Granite Glow: house full of stones, brush trail on the ice, end, hammer and score on screen](screenshots/1-cover.jpg)

## Features

- **Real curling structure** — 4 ends, 8 stones per team, alternating
  delivery, hammer to the team scored upon, blank ends keep the hammer,
  only the team closest to the button scores, end-by-end scoreboard and a
  match result screen with restart.
- **Stone physics** — ice friction, spin that curls the stone more as it
  slows, elastic stone-on-stone collisions for takeouts, raises and
  freezes, hog-line violations and stones knocked out of play removed.
- **Sweeping that matters** — hold mouse or Space while a stone slides to
  polish the ice in front of it: it runs farther and straighter, with a
  visible brush trail and broom working ahead of the stone.
- **A skip who reads the house** — Vessa calls draws, guards, freezes and
  takeouts based on who is counting, the stones left and the score, shouts
  her call, and misses like a human. Three ice difficulties (Club, League,
  Champion).
- **Always-readable HUD** — end, hammer, score, stones remaining and whose
  turn it is, plus a power meter with a DRAW-weight marker and a curl
  selector; the dotted aim line bends with the chosen handle and ends where
  the stone would stop.
- **Synthesized sound** — WebAudio ice rumble that follows stone speed,
  granite clicks, sweep whoosh and a scoring chime. No audio files.
- **Offline and self-contained** — plain HTML/CSS/ES modules under `game/`,
  keyboard and mouse, pause, help overlay, mute and restart.

## How to play

Open `game/index.html` in a desktop browser (or serve the folder, e.g.
`npx serve game`). Press **Space** or click to start — Vessa throws first
because you hold the hammer in end 1.

| Input | Action |
| --- | --- |
| Mouse move | Aim (the dotted line bends with your curl) |
| Hold mouse / Space, release | Charge power and deliver the stone |
| **Q** / **E** / **W** | Curl up-sheet / down-sheet / straight handle |
| Hold mouse / Space while sliding | Sweep — stone runs farther and straighter |
| **1** / **2** / **3** | Difficulty: Club / League / Champion |
| **H** · **P** · **R** · **M** | Help · pause · restart match · mute |

Release at the white **DRAW** mark on the power meter to settle on the
button. A stone that stops short of the far hog line is removed; stones
knocked past the back line or off the side are out of play.

## Layout

- `game/` — the playable game (`index.html`, `style.css`, `js/` modules:
  constants, physics, AI skip, synthesized audio, rendering, match flow)
- `screenshots/` — four 1280×480 renders of the game itself
- `main.ts` — Node 22 entrypoint that copies `game/` and `screenshots/` to
  the output directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `vendor/makefun-game.ts` — the make.fun game library, copied unchanged

Run the entrypoint locally with `MAKEFUN_OUTPUT_DIR=out node main.ts`.

## License

MIT — see [LICENSE](LICENSE).

---

Entered on [make.fun](https://make.fun/bounty/best-curling-game-20261228-2125) for the "Make the best curling game" bounty.
