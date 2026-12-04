/* Starlight Relics entrypoint: game loop and travel timer. */

import { state, relicCount, updateDecodeFlash, updateParticles, finishTravel } from './state.js';
import { renderFrame } from './render.js';
import { attachInput } from './input.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

attachInput(canvas);

let lastNow = performance.now();
let lastStatus = '';

function gameLoop(now) {
  const dt = Math.min(0.05, (now - lastNow) / 1000);
  lastNow = now;
  if (state.traveling) {
    state.travelT += dt / 1.4;
    if (state.travelT >= 1) finishTravel();
  }
  if (state.screen === 'decode') updateDecodeFlash(now);
  updateParticles();
  renderFrame(ctx, now);
  const status = state.screen + ' fuel ' + state.fuel + ' days ' + state.daysLeft + ' relics ' + relicCount();
  if (status !== lastStatus) {
    lastStatus = status;
    statusEl.textContent = 'Starlight Relics: ' + status;
  }
  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
