// Voidlight Expedition — everything the player sees.
// One canvas, drawn in layers: deep space, the sector, the ship, then the
// HUD (resources, objective, log, minimap). Screens are drawn over the same
// world so the title already shows the sector you are about to explore.

import { MISSION, SECTOR, VIEW } from './config.js';
import { chartedCount } from './world.js';

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function cameraFor(ship) {
  return {
    x: clamp(ship.x - VIEW.width / 2, 0, SECTOR.width - VIEW.width),
    y: clamp(ship.y - VIEW.height / 2, 0, SECTOR.height - VIEW.height),
  };
}

function drawStars(ctx, sector, camera, time) {
  for (const star of sector.stars) {
    const parallax = 0.35 + star.layer * 0.18;
    const x = (star.x * parallax - camera.x * parallax) % VIEW.width;
    const y = (star.y * parallax - camera.y * parallax) % VIEW.height;
    const sx = x < 0 ? x + VIEW.width : x;
    const sy = y < 0 ? y + VIEW.height : y;
    const alpha = 0.45 + 0.35 * Math.sin(time * 1.4 + star.twinkle);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#dfeaff';
    ctx.fillRect(sx, sy, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

function drawNebulae(ctx, sector, camera) {
  for (const nebula of sector.nebulae) {
    const x = nebula.x - camera.x;
    const y = nebula.y - camera.y;
    if (x < -nebula.radius || x > VIEW.width + nebula.radius || y < -nebula.radius || y > VIEW.height + nebula.radius) continue;
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, nebula.radius);
    gradient.addColorStop(0, nebula.color + '55');
    gradient.addColorStop(1, nebula.color + '00');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, nebula.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlanet(ctx, planet, camera, time) {
  const x = planet.x - camera.x;
  const y = planet.y - camera.y;
  if (x < -160 || x > VIEW.width + 160 || y < -160 || y > VIEW.height + 160) return;
  // Atmosphere glow.
  const glow = ctx.createRadialGradient(x, y, planet.radius * 0.7, x, y, planet.radius * 1.45);
  glow.addColorStop(0, planet.color + '44');
  glow.addColorStop(1, planet.color + '00');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, planet.radius * 1.45, 0, Math.PI * 2);
  ctx.fill();
  // Body with a terminator: lit half, dark half.
  const body = ctx.createRadialGradient(x - planet.radius * 0.4, y - planet.radius * 0.4, planet.radius * 0.1, x, y, planet.radius);
  body.addColorStop(0, planet.color);
  body.addColorStop(1, '#0a0d18');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, planet.radius, 0, Math.PI * 2);
  ctx.fill();
  // Surface bands.
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 5;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.arc(x, y + i * planet.radius * 0.36, planet.radius * 0.82, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
  if (planet.kind === 'ringed') {
    ctx.strokeStyle = '#d8c08a';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(x, y, planet.radius * 1.7, planet.radius * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Name tag and state.
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#eef3ff';
  ctx.fillText(planet.name.toUpperCase(), x, y - planet.radius - 14);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = planet.visited ? '#7fe0a8' : planet.charted ? '#ffd166' : '#9fb4d8';
  ctx.fillText(planet.visited ? 'SURVEYED' : planet.charted ? 'CHARTED — fly close + slow to survey' : 'UNCHARTED — press E to scan', x, y + planet.radius + 20);
  // Slow pulse on uncharted planets so the eye finds a goal.
  if (!planet.charted) {
    const pulse = 0.25 + 0.2 * Math.sin(time * 2.4);
    ctx.strokeStyle = `rgba(255,209,102,${pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, planet.radius + 10 + 4 * Math.sin(time * 2.4), 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawStation(ctx, station, camera) {
  const x = station.x - camera.x;
  const y = station.y - camera.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#2c3550';
  ctx.strokeStyle = station.color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = station.color;
  ctx.fillRect(-4, -34, 8, 12);
  ctx.fillRect(-22, -4, 12, 8);
  ctx.fillRect(10, -4, 12, 8);
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#0a0d18';
  ctx.fill();
  ctx.restore();
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#eef3ff';
  ctx.fillText(station.name.toUpperCase(), x, y - 44);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#7fe0c3';
  ctx.fillText('STATION — dock to trade (F)', x, y + 44);
}

function drawAsteroid(ctx, rock, camera, time) {
  const x = rock.x - camera.x;
  const y = rock.y - camera.y;
  if (x < -40 || x > VIEW.width + 40 || y < -40 || y > VIEW.height + 40) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rock.angle + time * rock.spin * 0.2);
  ctx.fillStyle = rock.mined ? '#3a4152' : '#8a7a63';
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    const r = rock.radius * (0.78 + 0.22 * Math.sin(i * 2.7));
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
  if (!rock.mined) {
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#d8c9a3';
    ctx.fillText(`ORE ${Math.ceil(rock.ore)}`, x, y + rock.radius + 14);
  }
}

function drawAnomaly(ctx, anomaly, camera, time) {
  if (!anomaly.revealed) return;
  const x = anomaly.x - camera.x;
  const y = anomaly.y - camera.y;
  const pulse = 0.5 + 0.4 * Math.sin(time * 3);
  ctx.strokeStyle = `rgba(154,111,216,${pulse})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, anomaly.radius + 6 * Math.sin(time * 3), 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#c9a7f2';
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e6d9ff';
  ctx.fillText(anomaly.found ? anomaly.name.toUpperCase() : '? ANOMALY', x, y - anomaly.radius - 12);
}

function drawRelic(ctx, relic, camera, time) {
  if (!relic.revealed) return;
  const x = relic.x - camera.x;
  const y = relic.y - camera.y;
  const pulse = 0.5 + 0.4 * Math.sin(time * 2);
  const glow = ctx.createRadialGradient(x, y, 0, x, y, 90);
  glow.addColorStop(0, `rgba(255,209,102,${0.35 * pulse})`);
  glow.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(x, y - 18);
  ctx.lineTo(x + 12, y);
  ctx.lineTo(x, y + 18);
  ctx.lineTo(x - 12, y);
  ctx.closePath();
  ctx.fill();
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(relic.found ? 'STARFALL RELIC' : '? UNKNOWN SIGNAL', x, y - 34);
}

function drawShip(ctx, ship, camera, time) {
  const x = ship.x - camera.x;
  const y = ship.y - camera.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flame = 22 + 10 * Math.sin(time * 40);
    const gradient = ctx.createLinearGradient(-14, 0, -14 - flame, 0);
    gradient.addColorStop(0, '#ffd166');
    gradient.addColorStop(1, 'rgba(255,90,40,0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(-12, -6);
    ctx.lineTo(-14 - flame, 0);
    ctx.lineTo(-12, 6);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a dart silhouette the eye knows at a glance.
  ctx.fillStyle = '#dfe8ff';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, -11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-10, 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e2583e';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(2, -5);
  ctx.lineTo(2, 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7fe0ff';
  ctx.beginPath();
  ctx.arc(4, 0, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Waypoint marker.
  if (ship.waypoint) {
    const wx = ship.waypoint.x - camera.x;
    const wy = ship.waypoint.y - camera.y;
    ctx.strokeStyle = 'rgba(127,224,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(wx, wy, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(wx - 14, wy);
    ctx.lineTo(wx + 14, wy);
    ctx.moveTo(wx, wy - 14);
    ctx.lineTo(wx, wy + 14);
    ctx.stroke();
  }
}

function drawScanRing(ctx, ship, camera, scan) {
  if (!scan || scan.age > SCAN_FADE) return;
  const progress = scan.age / SCAN_FADE;
  const radius = 40 + progress * ship.scanRange;
  const x = ship.x - camera.x;
  const y = ship.y - camera.y;
  ctx.strokeStyle = `rgba(127,224,255,${0.7 * (1 - progress)})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
}

const SCAN_FADE = 1.4;

function bar(ctx, x, y, width, height, fraction, color, label, valueText) {
  ctx.fillStyle = 'rgba(8,12,24,0.72)';
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = color;
  ctx.fillRect(x + 2, y + 2, (width - 4) * clamp(fraction, 0, 1), height - 4);
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#eef3ff';
  ctx.fillText(label, x + 6, y + height / 2 + 4);
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + width - 6, y + height / 2 + 4);
}

export function drawHud(ctx, game, time) {
  const { ship, state } = game;
  ctx.fillStyle = 'rgba(6,9,18,0.78)';
  ctx.fillRect(0, 0, VIEW.width, 64);
  ctx.strokeStyle = 'rgba(127,224,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(0, 64.5);
  ctx.lineTo(VIEW.width, 64.5);
  ctx.stroke();
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('VOIDLIGHT EXPEDITION', 16, 26);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#9fb4d8';
  const charted = chartedCount(game.sector);
  ctx.fillText(`Chart ${charted}/${MISSION.planetsToChart} planets  ·  ${game.sector.relic.found ? 'Relic found' : 'Relic hidden — scan deep space'}`, 16, 46);

  bar(ctx, 330, 12, 170, 20, ship.fuel / ship.fuelMax, ship.fuel < 25 ? '#e2583e' : '#ffb347', 'FUEL', `${Math.ceil(ship.fuel)}`);
  bar(ctx, 330, 38, 170, 20, ship.hull / ship.hullMax, ship.hull < 30 ? '#e2583e' : '#58b368', 'HULL', `${Math.ceil(ship.hull)}`);
  bar(ctx, 516, 12, 150, 20, 1, '#3e9fd8', 'SPEED', `${Math.round(ship.speed)} u/s`);
  bar(ctx, 516, 38, 150, 20, 1, '#9a6fd8', 'TIME', formatTime(state.elapsed));

  ctx.textAlign = 'right';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`◈ ${state.credits} CR`, VIEW.width - 16, 26);
  ctx.fillStyle = '#d8c9a3';
  ctx.fillText(`ORE ${Math.floor(state.ore)}/${ship.cargoMax}`, VIEW.width - 16, 46);
  ctx.fillStyle = '#c9a7f2';
  const dataText = `DATA ${state.data}   ✦ ${state.artifacts} ARTIFACT${state.artifacts === 1 ? '' : 'S'}`;
  ctx.fillText(dataText, VIEW.width - 190, 46);

  if (ship.fuel < 25 && ship.fuel > 0) {
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = Math.sin(time * 6) > 0 ? '#ff6b5e' : '#ffd166';
    ctx.fillText('LOW FUEL — reach a station or a gas giant', VIEW.width / 2, 84);
  }
  if (ship.fuel <= 0) {
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff6b5e';
    ctx.fillText('OUT OF FUEL — drifting. A rescue costs 50 CR (press R)', VIEW.width / 2, 84);
  }
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function drawLog(ctx, game) {
  const entries = game.log.slice(-5);
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  let y = VIEW.height - 16 - (entries.length - 1) * 20;
  ctx.fillStyle = 'rgba(6,9,18,0.66)';
  ctx.fillRect(12, y - 20, 430, entries.length * 20 + 12);
  ctx.fillStyle = '#9fb4d8';
  ctx.fillText('— SHIP LOG —', 22, y - 4);
  y += 16;
  for (const entry of entries) {
    ctx.fillStyle = entry.kind === 'relic' ? '#ffd166' : entry.kind === 'anomaly' ? '#c9a7f2' : '#dfe8ff';
    ctx.fillText(truncate(entry.text, 62), 22, y);
    y += 20;
  }
}

function truncate(text, max) {
  return text.length > max ? text.slice(0, max - 1) + '…' : text;
}

export function drawMinimap(ctx, game) {
  const w = 190;
  const h = 124;
  const x = VIEW.width - w - 14;
  const y = VIEW.height - h - 14;
  ctx.fillStyle = 'rgba(6,9,18,0.72)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(127,224,255,0.4)';
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  const sx = w / SECTOR.width;
  const sy = h / SECTOR.height;
  for (const planet of game.sector.planets) {
    ctx.fillStyle = planet.visited ? '#7fe0a8' : planet.charted ? '#ffd166' : '#5a6b8c';
    ctx.beginPath();
    ctx.arc(x + planet.x * sx, y + planet.y * sy, planet.visited ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const station of game.sector.stations) {
    ctx.fillStyle = '#7fe0c3';
    ctx.fillRect(x + station.x * sx - 3, y + station.y * sy - 3, 6, 6);
  }
  for (const anomaly of game.sector.anomalies) {
    if (!anomaly.revealed) continue;
    ctx.fillStyle = '#c9a7f2';
    ctx.beginPath();
    ctx.arc(x + anomaly.x * sx, y + anomaly.y * sy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (game.sector.relic.revealed) {
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(x + game.sector.relic.x * sx, y + game.sector.relic.y * sy, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + game.ship.x * sx, y + game.ship.y * sy, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9fb4d8';
  ctx.fillText('SECTOR MAP', x + 6, y + 13);
  // Viewport rectangle.
  const camera = cameraFor(game.ship);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.strokeRect(x + camera.x * sx, y + camera.y * sy, VIEW.width * sx, VIEW.height * sy);
}

export function drawWorld(ctx, game, time) {
  const camera = cameraFor(game.ship);
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawNebulae(ctx, game.sector, camera);
  drawStars(ctx, game.sector, camera, time);
  for (const planet of game.sector.planets) drawPlanet(ctx, planet, camera, time);
  for (const station of game.sector.stations) drawStation(ctx, station, camera);
  for (const rock of game.sector.asteroids) drawAsteroid(ctx, rock, camera, time);
  for (const anomaly of game.sector.anomalies) drawAnomaly(ctx, anomaly, camera, time);
  drawRelic(ctx, game.sector.relic, camera, time);
  drawScanRing(ctx, game.ship, camera, game.scanFx);
  drawShip(ctx, game.ship, camera, time);
}

export function drawHint(ctx, game) {
  if (game.screen !== 'play' || !game.hint) return;
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(223,232,255,0.85)';
  ctx.fillText(game.hint, VIEW.width / 2, 104);
}

export function drawTitle(ctx, game, time) {
  ctx.fillStyle = 'rgba(4,6,14,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText('VOIDLIGHT', VIEW.width / 2, 210);
  ctx.fillStyle = '#eef3ff';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText('EXPEDITION', VIEW.width / 2, 272);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#9fb4d8';
  ctx.fillText('Chart seven worlds. Find the Starfall Relic. Come home with a story.', VIEW.width / 2, 312);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#dfe8ff';
  ctx.fillText('WASD / arrows — thrust and steer    ·    E — scan    ·    SPACE — mine ore', VIEW.width / 2, 360);
  ctx.fillText('F — dock at stations    ·    click a point in space — plot a course', VIEW.width / 2, 384);
  ctx.fillText('Fuel is life: thrust burns it, stations sell it. Survey every planet, then find the relic.', VIEW.width / 2, 408);
  const pulse = 0.6 + 0.4 * Math.sin(time * 3);
  ctx.font = `bold 19px system-ui, sans-serif`;
  ctx.fillStyle = `rgba(255,209,102,${pulse})`;
  ctx.fillText('Press ENTER or click to launch', VIEW.width / 2, 470);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#7f8fb0';
  ctx.fillText('A complete game in one file set — no network, no account, just the void.', VIEW.width / 2, 520);
}

export function drawStationMenu(ctx, game) {
  const station = game.dockedStation;
  ctx.fillStyle = 'rgba(4,6,14,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 620;
  const h = 470;
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  ctx.fillStyle = '#0c1224';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#7fe0c3';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7fe0c3';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(station ? station.name.toUpperCase() : 'STATION', x + 24, y + 40);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = '#dfe8ff';
  ctx.fillText(`Credits: ${game.state.credits} CR   ·   Fuel ${Math.ceil(game.ship.fuel)}/${game.ship.fuelMax}   ·   Hull ${Math.ceil(game.ship.hull)}/${game.ship.hullMax}`, x + 24, y + 66);
  ctx.fillText(`Ore ${Math.floor(game.state.ore)} (sell ${MISSION.orePrice} CR each)   ·   Data ${game.state.data} (sell ${MISSION.dataPrice} CR each)`, x + 24, y + 88);
  let rowY = y + 122;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('TRADE  —  press 1 to refuel, 2 to repair, 3 to sell ore, 4 to sell data', x + 24, rowY);
  rowY += 34;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('UPGRADES', x + 24, rowY);
  rowY += 26;
  ctx.font = '13px system-ui, sans-serif';
  game.menuRows = [];
  for (const upgrade of game.upgradeList) {
    const owned = game.ship.upgrades[upgrade.id] >= upgrade.tier.level;
    const next = game.ship.upgrades[upgrade.id] + 1 === upgrade.tier.level;
    const label = `${upgrade.key}. ${upgrade.name} Mk ${upgrade.tier.level} — ${upgrade.tier.cost} CR — ${upgrade.tier.blurb}`;
    ctx.fillStyle = owned ? '#58b368' : next ? '#eef3ff' : '#5a6b8c';
    ctx.fillText((owned ? '✓ ' : '') + label, x + 24, rowY);
    game.menuRows.push({ key: upgrade.key, y: rowY - 12, height: 20, upgrade });
    rowY += 24;
  }
  ctx.fillStyle = '#9fb4d8';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Press F or ESC to undock and keep flying.', x + 24, y + h - 24);
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(4,6,14,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#eef3ff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2 - 10);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#9fb4d8';
  ctx.fillText('P to resume · M to mute', VIEW.width / 2, VIEW.height / 2 + 24);
}

export function drawEnd(ctx, game) {
  const won = game.screen === 'complete';
  ctx.fillStyle = 'rgba(4,6,14,0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#ffd166' : '#ff6b5e';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(won ? 'MISSION COMPLETE' : 'STRANDED IN THE VOID', VIEW.width / 2, 220);
  ctx.fillStyle = '#eef3ff';
  ctx.font = '17px system-ui, sans-serif';
  const charted = chartedCount(game.sector);
  ctx.fillText(`Planets charted ${charted}/${MISSION.planetsToChart}  ·  Anomalies found ${game.sector.anomalies.filter((a) => a.found).length}/5  ·  Relic ${game.sector.relic.found ? 'recovered' : 'still out there'}`, VIEW.width / 2, 268);
  ctx.fillText(`Time ${formatTime(game.state.elapsed)}  ·  Credits ${game.state.credits}  ·  Ore ${Math.floor(game.state.ore)}  ·  Data ${game.state.data}`, VIEW.width / 2, 300);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#9fb4d8';
  ctx.fillText(won
    ? 'Seven worlds charted and the Starfall Relic home in the hold. The sector is yours.'
    : 'The hull gave out among the stars. The expedition ends here — but the sector remembers.',
  VIEW.width / 2, 344);
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('Press ENTER to fly again', VIEW.width / 2, 400);
}
