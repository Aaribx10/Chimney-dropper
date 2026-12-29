export class Foley {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx?.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  // Soft whistle on release
  drop() {
    const ctx = this.unlock();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(480, t);
    osc.frequency.exponentialRampToValueAtTime(195, t + 0.13);

    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.08, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.15);
  }

  // Two-voice brass/bell chime scaled by combo chain
  chime(chain) {
    const ctx = this.unlock();
    if (!ctx) return;
    const t = ctx.currentTime;
    const root = 440 * Math.pow(1.06, Math.min(chain - 1, 9) * 2);

    [1, 1.5].forEach((ratio, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(root * ratio, t + idx * 0.035);

      const peak = idx === 0 ? 0.11 : 0.07;
      g.gain.setValueAtTime(0.001, t + idx * 0.035);
      g.gain.linearRampToValueAtTime(peak, t + idx * 0.035 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28 + idx * 0.05);

      osc.connect(g).connect(ctx.destination);
      osc.start(t + idx * 0.035);
      osc.stop(t + 0.36);
    });
  }

  // Muffled roof thud on miss
  thud() {
    const ctx = this.unlock();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(52, t + 0.2);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(320, t);

    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.14, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

    osc.connect(filter).connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.23);
  }
}

