// road.js — the pseudo-3D renderer. Road segments are projected from
// world space with a simple perspective camera; each visible segment is
// painted as sand shoulder, rumble strips, asphalt and lane paint, then
// its roadside sprites and cars are blitted back-to-front with clipping
// against the hill crest line. Sunset haze fog fades the distance.

import { SEG_LEN, ROAD_W, LANES, findSegment } from './track.js';

export const CAMERA_H = 1050;
export const CAMERA_DEPTH = 0.84; // ~100 degree field of view
export const DRAW_DIST = 170;
export const FOG_DENSITY = 4.2;
export const PLAYER_Z = CAMERA_H * CAMERA_DEPTH;

// Road palettes live with the track definitions in tracks.js; the
// renderer reads track.palette so every circuit has its own light.

function polygon(g, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.lineTo(x4, y4);
  g.closePath(); g.fill();
}

function project(p, camX, camY, camZ, W, H) {
  p.camera = { x: (p.x || 0) - camX, y: p.y - camY, z: p.z - camZ };
  p.screen = {};
  p.screen.scale = CAMERA_DEPTH / p.camera.z;
  p.screen.x = Math.round(W / 2 + p.screen.scale * p.camera.x * W / 2);
  p.screen.y = Math.round(H / 2 - p.screen.scale * p.camera.y * H / 2);
  p.screen.w = Math.round(p.screen.scale * ROAD_W * W / 2);
}

const expFog = (d, density) => 1 - Math.pow(Math.E, -(d * d * density));

function renderSegment(g, W, seg, palette, wet) {
  const c = palette[seg.color];
  const p1 = seg.p1.screen, p2 = seg.p2.screen;
  const r1 = p1.w / 5, r2 = p2.w / 5;
  g.fillStyle = c.ground;
  g.fillRect(0, p2.y, W, p1.y - p2.y);
  polygon(g, p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y, c.rumble);
  polygon(g, p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y, c.rumble);
  polygon(g, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, c.road);
  if (wet) {
    // rain-slick or ice-glazed asphalt: a pale sheen down the middle
    const s1 = p1.w * 0.55, s2 = p2.w * 0.55;
    polygon(g, p1.x - s1, p1.y, p1.x + s1, p1.y, p2.x + s2, p2.y, p2.x - s2, p2.y,
      wet === 'snow' ? 'rgba(186,230,253,0.3)' : 'rgba(203,225,245,0.16)');
  }
  if (seg.isStart) {
    // checkered start/finish line painted across the asphalt
    const cols = 10;
    for (let i = 0; i < cols; i++) {
      const t0 = i / cols, t1 = (i + 1) / cols;
      const ax1 = p1.x - p1.w + 2 * p1.w * t0, ax2 = p1.x - p1.w + 2 * p1.w * t1;
      const bx1 = p2.x - p2.w + 2 * p2.w * t0, bx2 = p2.x - p2.w + 2 * p2.w * t1;
      polygon(g, ax1, p1.y, ax2, p1.y, bx2, p2.y, bx1, p2.y, i % 2 ? '#f6f2ea' : '#17171f');
    }
  } else if (seg.color === 'light') {
    const l1 = p1.w * 2 / 40, l2 = p2.w * 2 / 40;
    for (let lane = 1; lane < LANES; lane++) {
      const lx1 = p1.x - p1.w + (2 * p1.w * lane) / LANES;
      const lx2 = p2.x - p2.w + (2 * p2.w * lane) / LANES;
      polygon(g, lx1 - l1 / 2, p1.y, lx1 + l1 / 2, p1.y, lx2 + l2 / 2, p2.y, lx2 - l2 / 2, p2.y, c.lane);
    }
  }
  if (seg.fog > 0.02) {
    g.fillStyle = `rgba(${palette.fog},${(seg.fog * 0.85).toFixed(3)})`;
    g.fillRect(0, p2.y, W, p1.y - p2.y);
  }
}

// World widths (in road units) for each roadside sprite kind.
const SPRITE_W = {
  palm: 950, lamp: 480, rock: 820, cactus: 560, pine: 1050, tower: 1500,
  snowpine: 1050, mesa: 2400, stand: 2600,
  arrowL: 660, arrowR: 660,
  signGP: 1650, signNitro: 1650, signSunset: 1650, signCoral: 1650,
  signNeon: 1750, signHarbor: 1750, signAlpine: 1650, signDune: 1650,
  signGlacier: 1650, signAurora: 1650, signCanyon: 1650, signEmber: 1650,
  gantry: 5600,
};
export const CAR_W = 1180; // rival car width in world units

function blitSprite(g, img, scale, destX, destY, worldW, clipY, W) {
  const destW = scale * worldW * W / 2;
  const destH = destW * (img.height / img.width);
  const x = destX - destW / 2;
  const y = destY - destH;
  const clipH = clipY ? Math.max(0, y + destH - clipY) : 0;
  if (clipH >= destH || destW < 1) return;
  const srcH = img.height * (1 - clipH / destH);
  g.drawImage(img, 0, 0, img.width, srcH, x, y, destW, destH - clipH);
}

function renderSpritesAndCars(g, W, seg, sprites, time, wet, hideSprite = -1) {
  if (seg.p1.camera.z <= CAMERA_DEPTH) return; // behind the camera plane
  const scale = seg.p1.screen.scale;
  for (const spr of seg.sprites) {
    // grandstand crowd bounces: two painted frames alternate
    const kind = spr.kind === 'stand' && Math.floor(time * 3) % 2 ? 'stand2' : spr.kind;
    const img = sprites[kind];
    if (!img) continue;
    const destX = seg.p1.screen.x + scale * spr.offset * ROAD_W * W / 2;
    blitSprite(g, img, scale, destX, seg.p1.screen.y, (SPRITE_W[spr.kind] || 800) * spr.scale, seg.clip, W);
  }
  for (const car of seg.cars) {
    if (car.sprite === hideSprite) continue; // the viewer's own car (split-screen)
    const pct = car.percent;
    const s = seg.p1.screen.scale + (seg.p2.screen.scale - seg.p1.screen.scale) * pct;
    const destX = (seg.p1.screen.x + (seg.p2.screen.x - seg.p1.screen.x) * pct) + s * car.offset * ROAD_W * W / 2;
    const destY = seg.p1.screen.y + (seg.p2.screen.y - seg.p1.screen.y) * pct;
    // soft shadow under the car
    const w = s * CAR_W * W / 2;
    g.fillStyle = 'rgba(20,8,20,0.35)';
    g.beginPath(); g.ellipse(destX, destY - 2, w * 0.52, w * 0.09, 0, 0, 7); g.fill();
    if (wet) {
      // taillight reflections smeared on the wet asphalt
      const grad = g.createLinearGradient(0, destY, 0, destY + w * 0.5);
      grad.addColorStop(0, 'rgba(255,60,80,0.4)');
      grad.addColorStop(1, 'rgba(255,60,80,0)');
      g.fillStyle = grad;
      g.fillRect(destX - w * 0.34, destY, w * 0.16, w * 0.5);
      g.fillRect(destX + w * 0.18, destY, w * 0.16, w * 0.5);
    }
    blitSprite(g, sprites.cars[car.sprite], s, destX, destY, CAR_W, seg.clip, W);
    if (car.nitroOn) {
      g.fillStyle = 'rgba(120,200,255,0.8)';
      const fw = w * 0.16, fh = w * (0.22 + 0.08 * Math.sin(time * 40 + car.sprite));
      g.beginPath();
      g.moveTo(destX - w * 0.22 - fw / 2, destY - w * 0.06);
      g.lineTo(destX - w * 0.22 + fw / 2, destY - w * 0.06);
      g.lineTo(destX - w * 0.22, destY + fh);
      g.moveTo(destX + w * 0.22 - fw / 2, destY - w * 0.06);
      g.lineTo(destX + w * 0.22 + fw / 2, destY - w * 0.06);
      g.lineTo(destX + w * 0.22, destY + fh);
      g.fill();
    }
  }
}

// Full road pass. Returns the player's segment and its vertical position
// so the caller can place the player car and particles. hideSprite skips
// one car sprite in the road pass (split-screen: each viewport hides its
// own driver, who is drawn big at the bottom instead).
export function renderRoad(g, W, H, track, position, playerX, sprites, time, hideSprite = -1) {
  const segments = track.segments;
  const base = findSegment(track, position);
  const basePct = (position % SEG_LEN) / SEG_LEN;
  const playerSeg = findSegment(track, position + PLAYER_Z);
  const playerPct = ((position + PLAYER_Z) % SEG_LEN) / SEG_LEN;
  const playerY = playerSeg.p1.y + (playerSeg.p2.y - playerSeg.p1.y) * playerPct;
  let maxY = H;
  let x = 0, dx = -(base.curve * basePct);
  const n = segments.length;
  for (let i = 0; i < DRAW_DIST; i++) {
    const seg = segments[(base.index + i) % n];
    seg.looped = seg.index < base.index;
    seg.fog = expFog(i / DRAW_DIST, FOG_DENSITY);
    seg.clip = maxY;
    const camZ = position - (seg.looped ? track.trackLength : 0);
    project(seg.p1, playerX * ROAD_W - x, playerY + CAMERA_H, camZ, W, H);
    project(seg.p2, playerX * ROAD_W - x - dx, playerY + CAMERA_H, camZ, W, H);
    x += dx; dx += seg.curve;
    if (seg.p1.camera.z <= CAMERA_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY) continue;
    renderSegment(g, W, seg, track.palette, track.weather === 'clear' ? false : track.weather);
    maxY = seg.p1.screen.y;
  }
  for (let i = DRAW_DIST - 1; i > 0; i--) {
    const seg = segments[(base.index + i) % n];
    renderSpritesAndCars(g, W, seg, sprites, time, track.weather === 'rain', hideSprite);
  }
  return { playerSeg, playerY, playerPct };
}

// The player's own car: fixed near the bottom, leaning with steering,
// bouncing with speed and off-road rumble, tilting in a drift.
export function drawPlayerCar(g, W, H, img, opts) {
  const { steer, speedPct, drift, offroad, braking, nitro, time } = opts;
  const w = 360 * (nitro ? 1.04 : 1);
  const h = w * (img.height / img.width);
  const bounce = Math.sin(time * 30) * speedPct * (offroad ? 5 : 1.6);
  const cx = W / 2 + steer * 26;
  const cy = H - 26 + bounce;
  g.fillStyle = 'rgba(20,8,20,0.4)';
  g.beginPath(); g.ellipse(cx, cy + 4, w * 0.54, 16, 0, 0, 7); g.fill();
  g.save();
  g.translate(cx, cy - h / 2);
  g.rotate(-steer * 0.045 - drift * 0.16);
  g.drawImage(img, -w / 2, -h / 2, w, h);
  if (braking) {
    g.fillStyle = 'rgba(255,42,60,0.55)';
    g.shadowColor = '#ff2a3c'; g.shadowBlur = 26;
    g.fillRect(-w * 0.36, h * 0.1, w * 0.72, 8);
    g.shadowBlur = 0;
  }
  g.restore();
  return { cx, cy, w, h };
}
