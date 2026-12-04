// Voidlight Expedition — the sector itself.
// buildSector lays out one deterministic sector: planets on a loose ring so
// the route is a decision, stations near the middle, asteroid belts between
// planets, anomalies off the beaten path, and the Starfall Relic far out,
// hidden until a deep scan finds it.

import { ANOMALIES, ASTEROID_COUNT, PLANETS, SECTOR, STAR_COUNT, STATIONS } from './config.js';
import { mulberry32, range } from './random.js';

export function buildSector(seed) {
  const rng = mulberry32(seed);
  const cx = SECTOR.width / 2;
  const cy = SECTOR.height / 2;

  const stars = [];
  for (let i = 0; i < STAR_COUNT; i += 1) {
    stars.push({
      x: rng() * SECTOR.width,
      y: rng() * SECTOR.height,
      layer: 1 + Math.floor(rng() * 3),
      size: 0.6 + rng() * 1.8,
      twinkle: rng() * Math.PI * 2,
    });
  }

  const nebulae = [];
  const nebulaColors = ['#2a1a5e', '#0e3a4a', '#4a1a3a', '#1a3a2a'];
  for (let i = 0; i < 9; i += 1) {
    nebulae.push({
      x: rng() * SECTOR.width,
      y: rng() * SECTOR.height,
      radius: 320 + rng() * 420,
      color: nebulaColors[i % nebulaColors.length],
    });
  }

  // Planets sit on a ring around the sector centre, each nudged so no two
  // routes are ever the same distance apart.
  const planets = PLANETS.map((def, index) => {
    const angle = (index / PLANETS.length) * Math.PI * 2 + range(rng, -0.22, 0.22);
    const distance = 1250 + (index % 2) * 380 + range(rng, -120, 120);
    return {
      ...def,
      x: cx + Math.cos(angle) * distance,
      y: cy + Math.sin(angle) * distance * 0.78,
      angle,
      charted: false,
      visited: false,
      discoveredAt: null,
    };
  });

  const stations = STATIONS.map((def, index) => {
    const angle = range(rng, 0, Math.PI * 2);
    const distance = 420 + index * 260;
    return {
      ...def,
      x: cx + Math.cos(angle + 1.1) * distance,
      y: cy + Math.sin(angle + 1.1) * distance * 0.8,
      radius: 34,
    };
  });

  const asteroids = [];
  for (let i = 0; i < ASTEROID_COUNT; i += 1) {
    // Belts cluster between neighbouring planets, so mining is a detour.
    const home = planets[i % planets.length];
    const angle = range(rng, 0, Math.PI * 2);
    const distance = home.radius + 130 + rng() * 260;
    asteroids.push({
      x: home.x + Math.cos(angle) * distance,
      y: home.y + Math.sin(angle) * distance,
      radius: 10 + rng() * 16,
      spin: range(rng, -0.6, 0.6),
      angle: range(rng, 0, Math.PI * 2),
      ore: 8,
      mined: false,
    });
  }

  const anomalies = ANOMALIES.map((def, index) => {
    const angle = (index / ANOMALIES.length) * Math.PI * 2 + 0.6;
    const distance = 1650 + (index % 3) * 240;
    return {
      ...def,
      x: cx + Math.cos(angle) * distance,
      y: cy + Math.sin(angle) * distance * 0.82,
      radius: 22,
      found: false,
      revealed: false,
    };
  });

  // The relic hides far from every planet, past the outer ring.
  const relicAngle = range(rng, 0, Math.PI * 2);
  const relic = {
    name: 'Starfall Relic',
    x: cx + Math.cos(relicAngle) * 1980,
    y: cy + Math.sin(relicAngle) * 1560,
    radius: 26,
    found: false,
    revealed: false,
    blurb: 'A monument older than the sector, still warm to the touch.',
  };

  return { seed, stars, nebulae, planets, stations, asteroids, anomalies, relic };
}

export function distance(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return Math.hypot(dx, dy);
}

export function nearestPlanet(sector, x, y) {
  let best = null;
  let bestDistance = Infinity;
  for (const planet of sector.planets) {
    const d = distance(x, y, planet.x, planet.y) - planet.radius;
    if (d < bestDistance) {
      bestDistance = d;
      best = planet;
    }
  }
  return { planet: best, edgeDistance: bestDistance };
}

export function nearestStation(sector, x, y) {
  let best = null;
  let bestDistance = Infinity;
  for (const station of sector.stations) {
    const d = distance(x, y, station.x, station.y) - station.radius;
    if (d < bestDistance) {
      bestDistance = d;
      best = station;
    }
  }
  return { station: best, edgeDistance: bestDistance };
}

export function chartedCount(sector) {
  return sector.planets.filter((planet) => planet.charted).length;
}
