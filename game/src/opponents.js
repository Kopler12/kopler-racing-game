// Rival drivers — the three AI cars that race the player.
// One clear job: turn each rival's nerve and top speed into steering,
// throttle and braking, with early braking for the corners ahead.

import { curvatureAhead, pointAtDistance, trackAngle, TRACK_LENGTH, TRACK_POINT_COUNT } from './track.js';
import { forwardSpeed } from './physics.js';

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

function angleDiff(target, current) {
  let d = target - current;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}

// An AI driver holds its own racing line offset and a little wobble phase,
// so the three rivals do not drive in a single file.
export function makeDriver(car, laneOffset) {
  return {
    car,
    lane: laneOffset,
    wobblePhase: Math.random() * Math.PI * 2,
    wobbleSpeed: 0.7 + Math.random() * 0.5,
  };
}

// Decide one frame of driving for a rival. The core idea: look ahead along
// the spine, brake early when the road ahead bends, and aim at a point
// further ahead the faster the car goes.
export function driveRival(driver, time) {
  const car = driver.car;
  // A finished car brakes to a stop instead of coasting off the circuit.
  if (car.finished) return { steer: 0, throttle: 0, brake: 1, handbrake: false };
  const speed = Math.abs(forwardSpeed(car));

  // Racing line: the spine plus a personal lane offset, with a slow wobble
  // so the car breathes across the asphalt instead of riding a rail.
  const wobble = Math.sin(time * driver.wobbleSpeed + driver.wobblePhase) * 7;

  // Corner speed: the sharper the bend ahead, the slower the target speed.
  // The far lookahead grows with speed, so braking starts well before the
  // corner — the same discipline the player needs to win the hairpin.
  // A rival that enters the hairpin at full speed cannot turn tightly
  // enough and slides onto the grass, so the cap bites hard there.
  const nearBend = curvatureAhead(car.trackIndex, 30);
  const farBend = curvatureAhead(car.trackIndex, 110);
  const bend = Math.max(nearBend, farBend * 0.85);
  const cornerSpeed = car.topSpeed * (1 - clamp(bend * 3.0, 0, 0.72) * car.nerve);
  const targetSpeed = Math.min(car.topSpeed, cornerSpeed);

  // Aim point: far ahead on a straight, close in a bend. Aiming far ahead
  // through a corner makes the car drive the chord and cut the inside
  // edge onto the grass; a near aim follows the curve.
  const lookAhead = (26 + speed * 0.14) * (bend > 0.5 ? 0.55 : 1);
  // Distance ahead in pixels: lookAhead spine steps times the mean step.
  const target = pointAtDistance(car.trackDist + lookAhead * (TRACK_LENGTH / TRACK_POINT_COUNT));
  const tangent = trackAngle(car.trackIndex);
  const nx = -Math.sin(tangent);
  const ny = Math.cos(tangent);
  const aimX = target.x + nx * (driver.lane + wobble);
  const aimY = target.y + ny * (driver.lane + wobble);

  const desired = Math.atan2(aimY - car.y, aimX - car.x);
  const steer = clamp(angleDiff(desired, car.angle) * 2.4, -1, 1);

  let throttle = 0;
  let brake = 0;
  if (speed < targetSpeed) throttle = 1;
  else if (speed > targetSpeed + 10) brake = 1;

  return { steer, throttle, brake, handbrake: false };
}
