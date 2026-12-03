// hud.js — everything drawn over the road: speedometer, lap/split and
// position panels, the live 8-car position tower with gaps, the
// minimap, nitro meter, center banners, countdown lights, the title
// screen and the results table. Panels sit at the screen edges so the
// road stays clear.

import { TOTAL_LAPS, MAX_SPEED } from './race.js';
import { CAR_NAMES } from './sprites.js';

const GOLD = '#ffd23e';
const PANEL = 'rgba(22,10,36,0.62)';
const INK = '#fff6e8';

export function formatTime(t) {
  if (!t && t !== 0) return '--:--.-';
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

function panel(g, x, y, w, h) {
  g.fillStyle = PANEL;
  g.beginPath();
  g.roundRect(x, y, w, h, 12);
  g.fill();
  g.strokeStyle = 'rgba(255,210,62,0.35)';
  g.lineWidth = 1.5;
  g.stroke();
}

function drawSpeedometer(g, W, H, kmh, nitroOn) {
  const cx = W - 128, cy = H - 108, r = 82;
  panel(g, cx - r - 14, cy - r - 8, (r + 14) * 2, r + 78);
  // gauge arc
  const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
  g.lineWidth = 10;
  g.strokeStyle = 'rgba(255,246,232,0.18)';
  g.beginPath(); g.arc(cx, cy, r - 12, a0, a1); g.stroke();
  const frac = Math.min(1, kmh / 340);
  g.strokeStyle = nitroOn ? '#6ec8ff' : GOLD;
  g.beginPath(); g.arc(cx, cy, r - 12, a0, a0 + (a1 - a0) * frac); g.stroke();
  // ticks
  g.fillStyle = INK; g.font = '700 11px system-ui, sans-serif'; g.textAlign = 'center';
  for (let v = 0; v <= 320; v += 80) {
    const a = a0 + (a1 - a0) * (v / 340);
    g.fillText(String(v), cx + Math.cos(a) * (r - 30), cy + Math.sin(a) * (r - 30) + 4);
  }
  // needle
  const na = a0 + (a1 - a0) * frac;
  g.strokeStyle = '#ff5f4d'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(cx, cy);
  g.lineTo(cx + Math.cos(na) * (r - 22), cy + Math.sin(na) * (r - 22)); g.stroke();
  g.fillStyle = INK;
  g.beginPath(); g.arc(cx, cy, 6, 0, 7); g.fill();
  g.font = '900 40px system-ui, sans-serif';
  g.fillText(String(Math.round(kmh)), cx, cy + 48);
  g.font = '700 13px system-ui, sans-serif'; g.fillStyle = GOLD;
  g.fillText('km/h', cx, cy + 64);
}

function drawMinimap(g, W, track, race) {
  const w = 196, h = 150, x = W - w - 18, y = 16;
  panel(g, x, y, w, h);
  const mm = track.minimap;
  const sx = (w - 24) / (mm.maxX - mm.minX || 1);
  const sz = (h - 24) / (mm.maxZ - mm.minZ || 1);
  const s = Math.min(sx, sz);
  const ox = x + 12 + ((w - 24) - (mm.maxX - mm.minX) * s) / 2;
  const oz = y + 12 + ((h - 24) - (mm.maxZ - mm.minZ) * s) / 2;
  const px = (p) => ox + (p.x - mm.minX) * s;
  const pz = (p) => oz + (p.z - mm.minZ) * s;
  g.strokeStyle = '#ffe9b0'; g.lineWidth = 4; g.lineJoin = 'round';
  g.beginPath();
  mm.pts.forEach((p, i) => (i ? g.lineTo(px(p), pz(p)) : g.moveTo(px(p), pz(p))));
  g.closePath(); g.stroke();
  const dot = (dist, color, r) => {
    const idx = Math.floor(((dist % track.trackLength) + track.trackLength) % track.trackLength / track.trackLength * mm.pts.length) % mm.pts.length;
    const p = mm.pts[idx];
    g.fillStyle = color;
    g.beginPath(); g.arc(px(p), pz(p), r, 0, 7); g.fill();
  };
  for (const r of race.rivals) dot(r.dist - race.gridDist, '#ff8a7a', 3.4);
  if (race.split && race.p2) dot(race.p2.dist - race.gridDist, '#ff7ad9', 5);
  dot(race.playerDist - race.gridDist, '#6ec8ff', 5);
  g.fillStyle = GOLD; g.font = '800 12px system-ui, sans-serif'; g.textAlign = 'left';
  g.fillText(track.name, x + 12, y + h - 8);
}

function drawRacePanels(g, W, race) {
  // lap + times + last-lap split, top-left
  panel(g, 16, 16, 238, 118);
  g.textAlign = 'left';
  g.fillStyle = GOLD; g.font = '900 34px system-ui, sans-serif';
  g.fillText(`LAP ${Math.min(race.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 30, 56);
  g.fillStyle = INK; g.font = '700 17px system-ui, sans-serif';
  g.fillText(`TIME ${formatTime(race.raceTime)}`, 30, 84);
  g.fillText(`BEST ${race.bestLap ? formatTime(race.bestLap) : '--:--.-'}`, 30, 104);
  if (race.lastLap) {
    const d = race.splitDelta;
    g.fillStyle = d <= 0 ? '#4ade80' : '#f87171';
    g.font = '800 15px system-ui, sans-serif';
    g.fillText(`LAST ${formatTime(race.lastLap)} (${d <= 0 ? '-' : '+'}${Math.abs(d).toFixed(1)})`, 30, 126);
  }
  // position, top-center
  panel(g, W / 2 - 86, 16, 172, 66);
  g.textAlign = 'center';
  g.fillStyle = GOLD; g.font = '900 38px system-ui, sans-serif';
  g.fillText(`P${race.rank}`, W / 2 - 28, 62);
  g.fillStyle = INK; g.font = '700 20px system-ui, sans-serif';
  g.fillText('/ 8', W / 2 + 34, 62);
  // score + nitro, bottom-left
  panel(g, 16, 720 - 118, 250, 102);
  g.textAlign = 'left';
  g.fillStyle = INK; g.font = '800 17px system-ui, sans-serif';
  g.fillText(`STYLE ${race.driftScore}`, 30, 720 - 86);
  g.fillStyle = GOLD; g.font = '900 15px system-ui, sans-serif';
  g.fillText('NITRO', 30, 720 - 62);
  const bw = 208, bx = 30, by = 720 - 54;
  g.fillStyle = 'rgba(255,246,232,0.16)';
  g.beginPath(); g.roundRect(bx, by, bw, 16, 8); g.fill();
  const fill = bw * (race.nitro / 100);
  if (fill > 2) {
    const grad = g.createLinearGradient(bx, 0, bx + bw, 0);
    grad.addColorStop(0, '#2f9df4'); grad.addColorStop(1, '#9fe8ff');
    g.fillStyle = race.nitroOn ? '#c9f4ff' : grad;
    g.beginPath(); g.roundRect(bx, by, fill, 16, 8); g.fill();
  }
  g.fillStyle = INK; g.font = '700 12px system-ui, sans-serif';
  g.fillText('SHIFT to boost · drift & near-miss to charge', 30, 720 - 24);
}

// Live position tower: all 8 cars in running order with the gap to
// the leader, down the left edge under the lap panel.
function drawTower(g, race) {
  const rows = race.rivals.map((r) => ({ name: r.name, dist: r.dist, isPlayer: false }));
  rows.push({ name: 'YOU', dist: race.playerDist, isPlayer: true });
  rows.sort((a, b) => b.dist - a.dist);
  const lead = rows[0].dist;
  panel(g, 16, 146, 212, 34 + rows.length * 24);
  g.textAlign = 'left'; g.fillStyle = GOLD; g.font = '900 14px system-ui, sans-serif';
  g.fillText('POSITIONS', 28, 168);
  rows.forEach((r, i) => {
    const y = 192 + i * 24;
    if (r.isPlayer) {
      g.fillStyle = 'rgba(110,200,255,0.25)';
      g.beginPath(); g.roundRect(22, y - 16, 200, 21, 5); g.fill();
    }
    g.fillStyle = r.isPlayer ? '#9fe8ff' : INK;
    g.font = '800 14px system-ui, sans-serif';
    g.fillText(`${i + 1} ${r.name}`, 28, y);
    g.textAlign = 'right';
    const gap = (lead - r.dist) / (MAX_SPEED * 0.7);
    g.fillText(i === 0 ? 'LEADER' : `+${gap.toFixed(1)}`, 216, y);
    g.textAlign = 'left';
  });
}

function drawBanners(g, W, race) {
  g.textAlign = 'center';
  let y = 210;
  for (const m of race.messages) {
    const fade = Math.min(1, m.t * 6, (m.ttl - m.t) * 3);
    g.globalAlpha = Math.max(0, fade);
    if (m.kind === 'big') {
      g.font = '900 64px system-ui, sans-serif';
      g.fillStyle = GOLD;
      g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 10;
      g.fillText(m.text, W / 2, y);
      g.shadowBlur = 0;
      y += 74;
    } else {
      g.font = '900 30px system-ui, sans-serif';
      g.fillStyle = m.kind === 'bonus' ? '#9fe8ff' : INK;
      g.fillText(m.text, W / 2, y);
      y += 40;
    }
  }
  g.globalAlpha = 1;
}

function drawCountdown(g, W, race) {
  const n = Math.ceil(race.countdownT);
  const cx = W / 2, cy = 150;
  panel(g, cx - 130, cy - 46, 260, 92);
  for (let i = 0; i < 3; i++) {
    const lit = race.countdownT <= 3 - i && race.countdownT > 0;
    g.fillStyle = lit ? '#ff2a3c' : 'rgba(255,246,232,0.2)';
    if (lit) { g.shadowColor = '#ff2a3c'; g.shadowBlur = 20; }
    g.beginPath(); g.arc(cx - 62 + i * 62, cy - 8, 22, 0, 7); g.fill();
    g.shadowBlur = 0;
  }
  g.fillStyle = INK; g.font = '900 30px system-ui, sans-serif'; g.textAlign = 'center';
  g.fillText(n > 0 ? String(n) : 'GO!', cx, cy + 34);
}

export function drawHud(g, W, H, track, race, kmh) {
  drawRacePanels(g, W, race);
  drawTower(g, race);
  drawMinimap(g, W, track, race);
  drawSpeedometer(g, W, H, kmh, race.nitroOn);
  if (race.state === 'countdown') drawCountdown(g, W, race);
  else drawBanners(g, W, race);
}

// Compact per-viewport HUD for split-screen: position, lap, speed and
// nitro in the corners, banners centered in the half. `pl` is a plain
// view of either driver's state.
export function drawHudCompact(g, W, H, pl, label, color, kmh, countdownT) {
  panel(g, 12, 10, 210, 64);
  g.textAlign = 'left';
  g.fillStyle = color; g.font = '900 17px system-ui, sans-serif';
  g.fillText(label, 24, 34);
  g.fillStyle = GOLD; g.font = '900 30px system-ui, sans-serif';
  g.fillText(`P${pl.rank}`, 24, 66);
  g.fillStyle = INK; g.font = '800 17px system-ui, sans-serif';
  g.fillText(`LAP ${Math.min(pl.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 96, 66);
  panel(g, W - 222, 10, 210, 64);
  g.textAlign = 'right';
  g.fillStyle = INK; g.font = '900 32px system-ui, sans-serif';
  g.fillText(`${Math.round(kmh)}`, W - 76, 52);
  g.fillStyle = GOLD; g.font = '700 13px system-ui, sans-serif';
  g.fillText('km/h', W - 24, 52);
  g.fillStyle = 'rgba(255,246,232,0.16)';
  g.beginPath(); g.roundRect(W - 210, 58, 186, 9, 5); g.fill();
  if (pl.nitro > 1) {
    g.fillStyle = pl.nitroOn ? '#c9f4ff' : '#6ec8ff';
    g.beginPath(); g.roundRect(W - 210, 58, 186 * pl.nitro / 100, 9, 5); g.fill();
  }
  g.textAlign = 'center';
  let y = 118;
  for (const m of pl.messages) {
    const fade = Math.min(1, m.t * 6, (m.ttl - m.t) * 3);
    g.globalAlpha = Math.max(0, fade);
    g.font = m.kind === 'big' ? '900 42px system-ui, sans-serif' : '900 22px system-ui, sans-serif';
    g.fillStyle = m.kind === 'big' ? GOLD : '#9fe8ff';
    g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 8;
    g.fillText(m.text, W / 2, y);
    g.shadowBlur = 0;
    y += m.kind === 'big' ? 50 : 30;
  }
  g.globalAlpha = 1;
  if (countdownT > 0) {
    g.fillStyle = GOLD; g.font = '900 54px system-ui, sans-serif';
    g.fillText(String(Math.ceil(countdownT)), W / 2, H / 2 - 30);
  }
}

// Slow-motion finish replay dressing: letterbox bars and a replay tag.
export function drawReplayBanner(g, W, H, place) {
  g.fillStyle = '#000';
  g.fillRect(0, 0, W, 46); g.fillRect(0, H - 46, W, 46);
  g.textAlign = 'left';
  g.fillStyle = '#ff2a3c'; g.font = '900 22px system-ui, sans-serif';
  g.fillText('● REPLAY', 24, 32);
  g.fillStyle = INK; g.font = '800 18px system-ui, sans-serif';
  g.fillText('PHOTO FINISH — SLOW-MO ×0.35', 168, 32);
  g.textAlign = 'right';
  g.fillStyle = GOLD; g.font = '900 22px system-ui, sans-serif';
  g.fillText(place ? `P${place}` : '', W - 24, 32);
}

export function drawTitle(g, W, H, time, sprites) {
  g.fillStyle = 'rgba(18,6,32,0.42)';
  g.fillRect(0, 0, W, H);
  g.textAlign = 'center';
  g.fillStyle = GOLD;
  g.font = '900 92px system-ui, sans-serif';
  g.shadowColor = 'rgba(232,93,79,0.8)'; g.shadowBlur = 26;
  g.fillText('SUNSET RACER GP', W / 2, 208);
  g.shadowBlur = 0;
  g.fillStyle = INK; g.font = '800 30px system-ui, sans-serif';
  g.fillText('6 TRACKS · 8 CARS · SPLIT-SCREEN 2P · CAREER', W / 2, 252);
  g.font = '600 20px system-ui, sans-serif';
  g.fillText('Sunset coast, neon city, rain pass, dunes, aurora glacier, ember canyon', W / 2, 292);
  // a row of the field under the title
  for (let i = 0; i < 8; i++) {
    const img = sprites.cars[i];
    const w = 150, h = w * img.height / img.width;
    g.drawImage(img, W / 2 - 600 + i * 152, 330, w, h);
  }
  const blink = Math.sin(time * 3.4) > -0.25;
  if (blink) {
    g.fillStyle = GOLD; g.font = '900 32px system-ui, sans-serif';
    g.fillText('PRESS ENTER — GARAGE', W / 2, 492);
  }
  g.fillStyle = INK; g.font = '600 18px system-ui, sans-serif';
  g.fillText('Single race, 6-race cup, split-screen 2P, or chase stars in Career.', W / 2, 540);
  g.fillText('Arrows / WASD drive · SHIFT nitro · P2: WASD + F · P pause · R restart', W / 2, 570);
}

export function drawResults(g, W, H, rows) {
  const w = 520, h = 92 + rows.length * 42, x = W / 2 - w / 2, y = 128;
  panel(g, x, y, w, h);
  g.textAlign = 'center';
  g.fillStyle = GOLD; g.font = '900 36px system-ui, sans-serif';
  g.fillText('RESULTS', W / 2, y + 50);
  g.font = '700 19px system-ui, sans-serif';
  rows.forEach((r, i) => {
    const ry = y + 92 + i * 42;
    if (r.isPlayer) {
      g.fillStyle = 'rgba(110,200,255,0.22)';
      g.beginPath(); g.roundRect(x + 14, ry - 26, w - 28, 36, 8); g.fill();
    } else if (r.isP2) {
      g.fillStyle = 'rgba(255,122,217,0.2)';
      g.beginPath(); g.roundRect(x + 14, ry - 26, w - 28, 36, 8); g.fill();
    }
    g.fillStyle = r.isPlayer ? '#9fe8ff' : r.isP2 ? '#ffb3e6' : INK;
    g.textAlign = 'left';
    g.fillText(`${i + 1}. ${r.isP2 ? 'P2' : CAR_NAMES[r.sprite]}`, x + 34, ry);
    g.textAlign = 'right';
    g.fillText(r.time ? formatTime(r.time) : 'running', x + w - 34, ry);
  });
  g.textAlign = 'center';
  g.fillStyle = GOLD; g.font = '800 20px system-ui, sans-serif';
  g.fillText('ENTER — race again', W / 2, y + h - 16);
}

export function drawPaused(g, W, H) {
  g.fillStyle = 'rgba(18,6,32,0.55)';
  g.fillRect(0, 0, W, H);
  g.textAlign = 'center';
  g.fillStyle = GOLD; g.font = '900 56px system-ui, sans-serif';
  g.fillText('PAUSED', W / 2, H / 2);
  g.fillStyle = INK; g.font = '700 20px system-ui, sans-serif';
  g.fillText('P — resume · R — restart', W / 2, H / 2 + 40);
}
