// Bootstrap and input for Lullock.
import {
  readParams,
  buildRings,
  alignedSlots,
  progressOf,
  brightnessFor,
  calmLineFor,
  TOTAL_SLOTS,
  SEGMENTS,
} from "./state.js";
import { rotateRing, snapRing, updateRing, syncRing, STEP } from "./rings.js";
import { drawScene, makeStars, RING_GEOMETRY } from "./render.js";
import { LullockAudio } from "./audio.js";
import { BreathingCue } from "./breath.js";

const params = readParams(location.search);
const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const dimEl = document.getElementById("dim");
const startScreen = document.getElementById("start-screen");
const breathScreen = document.getElementById("breath-screen");
const sleepScreen = document.getElementById("sleep-screen");
const calmLine = document.getElementById("calm-line");
const dotsEl = document.getElementById("progress-dots");
const muteBtn = document.getElementById("mute-btn");

let seed = params.seed;
let rings = buildRings(seed);
let selected = 0;
let screen = "start"; // start | play | breath | sleep
let progress = progressOf(rings);
let shownProgress = progress;
let solved = false;

const audio = new LullockAudio();
const breath = new BreathingCue(
  document.getElementById("breath-circle"),
  document.getElementById("breath-text"),
  document.getElementById("breath-dots")
);
const stars = makeStars(7);

const dots = [];
for (let i = 0; i < TOTAL_SLOTS; i++) {
  const d = document.createElement("span");
  d.className = "dot";
  dotsEl.appendChild(d);
  dots.push(d);
}

function showScreen(name) {
  screen = name;
  startScreen.classList.toggle("hidden", name !== "start");
  breathScreen.classList.toggle("hidden", name !== "breath");
  sleepScreen.classList.toggle("hidden", name !== "sleep");
}

function setSelected(i) {
  selected = (((i % 3) + 3) % 3);
  document.querySelectorAll(".ring-picker button").forEach((b, k) => {
    b.classList.toggle("active", k === selected);
    b.setAttribute("aria-pressed", k === selected ? "true" : "false");
  });
}

function refreshHud() {
  dots.forEach((d, i) => d.classList.toggle("lit", i < progress));
  calmLine.textContent = calmLineFor(progress);
}

function onProgressChanged() {
  const p = progressOf(rings);
  if (p > progress) audio.chime();
  progress = p;
  audio.setProgress(p);
  if (p === TOTAL_SLOTS && !solved) {
    solved = true;
    setTimeout(() => {
      showScreen("breath");
      breath.start(4, () => showScreen("sleep"));
    }, 1400);
  }
  refreshHud();
}

function turn(dir) {
  if (screen !== "play") return;
  audio.ensure();
  audio.start();
  rotateRing(rings[selected], dir, performance.now());
  onProgressChanged();
}

function beginPlay() {
  audio.ensure();
  audio.start();
  showScreen("play");
}

function beginAgain() {
  breath.stop();
  seed = Math.floor(Math.random() * 1000000) + 1;
  rings = buildRings(seed);
  progress = progressOf(rings);
  shownProgress = progress;
  solved = false;
  showScreen("play");
  refreshHud();
}

function toggleMute() {
  const muted = audio.toggleMute();
  muteBtn.textContent = muted ? "sound: off" : "sound: on";
}

function canvasPos(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) * 720) / rect.width,
    y: ((e.clientY - rect.top) * 720) / rect.height,
  };
}

function ringAt(pos) {
  const dx = pos.x - 360;
  const dy = pos.y - 360;
  const r = Math.hypot(dx, dy);
  if (r > RING_GEOMETRY[0].inner - 6 && r < RING_GEOMETRY[0].outer + 14) return 0;
  if (r > RING_GEOMETRY[1].inner - 6 && r < RING_GEOMETRY[1].outer + 6) return 1;
  if (r > RING_GEOMETRY[2].inner - 6 && r < RING_GEOMETRY[2].outer + 6) return 2;
  return null;
}

let drag = null;
canvas.addEventListener("pointerdown", (e) => {
  audio.ensure();
  audio.start();
  const pos = canvasPos(e);
  const ring = ringAt(pos);
  if (ring === null) return;
  setSelected(ring);
  drag = {
    ring,
    startAngle: Math.atan2(pos.y - 360, pos.x - 360),
    startTheta: rings[ring].theta,
    startOffset: rings[ring].offset,
  };
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener("pointermove", (e) => {
  if (!drag) return;
  const pos = canvasPos(e);
  const a = Math.atan2(pos.y - 360, pos.x - 360);
  let d = a - drag.startAngle;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  const ring = rings[drag.ring];
  ring.animStart = 0;
  ring.theta = drag.startTheta - d;
  const steps = Math.round((drag.startTheta - ring.theta) / STEP);
  ring.offset = (((drag.startOffset - steps) % SEGMENTS) + SEGMENTS) % SEGMENTS;
  onProgressChanged();
});

canvas.addEventListener("pointerup", () => {
  if (!drag) return;
  snapRing(rings[drag.ring], performance.now(), 320);
  drag = null;
  onProgressChanged();
});

canvas.addEventListener("pointercancel", () => {
  if (!drag) return;
  snapRing(rings[drag.ring], performance.now(), 320);
  drag = null;
});

window.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && screen === "start") {
    beginPlay();
    return;
  }
  if (e.key === "Enter" && screen === "sleep") {
    beginAgain();
    return;
  }
  if (screen !== "play") return;
  if (e.key === "ArrowLeft") {
    e.preventDefault();
    turn(-1);
  } else if (e.key === "ArrowRight") {
    e.preventDefault();
    turn(1);
  } else if (e.key === "1" || e.key === "2" || e.key === "3") {
    setSelected(Number(e.key) - 1);
  } else if (e.key === "Tab") {
    e.preventDefault();
    setSelected(selected + 1);
  } else if (e.key.toLowerCase() === "m") {
    toggleMute();
  }
});

document.getElementById("begin-btn").addEventListener("click", beginPlay);
document.getElementById("again-btn").addEventListener("click", beginAgain);
document.getElementById("stay-btn").addEventListener("click", () => {
  breath.stop();
  showScreen("breath");
  breath.start(Infinity, null);
});
document.getElementById("turn-left").addEventListener("click", () => turn(-1));
document.getElementById("turn-right").addEventListener("click", () => turn(1));
document.querySelectorAll(".ring-picker button").forEach((b) => {
  b.addEventListener("click", () => {
    setSelected(Number(b.dataset.ring));
    audio.ensure();
    audio.start();
  });
});
muteBtn.addEventListener("click", () => {
  audio.ensure();
  toggleMute();
});

// Screenshot modes: states are set directly, with no transition.
if (params.shot === "play") {
  // Two rings solved and the third one step away: about two thirds aligned.
  rings.forEach((ring, i) => {
    ring.offset = i < 2 ? ring.solution : (ring.solution + 1) % SEGMENTS;
    syncRing(ring);
  });
  progress = progressOf(rings);
  shownProgress = progress;
  showScreen("play");
} else if (params.shot === "end") {
  progress = TOTAL_SLOTS;
  shownProgress = TOTAL_SLOTS;
  showScreen("breath");
  breath.freezeInhale();
} else {
  showScreen("start");
}
setSelected(0);
refreshHud();

let lastNow = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - lastNow) / 1000);
  lastNow = now;
  for (const ring of rings) updateRing(ring, now);
  if (!params.shot) {
    shownProgress += (progress - shownProgress) * (1 - Math.exp(-dt / 1.4));
    if (Math.abs(progress - shownProgress) < 0.01) shownProgress = progress;
  }
  const b = brightnessFor(shownProgress);
  drawScene(ctx, rings, selected, alignedSlots(rings), stars, b, now);
  dimEl.style.opacity = String(0.3 * (shownProgress / TOTAL_SLOTS));
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
