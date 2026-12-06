/** Deterministic uniform [0, 1) PRNG from a string seed (FNV-1a seed → Murmur-style mix). */
export function seededRandom(seed: string): () => number {
  let hash = 2166136261 >>> 0;
  for (let charIndex = 0; charIndex < seed.length; charIndex++) {
    hash ^= seed.charCodeAt(charIndex);
    hash = Math.imul(hash, 16777619);
  }
  return () => {
    hash += 0x6d2b79f5;
    let mixed = Math.imul(hash ^ (hash >>> 15), 1 | hash);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}
