// The sector: one star, seven planets on fixed orbits, a home station, and the
// starfield + nebulae behind them. Everything here is a pure function of the seed
// and the world clock, so a replay from the same seed paints the same sky.
import { PLANETS, STAR, STATION, WORLD } from './config.js';

/** Angular speed of an orbit: outer worlds crawl, inner worlds hurry. */
function orbitSpeed(orbitRadius) {
  return 0.028 * Math.sqrt(300 / orbitRadius);
}

export function createSystem(random) {
  const planets = PLANETS.map((def, index) => {
    const startAngle = random.range(0, Math.PI * 2);
    return {
      ...def,
      index,
      angle0: startAngle,
      angularSpeed: orbitSpeed(def.orbit),
      // Fixed surface marks, so a planet keeps its face as it orbits.
      craters: Array.from({ length: 5 }, () => ({
        a: random.range(0, Math.PI * 2),
        d: random.range(0.15, 0.7),
        r: random.range(0.12, 0.3),
      })),
      bands: def.kind === 'Gas' ? [0.25, 0.5, 0.75] : [],
      discovered: false,
      scanned: false,
    };
  });
  // Spread the starting angles so the first frame already shows the whole system.
  const spread = [0.4, 2.2, 4.4, 1.2, 5.4, 3.1, 5.9];
  planets.forEach((p, i) => { p.angle0 = spread[i]; });

  const stars = Array.from({ length: 420 }, () => ({
    x: random.range(0, WORLD.width),
    y: random.range(0, WORLD.height),
    r: random.range(0.6, 2.2),
    tw: random.range(0, Math.PI * 2),
  }));
  const nebulae = [
    { x: 600, y: 500, r: 420, color: '88,60,160' },
    { x: 2900, y: 1900, r: 520, color: '30,90,140' },
    { x: 2400, y: 420, r: 380, color: '160,60,90' },
    { x: 900, y: 2100, r: 460, color: '40,110,90' },
  ];
  return { planets, stars, nebulae, star: STAR, station: STATION };
}

/** Where a planet is at world time `t` (seconds). */
export function planetPosition(planet, t) {
  const a = planet.angle0 + planet.angularSpeed * t;
  return {
    x: STAR.x + Math.cos(a) * planet.orbit,
    y: STAR.y + Math.sin(a) * planet.orbit,
    angle: a,
  };
}

/** The nearest planet inside `range` of (x, y) at time `t`, or null. */
export function nearestPlanet(system, x, y, t, range) {
  let best = null;
  let bestD = range;
  for (const planet of system.planets) {
    const pos = planetPosition(planet, t);
    const d = Math.hypot(pos.x - x, pos.y - y) - planet.size;
    if (d < bestD) { bestD = d; best = { planet, pos, distance: d }; }
  }
  return best;
}
