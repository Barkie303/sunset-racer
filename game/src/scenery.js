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

function cityLayer(width, rng) {
  const [c, g] = canvas(width, 180);
  g.fillStyle = '#3a1c4d';
  let x = 0;
  while (x < width) {
    const w = 26 + rng() * 44, h = 40 + rng() * 110;
    g.fillRect(x, 180 - h, w, h);
    g.fillStyle = '#ffd98a';
    for (let wy = 180 - h + 8; wy < 170; wy += 12)
      for (let wx = x + 5; wx < x + w - 5; wx += 10)
        if (rng() < 0.4) g.fillRect(wx, wy, 4, 6);
    g.fillStyle = '#3a1c4d';
    x += w + 4 + rng() * 18;
  }
  return c;
}

function cloudLayer(width, rng) {
  const [c, g] = canvas(width, 160);
  for (let i = 0; i < 14; i++) {
    const x = rng() * width, y = 18 + rng() * 90, w = 90 + rng() * 190;
    g.fillStyle = 'rgba(255,150,110,0.35)';
    g.beginPath();
    g.ellipse(x, y, w / 2, 10 + rng() * 9, 0, 0, 7);
    g.ellipse(x + w * 0.25, y - 7, w / 3, 8 + rng() * 7, 0, 0, 7);
    g.fill();
  }
  return c;
}

export function makeScenery(rng) {
  return {
    far: ridgeLayer(1600, 60, 130, '#5b2a63', rng),
    city: cityLayer(1600, rng),
    near: ridgeLayer(1600, 26, 60, '#2c123f', rng),
    clouds: cloudLayer(1600, rng),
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
  const grad = g.createLinearGradient(0, 0, 0, horizonY + 40);
  grad.addColorStop(0, '#2a1454');
  grad.addColorStop(0.42, '#7a2a6e');
  grad.addColorStop(0.72, '#e85d4f');
  grad.addColorStop(1, '#ffb35c');
  g.fillStyle = grad;
  g.fillRect(0, 0, W, horizonY + 40);
  // sun with halo, sinking toward the horizon
  const sunX = W * 0.5 + Math.sin(sc.skyOffset * 0.01) * 30;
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
  drawLayer(g, sc.clouds, sc.cloudOffset, 26, W);
  drawLayer(g, sc.far, sc.skyOffset, horizonY - 168, W);
  drawLayer(g, sc.city, sc.hillOffset, horizonY - 128, W);
  drawLayer(g, sc.near, sc.nearOffset, horizonY - 74, W);
  // sea glint band under the horizon line
  g.fillStyle = '#f7a54d';
  g.fillRect(0, horizonY + 2, W, 3);
}
