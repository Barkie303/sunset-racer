// main.js — boots Sunset Racer GP: builds the 4 tracks, sprites and
// scenery, runs the fixed-step game loop (title demo, garage car/track
// select, single races and the 4-race cup with standings and podium),
// drains race events into particles and sound, and stages deterministic
// screenshot scenes when the page is opened with ?shot=cover|garage|rain|podium.

import { buildTrack, makeRng, findSegment, SEG_LEN } from './track.js';
import { TRACKS } from './tracks.js';
import { makeSprites } from './sprites.js';
import { makeScenery, scrollScenery, drawSky } from './scenery.js';
import { renderRoad, drawPlayerCar, PLAYER_Z } from './road.js';
import { makeRace, resetRace, updateRace, standings, MAX_SPEED } from './race.js';
import { makeParticles, updateParticles, drawParticles, drawSpeedLines } from './particles.js';
import { emitDriftSmoke, emitDust, emitSparks, emitNitroFlames, burstConfetti } from './particles.js';
import { drawHud, drawTitle, drawResults, drawPaused } from './hud.js';
import { CARS, makeCup, cupAward, cupStandings, drawGarage, drawCupStandings, drawPodium } from './garage.js';
import { drawRain, drawSpray, drawHeadlights } from './weather.js';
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

// Garage selection + cup championship state.
const sel = { car: 0, track: 0, cup: false };
const cup = makeCup();
let track = tracks[0];
let scenery = sceneries[0];
const race = makeRace(track, CARS[0]);

let screen = 'title'; // title | garage | race | paused | cup | podium
let time = 0;
let demoT = 0;
let podiumRows = null;
let cupAwarded = false;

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

function drainEvents() {
  const carX = W / 2 + race.steerVis * 26, carY = H - 30;
  for (const ev of race.events) {
    if (ev.type === 'beep') audio.beep(ev.n);
    else if (ev.type === 'go') audio.go();
    else if (ev.type === 'lap') audio.lap();
    else if (ev.type === 'bump' || ev.type === 'crash') { audio.bump(); emitSparks(particles, carX, carY - 40, rng); }
    else if (ev.type === 'nearmiss') audio.whoosh();
    else if (ev.type === 'finish') { audio.finish(); burstConfetti(particles, W, rng); }
  }
  race.events = [];
}

function emitDriveParticles() {
  const carX = W / 2 + race.steerVis * 26, carY = H - 24;
  if (race.drifting) { emitDriftSmoke(particles, carX, carY, -1, rng); emitDriftSmoke(particles, carX, carY, 1, rng); }
  if (race.offroad && race.speed > MAX_SPEED * 0.15) emitDust(particles, carX, carY, rng);
  if (race.nitroOn) emitNitroFlames(particles, carX, carY, rng);
}

function stepGame(dt, driveInput) {
  time += dt;
  updateRace(race, track, driveInput, dt);
  drainEvents();
  emitDriveParticles();
  updateParticles(particles, dt);
  const seg = findSegment(track, race.position + PLAYER_Z);
  scrollScenery(scenery, seg.curve, race.speed / MAX_SPEED, dt);
  audio.engine(race.speed / MAX_SPEED, race.state === 'racing');
}

function render() {
  if (screen === 'garage') { drawGarage(g, W, H, sel, tracks, sprites, time); return; }
  if (screen === 'podium') {
    drawPodium(g, W, H, podiumRows, sprites, time, cup.active);
    drawParticles(g, particles);
    return;
  }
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
  if (race.nitroOn) drawSpeedLines(g, W, H, 0.85, time);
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
}

function loadTrack(i) {
  track = tracks[i];
  scenery = sceneries[i];
  race.car = CARS[sel.car];
  race.playerSprite = sel.car;
  resetRace(race, track);
  particles.list = []; particles.confetti = [];
  cupAwarded = false;
}

function startRace() {
  if (sel.cup) {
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

// After a finish: single race goes to the podium; a cup race awards
// points, shows standings, then the next round or the final podium.
function advanceAfterFinish() {
  if (!cup.active) {
    podiumRows = standings(race);
    screen = 'podium';
    burstConfetti(particles, W, rng);
    return;
  }
  if (!cupAwarded) { cupAward(cup, standings(race)); cupAwarded = true; cup.round++; }
  if (cup.round >= 4) {
    podiumRows = cupStandings(cup, sel.car);
    screen = 'podium';
    burstConfetti(particles, W, rng);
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
  if (screen === 'title' && pressed.start) screen = 'garage';
  else if (screen === 'garage') {
    if (pressed.menuLeft) sel.car = (sel.car + 7) % 8;
    if (pressed.menuRight) sel.car = (sel.car + 1) % 8;
    if (pressed.menuUp) sel.track = (sel.track + 3) % 4;
    if (pressed.menuDown) sel.track = (sel.track + 1) % 4;
    if (pressed.cup) sel.cup = !sel.cup;
    if (pressed.start) startRace();
  } else if (screen === 'race' && race.state === 'finished' && race.showResults && pressed.start) {
    advanceAfterFinish();
  } else if (screen === 'cup' && pressed.start) {
    loadTrack(cup.round);
    screen = 'race';
  } else if (screen === 'podium' && pressed.start) {
    cup.active = false;
    screen = 'garage';
  }
  if (pressed.restart && screen === 'race') { loadTrack(cup.active ? cup.round : sel.track); screen = 'race'; }
  if (pressed.pause && (screen === 'race' || screen === 'paused')) screen = screen === 'paused' ? 'race' : 'paused';
  if (screen === 'paused') { render(); return; }
  while (acc >= STEP) {
    acc -= STEP;
    if (screen === 'title') {
      demoT += STEP;
      if (race.state === 'countdown') race.countdownT = Math.min(race.countdownT, 0.01);
      if (race.state === 'finished' || demoT > 75) { resetRace(race, track); demoT = 0; race.countdownT = 0.01; }
      stepGame(STEP, autopilotInput());
    } else if (screen === 'race' || screen === 'cup') {
      stepGame(STEP, screen === 'cup' ? autopilotInput() : input);
    } else {
      time += STEP;
      updateParticles(particles, STEP);
    }
  }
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
  for (const r of race.rivals) r.wasAhead = r.dist > race.playerDist;
}

function stageShot(name) {
  document.getElementById('hint').style.display = 'none';
  if (name === 'garage') {
    screen = 'garage';
    sel.car = 1; sel.track = 1; sel.cup = true; // VULCANO R, cup mode
    time = 1.2;
    render();
    window.__shotReady = true;
    return;
  }
  if (name === 'podium') {
    sel.car = 0;
    cup.active = true; cup.round = 4;
    cup.points = [86, 72, 64, 58, 49, 41, 33, 25];
    cup.wins = [2, 1, 1, 0, 0, 0, 0, 0];
    podiumRows = cupStandings(cup, 0);
    screen = 'podium';
    time = 2.4;
    burstConfetti(particles, W, rng);
    for (let i = 0; i < 40; i++) updateParticles(particles, STEP);
    render();
    window.__shotReady = true;
    return;
  }
  screen = 'race';
  if (name === 'cover') {
    // Neon Harbor at night: lap 2, charging toward the lit gantry,
    // tower tight, nitro burning.
    sel.car = 3; sel.cup = false;
    loadTrack(1);
    const n = track.segments.length;
    placePlayerAt(n - 46, 2, 0.92);
    race.playerX = 0.25; race.raceTime = 61.8; race.lapTime = 24.9;
    race.bestLap = 38.2; race.lastLap = 38.2; race.splitDelta = 0;
    race.driftScore = 860; race.nitro = 58;
    race.rivals[0].dist = race.playerDist + 1500; race.rivals[0].offset = -0.3;
    race.rivals[0].speed = MAX_SPEED * 0.9;
    race.rivals[1].dist = race.playerDist + 4200; race.rivals[1].offset = 0.35;
    race.rivals[1].speed = MAX_SPEED * 0.95;
    const behind = [-1400, -2900, -4400, -6100, -8000];
    behind.forEach((d, i) => {
      race.rivals[i + 2].dist = race.playerDist + d;
      race.rivals[i + 2].speed = MAX_SPEED * 0.88;
      race.rivals[i + 2].offset = (i % 2 ? 0.35 : -0.3);
    });
    syncWasAhead();
    runSteps(30, { up: true, down: false, left: false, right: false, nitro: true, steerAxis: 0 });
  } else if (name === 'rain') {
    // Alpine Pass in the rain: final lap, drifting a switchback,
    // spray flying, VERDANT X (the rain specialist) at the wheel.
    sel.car = 5; sel.cup = false;
    loadTrack(2);
    placePlayerAt(210, 3, 0.74);
    race.playerX = -0.4; race.raceTime = 118.4; race.lapTime = 31.6;
    race.bestLap = 41.7; race.lastLap = 40.9; race.splitDelta = -0.8;
    race.driftScore = 1320; race.nitro = 47;
    race.rivals[0].dist = race.playerDist + 1200; race.rivals[0].offset = 0.3;
    race.rivals[0].speed = MAX_SPEED * 0.6;
    race.rivals[1].dist = race.playerDist + 3800; race.rivals[1].offset = -0.35;
    race.rivals[1].speed = MAX_SPEED * 0.7;
    const behindR = [-1200, -2600, -4200, -5900, -7700];
    behindR.forEach((d, i) => {
      race.rivals[i + 2].dist = race.playerDist + d;
      race.rivals[i + 2].speed = MAX_SPEED * 0.66;
      race.rivals[i + 2].offset = (i % 2 ? -0.3 : 0.4);
    });
    syncWasAhead();
    runSteps(48, () => autopilotInput());
  }
  render();
  window.__shotReady = true;
}

if (shotMode) stageShot(shotMode);
else requestAnimationFrame(frame);

// Debug handle for automated playtests (not used by the game itself).
window.__sunset = { race, tracks, sel, cup };
