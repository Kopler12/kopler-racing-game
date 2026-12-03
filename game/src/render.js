// Rendering — everything the eye sees: grass, asphalt, kerbs, the cars,
// smoke, dust and speed streaks. One clear job: draw the current race
// state onto the canvas, with the interface kept off the road.

import { TRACK_HALF_WIDTH, TRACK_NAME, VIEW_W, VIEW_H } from './config.js';
import { TRACK_POINTS, TRACK_POINT_COUNT, trackAngle } from './track.js';

// Fixed scenery, placed once so the frame is identical every run.
const TREES = [
  [150, 120, 26], [950, 90, 30], [1180, 720, 24], [90, 420, 28],
  [620, 470, 22], [880, 620, 26], [180, 700, 24], [1050, 90, 22],
  [560, 90, 24], [1210, 180, 26], [90, 220, 22], [760, 740, 24],
];
const TIRE_STACKS = [
  [240, 420], [1010, 480], [880, 260], [430, 620],
];

function drawGrass(ctx) {
  ctx.fillStyle = '#3d8b4f';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Mow stripes: alternating bands of grass so the infield reads at a glance.
  ctx.fillStyle = '#37834a';
  for (let i = 0; i < 8; i++) {
    if (i % 2 === 0) ctx.fillRect(0, i * 100, VIEW_W, 50);
  }
}

function strokeSpine(ctx, width, style) {
  ctx.beginPath();
  ctx.moveTo(TRACK_POINTS[0][0], TRACK_POINTS[0][1]);
  for (let i = 1; i < TRACK_POINT_COUNT; i++) ctx.lineTo(TRACK_POINTS[i][0], TRACK_POINTS[i][1]);
  ctx.closePath();
  ctx.lineWidth = width;
  ctx.strokeStyle = style;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}

function drawTrack(ctx) {
  // Kerb halo, then asphalt, then white edge lines.
  strokeSpine(ctx, TRACK_HALF_WIDTH * 2 + 16, '#c94f43');
  strokeSpine(ctx, TRACK_HALF_WIDTH * 2, '#3a3f4a');
  strokeSpine(ctx, TRACK_HALF_WIDTH * 2 - 4, '#434a58');
  // Centre dashes down the racing line.
  ctx.setLineDash([26, 30]);
  strokeSpine(ctx, 3, 'rgba(255, 255, 255, 0.35)');
  ctx.setLineDash([]);
  // Edge lines.
  drawKerbs(ctx);
  drawStartLine(ctx);
}

function drawKerbs(ctx) {
  // Red-white blocks hugging both edges of the two slowest corners:
  // the hairpin and turn 1. They are the visual cue to brake early.
  // Spine indices: turn 1 runs ~90-160, the hairpin ~470-560.
  const kerbRuns = [[90, 160], [470, 560]];
  for (const [from, to] of kerbRuns) {
    for (let i = from; i < to; i += 4) {
      const p = TRACK_POINTS[i % TRACK_POINT_COUNT];
      const a = trackAngle(i % TRACK_POINT_COUNT);
      const nx = -Math.sin(a);
      const ny = Math.cos(a);
      ctx.fillStyle = Math.floor(i / 4) % 2 === 0 ? '#d23c2e' : '#f2f2f2';
      for (const side of [1, -1]) {
        ctx.beginPath();
        ctx.arc(p[0] + nx * (TRACK_HALF_WIDTH + 6) * side, p[1] + ny * (TRACK_HALF_WIDTH + 6) * side, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawStartLine(ctx) {
  // Checkered start/finish line across the bottom straight.
  const p = TRACK_POINTS[0];
  const a = trackAngle(0);
  const nx = -Math.sin(a);
  const ny = Math.cos(a);
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  const squares = 12;
  for (let i = 0; i < squares; i++) {
    for (let j = 0; j < 2; j++) {
      const across = -TRACK_HALF_WIDTH + (i + 0.5) * ((TRACK_HALF_WIDTH * 2) / squares);
      const along = (j - 0.5) * 7;
      ctx.fillStyle = (i + j) % 2 === 0 ? '#f5f5f5' : '#151515';
      ctx.fillRect(
        p[0] + nx * across + dx * along - 4,
        p[1] + ny * across + dy * along - 4,
        8, 8,
      );
    }
  }
}

function drawScenery(ctx) {
  for (const [x, y, r] of TREES) {
    ctx.fillStyle = '#2c6e3c';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#35854a';
    ctx.beginPath();
    ctx.arc(x - r * 0.25, y - r * 0.25, r * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const [x, y] of TIRE_STACKS) {
    ctx.fillStyle = '#22252c';
    ctx.beginPath();
    ctx.arc(x, y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a3f4a';
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Track name board on the infield, so the circuit is named in the frame.
  // It sits in the upper infield, clear of the countdown and results text.
  ctx.save();
  ctx.translate(640, 250);
  ctx.fillStyle = 'rgba(20, 24, 32, 0.85)';
  ctx.beginPath();
  ctx.roundRect(-150, -26, 300, 52, 10);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(TRACK_NAME, 0, 1);
  ctx.restore();
}

// One car, top-down: body, nose stripe, roof, windshield, wheels and its
// number, so each rival reads by silhouette and colour at a glance.
export function drawCar(ctx, car) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  const L = 34;
  const W = 18;
  // Wheels.
  ctx.fillStyle = '#101216';
  const wheelW = 7;
  const wheelH = 4.5;
  ctx.fillRect(-L / 2 + 3, -W / 2 - 2, wheelW, wheelH);
  ctx.fillRect(L / 2 - 10, -W / 2 - 2, wheelW, wheelH);
  ctx.fillRect(-L / 2 + 3, W / 2 - 2, wheelW, wheelH);
  ctx.fillRect(L / 2 - 10, W / 2 - 2, wheelW, wheelH);
  // Body.
  ctx.fillStyle = car.color;
  ctx.beginPath();
  ctx.roundRect(-L / 2, -W / 2, L, W, 6);
  ctx.fill();
  // Nose stripe and spoiler.
  ctx.fillStyle = car.dark;
  ctx.fillRect(L / 2 - 8, -W / 2 + 2, 5, W - 4);
  ctx.fillRect(-L / 2 - 2, -W / 2 - 1, 4, W + 2);
  // Windshield and roof.
  ctx.fillStyle = 'rgba(20, 28, 40, 0.9)';
  ctx.fillRect(2, -W / 2 + 3, 7, W - 6);
  ctx.fillStyle = car.dark;
  ctx.beginPath();
  ctx.roundRect(-8, -W / 2 + 4, 9, W - 8, 3);
  ctx.fill();
  // Number on the roof, readable from above.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(car.number), -3.5, 0.5);
  ctx.restore();
}

// Speed streaks: short white lines trailing fast cars, so speed reads
// without sound.
function drawSpeedLines(ctx, cars) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.lineWidth = 2;
  for (const car of cars) {
    const speed = Math.hypot(car.vx, car.vy);
    if (speed < 380) continue;
    const fx = Math.cos(car.angle);
    const fy = Math.sin(car.angle);
    for (let i = 0; i < 3; i++) {
      const side = (i - 1) * 12;
      const nx = -fy;
      const ny = fx;
      const bx = car.x - fx * 26 + nx * side;
      const by = car.y - fy * 26 + ny * side;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx - fx * 22, by - fy * 22);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.kind === 'smoke'
      ? `rgba(235, 235, 235, ${0.42 * alpha})`
      : p.kind === 'dust'
        ? `rgba(190, 170, 120, ${0.5 * alpha})`
        : `rgba(255, 200, 80, ${0.8 * alpha})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (1 + (1 - alpha) * 0.9), 0, Math.PI * 2);
    ctx.fill();
  }
}

// The whole frame: world first, then cars, then particles and speed lines.
export function drawWorld(ctx, cars, particles) {
  drawGrass(ctx);
  drawTrack(ctx);
  drawScenery(ctx);
  for (const car of cars) drawCar(ctx, car);
  drawParticles(ctx, particles);
  drawSpeedLines(ctx, cars);
}
