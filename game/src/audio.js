/* Tiny WebAudio bleeps, started only on a user gesture. Safe to mute. */

let audioCtx = null;

export function ensureAudio() {
  if (audioCtx) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  } catch (e) {
    audioCtx = null;
  }
}

export function playBlip(freq, dur, muted) {
  if (muted || !audioCtx) return;
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + dur);
  } catch (e) {
    /* audio is cosmetic; never break the game */
  }
}

export function playChime(muted) {
  playBlip(523, 0.18, muted);
  setTimeout(function () { playBlip(784, 0.25, muted); }, 120);
}
