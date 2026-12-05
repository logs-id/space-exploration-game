// The world: one state object, one fixed step. Screens: title, play, paused,
// complete (every planet charted), stranded (out of fuel, adrift).
import { REFUEL_PER_SECOND, REFUEL_RANGE, SHIP, STEP } from './config.js';
import { createShip, stepShip, shipSpeed } from './ship.js';
import { createSystem, planetPosition } from './system.js';
import { createScanner, stepScanner } from './scan.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_COMPLETE = 'complete';
export const SCREEN_STRANDED = 'stranded';

export const EVENT_DISCOVER = 1;
export const EVENT_SCAN = 2;
export const EVENT_COMPLETE = 4;
export const EVENT_STRANDED = 8;

const IDLE_INPUT = { left: false, right: false, thrust: false, brake: false, scan: false };

export function createWorld(random) {
  const system = createSystem(random);
  const ship = createShip(system.station.x, system.station.y - 90);
  const world = {
    system,
    ship,
    scanner: createScanner(),
    time: 0,
    screen: SCREEN_TITLE,
    log: [],
    banner: null,
    selected: null,
    cameraMode: null,
    discoveries: 0,
    best: 0,
    stranded: false,
  };
  logEntry(world, 'Misi: petakan 7 planet di Sektor Bima.', 'info');
  return world;
}

export function resetWorld(world, random) {
  const fresh = createWorld(random);
  Object.assign(world, fresh);
}

export function logEntry(world, text, kind = 'info') {
  world.log.unshift({ t: world.time, text, kind });
  if (world.log.length > 6) world.log.length = 6;
}

function formatClock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function missionClock(world) {
  return formatClock(world.time);
}

/** One fixed step of play. `input` is the live keys; returns an event bitmask. */
export function stepWorld(world, input, dt = STEP) {
  if (world.screen !== SCREEN_PLAY) return 0;
  let events = 0;
  world.time += dt;
  const ship = world.ship;

  stepShip(ship, input, dt);

  // Keep the ship inside the sector; the edge pushes back softly.
  const m = 60;
  if (ship.x < m) { ship.x = m; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > 3600 - m) { ship.x = 3600 - m; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < m) { ship.y = m; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > 2600 - m) { ship.y = 2600 - m; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Docked at the home station, the tanks fill again.
  const station = world.system.station;
  const docked = Math.hypot(ship.x - station.x, ship.y - station.y) < REFUEL_RANGE;
  if (docked && ship.fuel < SHIP.fuelMax) {
    ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + REFUEL_PER_SECOND * dt);
  }

  const scanEvent = stepScanner(world.scanner, world.system, ship, world.time, dt, input.scan);
  if (scanEvent === 'discovered') {
    events |= EVENT_DISCOVER;
    world.discoveries += 1;
    const planet = world.scanner.result.planet;
    logEntry(world, `Menemukan ${planet.name} — ${planet.blurb} (+${planet.value} mineral)`, 'discover');
    world.banner = {
      title: `★ PENEMUAN BARU: ${planet.name.toUpperCase()} ★`,
      sub: `${planet.kind} · ${planet.blurb} · +${planet.value} mineral, +${planet.value * 2} kredit`,
      until: world.time + 4,
    };
    if (world.discoveries >= world.system.planets.length) {
      events |= EVENT_COMPLETE;
      world.screen = SCREEN_COMPLETE;
      world.best = Math.max(world.best, ship.minerals);
      logEntry(world, 'Semua planet terpetakan — misi selesai!', 'complete');
    }
  } else if (scanEvent === 'scanned') {
    events |= EVENT_SCAN;
    const planet = world.scanner.result.planet;
    logEntry(world, `Memindai ulang ${planet.name} — sudah terpetakan.`, 'info');
  }

  if (world.banner && world.time > world.banner.until) world.banner = null;

  // Out of fuel and barely moving, far from the station: the mission strands.
  if (ship.fuel <= 0 && shipSpeed(ship) < 12 && !docked) {
    events |= EVENT_STRANDED;
    world.screen = SCREEN_STRANDED;
    world.best = Math.max(world.best, ship.minerals);
    logEntry(world, 'Bahan bakar habis — Kestrel terdampar di antariksa.', 'warn');
  }
  return events;
}

/** Start a fresh run from the title screen. */
export function startRun(world) {
  world.screen = SCREEN_PLAY;
  world.time = 0;
  logEntry(world, 'KSV Kestrel berangkat dari Stasiun Bima.', 'info');
  logEntry(world, 'Pindai setiap planet: dekati, tahan E.', 'info');
}

export { IDLE_INPUT };
