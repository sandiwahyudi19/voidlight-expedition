// Voidlight Expedition — the game itself.
// Screens: title → play → (station menu / paused) → complete or stranded.
// The loop steps the ship, the scanner, mining, collisions and the win
// condition, and hands every frame to render.js.

import { MISSION, UPGRADES, VIEW } from './config.js';
import { createSoundBank } from './audio.js';
import { createShip, damageShip, stepShip, applyUpgrade } from './ship.js';
import { mineAsteroid, nearStation, scanSector, visitPlanet } from './scan.js';
import { buildSector, chartedCount, distance, nearestPlanet } from './world.js';
import { cameraFor, drawEnd, drawHint, drawHud, drawLog, drawMinimap, drawPaused, drawStationMenu, drawTitle, drawWorld } from './render.js';

const STEP = 1 / 60;

export function createGame(canvas, seed) {
  const sector = buildSector(seed);
  const ship = createShip(sector);
  const sounds = createSoundBank();
  const game = {
    canvas,
    ctx: canvas.getContext('2d'),
    sector,
    ship,
    sounds,
    screen: 'title',
    state: { credits: MISSION.startCredits, ore: 0, data: 0, artifacts: 0, elapsed: 0 },
    log: [{ kind: 'info', text: 'Voidlight Expedition launched. Chart 7 planets, find the Starfall Relic.' }],
    scanFx: null,
    scanCooldown: 0,
    dockedStation: null,
    hint: '',
    hintTimer: 0,
    time: 0,
    upgradeList: buildUpgradeList(),
    menuRows: [],
    autopilot: null,
    lowFuelWarned: false,
  };
  return game;
}

function buildUpgradeList() {
  const list = [];
  const keys = ['5', '6', '7', '8', '9'];
  let keyIndex = 0;
  for (const upgrade of UPGRADES) {
    for (const tier of upgrade.tiers) {
      list.push({ key: keys[keyIndex], name: upgrade.name, tier, upgrade });
      keyIndex += 1;
    }
  }
  return list;
}

export function logLine(game, item) {
  const text = item.blurb || item.text || item.name;
  game.log.push({ kind: item.kind || 'info', text });
  if (game.log.length > 40) game.log.splice(0, game.log.length - 40);
}

function setHint(game, text, seconds) {
  game.hint = text;
  game.hintTimer = seconds;
}

function autopilotInput(game, dt) {
  const target = game.autopilot;
  if (!target) return { turn: 0, thrust: false, boost: false };
  const dx = target.x - game.ship.x;
  const dy = target.y - game.ship.y;
  const distanceTo = Math.hypot(dx, dy);
  if (distanceTo < 60) {
    game.autopilot = null;
    game.ship.waypoint = null;
    return { turn: 0, thrust: false, boost: false };
  }
  const wanted = Math.atan2(dy, dx);
  let diff = wanted - game.ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const turn = diff > 0.12 ? 1 : diff < -0.12 ? -1 : 0;
  const thrust = Math.abs(diff) < 0.9 && distanceTo > 120;
  return { turn, thrust, boost: distanceTo > 900 };
}

function collideAsteroids(game) {
  const { ship, sector } = game;
  for (const rock of sector.asteroids) {
    const d = distance(ship.x, ship.y, rock.x, rock.y);
    if (d < rock.radius + ship.radius - 2) {
      // Push out and bounce, with damage scaled by impact speed.
      const nx = (ship.x - rock.x) / (d || 1);
      const ny = (ship.y - rock.y) / (d || 1);
      ship.x = rock.x + nx * (rock.radius + ship.radius);
      ship.y = rock.y + ny * (rock.radius + ship.radius);
      const impact = Math.hypot(ship.vx, ship.vy);
      ship.vx = nx * impact * 0.4;
      ship.vy = ny * impact * 0.4;
      if (impact > 90) {
        const damage = Math.min(18, Math.round((impact - 90) / 12));
        const destroyed = damageShip(ship, damage);
        game.sounds.thud();
        logLine(game, { kind: 'info', text: `Hull struck an asteroid: -${damage} hull.` });
        if (destroyed) endGame(game, 'stranded');
      }
    }
  }
}

function collidePlanets(game) {
  const { ship, sector } = game;
  for (const planet of sector.planets) {
    const d = distance(ship.x, ship.y, planet.x, planet.y);
    if (d < planet.radius + ship.radius) {
      const nx = (ship.x - planet.x) / (d || 1);
      const ny = (ship.y - planet.y) / (d || 1);
      ship.x = planet.x + nx * (planet.radius + ship.radius);
      ship.y = planet.y + ny * (planet.radius + ship.radius);
      const impact = Math.hypot(ship.vx, ship.vy);
      ship.vx = nx * Math.max(30, impact * 0.3);
      ship.vy = ny * Math.max(30, impact * 0.3);
      if (impact > 140) {
        const destroyed = damageShip(ship, 12);
        game.sounds.thud();
        logLine(game, { kind: 'info', text: `Grazed ${planet.name}'s atmosphere: -12 hull.` });
        if (destroyed) endGame(game, 'stranded');
      }
    }
  }
}

function checkWin(game) {
  if (game.screen !== 'play') return;
  if (chartedCount(game.sector) >= MISSION.planetsToChart && game.sector.relic.found) {
    game.state.artifacts = 1;
    game.sounds.relic();
    logLine(game, { kind: 'relic', text: 'Starfall Relic recovered. All seven worlds charted. Mission complete!' });
    endGame(game, 'complete');
  }
}

function endGame(game, screen) {
  game.screen = screen;
  game.sounds.thrustStop();
}

export function updateGame(game, input, dt) {
  game.time += dt;
  if (game.screen === 'title') {
    if (input.consume('startPressed') || input.consume('waypointClicked')) {
      game.screen = 'play';
      game.sounds.unlock();
      game.sounds.blip();
      setHint(game, 'Fly to a planet, press E to scan it, then land slow to survey.', 8);
    }
    return;
  }
  if (game.screen === 'complete' || game.screen === 'stranded') {
    if (input.consume('startPressed')) restartGame(game);
    return;
  }
  if (input.consume('pausePressed')) {
    if (game.screen === 'station') {
      game.screen = 'play';
      game.dockedStation = null;
    } else if (game.screen === 'paused') {
      game.screen = 'play';
    } else if (game.screen === 'play') {
      game.screen = 'paused';
      game.sounds.thrustStop();
    }
    return;
  }
  if (game.screen === 'paused') {
    if (input.consume('mutePressed')) game.sounds.toggleMute();
    return;
  }
  if (game.screen === 'station') {
    handleStationKeys(game, input);
    return;
  }

  // --- play ---
  // Drain the launch key: Space also thrusts and mines, so a stale press
  // must never skip the mission-complete screen the moment it appears.
  input.consume('startPressed');
  game.state.elapsed += dt;
  if (game.hintTimer > 0) {
    game.hintTimer -= dt;
    if (game.hintTimer <= 0) game.hint = '';
  }
  if (game.scanCooldown > 0) game.scanCooldown -= dt;
  if (game.scanFx) {
    game.scanFx.age += dt;
    if (game.scanFx.age > 1.4) game.scanFx = null;
  }

  // Click plots a course; any manual steering cancels it.
  input.poll();
  if (input.consume('waypointClicked')) {
    const camera = cameraFor(game.ship);
    game.autopilot = { x: camera.x + input.mouse.x, y: camera.y + input.mouse.y };
    game.ship.waypoint = game.autopilot;
    game.sounds.blip();
  }
  let control = { turn: input.turn, thrust: input.thrust, boost: input.boost };
  if (input.turn !== 0 || input.thrust) game.autopilot = null;
  if (game.autopilot) control = autopilotInput(game, dt);
  stepShip(game.ship, control, dt);
  if (game.ship.thrusting) game.sounds.thrustStart();
  else game.sounds.thrustStop();

  // Fuel warnings and rescue.
  if (game.ship.fuel < 25 && !game.lowFuelWarned) {
    game.lowFuelWarned = true;
    game.sounds.alarm();
    logLine(game, { kind: 'info', text: 'Warning: fuel low. Find a station.' });
  }
  if (game.ship.fuel >= 25) game.lowFuelWarned = false;

  // Scan.
  if (input.consume('scanPressed') && game.scanCooldown <= 0) {
    game.scanCooldown = 1.2;
    game.scanFx = { age: 0 };
    game.sounds.scan();
    const found = scanSector(game.sector, game.ship, (item) => logLine(game, item));
    if (found.length === 0) {
      logLine(game, { kind: 'info', text: 'Scan complete: nothing new in range. Fly further out.' });
    } else {
      game.sounds.discovery();
      for (const item of found) {
        if (item.kind === 'anomaly') game.state.data += 10;
        if (item.kind === 'relic') game.state.artifacts = 1;
      }
      setHint(game, `Scan found ${found.map((f) => f.name).join(', ')}.`, 5);
    }
    checkWin(game);
  }

  // Mining.
  if (input.mineHeld) {
    const gained = mineAsteroid(game.sector, game.ship, game.state, dt);
    if (gained > 0) {
      game.state.ore += gained;
      if (Math.random() < dt * 2) game.sounds.blip();
    }
  }

  // Survey a planet by landing slow.
  const landed = visitPlanet(game.sector, game.ship, game.state, (item) => logLine(game, item));
  if (landed) {
    game.sounds.discovery();
    setHint(game, `${landed.name} surveyed: +${landed.ore} ore, +${landed.data} data.`, 5);
    checkWin(game);
  }

  // Docking.
  if (input.consume('dockPressed')) {
    const station = nearStation(game.sector, game.ship);
    if (station) {
      game.dockedStation = station;
      game.screen = 'station';
      game.pendingKeys = [];
      game.sounds.coin();
      game.sounds.thrustStop();
      logLine(game, { kind: 'info', text: `Docked at ${station.name}. Trade and upgrades open.` });
    } else {
      const near = nearestPlanet(game.sector, game.ship.x, game.ship.y);
      setHint(game, near.edgeDistance < 200 ? 'Slow down below 60 u/s to survey this planet.' : 'No station in docking range. Fly close and slow, then press F.', 4);
    }
  }

  // Out of fuel: drift, offer rescue.
  if (game.ship.fuel <= 0 && game.state.credits >= 50) {
    // Rescue is handled by key R in main.js via game.requestRescue.
  }

  collideAsteroids(game);
  collidePlanets(game);
  if (game.screen === 'play') checkWin(game);
}

export function rescueShip(game) {
  if (game.ship.fuel > 0 || game.state.credits < 50) return false;
  game.state.credits -= 50;
  game.ship.fuel = game.ship.fuelMax * 0.5;
  game.ship.vx = 0;
  game.ship.vy = 0;
  logLine(game, { kind: 'info', text: 'Rescue tug delivered emergency fuel: -50 CR, +50% fuel.' });
  game.sounds.coin();
  return true;
}

function handleStationKeys(game, input) {
  if (input.consume('dockPressed')) {
    game.screen = 'play';
    game.dockedStation = null;
    return;
  }
  const key = lastPressedKey(game);
  if (!key) return;
  if (key === '1') {
    const need = Math.ceil(game.ship.fuelMax - game.ship.fuel);
    const affordable = Math.min(need, Math.floor(game.state.credits / MISSION.fuelPrice));
    if (affordable <= 0) {
      logLine(game, { kind: 'info', text: 'Tank is full, or not enough credits for fuel.' });
      return;
    }
    game.state.credits -= affordable * MISSION.fuelPrice;
    game.ship.fuel += affordable;
    game.sounds.coin();
    logLine(game, { kind: 'info', text: `Refuelled +${affordable} fuel for ${affordable * MISSION.fuelPrice} CR.` });
  } else if (key === '2') {
    const need = Math.ceil(game.ship.hullMax - game.ship.hull);
    const affordable = Math.min(need, Math.floor(game.state.credits / MISSION.repairPrice));
    if (affordable <= 0) {
      logLine(game, { kind: 'info', text: 'Hull is sound, or not enough credits for repairs.' });
      return;
    }
    game.state.credits -= affordable * MISSION.repairPrice;
    game.ship.hull += affordable;
    game.sounds.coin();
    logLine(game, { kind: 'info', text: `Hull repaired +${affordable} for ${affordable * MISSION.repairPrice} CR.` });
  } else if (key === '3') {
    const ore = Math.floor(game.state.ore);
    if (ore <= 0) return;
    game.state.ore -= ore;
    game.state.credits += ore * MISSION.orePrice;
    game.sounds.coin();
    logLine(game, { kind: 'info', text: `Sold ${ore} ore for ${ore * MISSION.orePrice} CR.` });
  } else if (key === '4') {
    if (game.state.data <= 0) return;
    const earned = game.state.data * MISSION.dataPrice;
    game.state.data = 0;
    game.state.credits += earned;
    game.sounds.coin();
    logLine(game, { kind: 'info', text: `Sold survey data for ${earned} CR.` });
  } else {
    const row = game.upgradeList.find((item) => item.key === key);
    if (!row) return;
    const { upgrade, tier } = row;
    if (game.ship.upgrades[upgrade.id] >= tier.level) return;
    if (game.state.credits < tier.cost) {
      logLine(game, { kind: 'info', text: `Not enough credits for ${upgrade.name} Mk ${tier.level} (${tier.cost} CR).` });
      return;
    }
    game.state.credits -= tier.cost;
    applyUpgrade(game.ship, upgrade, tier);
    game.sounds.discovery();
    logLine(game, { kind: 'info', text: `Installed ${upgrade.name} Mk ${tier.level}: ${tier.blurb}` });
  }
}

// Station keys arrive as Digit1..Digit9 keydown events; input.js records the
// last one in a slot the game drains once per frame.
function lastPressedKey(game) {
  if (!game.pendingKeys || game.pendingKeys.length === 0) return null;
  return game.pendingKeys.shift();
}

export function queueStationKey(game, code) {
  if (!game.pendingKeys) game.pendingKeys = [];
  const digit = code.replace('Digit', '');
  if (/^[1-9]$/.test(digit)) game.pendingKeys.push(digit);
}

function restartGame(game) {
  const fresh = createGame(game.canvas, game.sector.seed);
  game.sector = fresh.sector;
  game.ship = fresh.ship;
  game.state = fresh.state;
  game.log = fresh.log;
  game.screen = 'play';
  game.scanFx = null;
  game.scanCooldown = 0;
  game.dockedStation = null;
  game.hint = '';
  game.hintTimer = 0;
  game.time = 0;
  game.autopilot = null;
  game.lowFuelWarned = false;
  setHint(game, 'A new expedition begins. Chart 7 planets, find the relic.', 8);
}

export function renderGame(game) {
  const { ctx } = game;
  drawWorld(ctx, game, game.time);
  if (game.screen === 'title') {
    drawTitle(ctx, game, game.time);
    return;
  }
  drawHud(ctx, game, game.time);
  drawLog(ctx, game);
  drawMinimap(ctx, game);
  drawHint(ctx, game);
  if (game.screen === 'paused') drawPaused(ctx);
  if (game.screen === 'station') drawStationMenu(ctx, game);
  if (game.screen === 'complete' || game.screen === 'stranded') drawEnd(ctx, game);
}
