// One Euro filter (Casiez, Roussel & Vogel, CHI 2012): adaptive low-pass filter that removes
// jitter when a joint is still and keeps lag low when it moves fast.

const alpha = (cutoff, dt) => {
  const tau = 1 / (2 * Math.PI * cutoff);
  return 1 / (1 + tau / dt);
};

export class OneEuroFilter {
  constructor({ minCutoff = 1.2, beta = 0.015, dCutoff = 1.0 } = {}) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
    this.reset();
  }

  reset() {
    this.x = null;
    this.dx = 0;
    this.t = null;
  }

  /** @param value sample, @param tMs timestamp in milliseconds */
  filter(value, tMs) {
    if (value == null || !Number.isFinite(value)) return this.x;
    if (this.x == null || this.t == null) {
      this.x = value;
      this.t = tMs;
      return value;
    }
    const dt = Math.max((tMs - this.t) / 1000, 1e-3);
    this.t = tMs;
    const rawDx = (value - this.x) / dt;
    this.dx += alpha(this.dCutoff, dt) * (rawDx - this.dx);
    const cutoff = this.minCutoff + this.beta * Math.abs(this.dx);
    this.x += alpha(cutoff, dt) * (value - this.x);
    return this.x;
  }
}

/** Running median over a fixed window, used for baselines such as standing ankle height. */
export class RollingMedian {
  constructor(size = 15) {
    this.size = size;
    this.values = [];
  }

  push(v) {
    if (!Number.isFinite(v)) return this.value();
    this.values.push(v);
    if (this.values.length > this.size) this.values.shift();
    return this.value();
  }

  value() {
    if (!this.values.length) return null;
    const s = [...this.values].sort((a, b) => a - b);
    return s[Math.floor(s.length / 2)];
  }

  reset() {
    this.values = [];
  }
}
