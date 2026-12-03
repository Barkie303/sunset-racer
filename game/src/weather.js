// weather.js — rain and night lighting, drawn over the road. Rain
// streaks and splashes are pure functions of time (hashed per drop),
// so every run of the same scene renders byte-identical frames.
// Headlight glow sells the night and storm tracks.

const DROPS = 240;

function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function drawRain(g, W, H, time, speedPct) {
  const slant = 60 + speedPct * 190; // drops lean harder at speed
  g.strokeStyle = 'rgba(191,219,254,0.55)';
  g.lineWidth = 2;
  g.beginPath();
  for (let i = 0; i < DROPS; i++) {
    const fall = 620 + hash(i * 3 + 1) * 480;
    const y = ((hash(i * 3 + 2) * H + time * fall) % (H + 40)) - 20;
    const x = (hash(i * 3) * (W + 260) + time * slant * 0.4) % (W + 260) - 130;
    const len = 16 + hash(i * 3 + 1) * 22;
    g.moveTo(x, y);
    g.lineTo(x - slant * 0.09, y + len);
  }
  g.stroke();
  // splash rings where drops land on the road
  g.strokeStyle = 'rgba(191,219,254,0.35)';
  g.lineWidth = 1.5;
  for (let i = 0; i < 36; i++) {
    const cyc = (time * 2.6 + hash(i * 7)) % 1;
    const x = hash(i * 7 + 1) * W;
    const y = H * 0.62 + hash(i * 7 + 2) * H * 0.36;
    g.beginPath();
    g.ellipse(x, y, 3 + cyc * 13, 1.5 + cyc * 4, 0, 0, 7);
    g.stroke();
  }
}

// Tire spray kicked up behind the player car in the rain.
export function drawSpray(g, cx, cy, speedPct, time) {
  if (speedPct < 0.25) return;
  g.fillStyle = 'rgba(226,240,255,0.28)';
  for (let i = 0; i < 26; i++) {
    const cyc = (time * 3.2 + hash(i * 11)) % 1;
    const side = i % 2 ? 1 : -1;
    const x = cx + side * (90 + cyc * 150) + (hash(i * 11 + 1) - 0.5) * 40;
    const y = cy - cyc * 46;
    g.beginPath();
    g.arc(x, y, 4 + cyc * 17, 0, 7);
    g.fill();
  }
}

// Falling snow for the glacier: slow flakes with a sideways drift,
// bigger and softer than rain, pure function of time like the rain.
export function drawSnow(g, W, H, time, speedPct) {
  g.fillStyle = 'rgba(248,250,252,0.85)';
  for (let i = 0; i < 200; i++) {
    const fall = 90 + hash(i * 5 + 1) * 160;
    const y = ((hash(i * 5 + 2) * H + time * fall) % (H + 30)) - 15;
    const sway = Math.sin(time * 1.6 + i) * 22;
    const x = ((hash(i * 5) * (W + 120) + time * (30 + speedPct * 120) + sway) % (W + 120)) - 60;
    const r = 1.6 + hash(i * 5 + 3) * 3.4;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  // powder kicked up behind the car
  if (speedPct > 0.25) {
    g.fillStyle = 'rgba(240,249,255,0.3)';
    for (let i = 0; i < 22; i++) {
      const cyc = (time * 2.8 + hash(i * 13)) % 1;
      const side = i % 2 ? 1 : -1;
      const x = W / 2 + side * (80 + cyc * 170) + (hash(i * 13 + 1) - 0.5) * 50;
      const y = H - 26 - cyc * 52;
      g.beginPath(); g.arc(x, y, 5 + cyc * 19, 0, 7); g.fill();
    }
  }
}

// Headlight pool on the road ahead + a soft glow around the car,
// for the night and storm tracks.
export function drawHeadlights(g, W, H, cx, cy, time) {
  const flicker = 0.92 + Math.sin(time * 23) * 0.03;
  const cone = g.createLinearGradient(0, cy, 0, H * 0.52);
  cone.addColorStop(0, `rgba(254,240,180,${(0.3 * flicker).toFixed(3)})`);
  cone.addColorStop(1, 'rgba(254,240,180,0)');
  g.fillStyle = cone;
  g.beginPath();
  g.moveTo(cx - 150, cy + 6);
  g.lineTo(cx + 150, cy + 6);
  g.lineTo(cx + 60, H * 0.52);
  g.lineTo(cx - 60, H * 0.52);
  g.closePath(); g.fill();
  const glow = g.createRadialGradient(cx, cy - 30, 20, cx, cy - 30, 300);
  glow.addColorStop(0, `rgba(254,240,180,${(0.16 * flicker).toFixed(3)})`);
  glow.addColorStop(1, 'rgba(254,240,180,0)');
  g.fillStyle = glow;
  g.fillRect(cx - 310, cy - 340, 620, 380);
  // taillight bloom behind the car
  g.fillStyle = 'rgba(255,42,60,0.22)';
  g.beginPath();
  g.ellipse(cx, cy - 58, 150, 26, 0, 0, 7);
  g.fill();
}
