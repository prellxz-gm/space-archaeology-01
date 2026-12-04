/* Artifact decoding: a glyph-sequence memory puzzle, one real interaction per relic. */

import { GLYPHS } from './config.js';

export function newDecodePuzzle(rnd) {
  const seq = [];
  const pool = GLYPHS.slice();
  for (let i = 0; i < 4; i++) {
    const k = Math.floor(rnd() * pool.length);
    seq.push(pool.splice(k, 1)[0]);
  }
  return {
    sequence: seq,
    phase: 'watch',
    flashIndex: -1,
    flashUntil: 0,
    entered: [],
    attempts: 0,
    solved: false,
    message: 'Watch the glyphs light up, then repeat the sequence.',
  };
}

export function decodeGlyphClicked(puzzle, glyph) {
  if (puzzle.phase !== 'enter' || puzzle.solved) return puzzle;
  const expected = puzzle.sequence[puzzle.entered.length];
  if (glyph === expected) {
    puzzle.entered.push(glyph);
    puzzle.message = 'Glyph accepted — ' + puzzle.entered.length + ' of 4.';
    if (puzzle.entered.length === 4) {
      puzzle.solved = true;
      puzzle.phase = 'done';
      puzzle.message = 'Sequence complete. The relic hums and opens.';
    }
  } else {
    puzzle.attempts += 1;
    puzzle.entered = [];
    puzzle.message = 'Wrong glyph — the sequence resets, and the surge costs 1 fuel. Watch again.';
    puzzle.phase = 'watch';
    puzzle.flashIndex = -1;
  }
  return puzzle;
}
