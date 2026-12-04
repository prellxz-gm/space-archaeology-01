/* Expedition state: resources, progression, and every player action. */

import {
  START_FUEL, MAX_FUEL, START_DAYS, RELIC_TOTAL, SYSTEMS, systemById, areLinked,
} from './config.js';
import { baseFuelCost, slingshotFuelCost, slingshotAvailable, neighboursOf } from './galaxy.js';
import { newDecodePuzzle, decodeGlyphClicked } from './decode.js';
import { linkKey, findBeatForPair, boardComplete, canOpenThrone } from './board.js';
import { mulberry32, hashString } from './random.js';

export const state = {
  screen: 'title',
  fuel: START_FUEL,
  daysLeft: START_DAYS,
  relics: [],
  links: [],
  revealedBeats: [],
  current: 'helios',
  selected: null,
  slingshot: false,
  traveling: null,
  travelT: 0,
  siteOpen: false,
  decode: null,
  decodeFlashAt: 0,
  boardPick: null,
  boardAttempts: 0,
  restartArmedUntil: 0,
  helpOpen: false,
  boardMessage: 'Link fragments that share a motif to reveal the story.',
  log: ['Expedition launched from Helios Gate. Chart the galaxy, decode six relics.'],
  hint: 'Click a star system to inspect it. Keys 1-9 select, B opens the mystery board.',
  won: false,
  over: false,
  overReason: '',
  emberRefuelUsed: false,
  muted: false,
  flashGlyph: null,
  flashUntil: 0,
  particles: [],
  shakeUntil: 0,
  lastBeat: '',
};

export function logLine(text) {
  state.log.unshift(text);
  if (state.log.length > 4) state.log.pop();
}

export function daysUsed() {
  return START_DAYS - state.daysLeft;
}

export function relicCount() {
  return state.relics.length;
}

export function hasRelic(id) {
  return state.relics.indexOf(id) >= 0;
}

export function isThroneOpen() {
  return canOpenThrone(state);
}

export function startExpedition() {
  state.screen = 'map';
  state.hint = 'Click a neighbouring system, then TRAVEL. Slingshot past the Maw to save fuel.';
  logLine('Survey begins. Six relic fragments wait out there.');
}

export function selectSystem(id) {
  state.selected = id;
  state.slingshot = false;
  const sys = systemById(id);
  state.hint = sys.blurb;
}

export function travelCostTo(id) {
  const from = systemById(state.current);
  const to = systemById(id);
  if (!from || !to) return null;
  if (state.slingshot && slingshotAvailable(from, to)) return slingshotFuelCost(from, to);
  return baseFuelCost(from, to);
}

export function beginTravel(id) {
  if (state.traveling) return false;
  if (id === state.current) {
    state.hint = 'You are already at ' + systemById(id).name + '. Pick a neighbouring system to travel.';
    return false;
  }
  if (!areLinked(state.current, id)) {
    state.hint = 'No direct route from ' + systemById(state.current).name + ' to ' + systemById(id).name + '. Travel via a neighbouring system.';
    return false;
  }
  if (id === 'throne' && !isThroneOpen()) {
    state.hint = 'The Silent Throne is sealed. Decode all six relics and complete the board.';
    logLine('The Throne refuses to open — the board is incomplete.');
    return false;
  }
  const cost = travelCostTo(id);
  if (cost === null || state.fuel < cost) {
    state.hint = 'Not enough fuel for that jump. Refuel at Helios Gate or Ember Reach.';
    return false;
  }
  state.fuel -= cost;
  state.daysLeft -= 1;
  state.traveling = { from: state.current, to: id, slingshot: state.slingshot };
  state.travelT = 0;
  state.screen = 'map';
  state.siteOpen = false;
  logLine('Jumping to ' + systemById(id).name + (state.traveling.slingshot ? ' — slingshot past the Maw, fuel saved.' : '.') + ' Fuel -' + cost + '.');
  return true;
}

export function finishTravel() {
  const dest = state.traveling.to;
  state.current = dest;
  state.selected = dest;
  state.traveling = null;
  state.siteOpen = true;
  if (dest !== 'ember') state.emberRefuelUsed = false;
  const sys = systemById(dest);
  if (dest === 'throne') {
    winExpedition();
    return;
  }
  if (sys.fragment && !hasRelic(dest)) {
    state.hint = 'A relic sleeps here. INVESTIGATE, then decode its glyphs.';
  } else if (dest === 'helios') {
    state.hint = 'Helios Gate. REFUEL here — a full tank costs 1 day.';
  } else if (dest === 'ember') {
    state.hint = 'Ember Reach. A fuel cache orbits in the rings — REFUEL once per visit.';
  } else {
    state.hint = sys.blurb;
  }
  logLine('Arrived at ' + sys.name + '.');
  /* End conditions are judged on arrival, never mid-jump: a Throne arrival
     above already won, and 0 fuel is survivable at a refuel system. */
  checkEndConditions(dest);
}

export function refuel() {
  if (state.current === 'helios') {
    state.fuel = MAX_FUEL;
    state.daysLeft -= 1;
    logLine('Tanks refilled at Helios Gate. Fuel 100. The detour costs 1 day.');
    state.hint = 'Tanks full, but a day is gone. Pick your next system.';
    return true;
  }
  if (state.current === 'ember' && !state.emberRefuelUsed) {
    state.emberRefuelUsed = true;
    state.fuel = Math.min(MAX_FUEL, state.fuel + 25);
    logLine('Fuel cache collected at Ember Reach. Fuel +' + 25 + '.');
    return true;
  }
  return false;
}

export function startDecode() {
  const sys = systemById(state.current);
  if (!sys || !sys.fragment || hasRelic(state.current)) return false;
  /* Per-run random seed, mixed with the system id: two systems never share a
     sequence, and no two runs play the same puzzle. */
  const seed = (Math.floor(Math.random() * 2147483647) ^ hashString(state.current)) >>> 0;
  state.decode = newDecodePuzzle(mulberry32(seed));
  state.screen = 'decode';
  state.decodeFlashAt = performance.now() + 400;
  return true;
}

export function updateDecodeFlash(now) {
  const d = state.decode;
  if (!d || d.phase !== 'watch') return;
  if (now < state.decodeFlashAt) return;
  const step = Math.floor((now - state.decodeFlashAt) / 650);
  if (step < d.sequence.length) {
    state.flashGlyph = d.sequence[step];
    state.flashUntil = now + 550;
  } else if (step >= d.sequence.length + 1) {
    d.phase = 'enter';
    state.flashGlyph = null;
    d.message = 'Your turn — click the glyphs in the same order.';
  }
}

export function clickDecodeGlyph(glyph) {
  const d = state.decode;
  if (!d || d.phase !== 'enter') return;
  const attemptsBefore = d.attempts;
  decodeGlyphClicked(d, glyph);
  if (d.attempts > attemptsBefore) {
    /* A wrong glyph costs 1 fuel — guessing has a price. */
    state.fuel = Math.max(0, state.fuel - 1);
    logLine('Wrong glyph — the sequence resets. Fuel -1.');
  }
  if (d.phase === 'watch' && !d.solved) {
    state.decodeFlashAt = performance.now() + 600;
  }
  if (d.solved) {
    const sys = systemById(state.current);
    state.relics.push(state.current);
    logLine('Relic decoded: ' + sys.fragment.name + ' (' + relicCount() + '/' + RELIC_TOTAL + '). Pinned to the mystery board.');
    state.hint = 'Fragment pinned to the board. Press B to link it with another relic.';
    burstParticles(systemById(state.current).x, systemById(state.current).y, 26);
  }
}

export function closeDecode() {
  if (state.decode && state.decode.solved) {
    state.decode = null;
    state.screen = 'map';
    state.siteOpen = true;
    return;
  }
  state.decode = null;
  state.screen = 'map';
  state.siteOpen = true;
}

export function pickBoardFragment(id) {
  if (!hasRelic(id)) return;
  if (!state.boardPick) {
    state.boardPick = id;
    state.boardMessage = 'First fragment pinned: ' + systemById(id).fragment.name + '. Pick a second to test the link.';
    return;
  }
  if (state.boardPick === id) {
    state.boardPick = null;
    state.boardMessage = 'Link cancelled.';
    return;
  }
  const beat = findBeatForPair(state.boardPick, id);
  if (beat) {
    const key = linkKey(state.boardPick, id);
    if (state.links.indexOf(key) < 0) {
      state.links.push(key);
      state.revealedBeats.push(beat.beat);
      state.lastBeat = beat.beat;
      state.boardMessage = 'LINK FOUND — a story beat is revealed.';
      logLine('Board link: ' + systemById(state.boardPick).fragment.name + ' + ' + systemById(id).fragment.name + '.');
      if (boardComplete(state) && relicCount() >= RELIC_TOTAL) {
        state.boardMessage = 'THE BOARD IS COMPLETE — the Silent Throne is open. Travel there.';
        logLine('The board is complete. The Silent Throne opens.');
      }
    } else {
      state.boardMessage = 'Those two are already linked.';
    }
  } else {
    /* Wrong pairing: shake, count the attempt, no fuel cost. */
    state.boardAttempts += 1;
    state.boardMessage = 'No resonance — those fragments share no motif. Try another pairing. (Wrong links: ' + state.boardAttempts + ')';
    state.shakeUntil = performance.now() + 350;
  }
  state.boardPick = null;
}

export function winExpedition() {
  state.won = true;
  state.screen = 'win';
  logLine('The Silent Throne opens. The truth of the vanished Builders is yours.');
}

export function checkEndConditions(dest) {
  if (state.won || state.over) return;
  if (state.daysLeft <= 0) {
    state.over = true;
    state.overReason = 'The expedition ran out of days. The galaxy keeps its secrets — for now.';
    state.screen = 'over';
  } else if (state.fuel <= 0 && dest !== 'helios' && dest !== 'ember') {
    /* 0 fuel ends the run only away from a refuel system: arriving at Helios
       Gate or Ember Reach on empty tanks is survivable — refuel there. */
    state.over = true;
    state.overReason = 'Fuel exhausted, drifting between the stars. The expedition ends here.';
    state.screen = 'over';
  }
}

export function restartExpedition() {
  Object.assign(state, {
    screen: 'title', fuel: START_FUEL, daysLeft: START_DAYS, relics: [], links: [],
    revealedBeats: [], current: 'helios', selected: null, slingshot: false, traveling: null,
    travelT: 0, siteOpen: false, decode: null, boardPick: null, boardAttempts: 0,
    restartArmedUntil: 0, helpOpen: false, particles: [], shakeUntil: 0, decodeFlashAt: 0,
    flashGlyph: null, flashUntil: 0, won: false, over: false,
    overReason: '', emberRefuelUsed: false, lastBeat: '',
    boardMessage: 'Link fragments that share a motif to reveal the story.',
    hint: 'Click a star system to inspect it. Keys 1-9 select, B opens the mystery board.',
  });
  state.log = ['Expedition relaunched from Helios Gate.'];
}

export function burstParticles(x, y, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283;
    const sp = 0.6 + Math.random() * 2.4;
    state.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1 });
  }
}

export function updateParticles() {
  for (const p of state.particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.life -= 0.02;
  }
  state.particles = state.particles.filter(function (p) { return p.life > 0; });
}
