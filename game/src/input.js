/* Mouse + keyboard input: hit-test the render hotspots and dispatch actions. */

import { state, startExpedition, selectSystem, beginTravel, refuel, startDecode,
  clickDecodeGlyph, closeDecode, pickBoardFragment, restartExpedition } from './state.js';
import { SYSTEMS } from './config.js';
import { hotspots } from './render.js';
import { ensureAudio, playBlip, playChime } from './audio.js';

export function dispatchAction(action, data) {
  ensureAudio();
  if (action === 'start') {
    playChime(state.muted);
    startExpedition();
  } else if (action === 'select') {
    playBlip(440, 0.08, state.muted);
    selectSystem(data);
    state.siteOpen = false;
  } else if (action === 'travel') {
    if (beginTravel(data)) playBlip(660, 0.15, state.muted);
  } else if (action === 'slingshot') {
    state.slingshot = !state.slingshot;
    playBlip(520, 0.08, state.muted);
  } else if (action === 'refuel') {
    if (refuel()) playChime(state.muted);
  } else if (action === 'investigate') {
    state.siteOpen = true;
    playBlip(520, 0.1, state.muted);
  } else if (action === 'closeSite') {
    state.siteOpen = false;
  } else if (action === 'decode') {
    if (startDecode()) playBlip(700, 0.12, state.muted);
  } else if (action === 'glyph') {
    clickDecodeGlyph(data);
    playBlip(600, 0.08, state.muted);
    if (state.decode && state.decode.solved) playChime(state.muted);
  } else if (action === 'closeDecode') {
    closeDecode();
  } else if (action === 'board') {
    state.screen = 'board';
    state.siteOpen = false;
    playBlip(500, 0.08, state.muted);
  } else if (action === 'closeBoard') {
    state.screen = 'map';
  } else if (action === 'boardPick') {
    pickBoardFragment(data);
    playBlip(560, 0.08, state.muted);
  } else if (action === 'help') {
    state.helpOpen = !state.helpOpen;
  } else if (action === 'closeHelp') {
    state.helpOpen = false;
  } else if (action === 'mute') {
    state.muted = !state.muted;
  } else if (action === 'restart') {
    restartExpedition();
  }
}

export function attachInput(canvas) {
  canvas.addEventListener('click', function (ev) {
    const rect = canvas.getBoundingClientRect();
    const x = (ev.clientX - rect.left) * (1280 / rect.width);
    const y = (ev.clientY - rect.top) * (720 / rect.height);
    for (let i = hotspots.length - 1; i >= 0; i--) {
      const h = hotspots[i];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) {
        if (h.action === 'button') continue;
        dispatchAction(h.action, h.data);
        return;
      }
    }
  });
  window.addEventListener('keydown', function (ev) {
    const k = ev.key.toLowerCase();
    if (k >= '1' && k <= '9') {
      const sys = SYSTEMS[Number(k) - 1];
      if (sys && state.screen === 'map') {
        selectSystem(sys.id);
        state.siteOpen = false;
      }
    } else if (k === 'b') {
      if (state.screen === 'map') { state.screen = 'board'; state.siteOpen = false; }
      else if (state.screen === 'board') state.screen = 'map';
    } else if (k === 'h') {
      state.helpOpen = !state.helpOpen;
    } else if (k === 'r') {
      if (state.screen === 'win' || state.screen === 'over' || state.screen === 'map') restartExpedition();
    } else if (k === 'escape') {
      if (state.helpOpen) state.helpOpen = false;
      else if (state.screen === 'board' || state.screen === 'decode') {
        if (state.screen === 'decode') closeDecode();
        else state.screen = 'map';
      } else state.siteOpen = false;
    } else if (k === 'enter') {
      if (state.screen === 'title') startExpedition();
      else if (state.selected && state.screen === 'map') beginTravel(state.selected);
    }
  });
}
