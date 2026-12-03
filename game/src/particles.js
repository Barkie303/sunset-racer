// particles.js — screen-space juice: drift smoke, off-road dust, collision
// sparks, nitro speed lines and exhaust flames, and finish-line confetti.
// Everything is pooled in one array; emitters are called from the race
// update, drawing happens after the road and cars.

const MAX = 760;

export function makeParticles() {
  return { list: [], confetti: [] };
}

function push(p, item) {
  if (p.list.length < MAX) p.list.push(item);
}

export function emitDriftSmoke(p, x, y, side, rng) {
  push(p, {
    kind: 'smoke', x: x + side * 130 + (rng() - 0.5) * 30, y: y - 6,
    vx: side * (30 + rng() * 60), vy: -20 - rng() * 40,
    life: 0, ttl: 0.7 + rng() * 0.5, size: 14 + rng() * 16,
  });
}

export function emitDust(p, x, y, rng) {
  push(p, {
    kind: 'dust', x: x + (rng() - 0.5) * 240, y: y - 4,
    vx: (rng() - 0.5) * 90, vy: -30 - rng() * 70,
    life: 0, ttl: 0.5 + rng() * 0.4, size: 10 + rng() * 18,
  });
}

export function emitSparks(p, x, y, rng) {
  for (let i = 0; i < 14; i++) {
    const a = rng() * Math.PI * 2, v = 120 + rng() * 320;
    push(p, {
      kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80,
      life: 0, ttl: 0.3 + rng() * 0.35, size: 2 + rng() * 2.5,
    });
  }
}

export function emitNitroFlames(p, x, y, rng) {
  for (const side of [-1, 1]) {
    push(p, {
      kind: 'flame', x: x + side * 78, y: y - 4,
      vx: side * 14, vy: 190 + rng() * 130,
      life: 0, ttl: 0.16 + rng() * 0.12, size: 15 + rng() * 12,
    });
  }
}

export function burstConfetti(p, W, rng) {
  const colors = ['#ffd23e', '#ff5fa2', '#12b5c9', '#2fbf71', '#f26d21', '#f6f2ea'];
  for (let i = 0; i < 160; i++) {
    p.confetti.push({
      x: rng() * W, y: -20 - rng() * 260,
      vx: (rng() - 0.5) * 60, vy: 90 + rng() * 160,
      rot: rng() * 6.28, vr: (rng() - 0.5) * 9,
      w: 6 + rng() * 7, h: 4 + rng() * 5,
      color: colors[i % colors.length], life: 0,
    });
  }
}

const FW_COLORS = ['#ffd23e', '#ff5fa2', '#6ec8ff', '#4ade80', '#fb923c', '#e879f9'];

// Fireworks: rockets climb from the finish straight and burst into
// colored embers that rain down under gravity.
export function launchFireworks(p, W, rng, count = 3) {
  for (let i = 0; i < count; i++) {
    push(p, {
      kind: 'rocket', x: W * (0.2 + rng() * 0.6), y: 700,
      vx: (rng() - 0.5) * 60, vy: -(620 + rng() * 300),
      life: 0, ttl: 0.7 + rng() * 0.4, size: 3.4,
      color: FW_COLORS[Math.floor(rng() * FW_COLORS.length)],
    });
  }
}

function burstFirework(p, x, y, color, rng) {
  for (let i = 0; i < 42; i++) {
    const a = (i / 42) * Math.PI * 2 + rng() * 0.2;
    const v = 140 + rng() * 280;
    push(p, {
      kind: 'ember', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: 0, ttl: 1.1 + rng() * 0.9, size: 2.6 + rng() * 2.6, color,
    });
  }
}

export function updateParticles(p, dt, rng) {
  const born = [];
  for (const it of p.list) {
    it.life += dt;
    it.x += it.vx * dt; it.y += it.vy * dt;
    if (it.kind === 'spark' || it.kind === 'ember') it.vy += 620 * dt;
    if (it.kind === 'ember') { it.vx *= 0.985; it.vy *= 0.99; }
    if (it.kind === 'rocket') {
      it.vy += 300 * dt;
      if (it.life >= it.ttl) born.push(it);
    }
    if (it.kind === 'smoke' || it.kind === 'dust') { it.size += 46 * dt; it.vx *= 0.98; }
  }
  p.list = p.list.filter((it) => it.life < it.ttl);
  for (const r of born) burstFirework(p, r.x, r.y, r.color, rng || Math.random);
  for (const cf of p.confetti) {
    cf.life += dt;
    cf.x += cf.vx * dt + Math.sin(cf.life * 5 + cf.rot) * 40 * dt;
    cf.y += cf.vy * dt;
    cf.rot += cf.vr * dt;
  }
  p.confetti = p.confetti.filter((cf) => cf.y < 760);
}

export function drawParticles(g, p) {
  for (const it of p.list) {
    const t = 1 - it.life / it.ttl;
    if (it.kind === 'smoke') {
      g.fillStyle = `rgba(240,238,245,${(t * 0.5).toFixed(3)})`;
      g.beginPath(); g.arc(it.x, it.y, it.size, 0, 7); g.fill();
    } else if (it.kind === 'dust') {
      g.fillStyle = `rgba(217,138,75,${(t * 0.55).toFixed(3)})`;
      g.beginPath(); g.arc(it.x, it.y, it.size, 0, 7); g.fill();
    } else if (it.kind === 'spark') {
      g.fillStyle = `rgba(255,205,80,${t.toFixed(3)})`;
      g.fillRect(it.x - it.size / 2, it.y - it.size / 2, it.size, it.size);
    } else if (it.kind === 'flame') {
      g.fillStyle = `rgba(110,200,255,${(t * 0.85).toFixed(3)})`;
      g.beginPath();
      g.moveTo(it.x - it.size / 2, it.y);
      g.lineTo(it.x + it.size / 2, it.y);
      g.lineTo(it.x, it.y + it.size * 2.1);
      g.closePath(); g.fill();
    } else if (it.kind === 'rocket') {
      g.fillStyle = '#ffe9b0';
      g.shadowColor = '#ffd23e'; g.shadowBlur = 12;
      g.beginPath(); g.arc(it.x, it.y, it.size, 0, 7); g.fill();
      g.shadowBlur = 0;
      g.strokeStyle = 'rgba(255,220,150,0.5)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(it.x, it.y + 4); g.lineTo(it.x - it.vx * 0.05, it.y + 26); g.stroke();
    } else if (it.kind === 'ember') {
      g.globalAlpha = Math.max(0, t);
      g.fillStyle = it.color;
      g.shadowColor = it.color; g.shadowBlur = 8;
      g.beginPath(); g.arc(it.x, it.y, it.size, 0, 7); g.fill();
      g.shadowBlur = 0; g.globalAlpha = 1;
    }
  }
  for (const cf of p.confetti) {
    g.save();
    g.translate(cf.x, cf.y); g.rotate(cf.rot);
    g.fillStyle = cf.color;
    g.fillRect(-cf.w / 2, -cf.h / 2, cf.w, cf.h);
    g.restore();
  }
}

// Radial streaks at the screen edges while nitro burns.
export function drawSpeedLines(g, W, H, strength, time) {
  if (strength <= 0.02) return;
  g.strokeStyle = `rgba(255,240,210,${(strength * 0.5).toFixed(3)})`;
  g.lineWidth = 3;
  const cx = W / 2, cy = H * 0.46;
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + Math.sin(time * 7 + i) * 0.05;
    const r0 = 330 + ((i * 53 + Math.floor(time * 900)) % 130);
    const len = 46 + strength * 90;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 0.62);
    g.lineTo(cx + Math.cos(a) * (r0 + len), cy + Math.sin(a) * (r0 + len) * 0.62);
    g.stroke();
  }
}
