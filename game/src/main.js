// main.js — boots Sunset Racer GP: builds the 6 tracks, sprites and
// scenery, runs the fixed-step game loop (title demo, garage select,
// single races, the 6-race cup, split-screen 2P and the career map),
// drains race events into particles and sound, plays a slow-motion
// replay at the finish, and stages deterministic screenshot scenes
// when the page is opened with ?shot=split|career|snow|finish|garage|podium.

import { buildTrack, makeRng, findSegment, SEG_LEN } from './track.js';
import { TRACKS } from './tracks.js';
import { makeSprites } from './sprites.js';
import { makeScenery, scrollScenery, drawSky } from './scenery.js';
import { renderRoad, drawPlayerCar, PLAYER_Z } from './road.js';
import { makeRace, resetRace, updateRace, standings, MAX_SPEED, enableSplit, disableSplit } from './race.js';
import { makeParticles, updateParticles, drawParticles, drawSpeedLines } from './particles.js';
import { emitDriftSmoke, emitDust, emitSparks, emitNitroFlames, burstConfetti, launchFireworks } from './particles.js';
import { drawHud, drawTitle, drawResults, drawPaused, drawHudCompact, drawReplayBanner } from './hud.js';
import { CARS, MODES, makeCup, cupAward, cupStandings, drawGarage, drawCupStandings, drawPodium } from './garage.js';
import { makeCareer, careerAward, trackUnlocked, carUnlocked, drawCareerMap } from './garage.js';
import { drawRain, drawSpray, drawHeadlights, drawSnow } from './weather.js';
import { makeInput, consumePresses } from './input.js';
import { makeAudio } from './audio.js';

const W = 1280, H = 720, STEP = 1 / 60;
const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');

const rng = makeRng(20261202);
const tracks = TRACKS.map((def) => buildTrack(def));
const sceneries = TRACKS.map((def) => makeScenery(makeRng(def.seed + 5), def.sky));
const sprites = makeSprites();
const particles = makeParticles();
const input = makeInput(canvas);
const audio = makeAudio();

// Garage selection, cup championship and career state.
const sel = { car: 0, track: 0, mode: 'single' };
const cup = makeCup();
const career = makeCareer();
let careerRace = false;
let careerTrack = 0;
let returnToCareer = false;
let track = tracks[0];
let scenery = sceneries[0];
const race = makeRace(track, CARS[0]);

let screen = 'title'; // title | garage | career | race | paused | cup | podium
let time = 0;
let demoT = 0;
let podiumRows = null;
let cupAwarded = false;
let replayT = 0; // slow-motion finish replay timer (real seconds)
let replayPlace = 0;
let fwT = 0; // podium fireworks cadence

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Autopilot used for the title-screen demo and to stage screenshots:
// aims for the inside of the next bend, brakes for the hairpin, dodges
// rivals and spends nitro on straights.
function autopilotInput() {
  const seg = findSegment(track, race.position + PLAYER_Z + SEG_LEN * 9);
  let targetX = clamp(seg.curve * 0.11, -0.55, 0.55);
  for (const r of race.rivals) {
    const gap = r.dist - race.playerDist;
    if (gap > 0 && gap < SEG_LEN * 6 && Math.abs(r.offset - race.playerX) < 0.55)
      targetX = clamp(r.offset + (race.playerX >= r.offset ? 0.62 : -0.62), -0.8, 0.8);
  }
  const steer = clamp((targetX - race.playerX) * 1.9, -1, 1);
  const speedPct = race.speed / MAX_SPEED;
  const sharp = Math.abs(seg.curve) >= 5;
  return {
    up: !(sharp && speedPct > 0.6),
    down: sharp && speedPct > 0.7,
    left: steer < -0.12, right: steer > 0.12, steerAxis: steer,
    nitro: race.nitro > 65 && Math.abs(seg.curve) < 1.6,
  };
}

// The same autopilot brain for P2, used to stage split-screen shots.
function autopilotP2() {
  const p2 = race.p2;
  const seg = findSegment(track, p2.position + PLAYER_Z + SEG_LEN * 9);
  let targetX = clamp(seg.curve * 0.11, -0.55, 0.55);
  for (const r of race.rivals) {
    const gap = r.dist - p2.dist;
    if (gap > 0 && gap < SEG_LEN * 6 && Math.abs(r.offset - p2.x) < 0.55)
      targetX = clamp(r.offset + (p2.x >= r.offset ? 0.62 : -0.62), -0.8, 0.8);
  }
  const steer = clamp((targetX - p2.x) * 1.9, -1, 1);
  const speedPct = p2.speed / MAX_SPEED;
  const sharp = Math.abs(seg.curve) >= 5;
  return {
    up: !(sharp && speedPct > 0.6),
    down: sharp && speedPct > 0.7,
    left: steer < -0.12, right: steer > 0.12,
    nitro: p2.nitro > 65 && Math.abs(seg.curve) < 1.6,
  };
}

function drainEvents() {
  const carX = W / 2 + race.steerVis * 26, carY = race.split ? H / 2 - 30 : H - 30;
  for (const ev of race.events) {
    if (ev.type === 'beep') audio.beep(ev.n);
    else if (ev.type === 'go') audio.go();
    else if (ev.type === 'lap' || ev.type === 'lap2') audio.lap();
    else if (ev.type === 'bump' || ev.type === 'crash' || ev.type === 'bump2' || ev.type === 'crash2' || ev.type === 'bump12') {
      audio.bump(); emitSparks(particles, carX, carY - 40, rng);
    }
    else if (ev.type === 'nearmiss' || ev.type === 'nearmiss2') audio.whoosh();
    else if (ev.type === 'finish' || ev.type === 'finish2') {
      audio.finish();
      burstConfetti(particles, W, rng);
      launchFireworks(particles, W, rng, 4);
      replayT = 3.0; // slow-motion photo-finish replay
      replayPlace = ev.place || 0;
    }
  }
  race.events = [];
}

function emitCarParticles(carX, carY, drifting, offroad, nitroOn, speed) {
  if (drifting) { emitDriftSmoke(particles, carX, carY, -1, rng); emitDriftSmoke(particles, carX, carY, 1, rng); }
  if (offroad && speed > MAX_SPEED * 0.15) emitDust(particles, carX, carY, rng);
  if (nitroOn) emitNitroFlames(particles, carX, carY, rng);
}

function emitDriveParticles() {
  const p1Y = race.split ? H / 2 - 24 : H - 24;
  emitCarParticles(W / 2 + race.steerVis * 26, p1Y, race.drifting, race.offroad, race.nitroOn, race.speed);
  // burnout smoke off the line
  if (race.state === 'racing' && race.raceTime < 1.1 && race.speed < MAX_SPEED * 0.22) {
    emitDriftSmoke(particles, W / 2, p1Y, -1, rng);
    emitDriftSmoke(particles, W / 2, p1Y, 1, rng);
  }
  if (race.split && race.p2) {
    const p2 = race.p2;
    emitCarParticles(W / 2 + p2.steerVis * 26, H - 24, p2.drifting, p2.offroad, p2.nitroOn, p2.speed);
  }
}

function stepGame(dt, driveInput) {
  time += dt;
  updateRace(race, track, driveInput, dt);
  drainEvents();
  emitDriveParticles();
  updateParticles(particles, dt, rng);
  const seg = findSegment(track, race.position + PLAYER_Z);
  scrollScenery(scenery, seg.curve, race.speed / MAX_SPEED, dt);
  audio.engine(race.speed / MAX_SPEED, race.state === 'racing');
}

function render() {
  if (screen === 'garage') { drawGarage(g, W, H, sel, tracks, sprites, time); return; }
  if (screen === 'career') { drawCareerMap(g, W, H, career, tracks, sprites, time); return; }
  if (screen === 'podium') {
    drawPodium(g, W, H, podiumRows, sprites, time, cup.active);
    drawParticles(g, particles);
    return;
  }
  if (race.split && race.p2 && screen !== 'title') { renderSplit(); return; }
  g.save();
  if (race.shake > 0.02) {
    g.translate((rng() - 0.5) * race.shake * 14, (rng() - 0.5) * race.shake * 10);
  }
  g.fillStyle = track.palette.dark.ground;
  g.fillRect(-20, -20, W + 40, H + 40);
  drawSky(g, scenery, W, H / 2, time);
  renderRoad(g, W, H, track, race.position, race.playerX, sprites, time);
  const dark = track.def.sky === 'night' || track.weather === 'rain';
  if (dark) drawHeadlights(g, W, H, W / 2 + race.steerVis * 26, H - 26, time);
  drawParticles(g, particles);
  const kmh = race.speed / MAX_SPEED * 262;
  drawPlayerCar(g, W, H, sprites.cars[sel.car], {
    steer: race.steerVis,
    speedPct: race.speed / MAX_SPEED,
    drift: race.drifting ? race.driftSide : 0,
    offroad: race.offroad,
    braking: input.down && race.state === 'racing',
    nitro: race.nitroOn,
    time,
  });
  if (track.weather === 'rain') {
    drawSpray(g, W / 2 + race.steerVis * 26, H - 22, race.speed / MAX_SPEED, time);
    drawRain(g, W, H, time, race.speed / MAX_SPEED);
  }
  if (track.weather === 'snow') drawSnow(g, W, H, time, race.speed / MAX_SPEED);
  const lineStrength = race.nitroOn ? 0.85 : Math.max(0, (race.speed / MAX_SPEED - 0.86)) * 4;
  if (lineStrength > 0.03) drawSpeedLines(g, W, H, lineStrength, time);
  g.restore();
  if (screen === 'title') drawTitle(g, W, H, time, sprites);
  else if (screen === 'cup') {
    drawHud(g, W, H, track, race, kmh);
    drawCupStandings(g, W, H, cupStandings(cup, sel.car), cup, tracks);
  } else {
    drawHud(g, W, H, track, race, kmh);
    if (race.state === 'finished' && race.showResults && screen === 'race')
      drawResults(g, W, H, standings(race));
    if (screen === 'paused') drawPaused(g, W, H);
  }
  if (replayT > 0 && screen === 'race') drawReplayBanner(g, W, H, replayPlace);
}

// Split-screen: two stacked 1280x360 viewports, each a full road pass
// from its own driver's camera, compact HUDs, one shared minimap.
function renderViewport(yOff, view) {
  const VH = H / 2;
  g.save();
  g.beginPath(); g.rect(0, yOff, W, VH); g.clip();
  g.translate(0, yOff);
  if (view.shake > 0.02) g.translate((rng() - 0.5) * view.shake * 14, (rng() - 0.5) * view.shake * 8);
  g.fillStyle = track.palette.dark.ground;
  g.fillRect(-20, -20, W + 40, VH + 40);
  drawSky(g, scenery, W, VH / 2, time);
  renderRoad(g, W, VH, track, view.position, view.x, sprites, time, view.sprite);
  const dark = track.def.sky === 'night' || track.weather === 'rain';
  if (dark) drawHeadlights(g, W, VH, W / 2 + view.steerVis * 26, VH - 26, time);
  drawPlayerCar(g, W, VH, sprites.cars[view.sprite], {
    steer: view.steerVis, speedPct: view.speedPct,
    drift: view.drifting ? view.driftSide : 0, offroad: view.offroad,
    braking: view.braking, nitro: view.nitroOn, time,
  });
  if (track.weather === 'rain') {
    drawSpray(g, W / 2 + view.steerVis * 26, VH - 22, view.speedPct, time);
    drawRain(g, W, VH, time, view.speedPct);
  }
  if (track.weather === 'snow') drawSnow(g, W, VH, time, view.speedPct);
  const ls = view.nitroOn ? 0.85 : Math.max(0, (view.speedPct - 0.86)) * 4;
  if (ls > 0.03) drawSpeedLines(g, W, VH, ls, time);
  drawHudCompact(g, W, VH, view.pl, view.label, view.color, view.kmh,
    race.state === 'countdown' ? race.countdownT : 0);
  g.restore();
}

function renderSplit() {
  const p2 = race.p2;
  renderViewport(0, {
    position: race.position, x: race.playerX, sprite: sel.car,
    steerVis: race.steerVis, speedPct: race.speed / MAX_SPEED,
    drifting: race.drifting, driftSide: race.driftSide, offroad: race.offroad,
    nitroOn: race.nitroOn, shake: race.shake, braking: input.down && race.state === 'racing',
    kmh: race.speed / MAX_SPEED * 262, label: 'P1', color: '#9fe8ff',
    pl: { rank: race.rank, lap: race.lap, nitro: race.nitro, nitroOn: race.nitroOn, messages: race.messages },
  });
  renderViewport(H / 2, {
    position: p2.position, x: p2.x, sprite: race.p2Sprite,
    steerVis: p2.steerVis, speedPct: p2.speed / MAX_SPEED,
    drifting: p2.drifting, driftSide: p2.driftSide, offroad: p2.offroad,
    nitroOn: p2.nitroOn, shake: p2.shake, braking: input.p2.down && race.state === 'racing',
    kmh: p2.speed / MAX_SPEED * 262, label: 'P2', color: '#ffb3e6',
    pl: { rank: p2.rank, lap: p2.lap, nitro: p2.nitro, nitroOn: p2.nitroOn, messages: p2.messages },
  });
  drawParticles(g, particles);
  // divider with the shared minimap riding on it
  g.fillStyle = '#ffd23e';
  g.fillRect(0, H / 2 - 2, W, 4);
  g.fillStyle = 'rgba(16,8,30,0.9)';
  g.beginPath(); g.roundRect(W / 2 - 190, H / 2 - 17, 380, 34, 10); g.fill();
  g.textAlign = 'center'; g.fillStyle = '#ffd23e';
  g.font = '900 17px system-ui, sans-serif';
  g.fillText(`P1 P${race.rank}  ·  ${track.name}  ·  P2 P${p2.rank}`, W / 2, H / 2 + 6);
  if (race.state === 'finished' && race.showResults && screen === 'race')
    drawResults(g, W, H, standings(race));
  if (screen === 'paused') drawPaused(g, W, H);
  if (replayT > 0 && screen === 'race') drawReplayBanner(g, W, H, replayPlace);
}

function loadTrack(i) {
  track = tracks[i];
  scenery = sceneries[i];
  race.car = CARS[sel.car];
  race.playerSprite = sel.car;
  if (sel.mode === 'split') {
    const p2Sprite = (sel.car + 3) % 8;
    enableSplit(race, track, p2Sprite, CARS[p2Sprite]);
  } else if (race.split) {
    disableSplit(race, track);
  } else {
    resetRace(race, track);
  }
  particles.list = []; particles.confetti = [];
  cupAwarded = false;
  replayT = 0;
}

function startRace() {
  careerRace = false;
  if (sel.mode === 'cup') {
    cup.active = true; cup.round = 0;
    cup.points.fill(0); cup.wins.fill(0);
    loadTrack(0);
  } else {
    cup.active = false;
    loadTrack(sel.track);
  }
  screen = 'race';
  audio.unlock();
}

function startCareerRace() {
  careerRace = true;
  careerTrack = career.node;
  cup.active = false;
  if (!carUnlocked(career, sel.car)) {
    sel.car = CARS.findIndex((c, i) => carUnlocked(career, i));
  }
  loadTrack(careerTrack);
  screen = 'race';
  audio.unlock();
}

// After a finish: single/split races go to the podium; a career race
// banks its stars first; a cup race awards points, shows standings,
// then the next round or the final podium.
function advanceAfterFinish() {
  if (careerRace) {
    const rows = standings(race);
    const place = rows.findIndex((r) => r.isPlayer) + 1;
    careerAward(career, careerTrack, place);
    careerRace = false;
    returnToCareer = true;
    podiumRows = rows;
    screen = 'podium';
    burstConfetti(particles, W, rng);
    launchFireworks(particles, W, rng, 4);
    return;
  }
  if (!cup.active) {
    podiumRows = standings(race);
    screen = 'podium';
    burstConfetti(particles, W, rng);
    launchFireworks(particles, W, rng, 4);
    return;
  }
  if (!cupAwarded) { cupAward(cup, standings(race)); cupAwarded = true; cup.round++; }
  if (cup.round >= 6) {
    podiumRows = cupStandings(cup, sel.car);
    screen = 'podium';
    burstConfetti(particles, W, rng);
    launchFireworks(particles, W, rng, 5);
  } else {
    screen = 'cup';
  }
}

let last = performance.now(), acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  acc += Math.min(0.1, (now - last) / 1000);
  last = now;
  const pressed = consumePresses(input);
  input.splitMode = sel.mode === 'split';
  if (screen === 'title' && pressed.start) screen = 'garage';
  else if (screen === 'garage') {
    if (pressed.menuLeft) sel.car = (sel.car + 7) % 8;
    if (pressed.menuRight) sel.car = (sel.car + 1) % 8;
    if (pressed.menuUp) sel.track = (sel.track + tracks.length - 1) % tracks.length;
    if (pressed.menuDown) sel.track = (sel.track + 1) % tracks.length;
    if (pressed.cup) sel.mode = MODES[(MODES.indexOf(sel.mode) + 1) % MODES.length];
    if (pressed.start) {
      if (sel.mode === 'career') screen = 'career';
      else startRace();
    }
  } else if (screen === 'career') {
    if (pressed.menuLeft) career.node = Math.max(0, career.node - 1);
    if (pressed.menuRight) career.node = Math.min(tracks.length - 1, career.node + 1);
    if (pressed.back) screen = 'garage';
    else if (pressed.start && trackUnlocked(career, career.node)) startCareerRace();
  } else if (screen === 'race' && race.state === 'finished' && race.showResults && pressed.start) {
    advanceAfterFinish();
  } else if (screen === 'cup' && pressed.start) {
    loadTrack(cup.round);
    screen = 'race';
  } else if (screen === 'podium' && pressed.start) {
    cup.active = false;
    screen = returnToCareer ? 'career' : 'garage';
    returnToCareer = false;
  }
  if (pressed.restart && screen === 'race') { loadTrack(cup.active ? cup.round : sel.track); screen = 'race'; }
  if (pressed.pause && (screen === 'race' || screen === 'paused')) screen = screen === 'paused' ? 'race' : 'paused';
  if (screen === 'paused') { render(); return; }
  // finish replay: the world runs at 0.35x while the banner is up
  const realDt = Math.min(0.1, acc);
  if (replayT > 0) replayT = Math.max(0, replayT - realDt);
  const timeScale = replayT > 0 ? 0.35 : 1;
  acc = 0;
  let scaledAcc = realDt * timeScale + (frame._carry || 0);
  while (scaledAcc >= STEP) {
    scaledAcc -= STEP;
    if (screen === 'title') {
      demoT += STEP;
      if (race.state === 'countdown') race.countdownT = Math.min(race.countdownT, 0.01);
      if (race.state === 'finished' || demoT > 75) { resetRace(race, track); demoT = 0; race.countdownT = 0.01; }
      stepGame(STEP, autopilotInput());
    } else if (screen === 'race' || screen === 'cup') {
      stepGame(STEP, screen === 'cup' ? autopilotInput() : input);
    } else {
      time += STEP;
      updateParticles(particles, STEP, rng);
      if (screen === 'podium') {
        fwT += STEP;
        if (fwT > 0.85) { fwT = 0; launchFireworks(particles, W, rng, 2); }
      }
    }
  }
  frame._carry = scaledAcc;
  render();
}

// ---- screenshot staging -------------------------------------------------
// Each scene sets the race up, runs fixed steps with scripted inputs so
// particles and banners are mid-flight, renders one frame and flags
// window.__shotReady for the capture script.

function placePlayerAt(segmentIndex, lapNumber, speedPct) {
  const gridZ = track.startIndex * SEG_LEN - 14 * SEG_LEN - PLAYER_Z;
  race.position = segmentIndex * SEG_LEN - PLAYER_Z;
  race.playerDist = (race.position - gridZ) + (lapNumber - 1) * track.trackLength;
  race.lap = lapNumber;
  race.speed = MAX_SPEED * speedPct;
  race.state = 'racing';
}

function runSteps(n, driveInput) {
  for (let i = 0; i < n; i++) stepGame(STEP, typeof driveInput === 'function' ? driveInput() : driveInput);
}

// Staged rivals must not inherit the grid's wasAhead=true, or the first
// interaction check would award near misses for cars already behind.
function syncWasAhead() {
  for (const r of race.rivals) {
    r.wasAhead = r.dist > race.playerDist;
    if (race.p2) r.wasAhead2 = r.dist > race.p2.dist;
  }
}

function placeP2At(segmentIndex, lapNumber, speedPct) {
  const p2 = race.p2;
  const gridZ = track.startIndex * SEG_LEN - 14 * SEG_LEN - PLAYER_Z;
  p2.position = segmentIndex * SEG_LEN - PLAYER_Z;
  p2.dist = (p2.position - gridZ) + (lapNumber - 1) * track.trackLength;
  p2.lap = lapNumber;
  p2.speed = MAX_SPEED * speedPct;
}

// Scatter the field around a reference distance for staged shots.
function scatterRivals(refDist, ahead, behind, speedF = 0.88) {
  ahead.forEach((d, i) => {
    race.rivals[i].dist = refDist + d;
    race.rivals[i].speed = MAX_SPEED * 0.9;
    race.rivals[i].offset = i % 2 ? 0.35 : -0.3;
  });
  behind.forEach((d, i) => {
    race.rivals[ahead.length + i].dist = refDist + d;
    race.rivals[ahead.length + i].speed = MAX_SPEED * speedF;
    race.rivals[ahead.length + i].offset = i % 2 ? -0.3 : 0.35;
  });
}

function stageShot(name) {
  document.getElementById('hint').style.display = 'none';
  if (name === 'garage') {
    screen = 'garage';
    sel.car = 1; sel.track = 1; sel.mode = 'cup'; // VULCANO R, 6-race cup
    time = 1.2;
    render();
    window.__shotReady = true;
    return;
  }
  if (name === 'career') {
    career.stars = [3, 2, 3, 1, 0, 0];
    career.node = 3;
    screen = 'career';
    time = 1.0;
    render();
    window.__shotReady = true;
    return;
  }
  if (name === 'podium') {
    sel.car = 0;
    cup.active = true; cup.round = 6;
    cup.points = [132, 118, 104, 96, 81, 70, 58, 44];
    cup.wins = [3, 2, 1, 0, 0, 0, 0, 0];
    podiumRows = cupStandings(cup, 0);
    screen = 'podium';
    time = 2.4;
    burstConfetti(particles, W, rng);
    launchFireworks(particles, W, rng, 4);
    for (let i = 0; i < 55; i++) updateParticles(particles, STEP, rng);
    render();
    window.__shotReady = true;
    return;
  }
  screen = 'race';
  if (name === 'split') {
    // Split-screen duel on Neon Harbor: P1 (NOCTURNE) burns nitro at
    // the gantry while P2 (ROSAURA) drifts the bend behind.
    sel.mode = 'split'; sel.car = 3;
    loadTrack(1);
    const n = track.segments.length;
    placePlayerAt(n - 44, 2, 0.92);
    race.playerX = 0.25; race.raceTime = 61.8; race.lapTime = 24.9;
    race.bestLap = 38.2; race.lastLap = 38.2; race.nitro = 58;
    placeP2At(n - 96, 2, 0.84);
    race.p2.x = -0.35; race.p2.nitro = 44; race.p2.lapTime = 27.3;
    race.p2.bestLap = 39.6; race.p2.lastLap = 39.6;
    scatterRivals(race.playerDist, [1500, 4300], [-2600, -5200, -7900, -10600]);
    syncWasAhead();
    runSteps(34, () => ({ ...autopilotInput(), p2: autopilotP2() }));
  } else if (name === 'snow') {
    // Glacier Run under the aurora: VERDANT X slides an icy bend,
    // powder flying, field strung out behind.
    sel.mode = 'single'; sel.car = 5;
    loadTrack(4);
    placePlayerAt(150, 2, 0.8);
    race.playerX = -0.35; race.raceTime = 84.2; race.lapTime = 33.1;
    race.bestLap = 44.8; race.lastLap = 43.9; race.splitDelta = -0.9;
    race.driftScore = 1180; race.nitro = 52;
    scatterRivals(race.playerDist, [1300, 3900], [-1500, -3100, -4800, -6600, -8500]);
    syncWasAhead();
    runSteps(46, () => autopilotInput());
  } else if (name === 'finish') {
    // Ember Canyon photo finish: slow-mo replay banner, fireworks
    // bursting over the gantry, confetti in the air.
    sel.mode = 'single'; sel.car = 0;
    loadTrack(5);
    placePlayerAt(8, 3, 0.6);
    race.playerX = 0.15; race.raceTime = 142.6; race.lapTime = 41.2;
    race.bestLap = 44.1; race.lastLap = 44.1; race.nitro = 22;
    race.driftScore = 2140;
    race.state = 'finished';
    race.p1Done = true;
    race.playerFinishTime = 142.6;
    race.finishT = 0.7;
    race.messages = [{ text: 'FINISH — 1ST PLACE', kind: 'big', t: 0.5, ttl: 2.2 }];
    // the field trails well behind so the coasting winner stays P1
    scatterRivals(race.playerDist, [], [-3200, -5100, -7100, -9200, -11400, -13700, -16100], 0.5);
    syncWasAhead();
    burstConfetti(particles, W, rng);
    launchFireworks(particles, W, rng, 5);
    const coast = { up: false, down: false, left: false, right: false, nitro: false, steerAxis: 0 };
    runSteps(40, coast);
    launchFireworks(particles, W, rng, 4);
    runSteps(36, coast);
    replayT = 2.4; replayPlace = 1;
  } else if (name === 'cover') {
    sel.mode = 'single'; sel.car = 3;
    loadTrack(1);
    const n = track.segments.length;
    placePlayerAt(n - 46, 2, 0.92);
    race.playerX = 0.25; race.raceTime = 61.8; race.lapTime = 24.9;
    race.bestLap = 38.2; race.lastLap = 38.2;
    race.driftScore = 860; race.nitro = 58;
    scatterRivals(race.playerDist, [1500, 4200], [-1400, -2900, -4400, -6100, -8000]);
    syncWasAhead();
    runSteps(30, { up: true, down: false, left: false, right: false, nitro: true, steerAxis: 0 });
  } else if (name === 'rain') {
    sel.mode = 'single'; sel.car = 5;
    loadTrack(2);
    placePlayerAt(210, 3, 0.74);
    race.playerX = -0.4; race.raceTime = 118.4; race.lapTime = 31.6;
    race.bestLap = 41.7; race.lastLap = 40.9; race.splitDelta = -0.8;
    race.driftScore = 1320; race.nitro = 47;
    scatterRivals(race.playerDist, [1200, 3800], [-1200, -2600, -4200, -5900, -7700]);
    syncWasAhead();
    runSteps(48, () => autopilotInput());
  }
  render();
  window.__shotReady = true;
}

if (shotMode) stageShot(shotMode);
else requestAnimationFrame(frame);

// Debug handle for automated playtests (not used by the game itself).
window.__sunset = { race, tracks, sel, cup, career };
