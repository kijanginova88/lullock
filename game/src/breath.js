// The closing breathing cue: slow inhale and exhale, then sleep.
export class BreathingCue {
  constructor(circleEl, textEl, dotsEl) {
    this.circle = circleEl;
    this.text = textEl;
    this.dots = dotsEl;
    this.timers = [];
    this.running = false;
  }

  buildDots(n) {
    this.dots.innerHTML = "";
    for (let i = 0; i < n; i++) {
      const d = document.createElement("span");
      d.className = "breath-dot";
      this.dots.appendChild(d);
    }
  }

  start(cycles, onDone) {
    this.stop();
    this.running = true;
    this.buildDots(Number.isFinite(cycles) ? cycles : 0);
    let done = 0;
    const step = () => {
      if (!this.running) return;
      if (done >= cycles) {
        this.running = false;
        if (onDone) onDone();
        return;
      }
      this.inhale();
      this.timers.push(
        setTimeout(() => {
          if (!this.running) return;
          this.exhale();
          this.timers.push(
            setTimeout(() => {
              if (!this.running) return;
              done++;
              const dot = this.dots.children[done - 1];
              if (dot) dot.classList.add("lit");
              step();
            }, 6000)
          );
        }, 4000)
      );
    };
    step();
  }

  inhale() {
    this.text.textContent = "breathe in…";
    this.circle.style.transition = "transform 4s ease-in-out";
    this.circle.style.transform = "scale(1.35)";
  }

  exhale() {
    this.text.textContent = "breathe out…";
    this.circle.style.transition = "transform 6s ease-in-out";
    this.circle.style.transform = "scale(1)";
  }

  // For screenshots: hold the cue mid-inhale, no timers running.
  freezeInhale() {
    this.stop();
    this.text.textContent = "breathe in…";
    this.circle.style.transition = "none";
    this.circle.style.transform = "scale(1.22)";
    this.buildDots(4);
    const first = this.dots.children[0];
    if (first) first.classList.add("lit");
  }

  stop() {
    this.running = false;
    this.timers.forEach(clearTimeout);
    this.timers = [];
  }
}
