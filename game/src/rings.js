// Puzzle logic for Lullock's three rings: slow turns and drag snapping.
import { SEGMENTS } from "./state.js";

export const STEP = Math.PI / 4;
export const TURN_MS = 700;

export function easeInOutSine(t) {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

// Put a ring's displayed angle exactly on its logical offset, no motion.
export function syncRing(ring) {
  const a = ring.offset * STEP;
  ring.theta = a;
  ring.targetTheta = a;
  ring.animFrom = a;
  ring.animStart = 0;
}

// Advance a ring's ease animation toward its target angle.
export function updateRing(ring, now) {
  if (ring.animStart === 0) return;
  const t = Math.min(1, (now - ring.animStart) / ring.animDur);
  const e = easeInOutSine(t);
  ring.theta = ring.animFrom + (ring.targetTheta - ring.animFrom) * e;
  if (t >= 1) {
    ring.theta = ring.targetTheta;
    ring.animStart = 0;
  }
}

// Turn one step. dir +1 is clockwise, -1 counter-clockwise.
// A clockwise turn moves the segment at the top toward the right,
// so the logical offset falls by one.
export function rotateRing(ring, dir, now) {
  updateRing(ring, now);
  ring.offset = (((ring.offset - dir) % SEGMENTS) + SEGMENTS) % SEGMENTS;
  ring.animFrom = ring.theta;
  ring.targetTheta = ring.theta - dir * STEP;
  ring.animStart = now;
  ring.animDur = TURN_MS;
}

// After a drag, ease the ring onto the nearest whole step.
export function snapRing(ring, now, dur) {
  updateRing(ring, now);
  const target = ring.offset * STEP;
  const twoPi = Math.PI * 2;
  let delta = ((((target - ring.theta) % twoPi) + twoPi * 1.5) % twoPi) - Math.PI;
  ring.animFrom = ring.theta;
  ring.targetTheta = ring.theta + delta;
  ring.animStart = now;
  ring.animDur = dur;
}
