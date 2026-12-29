// History of one aircraft. Samples arrive about every 6 seconds, the screen
// redraws 60 times a second, so at() interpolates between them.

// Seconds. One lost sample is tolerated, two are not.
export const STALE_AFTER = 13;
export const INVALID_AFTER = 30;

const SMOOTH = ['altitude', 'pressureAltitude', 'ias', 'gs', 'mach', 'roll', 'verticalSpeed'];
const MEASURED = [...SMOOTH, 'heading', 'selectedAltitude', 'qnh'];

export function lerp(a, b, k) {
  if (a === null) return null;
  if (b === null) return a;
  return a + (b - a) * k;
}

// Goes the short way round: 350 -> 010 passes through north, not south.
export function lerpHeading(a, b, k) {
  if (a === null || b === null) return a;
  const turn = ((b - a + 540) % 360) - 180;
  return (a + turn * k + 360) % 360;
}

export class Track {
  constructor(samples = [], { keep = Infinity } = {}) {
    this.samples = [];
    this.keep = keep;
    samples.forEach((s) => this.push(s));
  }

  get start() {
    return this.samples[0]?.time ?? 0;
  }

  get end() {
    return this.samples.at(-1)?.time ?? 0;
  }

  push(sample) {
    if (this.samples.length && sample.time <= this.end) return;
    this.samples.push(sample);
    if (this.samples.length > this.keep) this.samples.shift();
  }

  at(time) {
    if (!this.samples.length || time < this.start) return null;

    let i = this.samples.length - 1;
    while (this.samples[i].time > time) i--;
    const a = this.samples[i];
    const b = this.samples[i + 1];
    const age = time - a.time;

    // Do not invent a smooth line across a reception gap.
    if (b && b.time - a.time <= STALE_AFTER) {
      const k = age / (b.time - a.time);
      const state = { ...a, time, freshness: 'fresh' };
      for (const key of SMOOTH) state[key] = lerp(a[key], b[key], k);
      state.heading = lerpHeading(a.heading, b.heading, k);
      return state;
    }

    if (age > INVALID_AFTER) {
      const state = { ...a, time, freshness: 'invalid' };
      for (const key of MEASURED) state[key] = null;
      return state;
    }
    return { ...a, time, freshness: age > STALE_AFTER ? 'stale' : 'fresh' };
  }
}
