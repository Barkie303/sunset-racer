# Sunset Racer — Coral Coast Grand Prix

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/Barkie303/sunset-racer/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/Barkie303/sunset-racer/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

A pseudo-3D sunset street racer in plain HTML and ES modules — no build
step, no libraries, no network requests. Eight GT cars, three laps of the
Coral Coast circuit, and a low sun over the sea.

## The race

You start last (P8) under the Coral Coast gantry and have three laps to
reach the front. The circuit mixes a fast right sweeper, rolling crests,
an S-bend, a palm avenue built for nitro runs, a tight hairpin that
rewards braking early, and a chicane before the run home.

- **Drift** the fast bends: hard steering into a curve breaks the rear
  loose, fills the nitro meter and banks style points.
- **Near misses** and **slipstreaming** charge nitro too; spend it with
  SHIFT for a top-speed boost with speed lines and exhaust flames.
- Seven rival cars with distinct silhouettes and pace, mild
  rubber-banding so the field stays close, live position, lap timing,
  a minimap and a full results table at the flag.

## Controls

- Arrows / WASD — drive
- SHIFT or SPACE — nitro
- Mouse — move to steer, hold to accelerate, right-hold for nitro
- P — pause · R — restart · ENTER — start

## Run it

Serve the `game/` folder with any static file server and open
`game/index.html` in a desktop browser. Everything (art, sound, track)
is generated in code at boot.

## Layout

- `game/src/track.js` — circuit segments, roadside dressing, minimap
- `game/src/road.js` — pseudo-3D projection and rendering
- `game/src/race.js` — physics, rival AI, laps, positions
- `game/src/sprites.js` — procedural car and prop art
- `game/src/scenery.js` — sunset sky and parallax layers
- `game/src/hud.js` — speedometer, panels, minimap, screens
- `game/src/particles.js` — smoke, sparks, flames, confetti
- `game/src/input.js`, `game/src/audio.js`, `game/src/main.js`
- `main.ts` — hands `game/` and `screenshots/` in as the entry
