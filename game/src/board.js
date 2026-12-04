/* Mystery board: link two decoded fragments that share a motif-pair to reveal a story beat. */

import { LINK_PAIRS } from './config.js';

export function linkKey(a, b) {
  return [a, b].sort().join('+');
}

export function findBeatForPair(a, b) {
  for (const p of LINK_PAIRS) {
    if ((p.a === a && p.b === b) || (p.a === b && p.b === a)) return p;
  }
  return null;
}

export function boardComplete(state) {
  return LINK_PAIRS.every(function (p) {
    return state.links.indexOf(linkKey(p.a, p.b)) >= 0;
  });
}

export function canOpenThrone(state) {
  return state.relics.length >= 6 && boardComplete(state);
}
