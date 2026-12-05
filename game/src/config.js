// Tunables for KESTREL: one place for every number the rest of the game reads.
export const STEP = 1 / 60;
export const WORLD = { width: 3600, height: 2600 };
export const STAR = { x: 1800, y: 1300, radius: 90 };
export const STATION = { x: 1420, y: 1300, radius: 34 };

export const SHIP = {
  radius: 16,
  thrustAccel: 300,
  turnSpeed: 3.4,
  maxSpeed: 400,
  dragPerSecond: 0.10,
  fuelMax: 100,
  thrustBurnPerSecond: 4,
  brakeDecel: 320,
};

export const SCAN = {
  range: 340,
  durationSeconds: 1.4,
  scanBurn: 2,
  discoveryFuelBonus: 10,
};

export const REFUEL_PER_SECOND = 30;
export const REFUEL_RANGE = 150;

export const PLANETS = [
  { name: 'Senja', kind: 'Batuan', orbit: 300, size: 26, color: '#c98a4b', dark: '#7a4e22', value: 12, blurb: 'planet batuan kaya besi' },
  { name: 'Pelangi', kind: 'Samudra', orbit: 430, size: 34, color: '#3f8fd2', dark: '#1d4f80', value: 18, blurb: 'lautan luas, es di kutub' },
  { name: 'Tumbara', kind: 'Gurun', orbit: 560, size: 30, color: '#d2a24b', dark: '#8a6420', value: 24, blurb: 'gurun berangin, reruntuhan kuno' },
  { name: 'Nusa', kind: 'Es', orbit: 700, size: 28, color: '#bfe3ea', dark: '#6d9aa8', value: 30, blurb: 'lapisan es, danau bawah tanah' },
  { name: 'Samudra', kind: 'Gas', orbit: 860, size: 52, color: '#d98a5f', dark: '#96522e', value: 40, blurb: 'raksasa gas, badai abadi' },
  { name: 'Kalani', kind: 'Hutan', orbit: 1010, size: 36, color: '#5da85f', dark: '#2e6b34', value: 55, blurb: 'hutan lebat, sinyal aneh' },
  { name: 'Aurora', kind: 'Anomali', orbit: 1160, size: 30, color: '#b678e0', dark: '#6a3a9e', value: 80, blurb: 'artefak asing berdenyut' },
];

export const BEST_KEY = 'kestrel-best-minerals';
export const VIEW = { width: 1280, height: 720 };
