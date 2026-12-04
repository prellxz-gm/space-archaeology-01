/* Mouse + keyboard input: hit-test the render hotspots and dispatch actions. */

import { state, startExpedition, selectSystem, beginTravel, refuel, startDecode,
  clickDecodeGlyph, closeDecode, pickBoardFragment, restartExpedition } from './state.js';
import { SYSTEMS } from './config.js';
import { hotspots } from './render.js';
import { ensureAudio, playBlip, playChime } from './audio.js';

function modalOpen() {
  return state.siteOpen || state.screen === 'decode' || state.screen === 'board' || state.helpOpen;
}

export function dispatchAction(action, data) {
  ensureAudio();
  if (action === 'backdrop' || action === 'noop') {
    /* Modal backdrop: swallows the click so it never reaches the map. */
    return;
  }
  /* Map actions only live on the bare map screen: while a modal (site, decode,
     board, help) is open, clicks behind it are dead — the backdrop hotspot
     already swallows most of them, this is the second line of defence. */
  if ((action === 'select' || action === 'travel' || action === 'slingshot' ||
      action === 'refuel' || action === 'investigate') &&
      (state.screen !== 'map' || modalOpen())) {
    return;
  }
  if (action === 'board' && (state.screen === 'decode' || state.helpOpen)) {
    /* The HUD "B" button is dead during decode; keyboard 'b' already is. */
    return;
  }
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

function armRestart() {
  /* First R arms the restart and shows the hint; a second R within ~3s
     confirms it. A lone R never wipes an expedition by accident. */
  const now = performance.now();
  if (state.restartArmedUntil > now) {
    state.restartArmedUntil = 0;
    restartExpedition();
    playBlip(440, 0.1, state.muted);
  } else {
    state.restartArmedUntil = now + 3000;
    state.hint = 'Press R again within 3 seconds to restart the expedition.';
    playBlip(330, 0.08, state.muted);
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
        dispatchAction(h.action, h.data);
        return;
      }
    }
  });
  window.addEventListener('keydown', function (ev) {
    const k = ev.key.toLowerCase();
    if (k >= '1' && k <= '9') {
      const sys = SYSTEMS[Number(k) - 1];
      if (sys) dispatchAction('select', sys.id);
    } else if (k === 'b') {
      if (state.screen === 'map') dispatchAction('board', null);
      else if (state.screen === 'board') dispatchAction('closeBoard', null);
    } else if (k === 'h') {
      dispatchAction('help', null);
    } else if (k === 'r') {
      if (state.screen === 'win' || state.screen === 'over' || state.screen === 'map') {
        ensureAudio();
        armRestart();
      }
    } else if (k === 'escape') {
      if (state.helpOpen) dispatchAction('closeHelp', null);
      else if (state.screen === 'board' || state.screen === 'decode') {
        if (state.screen === 'decode') dispatchAction('closeDecode', null);
        else dispatchAction('closeBoard', null);
      } else dispatchAction('closeSite', null);
    } else if (k === 'enter') {
      if (state.screen === 'title') dispatchAction('start', null);
      else if (state.selected && state.screen === 'map') dispatchAction('travel', state.selected);
      else if (state.screen === 'map') state.hint = 'Select a system first — click one, or press keys 1-9.';
    }
  });
}
