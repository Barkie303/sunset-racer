// sprites.js — every visual asset is painted once onto an offscreen canvas
// at boot: eight GT cars with distinct silhouettes, palms, lamps, rocks,
// cacti, curve arrow boards, billboards and the start/finish gantry.
// The renderer then blits these with perspective scaling.

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

// Rear view of a GT car. Variants change the silhouette: tall wing,
// ducktail spoiler, rounded muscle haunches, or a low wedge.
function paintCar(body, accent, variant) {
  const [c, g] = canvas(220, 120);
  const dark = 'rgba(0,0,0,0.35)';
  // wheels
  g.fillStyle = '#14141c';
  g.fillRect(14, 78, 30, 38); g.fillRect(176, 78, 30, 38);
  g.fillStyle = '#2c2c38';
  g.fillRect(20, 84, 18, 26); g.fillRect(182, 84, 18, 26);
  // main body
  g.fillStyle = body;
  g.beginPath();
  if (variant === 'muscle') {
    g.moveTo(10, 96); g.quadraticCurveTo(6, 58, 40, 50);
    g.quadraticCurveTo(70, 30, 110, 30); g.quadraticCurveTo(150, 30, 180, 50);
    g.quadraticCurveTo(214, 58, 210, 96); g.lineTo(200, 104); g.lineTo(20, 104);
  } else {
    g.moveTo(12, 100); g.lineTo(20, 62); g.quadraticCurveTo(60, 46, 84, 34);
    g.lineTo(136, 34); g.quadraticCurveTo(160, 46, 200, 62); g.lineTo(208, 100);
    g.lineTo(196, 106); g.lineTo(24, 106);
  }
  g.closePath(); g.fill();
  // cabin glass
  g.fillStyle = '#1d2b3d';
  g.beginPath();
  g.moveTo(66, 52); g.quadraticCurveTo(84, 36, 110, 36);
  g.quadraticCurveTo(136, 36, 154, 52); g.lineTo(148, 58); g.lineTo(72, 58);
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,180,90,0.5)';
  g.fillRect(96, 40, 28, 6); // sunset glint on the glass
  // racing stripe
  g.fillStyle = accent;
  g.fillRect(100, 34, 20, 72);
  // rear wing / spoiler
  if (variant === 'wing') {
    g.fillStyle = '#191922';
    g.fillRect(52, 14, 8, 26); g.fillRect(160, 14, 8, 26);
    g.fillStyle = body; g.fillRect(28, 8, 164, 10);
    g.fillStyle = accent; g.fillRect(28, 8, 164, 4);
  } else if (variant === 'ducktail') {
    g.fillStyle = '#191922';
    g.beginPath(); g.moveTo(24, 62); g.lineTo(196, 62); g.lineTo(188, 50); g.lineTo(32, 50);
    g.closePath(); g.fill();
  }
  // taillight strip (glowing) + bumper + exhausts
  g.fillStyle = '#ff2a3c';
  g.shadowColor = '#ff2a3c'; g.shadowBlur = 12;
  g.fillRect(30, 72, 160, 7);
  g.shadowBlur = 0;
  g.fillStyle = dark; g.fillRect(24, 88, 172, 10);
  g.fillStyle = '#9aa3ad';
  g.fillRect(58, 98, 14, 7); g.fillRect(148, 98, 14, 7);
  return c;
}

const CAR_LIVERIES = [
  { body: '#12b5c9', accent: '#f4fbff', variant: 'wing' },      // player: teal
  { body: '#e33b3b', accent: '#ffd23e', variant: 'wing' },      // red
  { body: '#f5b921', accent: '#20222e', variant: 'ducktail' },  // yellow
  { body: '#7b3fd4', accent: '#ff7ad9', variant: 'wedge' },     // purple
  { body: '#f26d21', accent: '#fff3e0', variant: 'muscle' },    // orange
  { body: '#2fbf71', accent: '#0d3b26', variant: 'ducktail' },  // green
  { body: '#ff5fa2', accent: '#ffffff', variant: 'wing' },      // pink
  { body: '#c8ccd4', accent: '#3a6fd8', variant: 'muscle' },    // silver
];
export const CAR_NAMES = ['YOU', 'ROSA', 'KENJI', 'VEX', 'MARCO', 'IVY', 'LUNA', 'OTTO'];

function paintPalm() {
  const [c, g] = canvas(160, 240);
  g.strokeStyle = '#4a2c1a'; g.lineWidth = 11; g.lineCap = 'round';
  g.beginPath(); g.moveTo(78, 240); g.quadraticCurveTo(66, 150, 84, 74); g.stroke();
  g.strokeStyle = '#1e7a46'; g.lineWidth = 7;
  for (let i = 0; i < 7; i++) {
    const a = -0.4 - i * 0.42;
    g.beginPath(); g.moveTo(84, 72);
    g.quadraticCurveTo(84 + Math.cos(a) * 44, 72 + Math.sin(a) * 30 - 14,
      84 + Math.cos(a) * 74, 72 + Math.sin(a) * 44 + 16);
    g.stroke();
  }
  g.fillStyle = '#6b4423';
  g.beginPath(); g.arc(78, 78, 7, 0, 7); g.arc(92, 80, 6, 0, 7); g.fill();
  return c;
}

function paintLamp() {
  const [c, g] = canvas(60, 220);
  g.fillStyle = '#23232e'; g.fillRect(27, 30, 6, 190);
  g.fillRect(27, 24, 26, 6);
  g.fillStyle = '#ffd98a'; g.shadowColor = '#ffbe55'; g.shadowBlur = 18;
  g.beginPath(); g.arc(52, 32, 8, 0, 7); g.fill();
  return c;
}

function paintRock() {
  const [c, g] = canvas(120, 70);
  g.fillStyle = '#8a6a58';
  g.beginPath(); g.moveTo(4, 68); g.lineTo(22, 30); g.lineTo(58, 12);
  g.lineTo(96, 24); g.lineTo(116, 68); g.closePath(); g.fill();
  g.fillStyle = '#a37f68';
  g.beginPath(); g.moveTo(22, 30); g.lineTo(58, 12); g.lineTo(70, 40); g.lineTo(40, 52);
  g.closePath(); g.fill();
  return c;
}

function paintCactus() {
  const [c, g] = canvas(90, 150);
  g.fillStyle = '#2e8b57';
  g.fillRect(38, 10, 16, 140);
  g.fillRect(12, 52, 12, 44); g.fillRect(12, 84, 28, 12);
  g.fillRect(66, 40, 12, 52); g.fillRect(52, 80, 26, 12);
  g.fillStyle = '#ff7ad9'; g.beginPath(); g.arc(46, 12, 6, 0, 7); g.fill();
  return c;
}

function paintArrow(dir) {
  const [c, g] = canvas(110, 110);
  g.fillStyle = '#23232e'; g.fillRect(50, 66, 10, 44);
  g.fillStyle = '#ffd23e'; g.fillRect(5, 8, 100, 58);
  g.strokeStyle = '#20222e'; g.lineWidth = 5; g.strokeRect(5, 8, 100, 58);
  g.fillStyle = '#20222e';
  g.beginPath();
  if (dir > 0) { g.moveTo(24, 24); g.lineTo(64, 24); g.lineTo(64, 14); g.lineTo(92, 37); g.lineTo(64, 60); g.lineTo(64, 50); g.lineTo(24, 50); }
  else { g.moveTo(86, 24); g.lineTo(46, 24); g.lineTo(46, 14); g.lineTo(18, 37); g.lineTo(46, 60); g.lineTo(46, 50); g.lineTo(86, 50); }
  g.closePath(); g.fill();
  return c;
}

function paintBillboard(text, sub, bg, fg) {
  const [c, g] = canvas(260, 150);
  g.fillStyle = '#23232e'; g.fillRect(118, 104, 10, 46); g.fillRect(132, 104, 10, 46);
  g.fillStyle = bg; g.fillRect(4, 6, 252, 100);
  g.strokeStyle = fg; g.lineWidth = 5; g.strokeRect(4, 6, 252, 100);
  g.fillStyle = fg; g.textAlign = 'center';
  g.font = '900 44px system-ui, sans-serif';
  g.fillText(text, 130, 58);
  g.font = '700 22px system-ui, sans-serif';
  g.fillText(sub, 130, 90);
  return c;
}

function paintPine() {
  const [c, g] = canvas(130, 260);
  g.fillStyle = '#3a2a1c';
  g.fillRect(60, 216, 10, 44);
  const tiers = [[8, 216, 122], [22, 168, 108], [38, 122, 92], [54, 78, 76]];
  g.fillStyle = '#14532d';
  for (const [x, y, w] of tiers) {
    g.beginPath();
    g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w / 2, y - 56);
    g.closePath(); g.fill();
  }
  g.fillStyle = 'rgba(226,232,240,0.85)'; // snow dusting on the top
  g.beginPath(); g.moveTo(56, 58); g.lineTo(74, 58); g.lineTo(65, 40);
  g.closePath(); g.fill();
  return c;
}

function paintTower() {
  const [c, g] = canvas(170, 300);
  g.fillStyle = '#0a0f24';
  g.fillRect(20, 30, 130, 270);
  g.fillStyle = '#22d3ee';
  g.fillRect(20, 30, 130, 5);
  g.fillStyle = '#e879f9';
  g.fillRect(20, 290, 130, 5);
  g.fillStyle = '#bae6fd';
  for (let y = 52; y < 280; y += 22)
    for (let x = 32; x < 138; x += 18)
      if ((x * 7 + y * 13) % 5 < 2) g.fillRect(x, y, 9, 12);
  g.fillStyle = '#f0abfc';
  g.shadowColor = '#e879f9'; g.shadowBlur = 14;
  g.fillRect(52, 96, 66, 16);
  g.shadowBlur = 0;
  return c;
}

function paintSnowPine() {
  const [c, g] = canvas(130, 260);
  g.fillStyle = '#3a2a1c';
  g.fillRect(60, 216, 10, 44);
  const tiers = [[8, 216, 122], [22, 168, 108], [38, 122, 92], [54, 78, 76]];
  g.fillStyle = '#1b4a5e';
  for (const [x, y, w] of tiers) {
    g.beginPath();
    g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w / 2, y - 56);
    g.closePath(); g.fill();
  }
  g.fillStyle = '#f4fbff'; // heavy snow load on every tier
  for (const [x, y, w] of tiers) {
    g.beginPath();
    g.moveTo(x + w * 0.3, y - 26); g.lineTo(x + w * 0.7, y - 26); g.lineTo(x + w / 2, y - 56);
    g.closePath(); g.fill();
  }
  return c;
}

function paintMesa() {
  const [c, g] = canvas(220, 170);
  g.fillStyle = '#9a4a2c';
  g.beginPath();
  g.moveTo(6, 168); g.lineTo(38, 40); g.lineTo(182, 40); g.lineTo(214, 168);
  g.closePath(); g.fill();
  g.fillStyle = '#b85c38';
  g.fillRect(38, 40, 144, 14);
  g.fillStyle = 'rgba(70,30,16,0.45)';
  g.fillRect(30, 84, 160, 8); g.fillRect(24, 118, 172, 8);
  g.fillStyle = '#ffd9a0';
  g.fillRect(38, 40, 144, 4);
  return c;
}

// Grandstand with a crowd; two frames alternate so the crowd bounces.
function paintStand(frame) {
  const [c, g] = canvas(300, 190);
  g.fillStyle = '#2c123f';
  g.fillRect(8, 60, 284, 118);
  g.fillStyle = '#ffd23e';
  g.fillRect(0, 48, 300, 14);
  g.fillStyle = '#12081f';
  g.fillRect(20, 170, 10, 20); g.fillRect(270, 170, 10, 20);
  const cols = ['#ff5f4d', '#ffd23e', '#6ec8ff', '#f6f2ea', '#ff7ad9', '#4ade80'];
  for (let row = 0; row < 5; row++)
    for (let i = 0; i < 26; i++) {
      const bounce = ((i + row) % 2 === frame) ? -3 : 0;
      g.fillStyle = cols[(i * 3 + row * 7) % cols.length];
      g.beginPath();
      g.arc(22 + i * 10.6, 84 + row * 19 + bounce, 4.2, 0, 7);
      g.fill();
    }
  g.fillStyle = '#f6f2ea'; g.textAlign = 'center';
  g.font = '900 20px system-ui, sans-serif';
  g.fillText('SUNSET GP', 150, 40);
  return c;
}

function paintGantry() {
  const [c, g] = canvas(640, 200);
  g.fillStyle = '#23232e';
  g.fillRect(8, 40, 18, 160); g.fillRect(614, 40, 18, 160);
  g.fillRect(0, 26, 640, 34);
  // checkered banner
  for (let x = 0; x < 32; x++) for (let y = 0; y < 2; y++) {
    g.fillStyle = (x + y) % 2 ? '#f4f4f4' : '#17171f';
    g.fillRect(x * 20, 26 + y * 17, 20, 17);
  }
  g.fillStyle = '#ffd23e'; g.textAlign = 'center';
  g.font = '900 30px system-ui, sans-serif';
  g.fillText('SUNSET RACER GP', 320, 24);
  return c;
}

export function makeSprites() {
  return {
    cars: CAR_LIVERIES.map((l) => paintCar(l.body, l.accent, l.variant)),
    palm: paintPalm(),
    pine: paintPine(),
    snowpine: paintSnowPine(),
    mesa: paintMesa(),
    stand: paintStand(0),
    stand2: paintStand(1),
    tower: paintTower(),
    lamp: paintLamp(),
    rock: paintRock(),
    cactus: paintCactus(),
    arrowL: paintArrow(-1),
    arrowR: paintArrow(1),
    signGP: paintBillboard('SUNSET GP', '6 TRACKS · 8 CARS', '#12233d', '#ffd23e'),
    signNitro: paintBillboard('NITRO+', 'DRIFT TO CHARGE', '#3d1226', '#ff7ad9'),
    signSunset: paintBillboard('SUNSET 66', 'COAST ROAD', '#40200f', '#ffb35c'),
    signCoral: paintBillboard('CORAL', 'BEACH CLUB', '#0d3b33', '#7dffd4'),
    signNeon: paintBillboard('NEON', 'HARBOR NIGHTS', '#0b1030', '#22d3ee'),
    signHarbor: paintBillboard('HARBOR', 'PIER 9 GP', '#1e1b4b', '#e879f9'),
    signAlpine: paintBillboard('ALPINE', 'PASS · RAIN', '#1f2937', '#e2e8f0'),
    signDune: paintBillboard('MIRAGE', 'DUNES 300', '#451a03', '#fbbf24'),
    signGlacier: paintBillboard('GLACIER', 'ICE GP · -4°C', '#0c2a3d', '#7dd3fc'),
    signAurora: paintBillboard('AURORA', 'NORTHERN LIGHTS', '#0b1e3a', '#4ade80'),
    signCanyon: paintBillboard('EMBER', 'CANYON GP', '#3d1408', '#fb923c'),
    signEmber: paintBillboard('RED ROCK', 'SUNSET FINALE', '#2d0a31', '#ffd23e'),
    gantry: paintGantry(),
  };
}
