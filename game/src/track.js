// Koral Bay Circuit — the track spine and every query about it.
// One clear job: turn the control points into a smooth closed loop and
// answer "where on the track is this point?" for cars, laps and the HUD.

import { CONTROL_POINTS, TRACK_HALF_WIDTH } from './config.js';

const SAMPLES_PER_SEGMENT = 42;

// Catmull-Rom interpolation of four control points at parameter t in [0, 1).
function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

// Sample the closed loop into evenly usable points with cumulative distance.
function buildSpine() {
  const n = CONTROL_POINTS.length;
  const points = [];
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL_POINTS[(i - 1 + n) % n];
    const p1 = CONTROL_POINTS[i];
    const p2 = CONTROL_POINTS[(i + 1) % n];
    const p3 = CONTROL_POINTS[(i + 2) % n];
    for (let s = 0; s < SAMPLES_PER_SEGMENT; s++) {
      points.push(catmullRom(p0, p1, p2, p3, s / SAMPLES_PER_SEGMENT));
    }
  }
  const cum = [0];
  for (let i = 1; i <= points.length; i++) {
    const a = points[i - 1];
    const b = points[i % points.length];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  return { points, cum, total: cum[points.length] };
}

const spine = buildSpine();
export const TRACK_POINTS = spine.points;
export const TRACK_CUM = spine.cum;
export const TRACK_LENGTH = spine.total;
export const TRACK_POINT_COUNT = spine.points.length;

// Direction of travel at a spine index, as a unit vector.
export function trackDirection(index) {
  const a = TRACK_POINTS[index];
  const b = TRACK_POINTS[(index + 1) % TRACK_POINT_COUNT];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
}

// Heading angle (radians) of the track at a spine index.
export function trackAngle(index) {
  const d = trackDirection(index);
  return Math.atan2(d[1], d[0]);
}

// Position and heading at a distance along the loop (wraps around).
export function pointAtDistance(dist) {
  const d = ((dist % TRACK_LENGTH) + TRACK_LENGTH) % TRACK_LENGTH;
  let lo = 0;
  let hi = TRACK_POINT_COUNT;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (TRACK_CUM[mid] <= d) lo = mid; else hi = mid;
  }
  const p = TRACK_POINTS[lo];
  return { x: p[0], y: p[1], angle: trackAngle(lo), index: lo };
}

// How sharp the road ahead is: 0 on a straight, up to ~1 at the hairpin.
// Measured from the angle change over the next stretch of track.
export function curvatureAhead(index, lookahead) {
  const a = trackAngle(index);
  const b = trackAngle((index + lookahead) % TRACK_POINT_COUNT);
  let diff = b - a;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  return Math.abs(diff);
}

// Nearest spine point to (x, y), searching a window around a previous index
// (cheap per frame) or the whole loop when no hint is given.
export function nearestOnTrack(x, y, hintIndex = -1) {
  let best = -1;
  let bestDist = Infinity;
  const consider = (i) => {
    const p = TRACK_POINTS[i];
    const d = (p[0] - x) * (p[0] - x) + (p[1] - y) * (p[1] - y);
    if (d < bestDist) { bestDist = d; best = i; }
  };
  if (hintIndex < 0) {
    for (let i = 0; i < TRACK_POINT_COUNT; i++) consider(i);
  } else {
    const WINDOW = 30;
    for (let k = -WINDOW; k <= WINDOW; k++) {
      consider((hintIndex + k + TRACK_POINT_COUNT) % TRACK_POINT_COUNT);
    }
  }
  return { index: best, distance: Math.sqrt(bestDist), along: TRACK_CUM[best] };
}

// True while the point is on the asphalt (inside the half width plus a
// small kerb allowance).
export function isOnTrack(x, y, hintIndex = -1) {
  return nearestOnTrack(x, y, hintIndex).distance <= TRACK_HALF_WIDTH + 4;
}

// Signed progress of a car along the loop, wrapped to (-length/2, length/2],
// so forward motion is positive even across the start line.
export function progressDelta(fromIndex, toIndex) {
  let d = TRACK_CUM[toIndex] - TRACK_CUM[fromIndex];
  if (d > TRACK_LENGTH / 2) d -= TRACK_LENGTH;
  if (d < -TRACK_LENGTH / 2) d += TRACK_LENGTH;
  return d;
}
