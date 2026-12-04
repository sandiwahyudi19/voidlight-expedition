// Voidlight Expedition — bootstrap.
// Fixed 1280x720 canvas, a fixed-step loop, and two modes: play, and the
// deterministic ?shot= staging the screenshots are taken from.
//   http://localhost:8080/?shot=play&seed=7

import { VIEW } from './config.js';
import { createGame, queueStationKey, renderGame, rescueShip, updateGame } from './game.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const seedText = params.get('seed');
const seed = seedText === null ? 7 : Number(seedText) || 7;
const shot = params.get('shot');

const game = createGame(canvas, seed);
const input = createInput(canvas);
// Debug handle for play-testing: lets a test drive the live game.
window.__voidlight = game;

// Station trade keys and the rescue key are game-level, not steering.
window.addEventListener('keydown', (event) => {
  if (event.code.startsWith('Digit')) queueStationKey(game, event.code);
  if (event.code === 'KeyR') rescueShip(game);
});

const STEP = 1 / 60;
let last = performance.now();
let accumulator = 0;

function frame(now) {
  const elapsed = Math.min(0.25, (now - last) / 1000);
  last = now;
  accumulator += elapsed;
  while (accumulator >= STEP) {
    updateGame(game, input, STEP);
    accumulator -= STEP;
  }
  renderGame(game);
  requestAnimationFrame(frame);
}

if (shot) {
  // Screenshot mode: stage the scene deterministically, draw it a few
  // times so twinkles and scan rings settle, then hold the frame.
  stageShot(shot, game, updateGame);
  for (let i = 0; i < 5; i += 1) renderGame(game);
  document.title = `Voidlight Expedition — shot ${shot}`;
} else {
  requestAnimationFrame(frame);
}
