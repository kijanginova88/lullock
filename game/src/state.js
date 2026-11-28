// State, seeds and dimming for Lullock.

export const RING_COUNT = 3;
export const SEGMENTS = 8;
export const ARC_SLOTS = 5;
export const TOTAL_SLOTS = RING_COUNT * ARC_SLOTS;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function readParams(search) {
  const q = new URLSearchParams(search);
  const seedRaw = Number.parseInt(q.get("seed") || "1", 10);
  const seed = Number.isFinite(seedRaw) ? seedRaw : 1;
  const shot = q.get("shot");
  return {
    seed,
    shot: shot === "start" || shot === "play" || shot === "end" ? shot : null,
  };
}

function countSolutions(pattern) {
  let n = 0;
  for (let o = 0; o < SEGMENTS; o++) {
    let ok = true;
    for (let i = 0; i < ARC_SLOTS; i++) {
      if (pattern[(o + i) % SEGMENTS] !== i) {
        ok = false;
        break;
      }
    }
    if (ok) n++;
  }
  return n;
}

function solutionOffset(pattern) {
  for (let o = 0; o < SEGMENTS; o++) {
    let ok = true;
    for (let i = 0; i < ARC_SLOTS; i++) {
      if (pattern[(o + i) % SEGMENTS] !== i) {
        ok = false;
        break;
      }
    }
    if (ok) return o;
  }
  return 0;
}

// Build the three rings for a seed. Each ring holds the moon-phase run
// 0,1,2,3,4 (new, crescent, half, gibbous, full) somewhere around it,
// plus three filler phases; exactly one rotation lines the run up with
// the dream arc, and the starting rotation is never that one.
export function buildRings(seed) {
  const rng = mulberry32(seed);
  const rings = [];
  for (let r = 0; r < RING_COUNT; r++) {
    let pattern;
    for (;;) {
      const fillers = [0, 1, 2].map(() => Math.floor(rng() * 5));
      const base = [0, 1, 2, 3, 4, fillers[0], fillers[1], fillers[2]];
      const spin = Math.floor(rng() * SEGMENTS);
      pattern = base.map((_, k) => base[(k + spin) % SEGMENTS]);
      if (countSolutions(pattern) === 1) break;
    }
    const solution = solutionOffset(pattern);
    let offset = Math.floor(rng() * SEGMENTS);
    if (offset === solution) offset = (offset + 3) % SEGMENTS;
    rings.push({
      pattern,
      solution,
      offset,
      theta: (offset * Math.PI) / 4,
      targetTheta: (offset * Math.PI) / 4,
      animFrom: (offset * Math.PI) / 4,
      animStart: 0,
      animDur: 700,
    });
  }
  return rings;
}

// The dream arc's slots, left to right, want phases 0,1,2,3,4.
// Returns the aligned slots as { ring, slot } pairs.
export function alignedSlots(rings) {
  const out = [];
  rings.forEach((ring, r) => {
    for (let i = 0; i < ARC_SLOTS; i++) {
      if (ring.pattern[(ring.offset + i) % SEGMENTS] === i) {
        out.push({ ring: r, slot: i });
      }
    }
  });
  return out;
}

export function progressOf(rings) {
  return alignedSlots(rings).length;
}

// Brightness eases from 1.0 down to about 0.55 as the puzzle settles.
export function brightnessFor(progress) {
  return 1 - 0.45 * (progress / TOTAL_SLOTS);
}

export function calmLineFor(progress) {
  const f = progress / TOTAL_SLOTS;
  if (progress === TOTAL_SLOTS) return "The puzzle settles…";
  if (f >= 2 / 3) return "Almost there. Breathe slow.";
  if (f >= 1 / 3) return "The moon is gathering itself.";
  if (f > 0) return "Slowly… the night is listening.";
  return "Turn a ring. Let the moon find its place.";
}
