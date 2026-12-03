// scenery.js — the sunset backdrop: gradient sky, a low glowing sun, and
// three pre-painted parallax silhouette layers (far mountains, mid hills
// with a city skyline, near dunes). Layers scroll at different rates as
// the road curves, which sells the speed.

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function ridgeLayer(width, base, peaks, color, rng) {
  const [c, g] = canvas(width, 220);
  g.fillStyle = color;
  g.beginPath(); g.moveTo(0, 220);
  let x = 0, y = 220 - base;
  g.lineTo(0, y);
  while (x < width) {
    const w = 60 + rng() * 110;
    const peakY = 220 - base - rng() * peaks;
    const valleyY = 220 - base * (0.5 + rng() * 0.5);
    g.quadraticCurveTo(x + w * 0.5, peakY - 14, x + w, valleyY);
    x += w; y = valleyY;
  }
  g.lineTo(width, 220); g.closePath(); g.fill();
  return c;
}

function cityLayer(width, rng, body, windowColor, neon) {
  const [c, g] = canvas(width, 180);
  let x = 0;
  while (x < width) {
    const w = 26 + rng() * 44, h = 40 + rng() * 110;
    g.fillStyle = body;
    g.fillRect(x, 180 - h, w, h);
    if (neon) { // glowing rooftop strip + sign block
      g.fillStyle = rng() < 0.5 ? '#22d3ee' : '#e879f9';
      g.fillRect(x, 180 - h, w, 3);
      g.fillRect(x + w * 0.3, 180 - h + 14, w * 0.4, 7);
    }
    g.fillStyle = windowColor;
    for (let wy = 180 - h + 8; wy < 170; wy += 12)
      for (let wx = x + 5; wx < x + w - 5; wx += 10)
        if (rng() < 0.4) g.fillRect(wx, wy, 4, 6);
    x += w + 4 + rng() * 18;
  }
  return c;
}

function starLayer(width, rng) {
  const [c, g] = canvas(width, 200);
  g.fillStyle = '#e0f2fe';
  for (let i = 0; i < 220; i++) {
    g.globalAlpha = 0.3 + rng() * 0.7;
    g.fillRect(rng() * width, rng() * 190, rng() < 0.12 ? 3 : 2, 2);
  }
  g.globalAlpha = 1;
  return c;
}

function cloudLayer(width, rng, color) {
  const [c, g] = canvas(width, 160);
  for (let i = 0; i < 14; i++) {
    const x = rng() * width, y = 18 + rng() * 90, w = 90 + rng() * 190;
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(x, y, w / 2, 10 + rng() * 9, 0, 0, 7);
    g.ellipse(x + w * 0.25, y - 7, w / 3, 8 + rng() * 7, 0, 0, 7);
    g.fill();
  }
  return c;
}

// Sky themes: each track races at its own hour — sunset coast, neon
// night city, grey storm pass, bright desert noon.
const THEMES = {
  sunset: {
    stops: [[0, '#2a1454'], [0.42, '#7a2a6e'], [0.72, '#e85d4f'], [1, '#ffb35c']],
    far: '#5b2a63', cityBody: '#3a1c4d', cityWin: '#ffd98a', near: '#2c123f',
    cloud: 'rgba(255,150,110,0.35)', sun: 'sun', horizon: '#f7a54d',
  },
  night: {
    stops: [[0, '#020617'], [0.5, '#0b1030'], [0.8, '#1e1b4b'], [1, '#312e81']],
    far: '#111936', cityBody: '#0a0f24', cityWin: '#bae6fd', near: '#070b1a',
    cloud: 'rgba(80,90,160,0.25)', sun: 'moon', horizon: '#0ea5e9',
  },
  storm: {
    stops: [[0, '#334155'], [0.5, '#64748b'], [0.8, '#94a3b8'], [1, '#cbd5e1']],
    far: '#475569', cityBody: '#3f4c5c', cityWin: '#fde68a', near: '#2e3a33',
    cloud: 'rgba(51,65,85,0.55)', sun: 'none', horizon: '#94a3b8',
  },
  desert: {
    stops: [[0, '#38bdf8'], [0.45, '#7dd3fc'], [0.75, '#fde68a'], [1, '#fbbf24']],
    far: '#b45309', cityBody: '#92400e', cityWin: '#fef3c7', near: '#78350f',
    cloud: 'rgba(255,255,255,0.5)', sun: 'noon', horizon: '#f59e0b',
  },
};

export function makeScenery(rng, themeName = 'sunset') {
  const t = THEMES[themeName] || THEMES.sunset;
  return {
    theme: t, themeName,
    far: ridgeLayer(1600, 60, 130, t.far, rng),
    city: cityLayer(1600, rng, t.cityBody, t.cityWin, themeName === 'night'),
    near: ridgeLayer(1600, 26, 60, t.near, rng),
    clouds: cloudLayer(1600, rng, t.cloud),
    stars: themeName === 'night' ? starLayer(1600, rng) : null,
    skyOffset: 0, hillOffset: 0, nearOffset: 0, cloudOffset: 0,
  };
}

// Curve accumulation scrolls the backdrop; called once per update step.
export function scrollScenery(sc, curve, speedPercent, dt) {
  sc.skyOffset += curve * speedPercent * dt * 6;
  sc.hillOffset += curve * speedPercent * dt * 14;
  sc.nearOffset += curve * speedPercent * dt * 30;
  sc.cloudOffset += dt * 2.2;
}

function drawLayer(g, img, offset, y, W) {
  const w = img.width;
  let x = -(((offset % w) + w) % w);
  for (; x < W; x += w) g.drawImage(img, x, y);
}

export function drawSky(g, sc, W, horizonY, time) {
  const t = sc.theme;
  const grad = g.createLinearGradient(0, 0, 0, horizonY + 40);
  for (const [at, color] of t.stops) grad.addColorStop(at, color);
  g.fillStyle = grad;
  g.fillRect(0, 0, W, horizonY + 40);
  if (sc.stars) drawLayer(g, sc.stars, sc.cloudOffset * 0.3, 8, W);
  const sunX = W * 0.5 + Math.sin(sc.skyOffset * 0.01) * 30;
  if (t.sun === 'sun') {
    const sunY = horizonY - 58;
    const halo = g.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
    halo.addColorStop(0, 'rgba(255,220,150,0.85)');
    halo.addColorStop(0.35, 'rgba(255,170,90,0.35)');
    halo.addColorStop(1, 'rgba(255,150,80,0)');
    g.fillStyle = halo;
    g.fillRect(sunX - 200, sunY - 200, 400, 400);
    g.fillStyle = '#ffe9b0';
    g.beginPath(); g.arc(sunX, sunY, 44, 0, 7); g.fill();
    g.fillStyle = '#ffd98a';
    g.beginPath(); g.arc(sunX, sunY, 52, 0, 7); g.globalAlpha = 0.35; g.fill();
    g.globalAlpha = 1;
  } else if (t.sun === 'moon') {
    const mx = W * 0.78, my = 84;
    const halo = g.createRadialGradient(mx, my, 8, mx, my, 120);
    halo.addColorStop(0, 'rgba(224,242,254,0.5)');
    halo.addColorStop(1, 'rgba(224,242,254,0)');
    g.fillStyle = halo; g.fillRect(mx - 130, my - 130, 260, 260);
    g.fillStyle = '#f1f5f9';
    g.beginPath(); g.arc(mx, my, 30, 0, 7); g.fill();
    g.fillStyle = '#0b1030';
    g.beginPath(); g.arc(mx + 14, my - 8, 26, 0, 7); g.fill();
  } else if (t.sun === 'noon') {
    const sx = W * 0.24, sy = 74;
    const halo = g.createRadialGradient(sx, sy, 10, sx, sy, 150);
    halo.addColorStop(0, 'rgba(254,249,195,0.9)');
    halo.addColorStop(1, 'rgba(254,249,195,0)');
    g.fillStyle = halo; g.fillRect(sx - 160, sy - 160, 320, 320);
    g.fillStyle = '#fef9c3';
    g.beginPath(); g.arc(sx, sy, 34, 0, 7); g.fill();
  }
  drawLayer(g, sc.clouds, sc.cloudOffset, 26, W);
  drawLayer(g, sc.far, sc.skyOffset, horizonY - 168, W);
  drawLayer(g, sc.city, sc.hillOffset, horizonY - 128, W);
  drawLayer(g, sc.near, sc.nearOffset, horizonY - 74, W);
  // horizon glint band (sea, harbor water, wet mist, heat shimmer)
  g.fillStyle = t.horizon;
  g.fillRect(0, horizonY + 2, W, 3);
}
