// Ember Coast Rush — shared tuning and world constants.
// One clear job: every number the rest of the game reads lives here,
// so balancing the race means editing this file and nothing else.

export const VIEW_W = 1280;
export const VIEW_H = 800;

export const GAME_NAME = 'Ember Coast Rush';
export const TRACK_NAME = 'Koral Bay Circuit';
export const TOTAL_LAPS = 3;

// How wide the asphalt is, in pixels. The kerbs sit just outside it.
export const TRACK_HALF_WIDTH = 46;

// Player feel: acceleration, braking and top speed in pixels per second.
export const PLAYER = {
  accel: 430,
  brake: 760,
  reverseAccel: 260,
  maxSpeed: 505,
  maxReverse: 140,
  // Steering authority at standstill and at full speed.
  steerLow: 2.9,
  steerHigh: 1.55,
  // Grip pulls the velocity back onto the car's nose; lower grip = more slide.
  gripRoad: 7.5,
  gripGrass: 3.2,
  gripDrift: 2.4,
  // Above this speed, hard steering breaks traction and the car drifts.
  driftSpeed: 300,
};

// Speed shown on the HUD: pixels per second scaled to a believable km/h.
export const KMH_PER_PX = 0.55;

// The circuit's spine, traversed clockwise. The start/finish straight is
// the bottom leg; the S-curve snakes through the middle band and the tight
// left-hander after it is the hairpin that rewards braking early.
export const CONTROL_POINTS = [
  [300, 685], // start / finish, heading east
  [700, 690], // bottom straight
  [1000, 665], // turn 1 entry
  [1125, 520], // right sweeper
  [1100, 300], // right side
  [990, 190], // top-right
  [620, 165], // top straight
  [360, 180], // top-left
  [285, 300], // left side down, S-curve entry
  [480, 360], // S-curve: sweep right
  [700, 330], // S-curve: sweep back left
  [880, 400], // S-curve: dive right-down
  [760, 500], // hairpin entry, brake here
  [520, 520], // hairpin leg, heading west
  [340, 560], // hairpin exit, curling down
];

// The four cars. The player is Ember; the three rivals each have their own
// colour, number, top speed and cornering nerve, so the field drives
// differently and stays close for a whole race.
export const CARS = [
  { name: 'Ember', number: 7, color: '#ff5a1f', dark: '#c73a08', isPlayer: true },
  { name: 'Aqua', number: 12, color: '#19b8a6', dark: '#0d7d71', topSpeed: 492, nerve: 0.94 },
  { name: 'Lime', number: 23, color: '#7ed321', dark: '#4d8f0e', topSpeed: 478, nerve: 0.88 },
  { name: 'Violet', number: 44, color: '#8b5cf6', dark: '#5b34b8', topSpeed: 462, nerve: 0.82 },
];

// Grid slots behind the start line: [progress offset, lateral offset].
export const GRID_SLOTS = [
  { back: 46, side: -24 },
  { back: 46, side: 24 },
  { back: 92, side: -24 },
  { back: 92, side: 24 },
];

export const COUNTDOWN_SECONDS = 3;
