// Voidlight Expedition — scanning, mining, visiting and trading.
// These are the verbs that make exploration pay: scan to reveal what is
// near, mine asteroids for ore, visit planets to chart them, and trade at
// stations to keep flying further.

import { MINING, MISSION, SCAN } from './config.js';
import { distance } from './world.js';

// A scan pings everything in range and writes what it finds to the log.
// Returns the list of new discoveries, each { kind, name, blurb }.
export function scanSector(sector, ship, log) {
  const found = [];
  for (const planet of sector.planets) {
    if (!planet.charted && distance(ship.x, ship.y, planet.x, planet.y) <= ship.scanRange + planet.radius) {
      planet.charted = true;
      found.push({ kind: 'planet', name: planet.name, blurb: planet.blurb });
    }
  }
  for (const anomaly of sector.anomalies) {
    if (!anomaly.found && distance(ship.x, ship.y, anomaly.x, anomaly.y) <= ship.scanRange) {
      anomaly.found = true;
      anomaly.revealed = true;
      found.push({ kind: 'anomaly', name: anomaly.name, blurb: anomaly.blurb });
    }
  }
  const relic = sector.relic;
  if (!relic.found && distance(ship.x, ship.y, relic.x, relic.y) <= ship.scanRange) {
    relic.found = true;
    relic.revealed = true;
    found.push({ kind: 'relic', name: relic.name, blurb: relic.blurb });
  }
  for (const item of found) log(item);
  return found;
}

// Hold the mining beam on an asteroid inside range: ore flows until the
// rock is spent or the hold is full. Returns ore gained this tick.
export function mineAsteroid(sector, ship, cargo, dt) {
  let gained = 0;
  for (const rock of sector.asteroids) {
    if (rock.mined || rock.ore <= 0) continue;
    if (distance(ship.x, ship.y, rock.x, rock.y) > MINING.range + rock.radius) continue;
    const room = ship.cargoMax - cargo.ore;
    if (room <= 0) break;
    const take = Math.min(MINING.orePerSecond * dt, rock.ore, room);
    rock.ore -= take;
    gained += take;
    if (rock.ore <= 0) rock.mined = true;
    break; // one rock at a time
  }
  return gained;
}

// Fly close and slow to a planet to land the survey: charting it banks its
// ore and data and writes the discovery to the log.
export function visitPlanet(sector, ship, state, log) {
  for (const planet of sector.planets) {
    if (planet.visited) continue;
    const d = distance(ship.x, ship.y, planet.x, planet.y);
    if (d < planet.radius + 46 && ship.speed < 60) {
      planet.visited = true;
      planet.charted = true;
      state.ore += planet.ore;
      state.data += planet.data;
      log({ kind: 'planet', name: planet.name, blurb: `Surveyed ${planet.name}: +${planet.ore} ore, +${planet.data} data. ${planet.blurb}` });
      return planet;
    }
  }
  return null;
}

// Docking at a station opens the trade menu; the menu itself lives in game.js.
export function nearStation(sector, ship) {
  for (const station of sector.stations) {
    if (distance(ship.x, ship.y, station.x, station.y) < station.radius + 60 && ship.speed < 60) return station;
  }
  return null;
}

export function scanCooldown() {
  return SCAN.cooldownSeconds;
}

export function sellPrices() {
  return { ore: MISSION.orePrice, data: MISSION.dataPrice };
}
