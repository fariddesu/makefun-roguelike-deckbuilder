// Deterministic seeded PRNG (Mulberry32) and collection helpers for reproducible runs.

export function createRng(seedValue = 1337) {
  let state = (Number(seedValue) >>> 0) || 1;

  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function int(min, max) {
    return Math.floor(next() * (max - min + 1)) + min;
  }

  function pick(list) {
    if (!list || list.length === 0) return null;
    return list[Math.floor(next() * list.length)];
  }

  function shuffle(list) {
    const arr = [...list];
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(next() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function sampleUnique(list, count) {
    return shuffle(list).slice(0, Math.min(count, list.length));
  }

  return {
    next,
    int,
    pick,
    shuffle,
    sampleUnique,
    getSeed: () => state,
  };
}
