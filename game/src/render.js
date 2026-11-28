// Canvas drawing for Lullock: night sky, rings, moons, dream arc.
import { SEGMENTS, ARC_SLOTS } from "./state.js";
import { mulberry32 } from "./state.js";

const CX = 360;
const CY = 360;
const GOLD = [242, 212, 146];
const DARK_DISC = [26, 32, 54];

export const RING_GEOMETRY = [
  { outer: 336, inner: 258, moon: 24 },
  { outer: 250, inner: 176, moon: 22 },
  { outer: 168, inner: 96, moon: 20 },
];

function shade(rgb, b) {
  return (
    "rgb(" +
    Math.round(rgb[0] * b) +
    "," +
    Math.round(rgb[1] * b) +
    "," +
    Math.round(rgb[2] * b) +
    ")"
  );
}

function rgba(rgb, a) {
  return "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + "," + a + ")";
}

// Center angle of dream-arc slot i, left to right: left, upper-left,
// top, upper-right, right.
export function slotAngle(i) {
  return -Math.PI + i * (Math.PI / 4);
}

export function makeStars(seed) {
  const rng = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < 90; i++) {
    stars.push({
      x: rng() * 720,
      y: rng() * 720,
      r: 0.6 + rng() * 1.2,
      a: 0.15 + rng() * 0.45,
      p: rng() * Math.PI * 2,
    });
  }
  return stars;
}

// A moon phase drawn with arcs only: 0 new, 1 crescent, 2 half,
// 3 gibbous, 4 full. The lit part grows from the right edge.
export function drawMoon(ctx, x, y, r, phase, b) {
  const lit = phase / 4;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = shade(DARK_DISC, b);
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  if (lit > 0) {
    ctx.fillStyle = shade(GOLD, b);
    ctx.fillRect(x, y - r, r, r * 2);
    if (lit < 0.5) {
      ctx.fillStyle = shade(DARK_DISC, b);
      ctx.beginPath();
      ctx.ellipse(x, y, r * Math.cos(Math.PI * lit), r, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (lit > 0.5) {
      ctx.beginPath();
      ctx.ellipse(x, y, r * -Math.cos(Math.PI * lit), r, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = rgba(GOLD, 0.05 + 0.28 * b);
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawSparkle(ctx, x, y, size, alpha) {
  ctx.strokeStyle = rgba(GOLD, alpha);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x - size, y);
  ctx.lineTo(x + size, y);
  ctx.moveTo(x, y - size);
  ctx.lineTo(x, y + size);
  ctx.stroke();
}

function drawRing(ctx, ring, geo, selected, b) {
  const step = Math.PI / 4;
  for (let k = 0; k < SEGMENTS; k++) {
    const center = -Math.PI + k * step - ring.theta;
    const a0 = center - step / 2;
    const a1 = center + step / 2;
    ctx.beginPath();
    ctx.arc(CX, CY, geo.outer, a0, a1);
    ctx.arc(CX, CY, geo.inner, a1, a0, true);
    ctx.closePath();
    ctx.fillStyle = k % 2 === 0 ? "rgba(255,255,255,0.025)" : "rgba(255,255,255,0.05)";
    ctx.fill();
    ctx.strokeStyle = "rgba(150,170,220,0.16)";
    ctx.lineWidth = 1;
    ctx.stroke();
    const mid = (geo.outer + geo.inner) / 2;
    const mx = CX + Math.cos(center) * mid;
    const my = CY + Math.sin(center) * mid;
    drawMoon(ctx, mx, my, geo.moon, ring.pattern[k], b);
  }
  if (selected) {
    ctx.beginPath();
    ctx.arc(CX, CY, geo.outer + 1.5, 0, Math.PI * 2);
    ctx.strokeStyle = rgba(GOLD, 0.55);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(CX, CY, geo.inner - 1.5, 0, Math.PI * 2);
    ctx.strokeStyle = rgba(GOLD, 0.4);
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

export function drawScene(ctx, rings, selected, aligned, stars, brightness, now) {
  const b = brightness;
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, shade([20, 24, 43], b));
  grad.addColorStop(1, shade([12, 15, 30], b));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 720, 720);

  for (const s of stars) {
    const tw = 0.7 + 0.3 * Math.sin(now * 0.0004 + s.p);
    ctx.globalAlpha = s.a * tw * b;
    ctx.fillStyle = "#e8e4d8";
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const halo = ctx.createRadialGradient(CX, CY, 60, CX, CY, 350);
  halo.addColorStop(0, "rgba(242,212,146,0.05)");
  halo.addColorStop(1, "rgba(242,212,146,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 720, 720);

  // The dream arc: a soft gold band over the five top slots.
  ctx.beginPath();
  ctx.arc(CX, CY, 348, -Math.PI - Math.PI / 8, Math.PI / 8);
  ctx.arc(CX, CY, 88, Math.PI / 8, -Math.PI - Math.PI / 8, true);
  ctx.closePath();
  ctx.fillStyle = rgba(GOLD, 0.1);
  ctx.fill();
  ctx.strokeStyle = rgba(GOLD, 0.38);
  ctx.lineWidth = 1.5;
  ctx.stroke();

  rings.forEach((ring, i) => {
    drawRing(ctx, ring, RING_GEOMETRY[i], i === selected, b);
  });

  for (const a of aligned) {
    const geo = RING_GEOMETRY[a.ring];
    const r = geo.outer + 10;
    const ang = slotAngle(a.slot);
    drawSparkle(ctx, CX + Math.cos(ang) * r, CY + Math.sin(ang) * r, 7, 0.85);
  }

  // A small crescent keeps watch in the middle.
  const glow = ctx.createRadialGradient(CX, CY, 4, CX, CY, 70);
  glow.addColorStop(0, rgba(GOLD, 0.14));
  glow.addColorStop(1, rgba(GOLD, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(CX, CY, 70, 0, Math.PI * 2);
  ctx.fill();
  drawMoon(ctx, CX, CY, 30, 1, b);
  drawSparkle(ctx, CX - 52, CY - 38, 4, 0.5);
  drawSparkle(ctx, CX + 56, CY + 30, 4, 0.5);
}
