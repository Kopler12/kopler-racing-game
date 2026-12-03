// Car physics — one shared step for the player and the AI rivals.
// One clear job: move a car with arcade drift physics, keep it honest
// about the track surface, and resolve car-to-car bumps.

import { PLAYER, TRACK_HALF_WIDTH } from './config.js';
import { nearestOnTrack, pointAtDistance, progressDelta, trackAngle } from './track.js';

// A car is a plain object the renderer and the HUD both read:
// { x, y, angle, vx, vy, speed, trackIndex, trackDist, offTrack, drifting,
//   lap, progress, finished, finishTime, lapStart, lastLapMs, bestLapMs,
//   topSpeed, name, number, color, dark, isPlayer, nerve }
export function makeCar(def, x, y, angle, topSpeed) {
  return {
    ...def,
    x, y, angle,
    vx: 0, vy: 0,
    speed: 0,
    trackIndex: 0,
    trackDist: 0,
    offTrack: false,
    drifting: false,
    lap: 1,
    progress: 0,
    finished: false,
    finishTime: null,
    lapStart: 0,
    lastLapMs: null,
    bestLapMs: null,
    topSpeed: topSpeed ?? PLAYER.maxSpeed,
    steer: 0,
    throttle: 0,
    brake: 0,
  };
}

// Signed speed along the car's nose (negative when reversing).
export function forwardSpeed(car) {
  return car.vx * Math.cos(car.angle) + car.vy * Math.sin(car.angle);
}

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

// One physics tick. `drive` carries the driver's intent for this frame:
// { steer: -1..1, throttle: 0..1, brake: 0..1, handbrake: bool }.
// Returns a list of particle events the renderer should spawn
// ({ kind: 'smoke' | 'dust' | 'spark', x, y }).
export function stepCar(car, drive, dt) {
  const events = [];
  const near = nearestOnTrack(car.x, car.y, car.trackIndex);
  car.trackIndex = near.index;
  car.offTrack = near.distance > TRACK_HALF_WIDTH + 4;

  const speed = forwardSpeed(car);
  car.speed = speed;

  // Steering authority fades as the car gets faster, and the nose turns
  // less while the car is barely moving.
  const speedFactor = clamp(Math.abs(speed) / car.topSpeed, 0, 1);
  const steerRate = PLAYER.steerLow + (PLAYER.steerHigh - PLAYER.steerLow) * speedFactor;
  const steerAuthority = clamp(Math.abs(speed) / 60, 0, 1);
  car.angle += drive.steer * steerRate * steerAuthority * dt * (speed < 0 ? -1 : 1);

  // Drifting: hard steering at speed breaks traction. Grip then stops
  // pulling the velocity onto the nose, so the tail steps out and the
  // car slides — with smoke to prove it.
  const wantDrift = Math.abs(drive.steer) > 0.55 && Math.abs(speed) > PLAYER.driftSpeed;
  car.drifting = wantDrift || drive.handbrake;
  const grip = car.offTrack ? PLAYER.gripGrass : car.drifting ? PLAYER.gripDrift : PLAYER.gripRoad;

  const fx = Math.cos(car.angle);
  const fy = Math.sin(car.angle);
  const top = car.offTrack ? car.topSpeed * 0.45 : car.topSpeed;
  if (drive.throttle > 0 && speed < top) {
    car.vx += fx * PLAYER.accel * drive.throttle * dt;
    car.vy += fy * PLAYER.accel * drive.throttle * dt;
  }
  if (drive.brake > 0) {
    const decel = PLAYER.brake * drive.brake;
    const newSpeed = speed - Math.sign(speed) * decel * dt;
    // Braking can bring the car to a stop, then reverse slowly.
    const applied = Math.abs(newSpeed) < 12 ? -speed : (newSpeed - speed);
    car.vx += fx * applied;
    car.vy += fy * applied;
    if (speed <= 2 && drive.brake > 0) {
      car.vx -= fx * PLAYER.reverseAccel * drive.brake * dt;
      car.vy -= fy * PLAYER.reverseAccel * drive.brake * dt;
    }
  }

  // Rolling drag, stronger on grass, plus the grip that kills lateral slide.
  const drag = car.offTrack ? 1.6 : 0.35;
  car.vx -= car.vx * drag * dt * 0.4;
  car.vy -= car.vy * drag * dt * 0.4;
  const fwd = car.vx * fx + car.vy * fy;
  const latX = car.vx - fwd * fx;
  const latY = car.vy - fwd * fy;
  const keep = Math.exp(-grip * dt);
  car.vx = fwd * fx + latX * keep;
  car.vy = fwd * fy + latY * keep;

  car.x += car.vx * dt;
  car.y += car.vy * dt;

  // Progress along the loop, from the spine index before and after the move.
  const after = nearestOnTrack(car.x, car.y, car.trackIndex);
  const delta = progressDelta(car.trackIndex, after.index);
  car.trackIndex = after.index;
  car.trackDist = after.along;
  if (Math.abs(delta) < 200) car.progress += delta;

  // Particles: smoke while drifting, dust on the grass, sparks on a hard
  // scrape at speed (the scrape also costs a little speed).
  if (car.drifting && Math.abs(speed) > 180) {
    events.push({ kind: 'smoke', x: car.x - fx * 14, y: car.y - fy * 14 });
  }
  if (car.offTrack && Math.abs(speed) > 120) {
    events.push({ kind: 'dust', x: car.x - fx * 12, y: car.y - fy * 12 });
  }
  return events;
}

// Push overlapping cars apart so the field can rub without stacking.
export function resolveCollisions(cars) {
  const R = 17;
  for (let i = 0; i < cars.length; i++) {
    for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i];
      const b = cars[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0 && dist < R * 2) {
        const push = (R * 2 - dist) / 2;
        const nx = dx / dist;
        const ny = dy / dist;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
        // Swap a little of the along-track speed: a real rub, not a wall.
        const aFwd = forwardSpeed(a);
        const bFwd = forwardSpeed(b);
        const mix = (aFwd + bFwd) / 2;
        a.vx += (mix - aFwd) * Math.cos(a.angle) * 0.35;
        a.vy += (mix - aFwd) * Math.sin(a.angle) * 0.35;
        b.vx += (mix - bFwd) * Math.cos(b.angle) * 0.35;
        b.vy += (mix - bFwd) * Math.sin(b.angle) * 0.35;
      }
    }
  }
}

// Place a car on the grid behind the start line, facing down the straight.
export function placeOnGrid(car, slotIndex) {
  const slots = [
    { back: 46, side: -24 },
    { back: 46, side: 24 },
    { back: 92, side: -24 },
    { back: 92, side: 24 },
  ];
  const s = slots[slotIndex % slots.length];
  // Follow the curve: the grid spot is a distance behind the line along
  // the spine, not a straight-line offset (the hairpin exit curls, so a
  // straight offset would park the back row on the grass).
  const spot = pointAtDistance(-s.back);
  const nx = -Math.sin(spot.angle);
  const ny = Math.cos(spot.angle);
  const px = spot.x + nx * s.side;
  const py = spot.y + ny * s.side;
  car.x = px;
  car.y = py;
  car.angle = spot.angle;
  car.vx = 0;
  car.vy = 0;
  car.trackIndex = nearestOnTrack(px, py).index;
  car.progress = -s.back;
  car.lap = 1;
  car.finished = false;
  car.finishTime = null;
  car.bestLapMs = null;
  car.lastLapMs = null;
}
