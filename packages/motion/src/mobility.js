import { OneEuroFilter } from './filters.js';
import { clamp, inclination } from './geometry.js';

/**
 * Mobility Scan: guided range-of-motion tests. Each test measures one angle per side while the
 * user moves slowly to their end range; the best value held for a few frames is kept (a single
 * noisy frame cannot set a record). Ratings use broad reference bands for healthy adults, meant
 * for tracking your own progress rather than clinical diagnosis.
 */

const STABLE_FRAMES = 4;

export const MOBILITY_TESTS = [
  {
    id: 'overheadReach',
    name: 'Overhead Reach',
    area: 'Shoulders',
    view: 'side',
    sides: 'each',
    instructions: 'Stand side-on. Keep your ribs down and raise straight arms overhead as far as you can.',
    measure: (p, side) => {
      if ((p.elbow(side) ?? 0) < 145 || (p.trunkIncline ?? 0) > 15) return null;
      return p.shoulder(side);
    },
    unit: '°',
    bands: [150, 165, 175], // limited < 150 ≤ average < 165 ≤ good < 175 ≤ excellent
    max: 185,
    stretches: ['Straight Arm Backwards Stretch', 'One Arm Chest Stretch', 'Downward Dog'],
  },
  {
    id: 'straightLegRaise',
    name: 'Straight Leg Raise',
    area: 'Hamstrings',
    view: 'side',
    sides: 'each',
    instructions: 'Lie on your back side-on to the camera. Keep both legs straight and raise one leg as high as you can.',
    measure: (p, side) => {
      if ((p.knee(side) ?? 0) < 150 || (p.trunkIncline ?? 0) < 60) return null;
      const hip = p.angle('shoulder', 'hip', 'ankle', side);
      return hip == null ? null : 180 - hip;
    },
    unit: '°',
    bands: [60, 75, 90],
    max: 130,
    stretches: ['Downward Dog', "World's Greatest Stretch", 'Frog Pose'],
  },
  {
    id: 'forwardFold',
    name: 'Forward Fold',
    area: 'Posterior chain',
    view: 'side',
    sides: 'both',
    instructions: 'Stand side-on with straight knees and fold forward, reaching for the floor.',
    measure: (p) => {
      if ((p.both('knee') ?? 0) < 155) return null;
      const hip = p.both('hip');
      return hip == null ? null : 180 - hip;
    },
    unit: '°',
    bands: [70, 95, 115],
    max: 150,
    stretches: ['Downward Dog', "World's Greatest Stretch", 'Butterfly'],
  },
  {
    id: 'deepSquat',
    name: 'Deep Squat',
    area: 'Hips & ankles',
    view: 'side',
    sides: 'both',
    instructions: 'Stand side-on, feet shoulder width, and sink into your deepest squat with heels down.',
    measure: (p) => {
      const k = p.both('knee');
      return k == null ? null : 180 - k;
    },
    unit: '°',
    bands: [90, 110, 130],
    max: 160,
    stretches: ['Cossack Squat Hold', 'Frog Pose', 'Hip Flexor Stretch'],
  },
  {
    id: 'sideBend',
    name: 'Side Bend',
    area: 'Spine & lats',
    view: 'front',
    sides: 'each',
    instructions: 'Face the camera, feet hip width. Slide one hand down your leg and bend sideways, then switch.',
    measure: (p, side) => {
      const lean = p.trunkLean;
      if (lean == null) return null;
      // trunkLean is positive toward +x. Subject's left is +x when facing the camera.
      const leftIsPlusX = (p.pt('shoulder', 'left')?.x ?? 0) > (p.pt('shoulder', 'right')?.x ?? 0);
      const towardSide = side === 'left' ? (leftIsPlusX ? lean : -lean) : leftIsPlusX ? -lean : lean;
      return Math.max(0, towardSide);
    },
    unit: '°',
    bands: [20, 30, 40],
    max: 60,
    stretches: ['Side Oblique Raises', 'Straight Arm Backwards Stretch'],
  },
  {
    id: 'ankleDorsiflexion',
    name: 'Ankle Dorsiflexion',
    area: 'Ankles',
    view: 'side',
    sides: 'each',
    instructions: 'Half-kneel side-on to the camera and drive your front knee forward past your toes, heel down.',
    measure: (p, side) => {
      const ankle = p.pt('ankle', side);
      const knee = p.pt('knee', side);
      const shin = inclination(ankle, knee);
      if (shin == null) return null;
      // Only the front (working) leg counts: thigh forward (hip flexed), knee above the ankle and
      // the shin no more than 60° from vertical. The kneeling back leg, or a leg moving between
      // sides, fails this and so can't inflate the result.
      const hip = p.hip(side);
      if (hip == null || hip > 140 || !(knee.y < ankle.y) || shin > 60) return null;
      const kneeAhead = (p.pt('knee', side)?.x ?? 0) - (p.pt('ankle', side)?.x ?? 0);
      const toeDir = (p.pt('foot', side)?.x ?? 0) - (p.pt('ankle', side)?.x ?? 0);
      return Math.sign(kneeAhead) === Math.sign(toeDir) || Math.abs(kneeAhead) < 1e-3 ? shin : 0;
    },
    unit: '°',
    bands: [25, 35, 45],
    max: 60,
    stretches: ['Cossack Squat Hold', "World's Greatest Stretch"],
  },
];

export const MOBILITY_BY_ID = Object.fromEntries(MOBILITY_TESTS.map((t) => [t.id, t]));

export const RATINGS = ['limited', 'average', 'good', 'excellent'];

export function rate(test, value) {
  if (value == null) return null;
  const i = test.bands.findIndex((b) => value < b);
  return RATINGS[i === -1 ? 3 : i];
}

/** 0–100 score: 25 per band, interpolated within the band, so tests compare on one radar chart. */
export function mobilityScore(test, value) {
  if (value == null) return 0;
  const edges = [0, ...test.bands, test.max];
  for (let i = 0; i < edges.length - 1; i += 1) {
    if (value < edges[i + 1]) {
      const frac = (value - edges[i]) / (edges[i + 1] - edges[i]);
      return Math.round(clamp(i * 25 + frac * 25, 0, 100));
    }
  }
  return 100;
}

export class MobilityTracker {
  constructor(test) {
    this.test = test;
    this.sides = test.sides === 'each' ? ['left', 'right'] : ['both'];
    this.reset();
  }

  reset() {
    this.state = Object.fromEntries(
      this.sides.map((s) => [s, { filter: new OneEuroFilter({ minCutoff: 0.8, beta: 0.01 }), best: null, run: [], raw: [] }]),
    );
  }

  update(pose, tMs) {
    const live = {};
    for (const s of this.sides) {
      const st = this.state[s];
      const raw = this.test.measure(pose, s === 'both' ? undefined : s);
      if (raw == null) {
        st.run = [];
        st.raw = [];
        live[s] = null;
        continue;
      }
      // Median of the last 5 raw samples removes single-frame spikes before smoothing.
      st.raw.push(raw);
      if (st.raw.length > 5) st.raw.shift();
      const med = [...st.raw].sort((a, b) => a - b)[Math.floor(st.raw.length / 2)];
      const v = st.filter.filter(med, tMs);
      live[s] = v;
      st.run.push(v);
      if (st.run.length > STABLE_FRAMES) st.run.shift();
      if (st.run.length === STABLE_FRAMES) {
        const floor = Math.min(...st.run);
        if (st.best == null || floor > st.best) st.best = floor;
      }
    }
    return { live, best: this.best() };
  }

  best() {
    return Object.fromEntries(this.sides.map((s) => [s, this.state[s].best == null ? null : Math.round(this.state[s].best)]));
  }

  result() {
    const best = this.best();
    const values = Object.values(best).filter((v) => v != null);
    const value = values.length ? Math.min(...values) : null; // the limiting side defines the score
    const asym =
      this.sides.length === 2 && best.left != null && best.right != null
        ? Math.abs(best.left - best.right)
        : null;
    return {
      id: this.test.id,
      name: this.test.name,
      area: this.test.area,
      best,
      value,
      rating: rate(this.test, value),
      score: mobilityScore(this.test, value),
      asymmetry: asym,
    };
  }
}
