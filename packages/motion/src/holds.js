import { OneEuroFilter } from './filters.js';
import { clamp } from './geometry.js';

/**
 * HoldBot: judges static holds. Each hold lists criteria, each a measure with an allowed range.
 * The clock only runs while every criterion is inside its range; short dips shorter than the
 * grace period are forgiven so detection jitter does not reset a good hold. Lever and planche
 * holds also report which progression (tuck, advanced tuck, full) the body shape matches.
 */

const GRACE_MS = 350;
const AUTO_STOP_MS = 2500;
const CUE_THROTTLE_MS = 3000;
const SOFTNESS = 15; // degrees (or equivalent units) outside a range before quality hits 0

const within = (v, [lo, hi]) => v >= lo && v <= hi;
const quality = (v, [lo, hi], soft) => {
  if (v == null) return 0;
  if (within(v, [lo, hi])) return 1;
  const d = v < lo ? lo - v : v - hi;
  return clamp(1 - d / soft, 0, 1);
};

const leverLevel = (p) => {
  const hip = p.both('hip');
  const knee = p.both('knee');
  if (hip == null || knee == null) return null;
  if (knee >= 150 && hip >= 150) return 'full';
  if (knee < 150 && hip >= 140) return 'advancedTuck';
  return 'tuck';
};

export const LEVEL_LABELS = {
  tuck: 'Tuck',
  advancedTuck: 'Advanced tuck',
  full: 'Full / straddle',
  lean: 'Planche lean',
  tuckLSit: 'Tuck L-sit',
  lSit: 'L-sit',
};

export const HOLDS = [
  {
    id: 'plank',
    name: 'Plank',
    level: 1,
    view: 'side',
    target: 60,
    setup: 'Camera side-on at floor level, full body in frame.',
    criteria: [
      { id: 'horizontal', label: 'Body horizontal', measure: (p) => p.trunkIncline, range: [55, 115], cue: 'Get down into a plank.' },
      { id: 'line', label: 'Straight body line', measure: (p) => p.both('bodyLine'), range: [160, 180], cue: 'Straighten your body from head to heels.', region: 'hips' },
      { id: 'sag', label: 'Hips level', measure: (p) => p.sag(), range: [-0.2, 0.18], soft: 0.25, cue: 'Keep your hips in line; brace your core.', region: 'hips' },
    ],
  },
  {
    id: 'sidePlank',
    name: 'Side Plank',
    level: 1,
    view: 'front',
    target: 45,
    setup: 'Face the camera on your side; whole body in frame.',
    criteria: [
      { id: 'tilted', label: 'Body diagonal', measure: (p) => p.trunkIncline, range: [45, 95], cue: 'Prop up on your forearm with feet stacked.' },
      { id: 'line', label: 'Straight body line', measure: (p) => p.both('bodyLine'), range: [160, 180], cue: 'Lift your hips; make one straight line.', region: 'hips' },
    ],
  },
  {
    id: 'hollowBody',
    name: 'Hollow Body Hold',
    level: 1,
    view: 'side',
    target: 45,
    setup: 'Lie side-on to the camera at floor level.',
    criteria: [
      { id: 'lying', label: 'Lying on back', measure: (p) => p.trunkIncline, range: [55, 90], cue: 'Lie on your back, shoulders just off the floor.' },
      { id: 'legsStraight', label: 'Legs straight', measure: (p) => p.both('knee'), range: [150, 180], cue: 'Straighten your legs.', region: 'leftLeg' },
      { id: 'shape', label: 'Hollow shape', measure: (p) => p.both('hip'), range: [130, 172], cue: 'Lift legs and shoulders slightly; press your lower back down.', region: 'hips' },
      { id: 'feetUp', label: 'Feet off floor', measure: (p) => p.above('midAnkle', 'midHip'), range: [0.08, 1.2], soft: 0.2, cue: 'Lift your feet off the floor.', region: 'leftLeg' },
    ],
  },
  {
    id: 'lSit',
    name: 'L-Sit',
    level: 2,
    view: 'side',
    target: 20,
    setup: 'Camera side-on at hip height, hands and feet in frame.',
    levelOf: (p) => ((p.both('knee') ?? 180) < 130 ? 'tuckLSit' : 'lSit'),
    criteria: [
      { id: 'upright', label: 'Torso upright', measure: (p) => p.trunkIncline, range: [0, 30], cue: 'Sit tall; push the floor away.' },
      { id: 'armsStraight', label: 'Arms locked', measure: (p) => p.both('elbow'), range: [150, 180], cue: 'Lock your elbows.', region: 'leftArm' },
      { id: 'hips90', label: 'Legs at hip height', measure: (p) => p.both('hip'), range: [65, 115], cue: 'Lift your legs to hip height.', region: 'hips' },
      { id: 'supported', label: 'Hands below hips', measure: (p) => p.above('midHip', 'midWrist'), range: [-0.25, 1], soft: 0.2, cue: 'Support your weight on your hands.' },
    ],
  },
  {
    id: 'wallSit',
    name: 'Wall Sit',
    level: 1,
    view: 'side',
    target: 60,
    setup: 'Back against a wall, side-on to the camera.',
    criteria: [
      { id: 'knee90', label: 'Knees at 90°', measure: (p) => p.both('knee'), range: [75, 110], cue: 'Slide down until your knees are at 90°.', region: 'leftLeg' },
      { id: 'hip90', label: 'Thighs parallel', measure: (p) => p.both('hip'), range: [75, 115], cue: 'Thighs parallel to the floor.', region: 'hips' },
      { id: 'upright', label: 'Back on the wall', measure: (p) => p.trunkIncline, range: [0, 20], cue: 'Keep your back flat against the wall.' },
    ],
  },
  {
    id: 'deadHang',
    name: 'Dead Hang',
    level: 1,
    view: 'front',
    target: 60,
    setup: 'Camera in front of the bar, hands to feet in frame.',
    criteria: [
      { id: 'hanging', label: 'Hands above head', measure: (p) => p.above('midWrist', 'nose'), range: [0.2, 3], soft: 0.2, cue: 'Grab the bar and hang.' },
      { id: 'armsStraight', label: 'Arms straight', measure: (p) => p.both('elbow'), range: [150, 180], cue: 'Let your arms straighten fully.', region: 'leftArm' },
      { id: 'still', label: 'Body vertical', measure: (p) => p.trunkIncline, range: [0, 20], cue: 'Stop swinging; stay vertical.' },
    ],
  },
  {
    id: 'handstand',
    name: 'Handstand',
    level: 3,
    view: 'side',
    target: 30,
    setup: 'Camera side-on with room above your feet. A wall is fine.',
    criteria: [
      { id: 'inverted', label: 'Upside down', measure: (p) => p.above('midAnkle', 'midShoulder'), range: [1, 5], soft: 0.5, cue: 'Kick up into the handstand.' },
      { id: 'armsStraight', label: 'Arms locked', measure: (p) => p.both('elbow'), range: [155, 180], cue: 'Lock your elbows and push tall.', region: 'leftArm' },
      { id: 'line', label: 'Straight line', measure: (p) => p.both('bodyLine'), range: [158, 180], cue: 'Squeeze glutes; avoid a banana back.', region: 'hips' },
      { id: 'stacked', label: 'Stacked vertically', measure: (p) => p.trunkIncline, range: [0, 15], cue: 'Stack hips over shoulders.' },
    ],
  },
  {
    id: 'frontLever',
    name: 'Front Lever',
    level: 3,
    view: 'side',
    target: 10,
    levelOf: leverLevel,
    setup: 'Camera side-on at bar height, whole body in frame.',
    criteria: [
      { id: 'hanging', label: 'Hands above shoulders', measure: (p) => p.above('midWrist', 'midShoulder'), range: [0.15, 3], soft: 0.2, cue: 'Hang from the bar.' },
      { id: 'armsStraight', label: 'Arms straight', measure: (p) => p.both('elbow'), range: [150, 180], cue: 'Keep your arms straight; pull the bar down to your hips.', region: 'leftArm' },
      { id: 'level', label: 'Hips level with shoulders', measure: (p) => p.above('midHip', 'midShoulder'), range: [-0.3, 0.3], soft: 0.25, cue: 'Raise your hips to shoulder height.', region: 'hips' },
    ],
  },
  {
    id: 'planche',
    name: 'Planche / Planche Lean',
    level: 3,
    view: 'side',
    target: 10,
    levelOf: (p) => ((p.above('midAnkle', 'midWrist') ?? 1) < 0.25 ? 'lean' : leverLevel(p)),
    setup: 'Camera side-on at floor level, hands and feet in frame.',
    criteria: [
      { id: 'support', label: 'Hands below shoulders', measure: (p) => p.above('midShoulder', 'midWrist'), range: [0.15, 2], soft: 0.2, cue: 'Place your hands on the floor or parallettes.' },
      { id: 'armsStraight', label: 'Arms locked', measure: (p) => p.both('elbow'), range: [150, 180], cue: 'Lock your elbows.', region: 'leftArm' },
      { id: 'forward', label: 'Shoulders ahead of hands', measure: (p) => p.apart('midShoulder', 'midWrist'), range: [0.15, 1.5], soft: 0.15, cue: 'Lean your shoulders further forward past your hands.' },
      { id: 'level', label: 'Body near horizontal', measure: (p) => p.trunkIncline, range: [55, 110], cue: 'Lower your shoulders and lift your hips toward horizontal.', region: 'hips' },
    ],
  },
];

export const HOLD_BY_ID = Object.fromEntries(HOLDS.map((h) => [h.id, h]));

export class HoldJudge {
  constructor(hold) {
    this.hold = hold;
    this.filters = Object.fromEntries(hold.criteria.map((c) => [c.id, new OneEuroFilter({ minCutoff: 1, beta: 0.01 })]));
    this.reset();
  }

  reset() {
    this.heldMs = 0;
    this.streakMs = 0;
    this.bestStreakMs = 0;
    this.qualitySum = 0;
    this.qualityN = 0;
    this.lastT = null;
    this.lastGoodT = null;
    this.started = false;
    this.done = false;
    this.cueTimes = {};
    this.levels = {};
    this.timeline = [];
    this.breaks = [];
    this.failMs = {};
    this.wobble = Object.fromEntries(this.hold.criteria.map((c) => [c.id, { n: 0, mean: 0, m2: 0 }]));
  }

  update(pose, tMs) {
    const events = [];
    const dt = this.lastT == null ? 0 : Math.min(tMs - this.lastT, 200);
    this.lastT = tMs;
    const results = this.hold.criteria.map((c) => {
      const raw = c.measure(pose);
      const v = this.filters[c.id].filter(raw, tMs);
      const ok = v != null && within(v, c.range);
      return { id: c.id, label: c.label, value: v, ok, quality: quality(v, c.range, c.soft ?? SOFTNESS), region: c.region };
    });
    const allOk = pose.bodyVisible && results.every((r) => r.ok);
    const q = results.reduce((s, r) => s + r.quality, 0) / results.length;
    const level = this.hold.levelOf ? this.hold.levelOf(pose) : null;

    if (allOk) this.lastGoodT = tMs;
    const counting = allOk || (this.started && this.lastGoodT != null && tMs - this.lastGoodT <= GRACE_MS);

    if (counting && !this.done) {
      if (!this.started) events.push({ type: 'start' });
      this.started = true;
      this.heldMs += dt;
      this.streakMs += dt;
      this.bestStreakMs = Math.max(this.bestStreakMs, this.streakMs);
      this.qualitySum += q * dt;
      this.qualityN += dt;
      if (level) this.levels[level] = (this.levels[level] || 0) + dt;
      // Steadiness: running variance of each measure while the hold counts (Welford).
      for (const r of results) {
        if (r.value == null || !allOk) continue;
        const w = this.wobble[r.id];
        w.n += 1;
        const d = r.value - w.mean;
        w.mean += d / w.n;
        w.m2 += d * (r.value - w.mean);
      }
      if (this.hold.target && this.heldMs >= this.hold.target * 1000 && this.heldMs - dt < this.hold.target * 1000) {
        events.push({ type: 'target', seconds: this.hold.target });
      }
    } else {
      const worst = results.filter((r) => !r.ok).sort((a, b) => a.quality - b.quality)[0];
      if (this.started && !this.done && worst) this.failMs[worst.id] = (this.failMs[worst.id] || 0) + dt;
      if (this.streakMs > 0 && !counting) {
        const cause = worst ? { id: worst.id, label: worst.label } : { id: 'lost', label: 'Body out of view' };
        this.breaks.push({ at: round1(this.heldMs / 1000), streak: round1(this.streakMs / 1000), ...cause });
        events.push({ type: 'break', streak: this.streakMs / 1000, cause: cause.id });
      }
      this.streakMs = 0;
      if (worst && pose.bodyVisible) {
        const c = this.hold.criteria.find((x) => x.id === worst.id);
        if (tMs - (this.cueTimes[c.id] ?? -Infinity) > CUE_THROTTLE_MS) {
          this.cueTimes[c.id] = tMs;
          events.push({ type: 'cue', id: c.id, text: c.cue });
        }
      }
      if (this.started && !this.done && this.lastGoodT != null && tMs - this.lastGoodT > AUTO_STOP_MS) {
        this.done = true;
        events.push({ type: 'complete', summary: this.summary() });
      }
    }

    if (!this.timeline.length || tMs - this.timeline.at(-1).tAbs >= 100) {
      this.timeline.push({ tAbs: tMs, t: this.heldMs, q: Math.round(q * 100), ok: allOk });
      if (this.timeline.length > 1800) this.timeline.shift();
    }

    return {
      inForm: allOk,
      counting: counting && !this.done,
      seconds: this.heldMs / 1000,
      streak: this.streakMs / 1000,
      quality: Math.round(q * 100),
      level,
      criteria: results,
      faults: results.filter((r) => !r.ok && r.region).map((r) => r.region),
      done: this.done,
      events,
    };
  }

  /** 0..1: how little the body moved while the hold counted, relative to each allowed range. */
  steadiness() {
    const parts = this.hold.criteria
      .map((c) => {
        const w = this.wobble[c.id];
        if (!w || w.n < 10) return null;
        const sd = Math.sqrt(w.m2 / (w.n - 1));
        const width = Math.abs(c.range[1] - c.range[0]) || 1;
        return Math.min(1, sd / (width * 0.25));
      })
      .filter((v) => v != null);
    if (!parts.length) return null;
    return round2(1 - parts.reduce((a, b) => a + b, 0) / parts.length);
  }

  summary() {
    const dominant = Object.entries(this.levels).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
    return {
      exerciseType: this.hold.id,
      name: this.hold.name,
      mode: 'hold',
      seconds: Math.round(this.heldMs / 100) / 10,
      bestStreak: Math.round(this.bestStreakMs / 100) / 10,
      score: this.qualityN ? Math.round((this.qualitySum / this.qualityN) * 100) : null,
      level: dominant,
      levelLabel: dominant ? LEVEL_LABELS[dominant] ?? dominant : null,
      target: this.hold.target,
      reachedTarget: this.heldMs >= (this.hold.target || Infinity) * 1000,
      timeline: this.timeline.map(({ t, q, ok }) => ({ t, q, ok })),
      breaks: this.breaks,
      firstBreak: this.breaks[0] ?? null,
      faults: Object.entries(this.failMs)
        .map(([id, ms]) => ({ id, seconds: round1(ms / 1000), label: this.hold.criteria.find((c) => c.id === id)?.label, cue: this.hold.criteria.find((c) => c.id === id)?.cue }))
        .sort((a, b) => b.seconds - a.seconds),
      steadiness: this.steadiness(),
    };
  }
}

const round1 = (v) => Math.round(v * 10) / 10;
const round2 = (v) => Math.round(v * 100) / 100;
