/* Starlight Relics entrypoint: game loop, travel timer, debug hook for screenshots. */

import { state, startExpedition, selectSystem, beginTravel, startDecode, clickDecodeGlyph,
  closeDecode, pickBoardFragment, restartExpedition, updateDecodeFlash, updateParticles,
  finishTravel, hasRelic, relicCount } from './state.js';
import { SYSTEMS, systemById, RELIC_TOTAL } from './config.js';
import { renderFrame } from './render.js';
import { attachInput, dispatchAction } from './input.js';
import { slingshotAvailable } from './galaxy.js';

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

/* Debug hook: used ONLY to stage states for screenshots. The real loop is played with real inputs. */
window.GAME_DEBUG = {
  state: state,
  start: function () { startExpedition(); },
  select: function (id) { selectSystem(id); },
  setSlingshot: function (on) { state.slingshot = !!on; },
  setFuel: function (n) { state.fuel = n; },
  setDays: function (n) { state.daysLeft = n; },
  travelTo: function (id, sling) {
    state.slingshot = !!sling;
    beginTravel(id);
  },
  finishTravelNow: function () { if (state.traveling) { state.travelT = 1; finishTravel(); } },
  warpTo: function (id) {
    state.current = id;
    state.selected = id;
    state.traveling = null;
    state.siteOpen = true;
    state.screen = 'map';
  },
  openSite: function () { state.siteOpen = true; },
  openDecode: function () {
    if (startDecode()) {
      state.decode.phase = 'enter';
      state.flashGlyph = null;
    }
  },
  solveDecode: function () {
    if (!state.decode) return;
    const seq = state.decode.sequence.slice();
    state.decode.phase = 'enter';
    for (const g of seq) clickDecodeGlyph(g);
    closeDecode();
  },
  giveRelics: function (n) {
    const frags = SYSTEMS.filter(function (s) { return s.fragment; });
    for (let i = 0; i < Math.min(n, frags.length); i++) {
      if (!hasRelic(frags[i].id)) state.relics.push(frags[i].id);
    }
  },
  linkAll: function () {
    pickBoardFragment('varn'); pickBoardFragment('choir');
    pickBoardFragment('keth'); pickBoardFragment('derelict');
    pickBoardFragment('maw'); pickBoardFragment('vault');
  },
  openBoard: function () { state.screen = 'board'; },
  openThrone: function () {
    this.giveRelics(RELIC_TOTAL);
    this.linkAll();
    state.current = 'throne';
    state.selected = 'throne';
    state.screen = 'map';
    state.siteOpen = false;
  },
  winNow: function () {
    this.openThrone();
    state.won = true;
    state.screen = 'win';
  },
  setTravelProgress: function (t) {
    if (state.traveling) state.travelT = t;
  },
  restart: function () { restartExpedition(); },
};
