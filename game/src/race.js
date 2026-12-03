// race.js — the race simulation: player physics shaped by the chosen
// car's stats (top speed, launch, grip; rain loosens it all),
// drifting, nitro, seven rival cars with pace/aggression/wet-skill
// traits and mild rubber-banding, collisions, near-miss and
// slipstream bonuses, lap splits and live positions over 3 laps.

import { SEG_LEN, findSegment } from './track.js';
import { CAR_NAMES } from './sprites.js';
import { PLAYER_Z } from './road.js';

export const MAX_SPEED = SEG_LEN * 60; // 12000 world units per second
const ACCEL = MAX_SPEED / 4.2;
const BRAKING = -MAX_SPEED * 1.1;
const DECEL = -MAX_SPEED / 6;
const OFFROAD_LIMIT = MAX_SPEED / 4;
const OFFROAD_DECEL = -MAX_SPEED / 0.9;
export const TOTAL_LAPS = 3;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function makeRace(track, carStats) {
  const race = {
    state: 'countdown',
    countdownT: 3.6,
    car: carStats || { speed: 88, accel: 86, handling: 90 },
    playerSprite: 0,
    weather: track.weather,
    position: 0, playerX: 0, speed: 0, playerDist: 0,
    steerVis: 0, drifting: false, driftSide: 0, driftScore: 0, driftChain: 0,
    offroad: false, nitro: 30, nitroOn: false, shake: 0,
    lap: 1, lapTime: 0, raceTime: 0, bestLap: 0, lastLap: 0, splitDelta: 0, lapTimes: [],
    rank: 8, events: [], messages: [], crashCooldown: 0,
    rivals: [], finishOrder: [], playerFinishTime: 0,
    // split-screen 2P: a second full player state, enabled by enableSplit
    split: false, p2Sprite: -1, p2: null, p1Done: false,
  };
  resetRace(race, track);
  return race;
}

// Grid: the player starts last (P8) behind the line; rivals fill the
// two columns ahead so the race is one long overtake.
export function resetRace(race, track) {
  const startZ = track.startIndex * SEG_LEN;
  race.state = 'countdown';
  race.countdownT = 3.6;
  race.position = startZ - 14 * SEG_LEN - PLAYER_Z;
  if (race.position < 0) race.position += track.trackLength;
  race.gridDist = 14 * SEG_LEN + PLAYER_Z; // distance from grid slot to the line
  race.playerX = 0.45;
  race.speed = 0; race.playerDist = 0;
  race.steerVis = 0; race.drifting = false; race.driftScore = 0; race.driftChain = 0;
  race.offroad = false; race.nitro = 30; race.nitroOn = false; race.shake = 0;
  race.lap = 1; race.lapTime = 0; race.raceTime = 0; race.bestLap = 0;
  race.lastLap = 0; race.splitDelta = 0; race.lapTimes = [];
  race.rank = 8; race.events = []; race.messages = []; race.crashCooldown = 0;
  race.finishOrder = []; race.playerFinishTime = 0;
  race.finishT = 0; race.showResults = false;
  race.p1Done = false;
  race.weather = track.weather;
  if (race.split && race.p2) resetP2(race, track);
  race.rivals = [];
  // The seven other cars fill the grid; each has a trait: pace factor,
  // aggression (how little it yields) and wet skill for rainy tracks.
  const factors = [0.995, 0.985, 0.972, 0.958, 0.945, 0.93, 0.915];
  const traits = [
    { aggro: 0.9, wet: 0.96 }, { aggro: 0.4, wet: 1.0 }, { aggro: 0.7, wet: 0.98 },
    { aggro: 1.0, wet: 0.93 }, { aggro: 0.3, wet: 1.02 }, { aggro: 0.6, wet: 0.99 },
    { aggro: 0.5, wet: 0.97 },
  ];
  const sprites = [0, 1, 2, 3, 4, 5, 6, 7].filter(
    (s) => s !== race.playerSprite && s !== (race.split ? race.p2Sprite : -1));
  const total = sprites.length; // 7 rivals solo, 6 in split-screen
  for (let i = 0; i < total; i++) {
    const row = Math.floor(i / 2), col = i % 2;
    race.rivals.push({
      sprite: sprites[i],
      name: sprites[i] === 0 ? 'AURELIA' : CAR_NAMES[sprites[i]],
      dist: (total - i) * SEG_LEN * 2.2, // ahead of the players on the grid
      offset: col ? 0.45 : -0.45,
      speed: 0, maxFactor: factors[i],
      aggro: traits[i].aggro, wet: traits[i].wet,
      phase: i * 1.7, launchDelay: 0.05 + i * 0.04,
      wasAhead: true, wasAhead2: true, finished: false, finishTime: 0, nitroOn: false,
    });
  }
  placeRivals(race, track);
}

function placeRivals(race, track) {
  for (const seg of race._usedSegs || []) seg.cars = [];
  race._usedSegs = [];
  const place = (dist, sprite, offset, nitroOn) => {
    const z = race.position - race.playerDist + dist + PLAYER_Z;
    const seg = findSegment(track, z);
    const percent = ((z % SEG_LEN) + SEG_LEN) % SEG_LEN / SEG_LEN;
    seg.cars.push({ sprite, offset, percent, nitroOn });
    race._usedSegs.push(seg);
  };
  for (const r of race.rivals) {
    place(r.dist, r.sprite, r.offset, r.nitroOn);
    r.percent = race._usedSegs[race._usedSegs.length - 1].cars.at(-1).percent;
  }
  // split-screen: both human cars join the road pass so each viewport
  // sees the other driver; the renderer hides the viewer's own sprite
  if (race.split && race.p2) {
    place(race.playerDist, race.playerSprite, race.playerX, race.nitroOn);
    place(race.p2.dist, race.p2Sprite, race.p2.x, race.p2.nitroOn);
  }
}

// ---- split-screen player 2 -------------------------------------------
// P2 mirrors the P1 physics on its own state object (position, lateral
// offset, speed, laps, nitro), driven by WASD + F.

function makeP2(carStats) {
  return {
    car: carStats, position: 0, x: -0.45, speed: 0, dist: 0,
    steerVis: 0, drifting: false, driftSide: 0, driftScore: 0, driftChain: 0,
    offroad: false, nitro: 30, nitroOn: false, shake: 0,
    lap: 1, lapTime: 0, bestLap: 0, lastLap: 0, splitDelta: 0,
    rank: 8, crashCooldown: 0, finished: false, finishTime: 0, messages: [],
  };
}

function resetP2(race, track) {
  const p2 = race.p2;
  p2.position = race.position;
  p2.x = -0.45; p2.speed = 0; p2.dist = 0;
  p2.steerVis = 0; p2.drifting = false; p2.driftScore = 0; p2.driftChain = 0;
  p2.offroad = false; p2.nitro = 30; p2.nitroOn = false; p2.shake = 0;
  p2.lap = 1; p2.lapTime = 0; p2.bestLap = 0; p2.lastLap = 0; p2.splitDelta = 0;
  p2.rank = 8; p2.crashCooldown = 0; p2.finished = false; p2.finishTime = 0;
  p2.messages = [];
  void track;
}

export function enableSplit(race, track, p2Sprite, p2Car) {
  race.split = true;
  race.p2Sprite = p2Sprite;
  race.p2 = makeP2(p2Car);
  resetRace(race, track);
}

export function disableSplit(race, track) {
  race.split = false;
  race.p2 = null;
  race.p2Sprite = -1;
  resetRace(race, track);
}

function pushMessageP2(race, text, kind = 'info') {
  race.p2.messages.push({ text, kind, t: 0, ttl: kind === 'big' ? 2.2 : 1.4 });
  if (race.p2.messages.length > 3) race.p2.messages.shift();
}

function pushMessage(race, text, kind = 'info') {
  race.messages.push({ text, kind, t: 0, ttl: kind === 'big' ? 2.2 : 1.4 });
  if (race.messages.length > 3) race.messages.shift();
}

function updatePlayer(race, track, input, dt) {
  const seg = findSegment(track, race.position + PLAYER_Z);
  const speedPct = race.speed / MAX_SPEED;
  // Car stats shape the drive: handling quickens steering and tames
  // the centrifugal push; rain loosens it, glacier ice loosens it more.
  const rain = race.weather === 'rain';
  const snow = race.weather === 'snow';
  const grip = (0.38 - race.car.handling * 0.0016) * (snow ? 1.34 : rain ? 1.18 : 1);
  const dx = dt * (2.0 + race.car.handling * 0.006) * speedPct;
  const startDist = race.playerDist;

  // steering
  let steer = 0;
  if (input.left) steer -= 1;
  if (input.right) steer += 1;
  if (input.steerAxis) steer = clamp(input.steerAxis, -1, 1);
  race.playerX += steer * dx;
  race.steerVis += (steer - race.steerVis) * Math.min(1, dt * 10);
  // centrifugal push from the bend
  race.playerX -= dx * speedPct * seg.curve * grip;

  // drifting: hard steering into a fast bend breaks the rear loose;
  // in rain and snow it breaks loose sooner and pays out faster
  const wantDrift = speedPct > (snow ? 0.4 : rain ? 0.44 : 0.52) && Math.abs(steer) > 0.4 &&
    Math.abs(seg.curve) >= 2 && Math.sign(steer) === Math.sign(seg.curve) && !race.offroad;
  if (wantDrift) {
    if (!race.drifting) race.driftChain = 0;
    race.drifting = true;
    race.driftSide = steer;
    race.playerX += steer * dx * 0.85; // extra slide
    race.driftChain += speedPct * dt * 120;
    race.nitro = clamp(race.nitro + dt * 15, 0, 100);
  } else if (race.drifting) {
    race.drifting = false;
    if (race.driftChain >= 40) {
      const pts = Math.round(race.driftChain);
      race.driftScore += pts;
      pushMessage(race, `DRIFT +${pts}`, 'bonus');
      race.events.push({ type: 'drift', points: pts });
    }
    race.driftChain = 0;
  }

  // off-road
  race.offroad = Math.abs(race.playerX) > 1;
  if (race.offroad && race.speed > OFFROAD_LIMIT)
    race.speed += OFFROAD_DECEL * dt;

  // roadside collisions (gantry is overhead, never solid)
  if (race.crashCooldown > 0) race.crashCooldown -= dt;
  if (race.crashCooldown <= 0) {
    for (const spr of seg.sprites) {
      if (spr.kind === 'gantry' || spr.kind === 'stand') continue;
      const halfW = spr.kind.startsWith('sign') ? 0.34 : 0.22;
      if (Math.abs(race.playerX - spr.offset) < halfW && race.speed > MAX_SPEED * 0.12) {
        race.speed = Math.min(race.speed, MAX_SPEED / 6);
        race.shake = 1; race.crashCooldown = 0.5;
        race.events.push({ type: 'crash' });
        break;
      }
    }
  }

  // throttle / brake / nitro — top speed and launch come from the car
  race.nitroOn = !!(input.nitro && race.nitro > 0 && race.speed > MAX_SPEED * 0.25);
  const carTop = MAX_SPEED * (0.9 + race.car.speed * 0.002);
  const topSpeed = race.nitroOn ? carTop * 1.3 : carTop;
  const accel = ACCEL * (0.78 + race.car.accel * 0.004);
  if (race.nitroOn) race.nitro = clamp(race.nitro - dt * 27, 0, 100);
  if (input.up) race.speed += (race.nitroOn ? accel * 1.7 : accel) * dt;
  else if (input.down) race.speed += BRAKING * dt;
  else race.speed += DECEL * dt;
  if (race.drifting) race.speed -= MAX_SPEED * 0.06 * dt;
  race.speed = clamp(race.speed, 0, topSpeed);
  if (race.speed > topSpeed) race.speed = topSpeed;

  race.playerX = clamp(race.playerX, -2.6, 2.6);
  race.playerDist += race.speed * dt;
  race.position += race.speed * dt;
  if (race.position >= track.trackLength) race.position -= track.trackLength;

  // lap bookkeeping
  const lapDist = race.playerDist - race.gridDist;
  const newLap = lapDist < 0 ? 1 : Math.floor(lapDist / track.trackLength) + 1;
  if (newLap > race.lap && race.state === 'racing') {
    race.lapTimes.push(race.lapTime);
    race.lastLap = race.lapTime;
    race.splitDelta = race.bestLap ? race.lapTime - race.bestLap : 0;
    if (!race.bestLap || race.lapTime < race.bestLap) race.bestLap = race.lapTime;
    race.lapTime = 0;
    race.lap = newLap;
    if (race.lap > TOTAL_LAPS) finishRace(race);
    else if (race.lap === TOTAL_LAPS) pushMessage(race, 'FINAL LAP', 'big');
    else pushMessage(race, `LAP ${race.lap}`, 'big');
    race.events.push({ type: 'lap', lap: race.lap });
  }
  return startDist;
}

// P2 drives the same physics as P1 on its own state: steering, drift,
// nitro, laps. Finishing coasts; the race ends when both humans are home.
function updatePlayer2(race, track, input, dt) {
  const p2 = race.p2;
  if (p2.finished) {
    p2.speed = Math.max(0, p2.speed - MAX_SPEED * 0.14 * dt);
    p2.dist += p2.speed * dt;
    p2.position += p2.speed * dt;
    if (p2.position >= track.trackLength) p2.position -= track.trackLength;
    return;
  }
  p2.lapTime += dt;
  const seg = findSegment(track, p2.position + PLAYER_Z);
  const speedPct = p2.speed / MAX_SPEED;
  const rain = race.weather === 'rain';
  const snow = race.weather === 'snow';
  const grip = (0.38 - p2.car.handling * 0.0016) * (snow ? 1.34 : rain ? 1.18 : 1);
  const dx = dt * (2.0 + p2.car.handling * 0.006) * speedPct;
  let steer = 0;
  if (input.left) steer -= 1;
  if (input.right) steer += 1;
  p2.x += steer * dx;
  p2.steerVis += (steer - p2.steerVis) * Math.min(1, dt * 10);
  p2.x -= dx * speedPct * seg.curve * grip;
  const wantDrift = speedPct > (snow ? 0.4 : rain ? 0.44 : 0.52) && Math.abs(steer) > 0.4 &&
    Math.abs(seg.curve) >= 2 && Math.sign(steer) === Math.sign(seg.curve) && !p2.offroad;
  if (wantDrift) {
    if (!p2.drifting) p2.driftChain = 0;
    p2.drifting = true;
    p2.driftSide = steer;
    p2.x += steer * dx * 0.85;
    p2.driftChain += speedPct * dt * 120;
    p2.nitro = clamp(p2.nitro + dt * 15, 0, 100);
  } else if (p2.drifting) {
    p2.drifting = false;
    if (p2.driftChain >= 40) {
      const pts = Math.round(p2.driftChain);
      p2.driftScore += pts;
      pushMessageP2(race, `DRIFT +${pts}`, 'bonus');
    }
    p2.driftChain = 0;
  }
  p2.offroad = Math.abs(p2.x) > 1;
  if (p2.offroad && p2.speed > OFFROAD_LIMIT) p2.speed += OFFROAD_DECEL * dt;
  if (p2.crashCooldown > 0) p2.crashCooldown -= dt;
  if (p2.crashCooldown <= 0) {
    for (const spr of seg.sprites) {
      if (spr.kind === 'gantry' || spr.kind === 'stand') continue;
      const halfW = spr.kind.startsWith('sign') ? 0.34 : 0.22;
      if (Math.abs(p2.x - spr.offset) < halfW && p2.speed > MAX_SPEED * 0.12) {
        p2.speed = Math.min(p2.speed, MAX_SPEED / 6);
        p2.shake = 1; p2.crashCooldown = 0.5;
        race.events.push({ type: 'crash2' });
        break;
      }
    }
  }
  p2.nitroOn = !!(input.nitro && p2.nitro > 0 && p2.speed > MAX_SPEED * 0.25);
  const carTop = MAX_SPEED * (0.9 + p2.car.speed * 0.002);
  const topSpeed = p2.nitroOn ? carTop * 1.3 : carTop;
  const accel = ACCEL * (0.78 + p2.car.accel * 0.004);
  if (p2.nitroOn) p2.nitro = clamp(p2.nitro - dt * 27, 0, 100);
  if (input.up) p2.speed += (p2.nitroOn ? accel * 1.7 : accel) * dt;
  else if (input.down) p2.speed += BRAKING * dt;
  else p2.speed += DECEL * dt;
  if (p2.drifting) p2.speed -= MAX_SPEED * 0.06 * dt;
  p2.speed = clamp(p2.speed, 0, topSpeed);
  p2.x = clamp(p2.x, -2.6, 2.6);
  p2.dist += p2.speed * dt;
  p2.position += p2.speed * dt;
  if (p2.position >= track.trackLength) p2.position -= track.trackLength;
  const lapDist = p2.dist - race.gridDist;
  const newLap = lapDist < 0 ? 1 : Math.floor(lapDist / track.trackLength) + 1;
  if (newLap > p2.lap) {
    p2.lastLap = p2.lapTime;
    p2.splitDelta = p2.bestLap ? p2.lapTime - p2.bestLap : 0;
    if (!p2.bestLap || p2.lapTime < p2.bestLap) p2.bestLap = p2.lapTime;
    p2.lapTime = 0;
    p2.lap = newLap;
    if (p2.lap > TOTAL_LAPS) finishP2(race);
    else if (p2.lap === TOTAL_LAPS) pushMessageP2(race, 'FINAL LAP', 'big');
    else pushMessageP2(race, `LAP ${p2.lap}`, 'big');
    race.events.push({ type: 'lap2', lap: p2.lap });
  }
}

function finishP2(race) {
  const p2 = race.p2;
  p2.finished = true;
  p2.finishTime = race.raceTime;
  race.finishOrder.push('P2');
  const place = race.finishOrder.indexOf('P2') + 1;
  pushMessageP2(race, `FINISH — ${place}${['ST', 'ND', 'RD'][place - 1] || 'TH'} PLACE`, 'big');
  race.events.push({ type: 'finish2', place });
  if (race.p1Done) race.state = 'finished';
}

function updateRivals(race, track, dt) {
  for (const r of race.rivals) {
    if (r.finished) { r.speed *= 0.995; r.dist += r.speed * dt; continue; }
    if (race.raceTime < r.launchDelay) continue;
    const z = race.position - race.playerDist + r.dist + PLAYER_Z;
    const seg = findSegment(track, z + SEG_LEN * 6);
    // brake for bends ahead, keep the field close with gentle rubber-banding;
    // wet-skill traits spread the field out on rainy tracks
    let target = MAX_SPEED * r.maxFactor * (1 - Math.min(0.34, Math.abs(seg.curve) * 0.042));
    if (race.weather === 'rain') target *= r.wet;
    if (race.weather === 'snow') target *= r.wet * r.wet * 0.98; // ice spreads the field
    const gap = r.dist - race.playerDist;
    if (gap > 4000) target *= 0.95;
    else if (gap < -7000) target *= 1.035;
    r.nitroOn = gap < -2600 && Math.sin(race.raceTime * 0.7 + r.phase) > 0.55;
    if (r.nitroOn) target *= 1.12;
    const accel = r.speed < target ? ACCEL * 0.82 : BRAKING * 0.55;
    r.speed = clamp(r.speed + accel * dt, 0, MAX_SPEED * 1.1);
    r.dist += r.speed * dt;
    // wander the racing line; aggressive rivals yield less when alongside
    // either human driver
    let want = Math.sin(race.raceTime * 0.45 + r.phase) * 0.5 + seg.curve * 0.05;
    const humans = race.split && race.p2
      ? [{ dist: race.playerDist, x: race.playerX }, { dist: race.p2.dist, x: race.p2.x }]
      : [{ dist: race.playerDist, x: race.playerX }];
    for (const h of humans) {
      if (Math.abs(r.dist - h.dist) < 900 && Math.abs(r.offset - h.x) < 0.45)
        want = h.x + (r.offset >= h.x ? 1 : -1) * (0.85 - r.aggro * 0.35);
    }
    r.offset += clamp(want - r.offset, -dt * 0.9, dt * 0.9);
    r.offset = clamp(r.offset, -0.85, 0.85);
    if (r.dist - race.gridDist >= TOTAL_LAPS * track.trackLength) {
      r.finished = true;
      r.finishTime = race.raceTime;
      race.finishOrder.push(r.name);
    }
  }
}

function checkInteractions(race, dt) {
  const speedPct = race.speed / MAX_SPEED;
  for (const r of race.rivals) {
    const gap = r.dist - race.playerDist;
    const lateral = Math.abs(r.offset - race.playerX);
    // contact
    if (Math.abs(gap) < SEG_LEN * 1.1 && lateral < 0.4 && race.crashCooldown <= 0 && race.speed > 0) {
      race.speed = Math.min(race.speed * 0.55, Math.max(r.speed * 0.7, MAX_SPEED * 0.18));
      race.shake = Math.max(race.shake, 0.7);
      race.crashCooldown = 0.45;
      r.offset += (r.offset >= race.playerX ? 0.3 : -0.3);
      race.events.push({ type: 'bump' });
    }
    // near miss: rival flips from ahead to behind at close quarters
    const ahead = gap > 0;
    r.nmCd = Math.max(0, (r.nmCd || 0) - dt);
    if (r.wasAhead && !ahead && r.nmCd <= 0 && lateral >= 0.4 && lateral < 0.85 && speedPct > 0.55) {
      r.nmCd = 2.5;
      race.nitro = clamp(race.nitro + 9, 0, 100);
      race.driftScore += 50;
      pushMessage(race, 'NEAR MISS +50', 'bonus');
      race.events.push({ type: 'nearmiss' });
    }
    r.wasAhead = ahead;
    // slipstream: tuck in behind a rival to charge nitro
    if (gap > SEG_LEN * 0.8 && gap < SEG_LEN * 3.4 && lateral < 0.32 && speedPct > 0.5) {
      race.nitro = clamp(race.nitro + dt * 7, 0, 100);
      race.speed = Math.min(race.speed + ACCEL * 0.25 * dt, MAX_SPEED * 1.05);
    }
  }
}

// P2's version of the same dance: contact, near misses, slipstream.
function checkInteractionsP2(race, dt) {
  const p2 = race.p2;
  const speedPct = p2.speed / MAX_SPEED;
  for (const r of race.rivals) {
    const gap = r.dist - p2.dist;
    const lateral = Math.abs(r.offset - p2.x);
    if (Math.abs(gap) < SEG_LEN * 1.1 && lateral < 0.4 && p2.crashCooldown <= 0 && p2.speed > 0) {
      p2.speed = Math.min(p2.speed * 0.55, Math.max(r.speed * 0.7, MAX_SPEED * 0.18));
      p2.shake = Math.max(p2.shake, 0.7);
      p2.crashCooldown = 0.45;
      r.offset += (r.offset >= p2.x ? 0.3 : -0.3);
      race.events.push({ type: 'bump2' });
    }
    const ahead = gap > 0;
    r.nmCd2 = Math.max(0, (r.nmCd2 || 0) - dt);
    if (r.wasAhead2 && !ahead && r.nmCd2 <= 0 && lateral >= 0.4 && lateral < 0.85 && speedPct > 0.55) {
      r.nmCd2 = 2.5;
      p2.nitro = clamp(p2.nitro + 9, 0, 100);
      p2.driftScore += 50;
      pushMessageP2(race, 'NEAR MISS +50', 'bonus');
      race.events.push({ type: 'nearmiss2' });
    }
    r.wasAhead2 = ahead;
    if (gap > SEG_LEN * 0.8 && gap < SEG_LEN * 3.4 && lateral < 0.32 && speedPct > 0.5) {
      p2.nitro = clamp(p2.nitro + dt * 7, 0, 100);
      p2.speed = Math.min(p2.speed + ACCEL * 0.25 * dt, MAX_SPEED * 1.05);
    }
  }
  // human-vs-human contact: both cars check up, nobody gets a free pass
  const gap12 = race.playerDist - p2.dist;
  if (Math.abs(gap12) < SEG_LEN * 1.1 && Math.abs(race.playerX - p2.x) < 0.4 &&
      race.crashCooldown <= 0 && p2.crashCooldown <= 0) {
    const slower = Math.min(race.speed, p2.speed);
    race.speed = Math.min(race.speed, Math.max(slower * 0.8, MAX_SPEED * 0.2));
    p2.speed = Math.min(p2.speed, Math.max(slower * 0.8, MAX_SPEED * 0.2));
    race.shake = Math.max(race.shake, 0.6);
    p2.shake = Math.max(p2.shake, 0.6);
    race.crashCooldown = 0.45; p2.crashCooldown = 0.45;
    race.events.push({ type: 'bump12' });
  }
}

function computeRanks(race) {
  const ahead1 = race.rivals.filter((r) => r.dist > race.playerDist).length;
  race.rank = 1 + ahead1 + (race.split && race.p2 && race.p2.dist > race.playerDist ? 1 : 0);
  if (race.split && race.p2) {
    const ahead2 = race.rivals.filter((r) => r.dist > race.p2.dist).length;
    race.p2.rank = 1 + ahead2 + (race.playerDist > race.p2.dist ? 1 : 0);
  }
}

function finishRace(race) {
  race.p1Done = true;
  race.playerFinishTime = race.raceTime;
  race.finishOrder.push('YOU');
  const place = race.finishOrder.indexOf('YOU') + 1;
  pushMessage(race, `FINISH — ${place}${['ST', 'ND', 'RD'][place - 1] || 'TH'} PLACE`, 'big');
  race.events.push({ type: 'finish', place });
  // in split-screen the race runs until P2 is home too
  if (!race.split || (race.p2 && race.p2.finished)) race.state = 'finished';
}

// Standings for the results panel: finishers by time, the rest by distance.
export function standings(race) {
  const rows = race.rivals.map((r) => ({
    name: r.name, sprite: r.sprite,
    time: r.finished ? r.finishTime : 0, dist: r.dist, isPlayer: false,
  }));
  rows.push({
    name: 'YOU', sprite: race.playerSprite,
    time: race.playerFinishTime || 0, dist: race.playerDist, isPlayer: true,
  });
  if (race.split && race.p2) {
    rows.push({
      name: 'P2', sprite: race.p2Sprite,
      time: race.p2.finishTime || 0, dist: race.p2.dist, isPlayer: false, isP2: true,
    });
  }
  rows.sort((a, b) => {
    if (a.time && b.time) return a.time - b.time;
    if (a.time) return -1;
    if (b.time) return 1;
    return b.dist - a.dist;
  });
  return rows;
}

export function updateRace(race, track, input, dt) {
  for (const m of race.messages) m.t += dt;
  race.messages = race.messages.filter((m) => m.t < m.ttl);
  if (race.p2) {
    for (const m of race.p2.messages) m.t += dt;
    race.p2.messages = race.p2.messages.filter((m) => m.t < m.ttl);
    race.p2.shake = Math.max(0, race.p2.shake - dt * 2.4);
  }
  race.shake = Math.max(0, race.shake - dt * 2.4);
  if (race.state === 'countdown') {
    const before = Math.ceil(race.countdownT);
    race.countdownT -= dt;
    const after = Math.ceil(race.countdownT);
    if (after < before && after > 0) race.events.push({ type: 'beep', n: after });
    if (race.countdownT <= 0) {
      race.state = 'racing';
      pushMessage(race, 'GO!', 'big');
      race.events.push({ type: 'go' });
    }
    placeRivals(race, track);
    return;
  }
  if (race.state === 'racing') {
    race.raceTime += dt;
    if (race.p1Done) {
      // P1 is home; coast while P2 finishes the job
      race.speed = Math.max(0, race.speed - MAX_SPEED * 0.14 * dt);
      race.playerDist += race.speed * dt;
      race.position += race.speed * dt;
      if (race.position >= track.trackLength) race.position -= track.trackLength;
    } else {
      race.lapTime += dt;
      updatePlayer(race, track, input, dt);
    }
    updateRivals(race, track, dt);
    if (race.split && race.p2) updatePlayer2(race, track, input.p2 || input, dt);
    checkInteractions(race, dt);
    if (race.split && race.p2) checkInteractionsP2(race, dt);
    computeRanks(race);
  } else if (race.state === 'finished') {
    // coast to a stop while rivals keep circulating behind the results
    race.finishT = (race.finishT || 0) + dt;
    race.showResults = race.finishT > 2.2;
    computeRanks(race);
    race.speed = Math.max(0, race.speed - MAX_SPEED * 0.14 * dt);
    race.playerDist += race.speed * dt;
    race.position += race.speed * dt;
    if (race.position >= track.trackLength) race.position -= track.trackLength;
    if (race.split && race.p2) updatePlayer2(race, track, input.p2 || input, dt);
    updateRivals(race, track, dt);
  }
  placeRivals(race, track);
}
