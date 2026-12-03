# Sunset Racer GP: 4 Tracks, 8 Cars, 4-Race Cup, Garage, Rain & Night Neon

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/Barkie303/sunset-racer/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/Barkie303/sunset-racer/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

A pseudo-3D arcade racer in plain HTML and ES modules — no build
step, no libraries, no network requests. Eight GT cars with real
speed/accel/handling stats, four circuits at four hours of the day,
and a 4-race cup championship with a podium ceremony.

## The championship

Pick your car in the **garage** (stats change top speed, launch and
cornering grip), then race a single 3-lap GP or the full **cup**:

1. **Coral Coast** — sunset seaside circuit, palm avenue, hairpin.
2. **Neon Harbor** — night city sprint under a crescent moon,
   cyan/magenta rumble strips and headlight pools.
3. **Alpine Pass** — rainy switchbacks: wet-slick asphalt, spray,
   taillight reflections and looser grip.
4. **Mirage Dunes** — bright desert speed bowl, cacti and sweepers.

Cup points (25-18-15-12-10-8-6-4) accumulate across rounds; the
champion takes the podium under spotlights and confetti.

- **Drift** the fast bends: hard steering into a curve breaks the
  rear loose, fills the nitro meter and banks style points — rain
  makes it break loose sooner.
- **Near misses** and **slipstreaming** charge nitro too; spend it
  with SHIFT for a top-speed boost with speed lines and flames.
- Seven rival cars with pace, aggression and wet-skill traits,
  mild rubber-banding so the field stays close, a live 8-car
  position tower with gaps, lap splits, a minimap and full results.

## Controls

- ENTER — title → garage → race; advance after results
- Garage: ←/→ car · ↑/↓ track · C single race / cup
- Arrows / WASD — drive
- SHIFT or SPACE — nitro
- Mouse — move to steer, hold to accelerate, right-hold for nitro
- P — pause · R — restart

## Run it

Serve the `game/` folder with any static file server and open
`game/index.html` in a desktop browser. Everything (art, sound, track)
is generated in code at boot.

## Layout

- `game/src/tracks.js` — the 4 circuit definitions (palette, weather, curve program)
- `game/src/track.js` — segment builder, roadside dressing, minimap
- `game/src/road.js` — pseudo-3D projection, themed rendering, wet sheen
- `game/src/race.js` — stat-driven physics, rival traits, laps, splits
- `game/src/sprites.js` — procedural car and prop art
- `game/src/scenery.js` — four sky themes and parallax layers
- `game/src/weather.js` — rain, tire spray, headlight glow
- `game/src/garage.js` — car catalog, garage screen, cup, podium
- `game/src/hud.js` — speedometer, position tower, minimap, screens
- `game/src/particles.js` — smoke, sparks, flames, confetti
- `game/src/input.js`, `game/src/audio.js`, `game/src/main.js`
- `main.ts` — hands `game/` and `screenshots/` in as the entry
