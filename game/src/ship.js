// Voidlight Expedition — the survey ship.
// Thrust accelerates, drag bleeds speed, so the ship drifts the way a real
// ship would: cut thrust and you keep gliding. Boost is faster and thirstier.

import { SECTOR, SHIP_TUNING } from './config.js';

export function createShip(sector) {
  return {
    x: SECTOR.width / 2,
    y: SECTOR.height / 2 + 520,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fuel: SHIP_TUNING.fuelMax,
    fuelMax: SHIP_TUNING.fuelMax,
    hull: SHIP_TUNING.hullMax,
    hullMax: SHIP_TUNING.hullMax,
    cargoMax: SHIP_TUNING.cargoMax,
    thrust: SHIP_TUNING.thrust,
    scanRange: 520,
    upgrades: { tank: 1, scanner: 1, hull: 1, engine: 1, cargo: 1 },
    thrusting: false,
    boosting: false,
    speed: 0,
  };
}

// input: { turn: -1 | 0 | 1, thrust: boolean, boost: boolean }
export function stepShip(ship, input, dt) {
  ship.angle += input.turn * 3.4 * dt;
  ship.thrusting = false;
  ship.boosting = false;
  if (input.thrust && ship.fuel > 0) {
    const boost = input.boost && ship.fuel > 1;
    const accel = ship.thrust * (boost ? 1.9 : 1);
    ship.vx += Math.cos(ship.angle) * accel * dt;
    ship.vy += Math.sin(ship.angle) * accel * dt;
    ship.fuel = Math.max(0, ship.fuel - (boost ? 6 : 1.6) * dt);
    ship.thrusting = true;
    ship.boosting = boost;
  }
  const drag = Math.exp(-0.35 * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > 420) {
    ship.vx = (ship.vx / speed) * 420;
    ship.vy = (ship.vy / speed) * 420;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(40, Math.min(6360, ship.x));
  ship.y = Math.max(40, Math.min(4160, ship.y));
  ship.speed = Math.hypot(ship.vx, ship.vy);
  return ship;
}

export function damageShip(ship, amount) {
  ship.hull = Math.max(0, ship.hull - amount);
  return ship.hull <= 0;
}

export function applyUpgrade(ship, upgrade, tier) {
  if (tier.fuelMax !== undefined) {
    const gain = tier.fuelMax - ship.fuelMax;
    ship.fuelMax = tier.fuelMax;
    ship.fuel = Math.min(ship.fuel + gain, tier.fuelMax);
  }
  if (tier.range !== undefined) ship.scanRange = tier.range;
  if (tier.hullMax !== undefined) {
    ship.hullMax = tier.hullMax;
    ship.hull = tier.hullMax;
  }
  if (tier.thrust !== undefined) ship.thrust = tier.thrust;
  if (tier.cargoMax !== undefined) ship.cargoMax = tier.cargoMax;
  ship.upgrades[upgrade.id] = tier.level;
  return ship;
}
