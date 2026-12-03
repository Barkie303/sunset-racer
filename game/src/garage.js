// garage.js — the car catalog and everything off-track: the garage
// screen where you pick one of 8 cars (speed / accel / handling stats
// that really change the physics) and a track, the 4-race cup
// championship with points, its standings table, and the podium
// ceremony that ends a cup.

import { CAR_NAMES } from './sprites.js';

// Stats are 0-100 and feed race.js: top speed, acceleration, grip.
export const CARS = [
  { model: 'AURELIA GT', driver: 'YOU', speed: 88, accel: 86, handling: 90,
    blurb: 'Balanced works car. Forgiving everywhere.' },
  { model: 'VULCANO R', driver: 'ROSA', speed: 97, accel: 90, handling: 72,
    blurb: 'Top-speed monster. Brake early or else.' },
  { model: 'KATANA S', driver: 'KENJI', speed: 84, accel: 95, handling: 88,
    blurb: 'Launch rocket, razor steering.' },
  { model: 'NOCTURNE', driver: 'VEX', speed: 92, accel: 80, handling: 84,
    blurb: 'Night-bred wedge. Loves the neon.' },
  { model: 'BRUTALE 8', driver: 'MARCO', speed: 90, accel: 88, handling: 66,
    blurb: 'Muscle and smoke. Drift machine.' },
  { model: 'VERDANT X', driver: 'IVY', speed: 80, accel: 84, handling: 96,
    blurb: 'Grip for days. Rain specialist.' },
  { model: 'ROSAURA', driver: 'LUNA', speed: 86, accel: 92, handling: 82,
    blurb: 'Quick everywhere, sweet in traffic.' },
  { model: 'SILBERPFEIL', driver: 'OTTO', speed: 94, accel: 78, handling: 78,
    blurb: 'Old-school arrow. Fast and honest.' },
];
export const CUP_POINTS = [25, 18, 15, 12, 10, 8, 6, 4];

// Cup state: points per car sprite index across the 4 rounds.
export function makeCup() {
  return { active: false, round: 0, points: new Array(8).fill(0), wins: new Array(8).fill(0) };
}

export function cupAward(cup, rows) {
  rows.forEach((r, i) => {
    cup.points[r.sprite] += CUP_POINTS[i] || 0;
    if (i === 0) cup.wins[r.sprite]++;
  });
}

export function cupStandings(cup, playerSprite) {
  const rows = CARS.map((c, sprite) => ({
    sprite,
    name: sprite === playerSprite ? 'YOU' : (sprite === 0 ? 'AURELIA' : CAR_NAMES[sprite]),
    model: c.model, points: cup.points[sprite], wins: cup.wins[sprite],
    isPlayer: sprite === playerSprite,
  }));
  rows.sort((a, b) => b.points - a.points || b.wins - a.wins || a.sprite - b.sprite);
  return rows;
}

const GOLD = '#ffd23e';
const INK = '#fff6e8';
const PANEL = 'rgba(16,8,30,0.78)';

function panel(g, x, y, w, h) {
  g.fillStyle = PANEL;
  g.beginPath(); g.roundRect(x, y, w, h, 14); g.fill();
  g.strokeStyle = 'rgba(255,210,62,0.4)'; g.lineWidth = 1.5; g.stroke();
}

function statBar(g, x, y, w, label, value, color) {
  g.fillStyle = INK; g.font = '800 15px system-ui, sans-serif'; g.textAlign = 'left';
  g.fillText(label, x, y + 5);
  g.fillStyle = 'rgba(255,246,232,0.15)';
  g.beginPath(); g.roundRect(x + 96, y - 9, w, 15, 7); g.fill();
  g.fillStyle = color;
  g.beginPath(); g.roundRect(x + 96, y - 9, w * value / 100, 15, 7); g.fill();
  g.fillStyle = GOLD; g.font = '900 16px system-ui, sans-serif';
  g.fillText(String(value), x + 104 + w, y + 5);
}

// Mini track outline from a built track's minimap points.
function drawTrackShape(g, track, x, y, w, h, color) {
  const mm = track.minimap;
  const s = Math.min((w - 16) / (mm.maxX - mm.minX || 1), (h - 16) / (mm.maxZ - mm.minZ || 1));
  const ox = x + 8 + ((w - 16) - (mm.maxX - mm.minX) * s) / 2;
  const oz = y + 8 + ((h - 16) - (mm.maxZ - mm.minZ) * s) / 2;
  g.strokeStyle = color; g.lineWidth = 3; g.lineJoin = 'round';
  g.beginPath();
  mm.pts.forEach((p, i) => {
    const px = ox + (p.x - mm.minX) * s, pz = oz + (p.z - mm.minZ) * s;
    if (i) g.lineTo(px, pz); else g.moveTo(px, pz);
  });
  g.closePath(); g.stroke();
}

// The garage: selected car big on a lit platform, stats at right,
// 8-car strip along the bottom, 4 track cards up top, mode toggle.
export function drawGarage(g, W, H, sel, tracks, sprites, time) {
  g.fillStyle = '#12081f'; g.fillRect(0, 0, W, H);
  const glow = g.createRadialGradient(W * 0.34, H * 0.52, 40, W * 0.34, H * 0.52, 430);
  glow.addColorStop(0, 'rgba(255,179,92,0.3)');
  glow.addColorStop(1, 'rgba(255,179,92,0)');
  g.fillStyle = glow; g.fillRect(0, 0, W, H);
  g.textAlign = 'left';
  g.fillStyle = GOLD; g.font = '900 44px system-ui, sans-serif';
  g.fillText('GARAGE', 36, 58);
  g.fillStyle = INK; g.font = '700 17px system-ui, sans-serif';
  g.fillText(sel.cup ? 'MODE: 4-RACE CUP (C to switch)' : 'MODE: SINGLE RACE (C for cup)', 38, 86);
  g.fillStyle = GOLD; g.font = '900 19px system-ui, sans-serif';
  g.fillText('← → CAR · ↑ ↓ TRACK · ENTER RACE', 38, 116);
  // track cards (top right): outline, name, weather tag
  tracks.forEach((tr, i) => {
    const x = 700 + (i % 2) * 278, y = 26 + Math.floor(i / 2) * 118;
    const active = sel.cup ? i === 0 : i === sel.track;
    panel(g, x, y, 262, 106);
    if (active) { g.strokeStyle = GOLD; g.lineWidth = 3; g.beginPath(); g.roundRect(x, y, 262, 106, 14); g.stroke(); }
    drawTrackShape(g, tr, x + 8, y + 8, 112, 90, active ? GOLD : '#cbd5e1');
    g.fillStyle = active ? GOLD : INK; g.font = '900 17px system-ui, sans-serif';
    g.fillText(tr.def.name, x + 126, y + 38);
    g.fillStyle = INK; g.font = '600 12px system-ui, sans-serif';
    g.fillText(tr.def.sub, x + 126, y + 60);
    g.fillText(tr.def.weather === 'rain' ? 'RAIN · wet grip' : tr.def.sky === 'night' ? 'NIGHT · neon' : 'DRY', x + 126, y + 82);
  });
  // selected car on its platform
  const car = CARS[sel.car];
  const img = sprites.cars[sel.car];
  const cw = 440, ch = cw * img.height / img.width;
  const cx = 400, cy = 352 + Math.sin(time * 2) * 3;
  g.fillStyle = 'rgba(255,210,62,0.14)';
  g.beginPath(); g.ellipse(cx, cy + ch / 2 + 16, 270, 30, 0, 0, 7); g.fill();
  g.strokeStyle = 'rgba(255,210,62,0.5)'; g.lineWidth = 2;
  g.beginPath(); g.ellipse(cx, cy + ch / 2 + 16, 270, 30, 0, 0, 7); g.stroke();
  g.drawImage(img, cx - cw / 2, cy - ch / 2, cw, ch);
  g.textAlign = 'center';
  g.fillStyle = GOLD; g.font = '900 36px system-ui, sans-serif';
  g.fillText(car.model, cx, cy + ch / 2 + 58);
  g.fillStyle = INK; g.font = '600 16px system-ui, sans-serif';
  g.fillText(car.blurb, cx, cy + ch / 2 + 84);
  // stat bars (right of the car)
  panel(g, 700, 300, 540, 196);
  g.textAlign = 'left'; g.fillStyle = GOLD; g.font = '900 20px system-ui, sans-serif';
  g.fillText('PERFORMANCE', 726, 334);
  statBar(g, 726, 368, 300, 'SPEED', car.speed, '#f43f5e');
  statBar(g, 726, 404, 300, 'ACCEL', car.accel, '#f59e0b');
  statBar(g, 726, 440, 300, 'HANDLING', car.handling, '#22d3ee');
  g.fillStyle = INK; g.font = '600 14px system-ui, sans-serif';
  g.fillText('Stats change top speed, launch and cornering grip.', 726, 478);
  // 8-car strip along the bottom
  CARS.forEach((c, i) => {
    const x = 36 + i * 152, y = 596;
    if (i === sel.car) { g.strokeStyle = GOLD; g.lineWidth = 3; g.beginPath(); g.roundRect(x - 4, y - 6, 146, 96, 10); g.stroke(); }
    const im = sprites.cars[i];
    g.drawImage(im, x, y, 138, 138 * im.height / im.width);
    g.fillStyle = i === sel.car ? GOLD : INK;
    g.font = '800 12px system-ui, sans-serif'; g.textAlign = 'center';
    g.fillText(c.model, x + 69, y + 92);
  });
}

// Cup standings between rounds: points, wins, next race callout.
export function drawCupStandings(g, W, H, rows, cup, tracks) {
  g.fillStyle = 'rgba(10,4,22,0.72)'; g.fillRect(0, 0, W, H);
  const w = 620, h = 130 + rows.length * 44, x = W / 2 - w / 2, y = 96;
  panel(g, x, y, w, h);
  g.textAlign = 'center'; g.fillStyle = GOLD; g.font = '900 36px system-ui, sans-serif';
  g.fillText('CUP STANDINGS', W / 2, y + 52);
  g.fillStyle = INK; g.font = '700 17px system-ui, sans-serif';
  g.fillText(`After round ${cup.round} of 4`, W / 2, y + 80);
  rows.forEach((r, i) => {
    const ry = y + 122 + i * 44;
    if (r.isPlayer) {
      g.fillStyle = 'rgba(110,200,255,0.22)';
      g.beginPath(); g.roundRect(x + 16, ry - 28, w - 32, 38, 8); g.fill();
    }
    g.fillStyle = r.isPlayer ? '#9fe8ff' : INK; g.font = '800 19px system-ui, sans-serif';
    g.textAlign = 'left';
    g.fillText(`${i + 1}. ${r.name} — ${r.model}`, x + 36, ry);
    g.textAlign = 'right';
    g.fillText(`${r.points} pts${r.wins ? ` · ${r.wins}W` : ''}`, x + w - 36, ry);
  });
  g.textAlign = 'center'; g.fillStyle = GOLD; g.font = '900 22px system-ui, sans-serif';
  const next = tracks[cup.round];
  g.fillText(next ? `ENTER — next: ${next.def.name}` : 'ENTER — podium', W / 2, y + h - 18);
}

// Podium ceremony: top-3 cars on steps under spotlights, champion
// raised in the middle, full order listed below.
export function drawPodium(g, W, H, rows, sprites, time, champion) {
  g.fillStyle = '#0d0618'; g.fillRect(0, 0, W, H);
  for (const sx of [W * 0.28, W * 0.5, W * 0.72]) {
    const beam = g.createLinearGradient(sx, 0, sx, 520);
    beam.addColorStop(0, 'rgba(255,240,190,0.22)');
    beam.addColorStop(1, 'rgba(255,240,190,0)');
    g.fillStyle = beam;
    g.beginPath();
    g.moveTo(sx - 26, 0); g.lineTo(sx + 26, 0);
    g.lineTo(sx + 130, 520); g.lineTo(sx - 130, 520);
    g.closePath(); g.fill();
  }
  g.textAlign = 'center'; g.fillStyle = GOLD; g.font = '900 46px system-ui, sans-serif';
  g.fillText(champion ? 'CUP CHAMPION' : 'PODIUM', W / 2, 76);
  const steps = [
    { row: rows[1], x: W * 0.28, h: 120, label: '2' },
    { row: rows[0], x: W * 0.5, h: 190, label: '1' },
    { row: rows[2], x: W * 0.72, h: 84, label: '3' },
  ];
  const baseY = 540;
  for (const s of steps) {
    if (!s.row) continue;
    g.fillStyle = s.label === '1' ? '#b45309' : '#334155';
    g.fillRect(s.x - 110, baseY - s.h, 220, s.h);
    g.fillStyle = GOLD; g.font = '900 54px system-ui, sans-serif';
    g.fillText(s.label, s.x, baseY - s.h / 2 + 20);
    const img = sprites.cars[s.row.sprite];
    const cw = 250, ch = cw * img.height / img.width;
    const bob = Math.sin(time * 2.4 + s.x) * 3;
    g.drawImage(img, s.x - cw / 2, baseY - s.h - ch + bob, cw, ch);
    g.fillStyle = INK; g.font = '900 22px system-ui, sans-serif';
    g.fillText(s.row.name, s.x, baseY - s.h - ch - 12 + bob);
  }
  g.fillStyle = INK; g.font = '700 18px system-ui, sans-serif';
  const rest = rows.slice(3).map((r, i) => `${i + 4}. ${r.name}`).join('   ');
  g.fillText(rest, W / 2, baseY + 44);
  g.fillStyle = GOLD; g.font = '900 22px system-ui, sans-serif';
  g.fillText('ENTER — back to garage', W / 2, baseY + 88);
}
