# Ember Coast Rush

[![competition](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/c/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/Kopler12/kopler-racing-game/rank.svg)](https://make.fun/c/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/Kopler12/kopler-racing-game/reward.svg)](https://make.fun/c/best-racing-game-20261202-2000)

A complete original top-down 2D arcade racer, built from scratch in plain
Canvas 2D with no libraries and no network requests. Race 3 laps around the
**Koral Bay Circuit** — a memorable loop with an S-curve through the middle
and a tight hairpin that rewards braking early — against three AI rivals
(**Aqua**, **Lime** and **Violet**), each with its own colour, number, top
speed and cornering nerve.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static HTTP server). No build step, no install.

- **Drive:** Arrow keys or WASD — Up/W to accelerate, Down/S to brake and
  reverse, Left/Right or A/D to steer
- **Drift:** hold Space while steering hard at speed — the tail steps out
  and leaves smoke
- **Mouse:** click START RACE on the title screen, R to race again after
  the finish
- **Sound:** synthesized engine hum and countdown beeps (WebAudio only,
  no audio files)

## What is in the race

- Countdown start (3-2-1-GO) with a standing start from the grid
- 3 laps, lap counter, live position (1st–4th), speed readout in km/h,
  current lap time, last lap and best lap
- A finish line that means something: the checkered line on the start
  straight ends the race and opens the results screen with the full
  standings and best laps
- Corners that reward braking early: the hairpin and the S-curve punish
  late braking with grass, dust and lost speed
- Drift smoke, grass dust, speed streaks, a live minimap and a results
  screen — plus a track name board on the infield so the circuit reads
  from a single screenshot

## Layout

```
kopler-racing-game/
├── main.ts                  hand-in program: copies game/ + screenshots/
│                            to /output and writes dossier.json
├── vendor/makefun-game.ts   the kit's dossier library, unchanged
├── LICENSE                  MIT
├── README.md                this file
├── screenshots/             1-cover.png, 2-start.png, 3-finish.png
└── game/
    ├── index.html           the page; loads src/main.js as a module
    └── src/
        ├── config.js        tuning, track points, car definitions
        ├── track.js         circuit spine, lap progress, curvature
        ├── physics.js       arcade drift physics + car collisions
        ├── opponents.js     AI rivals: racing line + early braking
        ├── render.js        grass, asphalt, kerbs, cars, particles
        ├── hud.js           lap / position / speed / minimap / screens
        ├── input.js         keyboard + mouse
        ├── audio.js         synthesized WebAudio sound
        └── main.js          game loop and race state machine
```

## License

MIT — see [LICENSE](LICENSE).
