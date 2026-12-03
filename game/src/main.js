// Ember Coast Rush — game loop and race state.
// One clear job: own the state machine (title → countdown → race → results),
// step every car, count laps and positions, and draw each frame.

import { CARS, COUNTDOWN_SECONDS, GAME_NAME, TOTAL_LAPS, VIEW_W, VIEW_H } from './config.js';
import { TRACK_LENGTH, TRACK_CUM, pointAtDistance, nearestOnTrack } from './track.js';
import { makeCar, stepCar, resolveCollisions, placeOnGrid, forwardSpeed } from './physics.js';
import { makeDriver, driveRival } from './opponents.js';
import { drawWorld } from './render.js';
import { drawHud, drawCountdown, drawTitle, drawResults } from './hud.js';
import { createInput, driveFromInput } from './input.js';
import { createAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const input = createInput(canvas);
const audio = createAudio();

const cars = CARS.map((def) => makeCar(def, 0, 0, 0, def.topSpeed));
const player = cars[0];
const drivers = [
  makeDriver(cars[1], -22),
  makeDriver(cars[2], 0),
  makeDriver(cars[3], 22),
];
// The cover scene has no keyboard, so the player car auto-drives its own
// racing line there — the shot stays a live race, not a parked car.
const coverDriver = makeDriver(player, 0);

let state = 'title'; // title | countdown | race | finished
let countdownT = COUNTDOWN_SECONDS;
let lastCountShown = COUNTDOWN_SECONDS + 1;
let goShownT = 0;
let raceMs = 0; // time since GO, in milliseconds
let raceStartMs = 0;
let particles = [];
let standings = [...cars];

const START_BUTTON = { x: 530, y: 590, w: 220, h: 56 };

function resetRace() {
  cars.forEach((car, i) => placeOnGrid(car, i));
  for (const car of cars) {
    car.lapStart = 0;
  }
  particles = [];
  raceMs = 0;
  raceStartMs = 0;
  state = 'countdown';
  countdownT = COUNTDOWN_SECONDS;
  lastCountShown = COUNTDOWN_SECONDS + 1;
  goShownT = 0;
  standings = [...cars];
}

function lapOf(car) {
  if (car.progress < 0) return 1;
  return 1 + Math.floor(car.progress / TRACK_LENGTH);
}

function updateStandings() {
  standings = [...cars].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
}

function crossLapLine(car, nowMs) {
  const lap = lapOf(car);
  if (lap > car.lap && lap <= TOTAL_LAPS + 1) {
    car.lastLapMs = nowMs - car.lapStart;
    if (car.bestLapMs === null || car.lastLapMs < car.bestLapMs) car.bestLapMs = car.lastLapMs;
    car.lapStart = nowMs;
    car.lap = lap;
    if (lap === TOTAL_LAPS + 1) {
      car.finished = true;
      car.finishTime = nowMs;
      if (car.isPlayer) audio.finishJingle();
    }
  }
}

function spawnParticles(events) {
  for (const event of events) {
    if (particles.length > 320) return;
    particles.push({
      kind: event.kind,
      x: event.x + (Math.random() - 0.5) * 8,
      y: event.y + (Math.random() - 0.5) * 8,
      vx: (Math.random() - 0.5) * 24,
      vy: (Math.random() - 0.5) * 24 - 12,
      life: 1,
      maxLife: 0.7 + Math.random() * 0.5,
      size: 5 + Math.random() * 6,
    });
  }
}

function updateParticles(dt) {
  for (const p of particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt / p.maxLife;
  }
  particles = particles.filter((p) => p.life > 0);
}

// Deterministic scenes for screenshots (?shot=cover|start|finish).
// These place the cars by progress along the loop, so every render of the
// same scene looks the same.
function placeCarAtProgress(car, progress, speed) {
  const spot = pointAtDistance(progress);
  car.x = spot.x;
  car.y = spot.y;
  car.angle = spot.angle;
  car.vx = Math.cos(spot.angle) * speed;
  car.vy = Math.sin(spot.angle) * speed;
  car.trackIndex = nearestOnTrack(car.x, car.y).index;
  car.trackDist = TRACK_CUM[car.trackIndex];
  car.progress = progress;
  car.lap = lapOf(car);
  car.lapStart = 0;
}

function setupShot(kind) {
  if (kind === 'start') {
    resetRace();
    countdownT = 1.6; // shows a big "2" on the start line
    lastCountShown = 3;
    return;
  }
  if (kind === 'cover') {
    // Mid-race, lap 2, the field bunched through the S-curve at speed,
    // HUD complete: lap, position, speed, lap times, minimap.
    const base = TRACK_LENGTH * 1.55;
    placeCarAtProgress(player, base, 380);
    placeCarAtProgress(cars[1], base + 55, 360);
    placeCarAtProgress(cars[2], base - 40, 350);
    placeCarAtProgress(cars[3], base - 130, 330);
    player.lap = 2;
    player.lapStart = 18200; // race time when lap 2 began: current lap ~9 s
    player.bestLapMs = 17812;
    player.lastLapMs = 18200;
    player.nerve = 1; // lets the cover auto-drive brake for corners
    raceMs = 27200;
    raceStartMs = 0;
    state = 'race';
    // A puff of drift smoke beside the player for the cover frame.
    spawnParticles([
      { kind: 'smoke', x: player.x - 30, y: player.y + 18 },
      { kind: 'smoke', x: player.x - 44, y: player.y + 26 },
      { kind: 'smoke', x: player.x - 58, y: player.y + 30 },
    ]);
    updateStandings();
    return;
  }
  if (kind === 'finish') {
    resetRace();
    const results = [
      { car: player, time: 54318, best: 17412 },
      { car: cars[1], time: 55871, best: 17708 },
      { car: cars[2], time: 57102, best: 17933 },
      { car: cars[3], time: 58890, best: 18187 },
    ];
    for (const r of results) {
      r.car.finished = true;
      r.car.finishTime = r.time;
      r.car.bestLapMs = r.best;
      r.car.lastLapMs = r.best;
    }
    player.lap = TOTAL_LAPS;
    raceMs = 54318;
    standings = results.map((r) => r.car);
    state = 'finished';
  }
}

function drawStartButton() {
  ctx.save();
  ctx.fillStyle = '#ff5a1f';
  ctx.beginPath();
  ctx.roundRect(START_BUTTON.x, START_BUTTON.y, START_BUTTON.w, START_BUTTON.h, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('▶  START RACE', START_BUTTON.x + START_BUTTON.w / 2, START_BUTTON.y + START_BUTTON.h / 2 + 1);
  ctx.restore();
}

function clickedStartButton() {
  return input.clicked
    && input.clickX >= START_BUTTON.x && input.clickX <= START_BUTTON.x + START_BUTTON.w
    && input.clickY >= START_BUTTON.y && input.clickY <= START_BUTTON.y + START_BUTTON.h;
}

let lastNow = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - lastNow) / 1000);
  lastNow = now;
  audio.unlock();

  if (state === 'title') {
    if (input.confirm || clickedStartButton()) resetRace();
  } else if (state === 'countdown') {
    countdownT -= dt;
    const shown = Math.ceil(countdownT);
    if (shown !== lastCountShown && shown > 0) {
      lastCountShown = shown;
      audio.countBeep(false);
    }
    if (countdownT <= 0) {
      state = 'race';
      goShownT = 0.7;
      raceMs = 0;
      raceStartMs = 0;
      for (const car of cars) car.lapStart = 0;
      audio.countBeep(true);
    }
  } else if (state === 'race' || state === 'finished') {
    if (state === 'race') raceMs += dt * 1000;
    if (goShownT > 0) goShownT -= dt;

    // Player drives; rivals drive themselves. In the cover scene the
    // player car drives its own line too, so the shot keeps its speed.
    const playerDrive = state === 'race'
      ? (shot === 'cover' ? driveRival(coverDriver, raceMs / 1000) : driveFromInput(input))
      : { steer: 0, throttle: 0, brake: 1, handbrake: false };
    const events = stepCar(player, playerDrive, dt);
    spawnParticles(events);
    for (const driver of drivers) {
      const rivalEvents = stepCar(driver.car, driveRival(driver, raceMs / 1000), dt);
      spawnParticles(rivalEvents);
    }
    resolveCollisions(cars);
    updateParticles(dt);
    for (const car of cars) crossLapLine(car, raceMs);
    updateStandings();
    audio.setEngine(Math.min(1, Math.abs(forwardSpeed(player)) / player.topSpeed));

    if (input.restart) state = 'title';
    if (state === 'race' && player.finished) state = 'finished';
  }

  if (state === 'finished' && (input.restart || input.confirm)) {
    state = 'title';
  }

  // ---- draw ----
  drawWorld(ctx, cars, particles);
  if (state === 'race' || state === 'finished' || state === 'countdown') {
    drawHud(ctx, player, standings.indexOf(player) + 1, raceMs, cars);
  }
  if (state === 'title') {
    drawTitle(ctx);
    drawStartButton();
  } else if (state === 'countdown') {
    drawCountdown(ctx, String(Math.ceil(countdownT)));
  } else if (goShownT > 0 && state === 'race') {
    drawCountdown(ctx, 'GO!');
  } else if (state === 'finished') {
    drawResults(ctx, standings, player);
  }

  input.confirm = false;
  input.restart = false;
  input.clicked = false;
  requestAnimationFrame(frame);
}

if (shot) setupShot(shot);
document.title = GAME_NAME;
requestAnimationFrame(frame);
