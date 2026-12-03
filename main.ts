// Sunset Racer hand-in program (Node 22, standard library only).
//
// The entry is this repository's game/ folder: a static pseudo-3D
// racing game (game/index.html plus its ES modules, no library, no
// network request) with 6 tracks (sunset coast, neon night city,
// rainy alpine pass, desert dunes, aurora glacier, ember canyon),
// 8 stat-driven cars, a garage, a 6-race cup, split-screen 2P, a
// career mode with stars and unlocks, slow-motion finish replays and
// fireworks — plus the 4 screenshots in screenshots/. This program
// copies both to /output and writes /output/dossier.json with the
// kit's vendored buildDossier, which is what the judge reads.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const GAME_TITLE = 'Sunset Racer GP: 6 Tracks, 8 Cars, Split-Screen 2P, Career Mode, 6-Race Cup, Garage, Snow, Rain & Night Neon';
const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's caps: at most 4 screenshots of 256 KiB, game/ at most 993
// entries and 48 MiB, any path at most 1000 bytes, dossier text 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`${GAME_TITLE}: dossier.json written`);
} catch (err) {
  if (err instanceof DossierError) console.error(`dossier refused: ${err.message}`);
  else console.error(err);
  process.exitCode = 1;
}
