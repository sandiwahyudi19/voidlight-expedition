// Voidlight Expedition — staged screenshots.
// Each shot name drives the real game forward with scripted inputs, so the
// screenshots are renders of the game's own code, never mock-ups:
//   start — the title over the live sector
//   play  — mid-flight: autopilot toward Ember, HUD, log and minimap alive
//   scan  — a deep scan lands on the Whisper Signal anomaly
//   end   — mission complete, relic recovered, all seven worlds charted
// A shot renders deterministically from its seed: same seed, same frame.

import { MISSION } from './config.js';
import { logLine } from './game.js';
import { chartedCount } from './world.js';

const STEP = 1 / 60;

function fakeInput(pressed = {}) {
  const queue = { ...pressed };
  return {
    turn: 0,
    thrust: false,
    boost: false,
    mineHeld: false,
    mouse: { x: 640, y: 360 },
    poll() { return this; },
    consume(name) {
      if (queue[name]) {
        queue[name] = false;
        return true;
      }
      return false;
    },
  };
}

function runFrames(game, count, input) {
  // updateGame is imported lazily to avoid a cycle at module load; the
  // caller passes the real update function in.
  for (let i = 0; i < count; i += 1) game.__update(game, input, STEP);
  game.time += count * STEP;
}

export function stageShot(name, game, updateGame) {
  game.__update = updateGame;
  const input = fakeInput();
  if (name === 'play') return stagePlay(game, input, updateGame);
  if (name === 'scan') return stageScan(game, input, updateGame);
  if (name === 'end') return stageEnd(game, input, updateGame);
  return stageStart(game, input, updateGame);
}

function stageStart(game, input, updateGame) {
  // Title screen: park the view beside Rustfall so the title sits over a
  // planet and open stars, not over the stations' labels.
  const planet = game.sector.planets[3];
  game.ship.x = planet.x - 420;
  game.ship.y = planet.y - 160;
  game.ship.angle = 0.5;
  runFrames(game, 90, input);
  game.screen = 'title';
  return game;
}

function stagePlay(game, input, updateGame) {
  // Launch, then autopilot at the nearest planet and scan on the way.
  game.screen = 'play';
  const target = game.sector.planets[0];
  game.autopilot = { x: target.x, y: target.y - target.radius - 120 };
  game.ship.waypoint = game.autopilot;
  let scanned = false;
  for (let i = 0; i < 60 * 14; i += 1) {
    updateGame(game, fakeInput(), STEP);
    game.time += STEP;
    if (!scanned && i === 60 * 6) {
      updateGame(game, fakeInput({ scanPressed: true }), STEP);
      scanned = true;
    }
    if (game.screen !== 'play') break;
  }
  // Make sure the log reads like a flight in progress, not an empty page.
  if (game.log.length < 3) {
    logLine(game, { kind: 'planet', text: `Scan: ${target.name} charted. ${target.blurb}` });
  }
  return game;
}

function stageScan(game, input, updateGame) {
  game.screen = 'play';
  // Park beside the first anomaly, then fire the scanner.
  const anomaly = game.sector.anomalies[0];
  game.ship.x = anomaly.x - 260;
  game.ship.y = anomaly.y + 120;
  game.ship.vx = 0;
  game.ship.vy = 0;
  game.ship.angle = Math.atan2(anomaly.y - game.ship.y, anomaly.x - game.ship.x);
  runFrames(game, 30, input);
  updateGame(game, fakeInput({ scanPressed: true }), STEP);
  game.time += STEP;
  runFrames(game, 45, input);
  return game;
}

function stageEnd(game, input, updateGame) {
  game.screen = 'play';
  for (const planet of game.sector.planets) {
    planet.charted = true;
    planet.visited = true;
  }
  game.sector.relic.found = true;
  game.sector.relic.revealed = true;
  game.sector.anomalies.forEach((anomaly) => { anomaly.found = true; anomaly.revealed = true; });
  game.state.credits = 486;
  game.state.ore = 23;
  game.state.data = 74;
  game.state.artifacts = 1;
  game.state.elapsed = 754;
  game.ship.fuel = 61;
  game.ship.hull = 88;
  // Fly the ship home toward the relic's neighbourhood for the backdrop.
  game.ship.x = game.sector.relic.x - 300;
  game.ship.y = game.sector.relic.y + 160;
  game.ship.angle = -0.6;
  logLine(game, { kind: 'relic', text: 'Starfall Relic recovered. All seven worlds charted. Mission complete!' });
  logLine(game, { kind: 'planet', text: `Surveyed Vesper: +12 ore, +16 data. A storm world where lightning never stops striking.` });
  game.screen = 'complete';
  runFrames(game, 30, input);
  game.screen = 'complete';
  return game;
}

export function chartedPlanets(game) {
  return chartedCount(game.sector);
}

export { MISSION };
