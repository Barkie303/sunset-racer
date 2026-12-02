// main.js — boots Sunset Racer: builds the track, sprites and scenery,
// runs the fixed-step game loop (title demo, countdown, race, finish),
// drains race events into particles and sound, and stages deterministic
// screenshot scenes when the page is opened with ?shot=cover|start|nitro|finish.

import { buildTrack, makeRng, findSegment, SEG_LEN } from './track.js';
import { makeSprites } from './sprites.js';
import { makeScenery, scrollScenery, drawSky } from './scenery.js';
import { renderRoad, drawPlayerCar, PLAYER_Z } from './road.js';
import { makeRace, resetRace, updateRace, standings, MAX_SPEED } from './race.js';
import { makeParticles, updateParticles, drawParticles, drawSpeedLines } from './particles.js';
import { emitDriftSmoke, emitDust, emitSparks, emitNitroFlames, burstConfetti } from './particles.js';
import { drawHud, drawTitle, drawResults, drawPaused } from './hud.js';
import { makeInput, consumePresses } from './input.js';
import { makeAudio } from './audio.js';

const W = 1280, H = 720, STEP = 1 / 60;
const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');

const rng = makeRng(20261202);
const track = buildTrack();
const sprites = makeSprites();
const scenery = makeScenery(rng);
const race = makeRace(track);
const particles = makeParticles();
const input = makeInput(canvas);
const audio = makeAudio();

let screen = 'title'; // title | race | paused
let time = 0;
let demoT = 0;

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
  g.save();
  if (race.shake > 0.02) {
    g.translate((rng() - 0.5) * race.shake * 14, (rng() - 0.5) * race.shake * 10);
  }
  g.fillStyle = '#cf7f42';
  g.fillRect(-20, -20, W + 40, H + 40);
  drawSky(g, scenery, W, H / 2, time);
  renderRoad(g, W, H, track, race.position, race.playerX, sprites, time);
  drawParticles(g, particles);
  const kmh = race.speed / MAX_SPEED * 262;
  drawPlayerCar(g, W, H, sprites.cars[0], {
    steer: race.steerVis,
    speedPct: race.speed / MAX_SPEED,
    drift: race.drifting ? race.driftSide : 0,
    offroad: race.offroad,
    braking: input.down && race.state === 'racing',
    nitro: race.nitroOn,
    time,
  });
  if (race.nitroOn) drawSpeedLines(g, W, H, 0.85, time);
  g.restore();
  if (screen === 'title') drawTitle(g, W, H, time, sprites);
  else {
    drawHud(g, W, H, track, race, kmh);
    if (race.state === 'finished' && race.showResults) drawResults(g, W, H, standings(race));
    if (screen === 'paused') drawPaused(g, W, H);
  }
}

function startRace() {
  resetRace(race, track);
  particles.list = []; particles.confetti = [];
  screen = 'race';
  audio.unlock();
}

let last = performance.now(), acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  acc += Math.min(0.1, (now - last) / 1000);
  last = now;
  const pressed = consumePresses(input);
  if (pressed.start && (screen === 'title' || race.state === 'finished')) startRace();
  if (pressed.restart && screen !== 'title') startRace();
  if (pressed.pause && screen !== 'title') screen = screen === 'paused' ? 'race' : 'paused';
  if (screen === 'paused') { render(); return; }
  while (acc >= STEP) {
    acc -= STEP;
    if (screen === 'title') {
      demoT += STEP;
      if (race.state === 'countdown') race.countdownT = Math.min(race.countdownT, 0.01);
      if (race.state === 'finished' || demoT > 75) { resetRace(race, track); demoT = 0; race.countdownT = 0.01; }
      stepGame(STEP, autopilotInput());
    } else {
      stepGame(STEP, input);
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
  screen = 'race';
  document.getElementById('hint').style.display = 'none';
  if (name === 'start') {
    resetRace(race, track);
    race.countdownT = 1.35; // two red lights lit, "2" on the gantry panel
    runSteps(2, { up: true, down: false, left: false, right: false, nitro: false, steerAxis: 0 });
  } else if (name === 'cover') {
    resetRace(race, track);
    placePlayerAt(690, 2, 0.78); // mid-hairpin, lap 2, drifting
    race.playerX = 0.45; race.raceTime = 57.4; race.lapTime = 21.2;
    race.bestLap = 36.1; race.driftScore = 640; race.nitro = 62;
    // ROSA just ahead-left, braking deep into the hairpin: about to be passed
    race.rivals[0].dist = race.playerDist + 1050; race.rivals[0].offset = -0.3;
    race.rivals[0].speed = MAX_SPEED * 0.45; race.rivals[0].maxFactor = 0.5; race.rivals[0].phase = 4.0;
    race.rivals[1].dist = race.playerDist + 4600; race.rivals[1].offset = 0.3; race.rivals[1].speed = MAX_SPEED * 0.66;
    const behind = [-2600, -4600, -6800, -9200, -12000];
    behind.forEach((d, i) => {
      race.rivals[i + 2].dist = race.playerDist + d;
      race.rivals[i + 2].speed = MAX_SPEED * 0.58;
      race.rivals[i + 2].offset = (i % 2 ? 0.35 : -0.3);
    });
    syncWasAhead();
    runSteps(55, () => autopilotInput());
  } else if (name === 'nitro') {
    resetRace(race, track);
    placePlayerAt(562, 3, 1.3); // palm avenue, final lap, full boost
    race.playerX = -0.15; race.raceTime = 96.8; race.lapTime = 24.6;
    race.bestLap = 35.4; race.driftScore = 1180; race.nitro = 72;
    race.rivals[0].dist = race.playerDist + 3400; race.rivals[0].offset = 0.5; race.rivals[0].speed = MAX_SPEED * 0.98;
    const behindN = [-1300, -2800, -4500, -6400, -8500, -10800];
    behindN.forEach((d, i) => {
      race.rivals[i + 1].dist = race.playerDist + d;
      race.rivals[i + 1].speed = MAX_SPEED * 0.9;
      race.rivals[i + 1].offset = (i % 2 ? -0.4 : 0.3);
    });
    syncWasAhead();
    runSteps(42, { up: true, down: false, left: false, right: false, nitro: true, steerAxis: 0 });
  } else if (name === 'finish') {
    resetRace(race, track);
    placePlayerAt(1132, 3, 0.62); // rolling under the gantry to the line
    race.playerX = 0.08; race.raceTime = 104.6; race.lapTime = 34.9;
    race.bestLap = 34.9; race.driftScore = 1540; race.nitro = 41;
    race.state = 'finished'; race.playerFinishTime = 104.6; race.finishT = 0.7;
    race.finishOrder = ['YOU'];
    race.rivals[0].finished = true; race.rivals[0].finishTime = 106.4;
    race.rivals[0].dist = race.playerDist - 650; race.rivals[0].offset = -0.55; race.rivals[0].speed = MAX_SPEED * 0.6;
    race.rivals[1].finished = true; race.rivals[1].finishTime = 108.9;
    race.rivals[1].dist = race.playerDist - 1500; race.rivals[1].offset = 0.5; race.rivals[1].speed = MAX_SPEED * 0.58;
    for (let i = 2; i < 7; i++) { race.rivals[i].dist = race.playerDist - 2400 - i * 900; race.rivals[i].speed = MAX_SPEED * 0.55; }
    race.messages.push({ text: 'FINISH — 1ST PLACE', kind: 'big', t: 0.35, ttl: 3 });
    burstConfetti(particles, W, rng);
    syncWasAhead();
    runSteps(10, { up: false, down: false, left: false, right: false, nitro: false, steerAxis: 0 });
    for (let i = 0; i < 25; i++) updateParticles(particles, STEP); // let the confetti fall into frame
  }
  render();
  window.__shotReady = true;
}

if (shotMode) stageShot(shotMode);
else requestAnimationFrame(frame);

// Debug handle for automated playtests (not used by the game itself).
window.__sunset = { race, track };
