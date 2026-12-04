/* Seeded random numbers (mulberry32) so the galaxy is identical on every run. */

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* Small string hash (FNV-1a) for per-system decode seeds. */
export function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function makeStarfield(seed, count, width, height) {
  const rnd = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rnd() * width,
      y: rnd() * height,
      r: 0.4 + rnd() * 1.6,
      tw: rnd() * 6.28,
      tint: rnd(),
    });
  }
  return stars;
}

export function makeNebulae(seed, count, width, height) {
  const rnd = mulberry32(seed + 77);
  const blobs = [];
  const hues = [265, 210, 320, 190, 285];
  for (let i = 0; i < count; i++) {
    blobs.push({
      x: rnd() * width,
      y: rnd() * height,
      r: 120 + rnd() * 220,
      hue: hues[i % hues.length],
      alpha: 0.10 + rnd() * 0.10,
    });
  }
  return blobs;
}
