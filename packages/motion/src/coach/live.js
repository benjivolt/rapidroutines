import { EXTERNAL_CUES } from './ladders.js';

/**
 * Decides which of the counter's cues are actually said during a set. Constant correction makes
 * people depend on it and does not help them learn, so the coach follows three rules from motor
 * learning research:
 *
 *   bandwidth  a form fault is only cued once it shows up on a second rep (or it is serious)
 *   one focus  one fault is coached at a time; others wait until it is fixed or the set ends
 *   fading     a fault is cued at most MAX_PER_FAULT times per set, and once it has been
 *              fixed for two reps in a row the coach says so once and goes quiet
 *
 * Setup, position and depth (partial rep) cues pass straight through: they are not technique
 * corrections but tell you why a rep did not count.
 */
const MIN_GAP_MS = 3500;
const MAX_PER_FAULT = 3;
const PRAISE_AFTER = 2;
const WINDOW = 3;

export class LiveCoach {
  constructor({ minGapMs = MIN_GAP_MS, maxPerFault = MAX_PER_FAULT, external = true } = {}) {
    this.minGapMs = minGapMs;
    this.maxPerFault = maxPerFault;
    this.external = external;
    this.reset();
  }

  reset() {
    this.recent = []; // fault lists of the last WINDOW reps
    this.said = {}; // times each fault was cued
    this.clean = {}; // clean reps in a row since a fault was cued
    this.praised = new Set();
    this.focus = null;
    this.primed = null;
    this.lastSayT = -Infinity;
  }

  /**
   * Carry the focus from the last debrief into this set: that fault becomes the one coached and
   * is cued on its first appearance, since it is already known to be a habit.
   */
  prime(id) {
    this.primed = id || null;
    this.focus = this.primed;
    return this;
  }

  seenRecently(id) {
    return this.recent.some((faults) => faults.includes(id));
  }

  /**
   * @param {Array} events  events from RepCounter.update for this frame
   * @param {number} tMs
   * @returns {{text: string, kind: string, id: string}|null} the one message to show and say
   */
  update(events, tMs) {
    let out = null;
    for (const e of events) {
      if (e.type === 'rep') {
        const faults = e.rep?.faults ?? [];
        this.recent.push(faults);
        if (this.recent.length > WINDOW) this.recent.shift();
        for (const id of Object.keys(this.said)) {
          this.clean[id] = faults.includes(id) ? 0 : (this.clean[id] || 0) + 1;
          if (this.clean[id] >= PRAISE_AFTER && !this.praised.has(id)) {
            this.praised.add(id);
            if (this.focus === id) this.focus = null;
            if (this.primed === id) this.primed = null;
            out ??= { text: 'That is it. Keep moving like that.', kind: 'praise', id: `praise:${id}` };
          }
        }
        continue;
      }
      if (e.type === 'partial') {
        out = { text: e.cue, kind: 'partial', id: 'partial' };
        continue;
      }
      if (e.type !== 'cue') continue;
      if (e.kind !== 'form') {
        out ??= { text: e.text, kind: e.kind, id: e.id };
        continue;
      }
      const id = e.id;
      const serious = (e.severity ?? 1) >= 2;
      if (!serious && id !== this.primed && !this.seenRecently(id)) continue; // bandwidth: wait for a second rep
      if ((this.said[id] || 0) >= this.maxPerFault) continue; // fading
      if (this.focus && this.focus !== id && !serious) continue; // one focus at a time
      if (tMs - this.lastSayT < this.minGapMs) continue;
      this.focus = id;
      this.said[id] = (this.said[id] || 0) + 1;
      this.clean[id] = 0;
      this.praised.delete(id);
      this.lastSayT = tMs;
      const text = this.external && EXTERNAL_CUES[id] ? EXTERNAL_CUES[id] : e.text;
      out = { text, kind: 'form', id };
    }
    if (out && out.kind !== 'form') this.lastSayT = Math.max(this.lastSayT, tMs - this.minGapMs / 2);
    return out;
  }
}
