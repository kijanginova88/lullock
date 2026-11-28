// Soft synthesized pad for Lullock. Starts only after the first gesture.
import { TOTAL_SLOTS } from "./state.js";

export class LullockAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.progress = 0;
    this.started = false;
  }

  ensure() {
    if (this.ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0;
      this.master.connect(this.ctx.destination);

      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 480;
      filter.Q.value = 0.6;
      filter.connect(this.master);

      const o1 = this.ctx.createOscillator();
      o1.type = "sine";
      o1.frequency.value = 110;
      const o2 = this.ctx.createOscillator();
      o2.type = "triangle";
      o2.frequency.value = 164.81;
      const g1 = this.ctx.createGain();
      g1.gain.value = 0.5;
      const g2 = this.ctx.createGain();
      g2.gain.value = 0.35;
      o1.connect(g1);
      g1.connect(filter);
      o2.connect(g2);
      g2.connect(filter);

      const lfo = this.ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 0.06;
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 170;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      const sway = this.ctx.createOscillator();
      sway.type = "sine";
      sway.frequency.value = 0.05;
      const swayGain = this.ctx.createGain();
      swayGain.gain.value = 0.08;
      sway.connect(swayGain);
      swayGain.connect(this.master.gain);

      o1.start();
      o2.start();
      lfo.start();
      sway.start();
    } catch (err) {
      this.ctx = null;
      return false;
    }
    return true;
  }

  volumeFor(progress) {
    return 0.12 * (1 - (progress / TOTAL_SLOTS) * 0.7);
  }

  start() {
    if (!this.ensure()) return;
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    this.started = true;
    this.applyVolume();
  }

  applyVolume() {
    if (!this.ctx || !this.master) return;
    const target = this.muted || !this.started ? 0 : this.volumeFor(this.progress);
    this.master.gain.setTargetAtTime(target, this.ctx.currentTime, 1.2);
  }

  setProgress(p) {
    this.progress = p;
    this.applyVolume();
  }

  toggleMute() {
    this.muted = !this.muted;
    this.applyVolume();
    return this.muted;
  }

  // A very soft chime when a new moon settles into the arc.
  chime() {
    if (!this.ctx || this.muted || !this.started) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    o.type = "sine";
    o.frequency.value = 523.25;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.045, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + 1.7);
  }
}
