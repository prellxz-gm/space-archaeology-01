/* Galaxy data for Starlight Relics: star systems, routes, relic fragments, story beats. */

export const WORLD_SEED = 20261204;
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const START_FUEL = 100;
export const MAX_FUEL = 100;
export const START_DAYS = 22;
export const RELIC_TOTAL = 6;

export const SYSTEMS = [
  { id: 'helios', name: 'Helios Gate', x: 170, y: 360, kind: 'gate', color: '#ffd27a', size: 26,
    blurb: 'Home port. Refuel here before every long leg.',
    site: 'The expedition launches from Helios Gate, a bright harbour star with a full fuel depot.' },
  { id: 'varn', name: 'Varn Hollow', x: 385, y: 205, kind: 'deadworld', color: '#b8a88a', size: 22,
    blurb: 'A dead world. Cities stand empty under a grey sky.',
    site: 'Varn Hollow: a world of empty cities. Every door stands open, every street is dust.',
    fragment: { name: 'Spiral Tablet', motif: 'spiral', glyph: 'SPIRAL',
      text: 'A stone tablet etched with a spiral that never ends. The same spiral appears on every world.' } },
  { id: 'choir', name: 'Signal Choir', x: 360, y: 525, kind: 'signal', color: '#5fe8c8', size: 20,
    blurb: 'A signal source singing in prime numbers.',
    site: 'Signal Choir: a lone beacon broadcasting prime numbers into the dark, patient as a lighthouse.',
    fragment: { name: 'Choir Crystal', motif: 'wave', glyph: 'WAVE',
      text: 'A crystal humming the beacon song. Its waves match the spiral tablet, note for note.' } },
  { id: 'keth', name: "Keth's Tear", x: 590, y: 165, kind: 'moon', color: '#dfe8ff', size: 19,
    blurb: 'A shattered moon, split by one clean blow.',
    site: "Keth's Tear: a moon split by a single clean blow, its core exposed like a broken egg.",
    fragment: { name: 'Moon Core Shard', motif: 'eye', glyph: 'EYE',
      text: 'A shard from the moon core. Inside it, an eye that watches the stars and counts them.' } },
  { id: 'maw', name: 'Maw of Aurel', x: 625, y: 380, kind: 'blackhole', color: '#b78cff', size: 24,
    blurb: 'A gravity anomaly. Slingshot here to save fuel.',
    site: 'Maw of Aurel: a quiet black hole, its accretion disc turning slowly. Its pull bends every route.',
    fragment: { name: 'Event-Horizon Lens', motif: 'seed', glyph: 'SEED',
      text: 'A lens that survived the Maw. Through it, the galaxy looks like a seed about to sprout.' } },
  { id: 'derelict', name: 'The Derelict', x: 565, y: 565, kind: 'fleet', color: '#e08a5a', size: 21,
    blurb: 'A derelict fleet, frozen mid-formation.',
    site: 'The Derelict: a fleet frozen mid-formation, hulls dark, logs still warm in their cradles.',
    fragment: { name: "Captain's Crown", motif: 'crown', glyph: 'CROWN',
      text: "The fleet captain's crown, grown not forged. It names the eye in the moon as its king." } },
  { id: 'vault', name: 'Buried Vault', x: 835, y: 230, kind: 'vault', color: '#ffcf5e', size: 22,
    blurb: 'A vault buried under amber ice.',
    site: 'Buried Vault: a door under amber ice, sealed from the inside. Someone locked the truth away.',
    fragment: { name: 'Vault Keystone', motif: 'key', glyph: 'KEY',
      text: 'The vault keystone. It fits a lock no one built — a lock shaped like a seed.' } },
  { id: 'ember', name: 'Ember Reach', x: 865, y: 525, kind: 'ringed', color: '#ff7a5e', size: 23,
    blurb: 'A ringed ember world. A small fuel cache orbits here.',
    site: 'Ember Reach: a ringed world burning low and red. A fuel cache drifts in its rings.',
    fragment: null },
  { id: 'throne', name: 'The Silent Throne', x: 1095, y: 360, kind: 'throne', color: '#c9a7ff', size: 28,
    blurb: 'The final system. Opens when the board is complete.',
    site: 'The Silent Throne: the last system, where the vanished civilization left its answer.',
    fragment: null },
];

export const ROUTES = [
  ['helios', 'varn'], ['helios', 'choir'], ['varn', 'keth'], ['varn', 'maw'],
  ['choir', 'derelict'], ['choir', 'maw'], ['keth', 'vault'], ['keth', 'maw'],
  ['maw', 'vault'], ['maw', 'ember'], ['derelict', 'ember'], ['vault', 'throne'],
  ['ember', 'throne'], ['vault', 'ember'],
];

export const LINK_PAIRS = [
  { a: 'varn', b: 'choir', beat: 'THE FIRST BEAT — The spiral and the wave are one song. The Builders sang their cities into being, and the song is still playing.' },
  { a: 'keth', b: 'derelict', beat: 'THE SECOND BEAT — The eye in the moon was the Builders\u2019 king, and the fleet was its guard. When the king went silent, the fleet stopped mid-flight.' },
  { a: 'maw', b: 'vault', beat: 'THE THIRD BEAT — The Builders locked their truth in the vault and hid the key inside a seed, then fed the seed to the black hole — so only a people who could ride gravity could ever read it.' },
];

export const ENDING_STORY = 'THE TRUTH OF THE VANISHED — The Builders did not die. They folded themselves into the galaxy: their cities became the spiral, their king became the watching eye, their song became the beacon. They left the relics as a test — and you passed it. The galaxy is not empty. It is waiting for its archaeologists.';

export const GLYPHS = ['\u25C6', '\u25B2', '\u25CF', '\u25A0', '\u2605', '\u2726'];

export function systemById(id) {
  return SYSTEMS.find(function (s) { return s.id === id; });
}

export function areLinked(a, b) {
  return ROUTES.some(function (r) {
    return (r[0] === a && r[1] === b) || (r[0] === b && r[1] === a);
  });
}

export function fragmentSystems() {
  return SYSTEMS.filter(function (s) { return s.fragment; });
}
