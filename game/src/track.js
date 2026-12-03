// track.js — builds any of the four GP circuits (see tracks.js) as a
// list of road segments. Each segment carries a curve (lateral bend)
// and a height, so the renderer can project a pseudo-3D road. Roadside
// props are placed here too, and the minimap outline is integrated
// from the same data.

export const SEG_LEN = 200;        // world units per segment
export const RUMBLE = 3;           // segments per rumble-strip band
export const ROAD_W = 2000;        // road half-width in world units
export const LANES = 3;

const easeIn = (a, b, t) => a + (b - a) * t * t;
const easeInOut = (a, b, t) => a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5);

// Small seeded RNG so the circuit and its props are identical every load.
export function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function lastY(segments) {
  return segments.length === 0 ? 0 : segments[segments.length - 1].p2.y;
}

function addSegment(segments, curve, y) {
  const n = segments.length;
  segments.push({
    index: n,
    curve,
    p1: { x: 0, y: lastY(segments), z: n * SEG_LEN },
    p2: { x: 0, y, z: (n + 1) * SEG_LEN },
    sprites: [],
    cars: [],
    fog: 0,
    clip: 0,
    looped: false,
    color: Math.floor(n / RUMBLE) % 2 ? 'dark' : 'light',
  });
}

function addRoad(segments, enter, hold, leave, curve, y) {
  const startY = lastY(segments);
  const endY = startY + y * SEG_LEN;
  const total = enter + hold + leave;
  for (let n = 0; n < enter; n++)
    addSegment(segments, easeIn(0, curve, n / enter), easeInOut(startY, endY, n / total));
  for (let n = 0; n < hold; n++)
    addSegment(segments, curve, easeInOut(startY, endY, (enter + n) / total));
  for (let n = 0; n < leave; n++)
    addSegment(segments, easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
}

const addStraight = (s, n = 25) => addRoad(s, n, n, n, 0, 0);
const addHill = (s, n = 25, h = 30) => addRoad(s, n, n, n, 0, h);
const addCurve = (s, n = 25, c = 2, h = 0) => addRoad(s, n, n, n, c, h);
const addLowRollingHills = (s) => {
  addRoad(s, 10, 10, 10, 0, 5); addRoad(s, 10, 10, 10, 0, -7);
  addRoad(s, 10, 10, 10, 2, 6); addRoad(s, 10, 10, 10, 0, -4);
  addRoad(s, 10, 10, 10, -2, 5); addRoad(s, 10, 10, 10, 0, 0);
};

// The circuit is built from the track definition's curve program:
// [enter, hold, leave, curve, height] tuples in order.
function buildCircuit(program) {
  const s = [];
  for (const [enter, hold, leave, curve, y] of program)
    addRoad(s, enter, hold, leave, curve, y);
  return s;
}

// Roadside dressing follows the track's prop set: palms on the coast,
// neon towers in the city, pines in the mountains, cacti in the desert.
function dressRoadside(segments, rng, props) {
  const n = segments.length;
  const at = (i, kind, offset, scale = 1) =>
    segments[((i % n) + n) % n].sprites.push({ kind, offset, scale });
  for (let i = 0; i < n; i++) {
    const seg = segments[i];
    if (i % 7 === 0) at(i, props.a, -2.2 - rng() * 0.8, 0.9 + rng() * 0.5);
    if (i % 9 === 4) at(i, props.b, 2.2 + rng() * 0.8, 0.9 + rng() * 0.5);
    if (props.lamp && i % 16 === 8) at(i, 'lamp', -1.35, 1);
    if (props.lamp && i % 16 === 0) at(i, 'lamp', 1.35, 1);
    if (props.rock && i % 23 === 11) at(i, 'rock', (rng() < 0.5 ? -1 : 1) * (3 + rng() * 2), 0.7 + rng());
    if (props.cactus && i % 29 === 5) at(i, 'cactus', (rng() < 0.5 ? -1 : 1) * (2.6 + rng()), 0.8 + rng() * 0.4);
    if (Math.abs(seg.curve) >= 4 && i % 6 === 0)
      at(i, seg.curve > 0 ? 'arrowR' : 'arrowL', seg.curve > 0 ? -1.5 : 1.5, 1);
  }
  const signs = props.signs;
  for (let i = 0; i < 10; i++)
    at(40 + i * 71, signs[i % signs.length], i % 2 ? 2.6 : -2.6, 1.15);
  at(2, 'gantry', 0, 1); // start/finish gantry spans the road
  // grandstands pack the start/finish straight on every circuit
  for (const i of [n - 4, n - 2, 0, 3, 6]) {
    at(i, 'stand', -2.9, 1.25);
    at(i + 1, 'stand', 2.9, 1.25);
  }
}

// Minimap outline: integrate heading from segment curves, then spread the
// closure error so the loop joins up on screen.
function buildMinimap(segments) {
  const pts = [];
  let heading = 0, x = 0, z = 0;
  // scale heading so a full lap turns exactly 2π: the outline then has
  // the circuit's true shape and closes on itself
  const totalCurve = segments.reduce((sum, s) => sum + s.curve, 0);
  const turnRate = (Math.PI * 2) / (totalCurve || 1);
  for (const seg of segments) {
    pts.push({ x, z });
    heading += seg.curve * turnRate;
    x += Math.sin(heading) * SEG_LEN;
    z += Math.cos(heading) * SEG_LEN;
  }
  const ex = x, ez = z, n = pts.length;
  for (let i = 0; i < n; i++) { pts[i].x -= ex * (i / n); pts[i].z -= ez * (i / n); }
  let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
  for (const p of pts) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z);
  }
  return { pts, minX, maxX, minZ, maxZ };
}

export function buildTrack(def) {
  const segments = buildCircuit(def.program);
  dressRoadside(segments, makeRng(def.seed), def.props);
  const trackLength = segments.length * SEG_LEN;
  const minimap = buildMinimap(segments);
  // Start line sits a few segments in; the gantry marks it.
  const startIndex = 4;
  segments[startIndex].isStart = true;
  return {
    segments, trackLength, minimap, startIndex,
    def, name: def.name, palette: def.palette, weather: def.weather,
  };
}

export function findSegment(track, z) {
  const n = track.segments.length;
  const idx = Math.floor(z / SEG_LEN) % n;
  return track.segments[(idx + n) % n];
}
