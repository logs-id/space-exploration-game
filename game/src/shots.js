// The staged scenes behind ?shot=start|scan|discover|summary. Each one plays the
// real game forward from a fresh start for a fixed number of steps, flown by an
// autopilot that steers, brakes and scans like a careful player, so every frame
// is what a real mission looks like and the same seed always gives the same frame.
import { SCAN, STEP } from './config.js';
import { planetPosition } from './system.js';
import { resetWorld, startRun, stepWorld, SCREEN_PLAY, IDLE_INPUT } from './world.js';
import { shipSpeed } from './ship.js';

const SAMPLE = STEP;

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/** The next world worth visiting: the nearest uncharted planet, or the station when the tanks run low. */
function pickTarget(world) {
  const ship = world.ship;
  const station = world.system.station;
  const toStation = Math.hypot(ship.x - station.x, ship.y - station.y);
  if (ship.fuel < 30 && toStation > 160) return { x: station.x, y: station.y, station: true };
  let best = null;
  let bestD = Infinity;
  for (const planet of world.system.planets) {
    if (planet.discovered) continue;
    const pos = planetPosition(planet, world.time);
    const d = Math.hypot(pos.x - ship.x, pos.y - ship.y);
    if (d < bestD) { bestD = d; best = { x: pos.x, y: pos.y, planet, radius: planet.size }; }
  }
  return best;
}

/** Fly toward the target, braking to a stop beside it, and scan when in range. */
function autopilot(world) {
  const ship = world.ship;
  const input = { left: false, right: false, thrust: false, brake: false, scan: false };
  const target = pickTarget(world);
  if (!target) return input;
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  const desired = Math.atan2(dy, dx);
  const diff = wrapAngle(desired - ship.angle);
  if (diff < -0.08) input.left = true;
  if (diff > 0.08) input.right = true;

  // Approach speed: fast far away, a crawl up close.
  const wantSpeed = target.station ? 200 : Math.min(320, Math.max(45, dist * 0.4));
  const speed = shipSpeed(ship);
  if (Math.abs(diff) < 0.6 && speed < wantSpeed && dist > (target.radius ?? 0) + 60) input.thrust = true;
  if (speed > wantSpeed + 20) input.brake = true;

  // Scan when a planet is in range and the ship has nearly stopped beside it.
  if (!target.station && dist - (target.radius ?? 0) < SCAN.range - 30 && speed < 90) {
    input.scan = true;
    input.thrust = false;
    if (speed > 40) input.brake = true;
  }
  return input;
}

function simulate(world, seconds, stopWhen) {
  const steps = Math.ceil(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    stepWorld(world, autopilot(world), SAMPLE);
    if (stopWhen && stopWhen(world)) return true;
  }
  return false;
}

/**
 * Set `world` to the named scene and return the screen to draw. The world is
 * reset first, so scenes never leak into each other.
 */
export function stageShot(name, world, random) {
  resetWorld(world, random);
  if (name === 'scan') {
    startRun(world);
    world.screen = SCREEN_PLAY;
    simulate(world, 240, (w) => w.scanner.target && w.scanner.progress >= 0.5);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'discover') {
    startRun(world);
    world.screen = SCREEN_PLAY;
    simulate(world, 240, (w) => w.discoveries >= 1);
    // Let the banner and the result card settle for a beat.
    for (let i = 0; i < 30; i += 1) stepWorld(world, IDLE_INPUT, SAMPLE);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'summary') {
    startRun(world);
    world.screen = SCREEN_PLAY;
    simulate(world, 600, (w) => w.discoveries >= 4);
    world.cameraMode = 'overview';
    return { screen: SCREEN_PLAY };
  }
  // start: the title over the whole sector, a few seconds in.
  world.time = 8;
  return { screen: 'title' };
}
