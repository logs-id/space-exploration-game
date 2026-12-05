// Scanning: hold near a planet and the surveyor reads it. A scan that finishes
// on an uncharted world logs a discovery, pays minerals, and tops the fuel up
// with salvage. Scanning costs a little fuel to start.
import { SCAN } from './config.js';
import { nearestPlanet } from './system.js';

export function createScanner() {
  return { target: null, progress: 0, result: null, resultUntil: 0 };
}

/**
 * Advance the scanner one step. `wantScan` is true while the player (or the
 * autopilot) holds the scan key. Returns 'discovered' | 'scanned' | null.
 */
export function stepScanner(scanner, system, ship, time, dt, wantScan) {
  // A finished result card lingers, then clears itself.
  if (scanner.result && time > scanner.resultUntil) scanner.result = null;
  const near = nearestPlanet(system, ship.x, ship.y, time, SCAN.range);
  if (!wantScan || !near) {
    if (scanner.target) { scanner.target = null; scanner.progress = 0; }
    return null;
  }
  if (scanner.target !== near.planet) {
    scanner.target = near.planet;
    scanner.progress = 0;
    ship.fuel = Math.max(0, ship.fuel - SCAN.scanBurn);
  }
  scanner.progress += dt / SCAN.durationSeconds;
  if (scanner.progress < 1) return null;
  const planet = scanner.target;
  scanner.target = null;
  scanner.progress = 0;
  const first = !planet.discovered;
  planet.scanned = true;
  if (first) {
    planet.discovered = true;
    ship.minerals += planet.value;
    ship.credits += planet.value * 2;
    ship.fuel = Math.min(100, ship.fuel + SCAN.discoveryFuelBonus);
  }
  scanner.result = { planet, first, until: time + 4 };
  scanner.resultUntil = time + 4;
  return first ? 'discovered' : 'scanned';
}
