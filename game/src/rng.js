// Seeded RNG (mulberry32). One stream, threaded through the whole match:
// the same seed always plays the same match, so screenshots are reproducible
// and the game is deterministic. Nothing in the simulation uses Math.random.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [min, max] from a seeded stream. */
export function rngInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** Pick one element of an array from a seeded stream. */
export function rngPick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
