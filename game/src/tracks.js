// tracks.js — the six circuits of Sunset Racer GP, as data. Each track
// names its sky theme, weather, road palette, roadside props and a curve
// program (enter/hold/leave/curve/height tuples) that track.js turns
// into segments. The cup visits them in order: coast, neon city, rainy
// mountain pass, desert, arctic glacier, ember canyon.

export const TRACKS = [
  {
    id: 'coral', name: 'CORAL COAST', sub: 'Sunset seaside GP',
    sky: 'sunset', weather: 'clear', seed: 20261202,
    palette: {
      light: { road: '#7d7086', ground: '#d98a4b', rumble: '#f6f2ea', lane: '#ffe9b0' },
      dark: { road: '#75667f', ground: '#cf7f42', rumble: '#d93b3b', lane: '#75667f' },
      fog: '242,140,90', horizon: '#f7a54d',
    },
    props: { a: 'palm', b: 'palm', lamp: true, rock: true, cactus: true,
      signs: ['signGP', 'signNitro', 'signSunset', 'signCoral'] },
    program: [
      [30, 30, 30, 0, 0], [30, 30, 30, 2, 10], [10, 10, 10, 0, 5],
      [10, 10, 10, 0, -7], [10, 10, 10, 2, 6], [10, 10, 10, 0, -4],
      [10, 10, 10, -2, 5], [10, 10, 10, 0, 0], [25, 25, 25, -3, -12],
      [20, 20, 20, 4, 0], [20, 20, 20, -4, 0], [20, 20, 20, 0, 0],
      [18, 18, 18, 6, 4], [25, 30, 25, 6, -6], [25, 25, 25, -2, -14],
      [20, 20, 20, 0, -7], [30, 30, 30, 3, 20], [15, 15, 15, -5, 8],
      [15, 15, 15, 5, -8], [25, 25, 25, 0, 0],
    ],
  },
  {
    id: 'neon', name: 'NEON HARBOR', sub: 'Night city sprint',
    sky: 'night', weather: 'clear', seed: 777001,
    palette: {
      light: { road: '#3d4257', ground: '#141a2e', rumble: '#22d3ee', lane: '#a5f3fc' },
      dark: { road: '#353b4f', ground: '#101626', rumble: '#e879f9', lane: '#353b4f' },
      fog: '30,40,90', horizon: '#0ea5e9',
    },
    props: { a: 'tower', b: 'tower', lamp: true, rock: false, cactus: false,
      signs: ['signNeon', 'signHarbor', 'signNitro', 'signGP'] },
    program: [
      [24, 24, 24, 0, 0], [18, 18, 18, 3, 4], [14, 14, 14, -4, 0],
      [14, 14, 14, 4, 0], [22, 22, 22, 0, 8], [16, 16, 16, -5, -4],
      [20, 20, 20, 2, 0], [12, 12, 12, 5, 6], [12, 12, 12, -5, -6],
      [26, 26, 26, 0, 0], [18, 18, 18, 4, -8], [16, 16, 16, -3, 4],
      [20, 20, 20, 6, 0], [14, 14, 14, -2, -6], [24, 24, 24, 0, 6],
      [16, 16, 16, -4, 0], [16, 16, 16, 4, 0], [22, 22, 22, 0, 0],
    ],
  },
  {
    id: 'alpine', name: 'ALPINE PASS', sub: 'Rainy switchbacks',
    sky: 'storm', weather: 'rain', seed: 424242,
    palette: {
      light: { road: '#565d66', ground: '#3d4a42', rumble: '#e8ecef', lane: '#fde68a' },
      dark: { road: '#4c535c', ground: '#35423a', rumble: '#b91c1c', lane: '#4c535c' },
      fog: '150,165,180', horizon: '#94a3b8',
    },
    props: { a: 'pine', b: 'pine', lamp: false, rock: true, cactus: false,
      signs: ['signAlpine', 'signNitro', 'signGP', 'signAlpine'] },
    program: [
      [20, 20, 20, 0, 10], [16, 16, 16, 5, 14], [14, 14, 14, -5, 10],
      [16, 16, 16, 5, 12], [14, 14, 14, -6, 8], [18, 18, 18, 3, -6],
      [16, 16, 16, -5, -12], [14, 14, 14, 6, -10], [20, 20, 20, 0, -16],
      [16, 16, 16, -4, -8], [16, 16, 16, 5, 6], [14, 14, 14, -5, 10],
      [18, 18, 18, 2, 4], [16, 16, 16, -3, -14], [22, 22, 22, 0, -6],
    ],
  },
  {
    id: 'mirage', name: 'MIRAGE DUNES', sub: 'Desert speed bowl',
    sky: 'desert', weather: 'clear', seed: 909090,
    palette: {
      light: { road: '#8a7a72', ground: '#e8b36a', rumble: '#f6f2ea', lane: '#fff7d6' },
      dark: { road: '#7e6f68', ground: '#dda254', rumble: '#c2410c', lane: '#7e6f68' },
      fog: '250,200,120', horizon: '#fbbf24',
    },
    props: { a: 'cactus', b: 'rock', lamp: false, rock: true, cactus: true,
      signs: ['signDune', 'signSunset', 'signNitro', 'signDune'] },
    program: [
      [34, 34, 34, 0, 0], [26, 26, 26, 2, 6], [20, 20, 20, -2, -4],
      [30, 30, 30, 0, 0], [22, 22, 22, 3, 8], [18, 18, 18, -3, -8],
      [28, 28, 28, 0, 0], [20, 20, 20, 4, 4], [20, 20, 20, -4, -4],
      [32, 32, 32, 0, 0], [24, 24, 24, 2, -6], [18, 18, 18, -5, 6],
      [26, 26, 26, 0, 0], [20, 20, 20, 3, 0], [24, 24, 24, 0, 0],
    ],
  },
  {
    id: 'glacier', name: 'GLACIER RUN', sub: 'Aurora ice circuit',
    sky: 'arctic', weather: 'snow', seed: 313131,
    palette: {
      light: { road: '#77808f', ground: '#e9f2f9', rumble: '#38bdf8', lane: '#f0f9ff' },
      dark: { road: '#6b7484', ground: '#dbe9f4', rumble: '#f8fafc', lane: '#6b7484' },
      fog: '205,228,245', horizon: '#7dd3fc',
    },
    props: { a: 'snowpine', b: 'snowpine', lamp: true, rock: true, cactus: false,
      signs: ['signGlacier', 'signAurora', 'signNitro', 'signGP'] },
    program: [
      [26, 26, 26, 0, 6], [20, 20, 20, 3, 12], [16, 16, 16, -4, 8],
      [18, 18, 18, 5, 10], [14, 14, 14, -5, 4], [22, 22, 22, 0, -8],
      [18, 18, 18, -3, -12], [16, 16, 16, 4, -6], [20, 20, 20, 6, 2],
      [14, 14, 14, -6, 8], [24, 24, 24, 0, 10], [18, 18, 18, 2, -14],
      [16, 16, 16, -4, -4], [22, 22, 22, 0, 0],
    ],
  },
  {
    id: 'canyon', name: 'EMBER CANYON', sub: 'Red-rock sunset finale',
    sky: 'canyon', weather: 'clear', seed: 606060,
    palette: {
      light: { road: '#75605a', ground: '#c1653a', rumble: '#f6f2ea', lane: '#ffe9b0' },
      dark: { road: '#69554f', ground: '#b45731', rumble: '#7c2d12', lane: '#69554f' },
      fog: '245,150,90', horizon: '#fb923c',
    },
    props: { a: 'mesa', b: 'cactus', lamp: false, rock: true, cactus: true,
      signs: ['signCanyon', 'signEmber', 'signSunset', 'signGP'] },
    program: [
      [30, 30, 30, 0, 0], [22, 22, 22, 2, 8], [16, 16, 16, -3, 4],
      [24, 24, 24, 0, -6], [18, 18, 18, 4, 6], [14, 14, 14, -5, -2],
      [20, 20, 20, 6, 10], [16, 16, 16, -4, -10], [26, 26, 26, 0, 0],
      [18, 18, 18, 3, 12], [14, 14, 14, -6, -6], [22, 22, 22, 0, -8],
      [20, 20, 20, 5, 4], [24, 24, 24, 0, 0],
    ],
  },
];
