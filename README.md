# Sunset Racer GP: 6 Tracks, 8 Cars, Split-Screen 2P, Career Mode, 6-Race Cup, Garage, Snow, Rain & Night Neon

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/Barkie303/sunset-racer/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/Barkie303/sunset-racer/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

A pseudo-3D arcade racer in plain HTML and ES modules — no build
step, no libraries, no network requests. Eight GT cars with real
speed/accel/handling stats, six circuits at six hours of the day,
a 6-race cup championship, split-screen two-player duels, and a
career mode where podium stars unlock tracks and cars.

## The championship

Pick your car in the **garage** (stats change top speed, launch and
cornering grip), then race a single 3-lap GP or the full **cup**:

1. **Coral Coast** — sunset seaside circuit, palm avenue, hairpin.
2. **Neon Harbor** — night city sprint under a crescent moon,
   cyan/magenta rumble strips and headlight pools.
3. **Alpine Pass** — rainy switchbacks: wet-slick asphalt, spray,
   taillight reflections and looser grip.
4. **Mirage Dunes** — bright desert speed bowl, cacti and sweepers.
5. **Glacier Run** — aurora-lit ice circuit: falling snow, glazed
   asphalt, the loosest grip in the game.
6. **Ember Canyon** — red-rock finale under a flaring sunset.

Cup points (25-18-15-12-10-8-6-4) accumulate across all six rounds;
the champion takes the podium under spotlights, confetti and
fireworks. Every finish plays back as a slow-motion photo-finish
replay before the results.

## Split-screen 2P and Career

- **Split-screen 2P** — two stacked viewports, each with its own
  camera, HUD and minimap dot. P1 drives with arrows + SHIFT, P2
  with WASD + F. Six rivals fill the grid; human-vs-human contact
  checks both cars up.
- **Career** — a winding map of the six stops. Podium finishes earn
  stars (1st = 3, 2nd = 2, 3rd = 1); a star unlocks the next stop,
  and total stars unlock cars (up to 18). Progress saves between
  visits.

- **Drift** the fast bends: hard steering into a curve breaks the
  rear loose, fills the nitro meter and banks style points — rain
  makes it break loose sooner, glacier ice sooner still.
- **Near misses** and **slipstreaming** charge nitro too; spend it
  with SHIFT for a top-speed boost with speed lines and flames.
- Seven rival cars (six in 2P) with pace, aggression and wet-skill
  traits, mild rubber-banding so the field stays close, a live
  8-car position tower with gaps, lap splits, a minimap and full
  results. Grandstands bounce along the start straight, fireworks
  crown every finish, and the sunset tracks throw lens flare.

## Controls

- ENTER — title → garage → race; advance after results
- Garage: ←/→ car · ↑/↓ track · C cycle mode (single / cup / 2P / career)
- Career map: ←/→ stop · ENTER race · B back to garage
- P1: arrows / WASD — drive · SHIFT or SPACE — nitro
- P2 (split-screen): WASD — drive · F — nitro
- Mouse — move to steer, hold to accelerate, right-hold for nitro
- P — pause · R — restart

## Run it

Serve the `game/` folder with any static file server and open
`game/index.html` in a desktop browser. Everything (art, sound, track)
is generated in code at boot.

## Layout

- `game/src/tracks.js` — the 6 circuit definitions (palette, weather, curve program)
- `game/src/track.js` — segment builder, roadside dressing, grandstands, minimap
- `game/src/road.js` — pseudo-3D projection, themed rendering, wet/ice sheen
- `game/src/race.js` — stat-driven physics for two human drivers, rival traits, laps, splits
- `game/src/sprites.js` — procedural car and prop art
- `game/src/scenery.js` — six sky themes, aurora, lens flare, parallax layers
- `game/src/weather.js` — rain, snow, tire spray, headlight glow
- `game/src/garage.js` — car catalog, garage screen, cup, career map, podium
- `game/src/hud.js` — speedometer, position tower, minimap, split HUD, replay banner
- `game/src/particles.js` — smoke, sparks, flames, confetti, fireworks
- `game/src/input.js`, `game/src/audio.js`, `game/src/main.js`
- `main.ts` — hands `game/` and `screenshots/` in as the entry
