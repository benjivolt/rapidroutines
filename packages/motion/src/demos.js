import { params } from './synthetic.js';

/**
 * Reference movements for the synthetic skeleton: a rest pose and a peak pose for each
 * exercise (or a peak per side for unilateral moves). They drive the test suite, the
 * benchmark and the in-app demo, so every algorithm is checked against known joint angles.
 */

const side = { view: 'side' };
const front = { view: 'front' };
const prone = (pitch = 80) => ({ view: 'side', pitch });
const supine = { view: 'side', pitch: -90 };
const plankArms = { both: { shoulderFlex: 90, elbow: 4 } };
const overhead = { both: { shoulderFlex: 175, elbow: 5 } };

export const REP_DEMOS = {
  pushup: {
    rest: params(prone(), plankArms),
    peak: params(prone(), { both: { shoulderFlex: 45, elbow: 98 } }),
    faults: { hipsSag: { trunkFlex: -28, both: { hipFlex: -28 } } },
  },
  widePushup: {
    rest: params(prone(), { both: { shoulderFlex: 90, shoulderAbd: 40, elbow: 4 } }),
    peak: params(prone(), { both: { shoulderFlex: 55, shoulderAbd: 58, elbow: 90 } }),
  },
  diamondPushup: {
    rest: params(prone(), { both: { shoulderFlex: 90, shoulderAbd: -9, elbow: 4 } }),
    peak: params(prone(), { both: { shoulderFlex: 45, shoulderAbd: -22, elbow: 105 } }),
  },
  pikePushup: {
    rest: params(side, { trunkFlex: 110, both: { shoulderFlex: 170, elbow: 8 } }),
    peak: params(side, { trunkFlex: 110, both: { shoulderFlex: 170, elbow: 95 } }),
  },
  dip: {
    rest: params(side, { trunkFlex: 12, both: { shoulderFlex: -8, elbow: 8, knee: 60, hipFlex: 20 } }),
    peak: params(side, { trunkFlex: 25, both: { shoulderFlex: -55, elbow: 95, knee: 60, hipFlex: 20 } }),
  },
  shoulderPress: {
    rest: params(front, { elbowHint: 'up', both: { shoulderAbd: 85, elbow: 82 } }),
    peak: params(front, { elbowHint: 'up', both: { shoulderAbd: 168, elbow: 8 } }),
  },
  tricepExtension: {
    rest: params(side, { elbowHint: 'back', both: { shoulderFlex: 175, elbow: 105 } }),
    peak: params(side, { elbowHint: 'back', both: { shoulderFlex: 175, elbow: 12 } }),
  },
  pullUp: {
    rest: params(front, { elbowHint: 'up', both: { shoulderAbd: 168, elbow: 6 } }),
    peak: params(front, { elbowHint: 'up', both: { shoulderAbd: 78, elbow: 102 } }),
  },
  invertedRow: {
    rest: params({ view: 'side', pitch: -72 }, { both: { shoulderFlex: 90, elbow: 6 } }),
    peak: params({ view: 'side', pitch: -72 }, { both: { shoulderFlex: 30, elbow: 102 } }),
  },
  bicepCurl: {
    rest: params(front, { both: { elbow: 10 } }),
    peakLeft: params(front, { both: { elbow: 10 }, left: { elbow: 140 } }),
    peakRight: params(front, { both: { elbow: 10 }, right: { elbow: 140 } }),
    peak: params(front, { both: { elbow: 140 } }),
    faults: { elbowSwing: { both: { shoulderFlex: 60 } } },
  },
  lateralRaise: {
    rest: params(front, { both: { shoulderAbd: 12, elbow: 12 } }),
    peak: params(front, { both: { shoulderAbd: 90, elbow: 12 } }),
  },
  squat: {
    rest: params(side),
    peak: params(side, { trunkFlex: 35, both: { hipFlex: 100, knee: 110, ankle: -20 } }),
    faults: { chestDrop: { trunkFlex: 75 } },
  },
  sumoSquat: {
    rest: params(front, { both: { hipAbd: 30 } }),
    peak: params(front, { trunkFlex: 12, both: { hipAbd: 30, hipFlex: 75, knee: 85 } }),
  },
  jumpSquat: {
    rest: params(side),
    peak: params(side, { trunkFlex: 35, both: { hipFlex: 95, knee: 95 } }),
    jump: true,
  },
  lunge: {
    rest: params(side),
    peak: params(side, { left: { hipFlex: 80, knee: 92 }, right: { hipFlex: -15, knee: 92 } }),
  },
  bulgarianSplitSquat: {
    rest: params(side, { left: { hipFlex: 5 }, right: { hipFlex: -20, knee: 80 } }),
    peak: params(side, { trunkFlex: 12, left: { hipFlex: 80, knee: 90 }, right: { hipFlex: -30, knee: 80 } }),
  },
  pistolSquat: {
    rest: params(side, { both: { hipFlex: 0 }, right: { hipFlex: 55, knee: 8 } }),
    peakLeft: params(side, { trunkFlex: 38, left: { hipFlex: 110, knee: 118 }, right: { hipFlex: 85, knee: 8 } }),
    restRight: params(side, { left: { hipFlex: 55, knee: 8 } }),
    peakRight: params(side, { trunkFlex: 38, right: { hipFlex: 110, knee: 118 }, left: { hipFlex: 85, knee: 8 } }),
  },
  cossackSquat: {
    rest: params(front, { both: { hipAbd: 35 } }),
    peakLeft: params(front, { trunkFlex: 25, left: { hipAbd: 35, hipFlex: 70, knee: 110 }, right: { hipAbd: 50 } }),
    peakRight: params(front, { trunkFlex: 25, right: { hipAbd: 35, hipFlex: 70, knee: 110 }, left: { hipAbd: 50 } }),
  },
  gluteBridge: {
    rest: params(supine, { both: { hipFlex: 52, knee: 100 } }),
    peak: params(supine, { both: { hipFlex: 8, knee: 100 } }),
  },
  calfRaise: {
    rest: params(side),
    peak: params(side, { both: { ankle: 32 } }),
  },
  hipHinge: {
    rest: params(side),
    peak: params(side, { trunkFlex: 78, both: { knee: 15 } }),
  },
  sitUp: {
    rest: params(supine, { both: { hipFlex: 45, knee: 90 } }),
    peak: params(supine, { trunkFlex: 78, both: { hipFlex: 45, knee: 90 } }),
  },
  legRaise: {
    rest: params(supine, { both: { knee: 4 } }),
    peak: params(supine, { both: { hipFlex: 85, knee: 4 } }),
    faults: { bentKnees: { both: { knee: 70 } } },
  },
  hangingLegRaise: {
    rest: params(side, overhead),
    peak: params(side, overhead, { both: { hipFlex: 92, knee: 8 } }),
  },
  vUp: {
    rest: params(supine, overhead),
    peak: params(supine, { trunkFlex: 58, both: { shoulderFlex: 160, elbow: 5, hipFlex: 68, knee: 5 } }),
  },
  russianTwist: {
    rest: params({ view: 'front', pitch: -35 }, { both: { hipFlex: 75, knee: 95, shoulderFlex: 45, elbow: 20 } }),
    peakLeft: params({ view: 'front', pitch: -35 }, { trunkTwist: 65, both: { hipFlex: 75, knee: 95, shoulderFlex: 45, elbow: 20 } }),
    peakRight: params({ view: 'front', pitch: -35 }, { trunkTwist: -65, both: { hipFlex: 75, knee: 95, shoulderFlex: 45, elbow: 20 } }),
  },
  mountainClimber: {
    rest: params(prone(75), plankArms),
    peakLeft: params(prone(75), plankArms, { left: { hipFlex: 88, knee: 100 } }),
    peakRight: params(prone(75), plankArms, { right: { hipFlex: 88, knee: 100 } }),
  },
  jumpingJack: {
    rest: params(front, { both: { shoulderAbd: 12 } }),
    peak: params(front, { both: { shoulderAbd: 165, hipAbd: 14 } }),
    missing: params(front, { both: { shoulderAbd: 165 } }),
  },
  burpee: {
    rest: params(side),
    sequence: [
      { pose: params(side, { trunkFlex: 45, both: { hipFlex: 110, knee: 120, shoulderFlex: 60 } }), move: 0.4 },
      { pose: params(prone(80), plankArms), move: 0.35, hold: 0.15 },
      { pose: params(side, { trunkFlex: 45, both: { hipFlex: 110, knee: 120, shoulderFlex: 60 } }), move: 0.35 },
      { pose: params(side), move: 0.4, hold: 0.4 },
    ],
  },
  highKnees: {
    rest: params(side),
    peakLeft: params(side, { left: { hipFlex: 96, knee: 90 } }),
    peakRight: params(side, { right: { hipFlex: 96, knee: 90 } }),
  },
};

export const HOLD_DEMOS = {
  plank: { good: params(prone(84), { both: { shoulderFlex: 90, elbow: 90 } }), bad: params(prone(84), { trunkFlex: -30, both: { shoulderFlex: 90, elbow: 90, hipFlex: -30 } }) },
  sidePlank: { good: params({ view: 'front', roll: 68 }, { left: { shoulderAbd: 80 } }), bad: params({ view: 'front', roll: 68 }, { trunkSide: -30, both: { hipAbd: 30 } }) },
  hollowBody: { good: params(supine, { trunkFlex: 18, both: { hipFlex: 26, shoulderFlex: 170 } }), bad: params(supine, { both: { shoulderFlex: 170 } }) },
  lSit: { good: params(side, { both: { hipFlex: 90 } }), bad: params(side, { both: { hipFlex: 30 } }), tuck: params(side, { both: { hipFlex: 110, knee: 125 } }) },
  wallSit: { good: params(side, { both: { hipFlex: 90, knee: 90 } }), bad: params(side, { both: { hipFlex: 40, knee: 40 } }) },
  deadHang: { good: params(front, { both: { shoulderAbd: 172 } }), bad: params(front) },
  handstand: { good: params({ view: 'side', pitch: 180 }, { both: { shoulderFlex: 180 } }), bad: params({ view: 'side', pitch: 180 }, { both: { shoulderFlex: 180, hipFlex: 60 } }) },
  frontLever: {
    good: params(supine, { both: { shoulderFlex: 112 } }),
    tuck: params(supine, { both: { shoulderFlex: 112, hipFlex: 120, knee: 130 } }),
    bad: params({ view: 'side', pitch: -40 }, { both: { shoulderFlex: 150 } }),
  },
  planche: {
    good: params(prone(90), { both: { shoulderFlex: 58 } }),
    lean: params(prone(62), { both: { shoulderFlex: 75 } }),
    bad: params(prone(90), { both: { shoulderFlex: 58, elbow: 70 } }),
  },
};

export const MOBILITY_DEMOS = {
  overheadReach: { pose: params(side, { left: { shoulderFlex: 170 } }), expect: { left: 170 } },
  straightLegRaise: { pose: params(supine, { left: { hipFlex: 80 } }), expect: { left: 80 } },
  forwardFold: { pose: params(side, { trunkFlex: 100 }), expect: { both: 100 } },
  deepSquat: { pose: params(side, { trunkFlex: 30, both: { hipFlex: 120, knee: 120 } }), expect: { both: 120 } },
  sideBend: { pose: params(front, { trunkSide: 35 }), expect: { left: 35 } },
  ankleDorsiflexion: { pose: params(side, { left: { hipFlex: 80, knee: 110 }, right: { hipFlex: -10, knee: 90 } }), expect: { left: 30 } },
};

/**
 * Keyframes for `reps` repetitions of an exercise. `depth` scales how far toward the peak
 * each rep travels (1 = full). Unilateral exercises alternate left and right.
 */
export function repKeyframes(id, { reps = 5, depth = 1, down = 0.7, up = 0.7, hold = 0.15, rest = 0.35, peakOverride, jump } = {}) {
  const d = REP_DEMOS[id];
  if (!d) throw new Error(`No demo for ${id}`);
  const frames = [{ pose: d.rest, hold: 0.6 }];
  const toward = (peak) => (depth === 1 ? peak : mixPose(d.rest, peak, depth));
  for (let i = 0; i < reps; i += 1) {
    if (d.sequence) {
      frames.push(...d.sequence.map((k) => ({ ...k, pose: depth === 1 ? k.pose : mixPose(d.rest, k.pose, depth) })));
      continue;
    }
    const left = i % 2 === 0;
    const peak = peakOverride ?? (d.peakLeft ? (left ? d.peakLeft : d.peakRight) : d.peak);
    const restPose = d.restRight && !left ? d.restRight : d.rest;
    if (restPose !== frames.at(-1).pose) frames.push({ pose: restPose, move: 0.4, hold: 0.3 });
    frames.push({ pose: toward(peak), move: down, hold });
    frames.push({ pose: restPose, move: up, hold: (jump ?? d.jump) ? 0 : rest });
    if (jump ?? d.jump) {
      frames.push({ pose: { ...restPose, lift: 0.25 }, move: 0.18 });
      frames.push({ pose: restPose, move: 0.18, hold: rest });
    }
  }
  return frames;
}

function mixPose(a, b, t) {
  const out = { ...a, left: { ...a.left }, right: { ...a.right } };
  for (const k of Object.keys(b)) {
    if (k === 'left' || k === 'right') for (const j of Object.keys(b[k])) out[k][j] = a[k][j] + (b[k][j] - a[k][j]) * t;
    else if (typeof b[k] === 'number') out[k] = a[k] + (b[k] - a[k]) * t;
  }
  return out;
}
