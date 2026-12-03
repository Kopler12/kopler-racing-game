// HUD and overlays — lap, position, speed, lap times, minimap, and the
// title, countdown and results screens. One clear job: turn race state
// into readable interface, kept off the road.

import { GAME_NAME, KMH_PER_PX, TOTAL_LAPS, TRACK_NAME, VIEW_W, VIEW_H } from './config.js';
import { TRACK_POINTS, TRACK_POINT_COUNT } from './track.js';

export function formatTime(ms) {
  if (ms === null || ms === undefined) return '--:--.---';
  const total = Math.max(0, Math.floor(ms));
  const minutes = Math.floor(total / 60000);
  const seconds = Math.floor((total % 60000) / 1000);
  const millis = total % 1000;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(millis).padStart(3, '0')}`;
}

function ordinal(n) {
  if (n === 1) return '1st';
  if (n === 2) return '2nd';
  if (n === 3) return '3rd';
  return `${n}th`;
}

// Top bar: lap, position, speed, current lap time and best lap.
export function drawHud(ctx, player, position, raceMs, cars) {
  ctx.save();
  // Translucent bar across the top, clear of the track below it.
  ctx.fillStyle = 'rgba(16, 20, 28, 0.82)';
  ctx.beginPath();
  ctx.roundRect(10, 10, VIEW_W - 20, 64, 12);
  ctx.fill();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`LAP ${Math.min(player.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 28, 34);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#9fb0c3';
  ctx.fillText(TRACK_NAME, 28, 58);

  ctx.textAlign = 'center';
  ctx.fillStyle = position === 1 ? '#ffd166' : '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(ordinal(position), 330, 36);
  ctx.fillStyle = '#9fb0c3';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('POSITION', 330, 58);

  const kmh = Math.round(Math.abs(player.speed) * KMH_PER_PX);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(`${kmh}`, 560, 34);
  ctx.fillStyle = '#9fb0c3';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('km/h', 560, 58);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(formatTime(raceMs - player.lapStart), 850, 30);
  ctx.fillStyle = '#9fb0c3';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`BEST  ${formatTime(player.bestLapMs)}`, 850, 54);

  // Last lap, small, at the bar's right end.
  ctx.fillStyle = '#9fb0c3';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`LAST  ${formatTime(player.lastLapMs)}`, 1000, 42);
  ctx.restore();

  drawMinimap(ctx, cars, player);
}

function drawMinimap(ctx, cars, player) {
  const scale = 0.115;
  const mw = VIEW_W * scale;
  const mh = VIEW_H * scale;
  const x0 = VIEW_W - mw - 16;
  const y0 = VIEW_H - mh - 16;
  ctx.save();
  ctx.fillStyle = 'rgba(16, 20, 28, 0.8)';
  ctx.beginPath();
  ctx.roundRect(x0 - 8, y0 - 8, mw + 16, mh + 16, 10);
  ctx.fill();
  ctx.strokeStyle = '#5a6270';
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let i = 0; i < TRACK_POINT_COUNT; i++) {
    const p = TRACK_POINTS[i];
    const px = x0 + p[0] * scale;
    const py = y0 + p[1] * scale;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
  for (const car of cars) {
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.arc(x0 + car.x * scale, y0 + car.y * scale, car.isPlayer ? 5 : 4, 0, Math.PI * 2);
    ctx.fill();
    if (car.isPlayer) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Big centre countdown number: 3, 2, 1, then GO!
export function drawCountdown(ctx, number) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 150px system-ui, sans-serif';
  ctx.fillStyle = number === 'GO!' ? '#7ed321' : '#ffd166';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 24;
  ctx.fillText(number, VIEW_W / 2, VIEW_H / 2 - 20);
  ctx.restore();
}

function overlayPanel(ctx, title, lines, hint) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 14, 22, 0.86)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(title, VIEW_W / 2, 220);
  ctx.fillStyle = '#ffffff';
  ctx.font = '22px system-ui, sans-serif';
  let y = 300;
  for (const line of lines) {
    ctx.fillText(line, VIEW_W / 2, y);
    y += 36;
  }
  if (hint) {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(hint, VIEW_W / 2, y + 30);
  }
  ctx.restore();
}

export function drawTitle(ctx) {
  overlayPanel(ctx, GAME_NAME, [
    TRACK_NAME + '  •  3 laps  •  4 cars',
    'Beat Aqua, Lime and Violet to the finish line.',
    'Brake early for the hairpin — the S-curve rewards a clean line.',
    '',
    'Drive: Arrow keys or WASD  •  Brake: Down / S  •  Drift: Space',
    'Mouse: click START to race, R to restart after the finish.',
  ], 'Press ENTER or click START');
}

export function drawResults(ctx, standings, player) {
  const lines = standings.map((car, i) => {
    const time = car.finishTime === null ? '—' : formatTime(car.finishTime);
    const best = car.bestLapMs === null ? '' : `   best ${formatTime(car.bestLapMs)}`;
    return `${ordinal(i + 1)}   #${car.number} ${car.name}   ${time}${best}`;
  });
  const playerPlace = standings.indexOf(player) + 1;
  overlayPanel(
    ctx,
    playerPlace === 1 ? 'YOU WIN!' : 'RACE OVER',
    [`${TRACK_NAME} — ${TOTAL_LAPS} laps`, '', ...lines],
    'Press R or click to race again',
  );
}
