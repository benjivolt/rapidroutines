/**
 * RepBot exercise library: 30 movements, each defined by
 *   signal(pose, side)  one scalar per frame (a joint angle or a normalized distance)
 *   rest / peak         thresholds where a rep starts/ends and the depth it must reach
 *   ideal               full range of motion, used for the depth part of the rep score
 *   joints              landmarks that must be visible for the signal to be trusted
 *   position            start-position gate, so other movements are not counted by mistake
 *   require             conditions a rep must meet at some point to count (e.g. chin over bar)
 *   checks              form faults, reported as cues and deducted from the rep score
 *
 * Side-aware exercises (`sides: 'each'`) run one counter per limb. `pairWindowMs` merges a left
 * and right rep finishing close together into one rep (both arms curling at once).
 *
 * Angles: elbow/knee 180 = straight. hip = shoulder-hip-knee (180 = standing tall).
 * shoulder = hip-shoulder-elbow (0 = arm by side, 180 = overhead). trunkIncline 0 = upright,
 * 90 = horizontal. Distances are in torso lengths or shoulder widths so they are scale-free.
 */

const upright = (max = 40) => (p) => p.trunkIncline == null || p.trunkIncline <= max;
const horizontal = (min = 50) => (p) => p.trunkIncline != null && p.trunkIncline >= min;
const otherSide = (side) => (side === 'left' ? 'right' : 'left');
const ARM = ['shoulder', 'elbow', 'wrist'];
const LEG = ['hip', 'knee', 'ankle'];

const plankLine = (region = 'hips') => [
  {
    id: 'hipsSag',
    region,
    cue: 'Hips are sagging. Squeeze glutes and brace your core.',
    severity: 1,
    test: (p) => {
      const s = p.sag();
      return s == null ? null : s < 0.18;
    },
  },
  {
    id: 'hipsPike',
    region,
    cue: 'Hips are too high. Lower them into a straight line.',
    severity: 1,
    test: (p) => {
      const s = p.sag();
      return s == null ? null : s > -0.22;
    },
  },
];

const LIFT_OUT = new Set([
  'shoulderPress',
  'tricepExtension',
  'pullUp',
  'invertedRow',
  'bicepCurl',
  'lateralRaise',
  'gluteBridge',
  'calfRaise',
  'sitUp',
  'legRaise',
  'hangingLegRaise',
  'vUp',
]);
const CYCLIC = new Set(['russianTwist', 'mountainClimber', 'jumpingJack', 'burpee', 'highKnees']);

export const EXERCISES = [
  // ── Push ────────────────────────────────────────────────────────────────────────────────
  {
    id: 'pushup',
    name: 'Push-Up',
    category: 'push',
    level: 1,
    equipment: 'none',
    view: 'side',
    muscles: ['chest', 'triceps', 'front delts', 'core'],
    setup: 'Place the camera side-on at floor level so your whole body is in frame.',
    cues: ['Hands under shoulders', 'Body in one straight line', 'Chest to a fist from the floor'],
    joints: ARM,
    signal: (p) => p.both('elbow'),
    signalLabel: 'Elbow angle',
    rest: 155,
    peak: 100,
    ideal: 80,
    position: { test: horizontal(50), cue: 'Get into a plank, side-on to the camera.' },
    partialCue: 'Lower until your elbows reach 90°.',
    checks: plankLine(),
  },
  {
    id: 'widePushup',
    name: 'Wide Push-Up',
    category: 'push',
    level: 1,
    equipment: 'none',
    view: 'diagonal',
    muscles: ['chest', 'front delts'],
    setup: 'Camera at a 45° angle in front of you so both hands are visible.',
    cues: ['Hands about 1.5× shoulder width', 'Elbows track at 45–60°'],
    joints: ARM,
    signal: (p) => p.both('elbow'),
    signalLabel: 'Elbow angle',
    rest: 155,
    peak: 105,
    ideal: 85,
    position: { test: horizontal(50), cue: 'Get into a wide-hand plank.' },
    partialCue: 'Lower further before pressing up.',
    checks: [
      ...plankLine(),
      {
        id: 'handsNarrow',
        region: 'torso',
        phase: 'top',
        needs3D: true,
        cue: 'Place your hands wider than your shoulders.',
        test: (p) => {
          const w = p.spread('wrist');
          return w == null ? null : w >= 1.3;
        },
      },
    ],
  },
  {
    id: 'diamondPushup',
    name: 'Diamond Push-Up',
    category: 'push',
    level: 2,
    equipment: 'none',
    view: 'diagonal',
    muscles: ['triceps', 'inner chest'],
    setup: 'Camera at a 45° angle in front of you so both hands are visible.',
    cues: ['Thumbs and index fingers form a diamond', 'Elbows stay close to the ribs'],
    joints: ARM,
    signal: (p) => p.both('elbow'),
    signalLabel: 'Elbow angle',
    rest: 155,
    peak: 100,
    ideal: 75,
    position: { test: horizontal(50), cue: 'Get into a plank with your hands together.' },
    partialCue: 'Bring your chest down to your hands.',
    checks: [
      ...plankLine(),
      {
        id: 'handsWide',
        region: 'torso',
        phase: 'top',
        needs3D: true,
        cue: 'Bring your hands together under your chest.',
        test: (p) => {
          const w = p.spread('wrist');
          return w == null ? null : w <= 0.7;
        },
      },
    ],
  },
  {
    id: 'pikePushup',
    name: 'Pike Push-Up',
    category: 'push',
    level: 2,
    equipment: 'none',
    view: 'side',
    muscles: ['shoulders', 'triceps', 'upper chest'],
    setup: 'Camera side-on at hip height.',
    cues: ['Hips high, inverted V shape', 'Head travels in front of the hands', 'Elbows at 45°'],
    joints: ARM,
    signal: (p) => p.both('elbow'),
    signalLabel: 'Elbow angle',
    rest: 150,
    peak: 105,
    ideal: 85,
    position: {
      test: (p) => {
        const hip = p.both('hip');
        return hip != null && hip <= 125 && (p.above('midHip', 'midShoulder') ?? 0) > 0.2;
      },
      cue: 'Walk your feet in and lift your hips into an inverted V.',
    },
    partialCue: 'Lower your head closer to the floor.',
    checks: [
      {
        id: 'hipsDrop',
        region: 'hips',
        cue: 'Keep your hips high over your shoulders.',
        test: (p) => {
          const hip = p.both('hip');
          return hip == null ? null : hip <= 135;
        },
      },
    ],
  },
  {
    id: 'dip',
    name: 'Dip',
    category: 'push',
    level: 2,
    equipment: 'parallel bars or bench',
    view: 'side',
    muscles: ['triceps', 'chest', 'front delts'],
    setup: 'Camera side-on so your arms and torso are in frame.',
    cues: ['Shoulders down, away from ears', 'Lower until upper arms are parallel to the floor', 'Lock out at the top'],
    joints: ARM,
    signal: (p) => p.both('elbow'),
    signalLabel: 'Elbow angle',
    rest: 150,
    peak: 100,
    ideal: 85,
    position: {
      test: (p) => upright(55)(p) && (p.above('midShoulder', 'midWrist') ?? 0) > 0.15,
      cue: 'Support yourself on the bars with straight arms.',
    },
    partialCue: 'Dip lower: upper arms parallel to the floor.',
    checks: [
      {
        id: 'leanTooFar',
        region: 'torso',
        cue: 'Keep your torso more upright.',
        test: (p) => (p.trunkIncline == null ? null : p.trunkIncline <= 50),
      },
    ],
  },
  {
    id: 'shoulderPress',
    name: 'Shoulder Press',
    category: 'push',
    level: 1,
    equipment: 'dumbbells, bands or none',
    view: 'front',
    muscles: ['shoulders', 'triceps'],
    setup: 'Face the camera; keep your arms and head in frame.',
    cues: ['Start with hands at shoulder height', 'Press straight overhead', 'Ribs down, no arching'],
    joints: ARM,
    signal: (p) => p.both('elbow'),
    signalLabel: 'Elbow angle',
    rest: 105,
    peak: 150,
    ideal: 168,
    position: {
      test: (p) => upright(30)(p) && (p.above('wrist', 'elbow', 'left') ?? p.above('wrist', 'elbow', 'right') ?? 0) > -0.1,
      cue: 'Stand tall with your hands at shoulder height.',
    },
    partialCue: 'Press all the way to lockout.',
    require: [
      {
        id: 'overhead',
        phase: 'peak',
        cue: 'Finish with your hands above your head.',
        test: (p) => (p.above('midWrist', 'nose') ?? -1) > 0.15,
      },
    ],
    checks: [
      {
        id: 'leanBack',
        region: 'torso',
        cue: 'Avoid leaning back; squeeze your glutes.',
        test: (p) => (p.trunkIncline == null ? null : p.trunkIncline <= 18),
      },
    ],
  },
  {
    id: 'tricepExtension',
    name: 'Overhead Tricep Extension',
    category: 'push',
    level: 1,
    equipment: 'dumbbell or band',
    view: 'side',
    muscles: ['triceps'],
    setup: 'Camera side-on; keep your arms and head in frame.',
    cues: ['Elbows point to the ceiling', 'Only the forearms move'],
    joints: ARM,
    signal: (p) => p.both('elbow'),
    signalLabel: 'Elbow angle',
    rest: 85,
    peak: 145,
    ideal: 165,
    position: {
      test: (p) => (p.above('midShoulder', 'midHip') ?? 0) > 0.5 && (p.above('elbow', 'shoulder', 'left') ?? p.above('elbow', 'shoulder', 'right') ?? 0) > 0.1,
      cue: 'Raise your elbows above your head with the weight behind you.',
    },
    partialCue: 'Extend your arms fully overhead.',
    checks: [
      {
        id: 'elbowsDrop',
        region: 'leftArm',
        cue: 'Keep your upper arms vertical, elbows up.',
        test: (p) => {
          const s = p.both('shoulder');
          return s == null ? null : s >= 135;
        },
      },
    ],
  },

  // ── Pull ────────────────────────────────────────────────────────────────────────────────
  {
    id: 'pullUp',
    name: 'Pull-Up',
    category: 'pull',
    level: 2,
    equipment: 'pull-up bar',
    view: 'front',
    muscles: ['lats', 'biceps', 'upper back'],
    setup: 'Camera in front of the bar, far enough back to see hands to feet.',
    cues: ['Start from a dead hang', 'Drive elbows down to your ribs', 'Chin clears the bar'],
    joints: ARM,
    signal: (p) => p.both('elbow'),
    signalLabel: 'Elbow angle',
    rest: 150,
    peak: 95,
    ideal: 70,
    position: {
      test: (p) => (p.above('midWrist', 'nose') ?? -1) > 0.2 && upright(35)(p),
      cue: 'Hang from the bar with straight arms.',
    },
    partialCue: 'Pull higher: chin over the bar.',
    require: [
      {
        id: 'chinOverBar',
        cue: 'Pull until your chin clears the bar.',
        test: (p) => (p.above('nose', 'midWrist') ?? -1) > -0.12,
      },
    ],
    checks: [
      {
        id: 'kipping',
        region: 'hips',
        cue: 'Control the swing; keep legs still.',
        test: (p) => {
          const h = p.both('hip');
          return h == null ? null : h >= 135;
        },
      },
    ],
  },
  {
    id: 'invertedRow',
    name: 'Inverted Row',
    category: 'pull',
    level: 1,
    equipment: 'low bar, rings or table',
    view: 'side',
    muscles: ['upper back', 'lats', 'biceps'],
    setup: 'Camera side-on at bar height.',
    cues: ['Body straight like a plank', 'Pull your chest to the bar', 'Squeeze shoulder blades'],
    joints: ARM,
    signal: (p) => p.both('elbow'),
    signalLabel: 'Elbow angle',
    rest: 150,
    peak: 100,
    ideal: 80,
    position: {
      test: (p) => horizontal(40)(p) && (p.above('midWrist', 'midShoulder') ?? 0) > 0.3,
      cue: 'Hang under the bar with straight arms and a straight body.',
    },
    partialCue: 'Pull your chest higher toward the bar.',
    checks: plankLine(),
  },
  {
    id: 'bicepCurl',
    name: 'Bicep Curl',
    category: 'pull',
    level: 1,
    equipment: 'dumbbells or band',
    view: 'front',
    sides: 'each',
    pairWindowMs: 450,
    muscles: ['biceps', 'forearms'],
    setup: 'Face the camera or stand side-on; keep both arms in frame.',
    cues: ['Elbows pinned to your sides', 'Squeeze at the top', 'Lower slowly'],
    joints: ARM,
    signal: (p, side) => p.elbow(side),
    signalLabel: 'Elbow angle',
    rest: 145,
    peak: 60,
    ideal: 40,
    position: { test: upright(35), cue: 'Stand tall with your arms by your sides.' },
    partialCue: 'Curl all the way up.',
    checks: [
      {
        id: 'elbowSwing',
        region: 'leftArm',
        cue: 'Keep your elbows by your sides; avoid swinging.',
        test: (p, side) => {
          const s = p.shoulder(side);
          return s == null ? null : s <= 40;
        },
      },
    ],
  },
  {
    id: 'lateralRaise',
    name: 'Lateral Raise',
    category: 'pull',
    level: 1,
    equipment: 'dumbbells or band',
    view: 'front',
    muscles: ['side delts'],
    setup: 'Face the camera with both arms in frame.',
    cues: ['Lead with the elbows', 'Stop at shoulder height', 'Slight bend in the elbows'],
    joints: ['hip', 'shoulder', 'elbow'],
    signal: (p) => p.both('shoulder'),
    signalLabel: 'Arm raise angle',
    rest: 30,
    peak: 75,
    ideal: 90,
    position: { test: upright(25), cue: 'Stand tall facing the camera, arms by your sides.' },
    partialCue: 'Raise your arms to shoulder height.',
    checks: [
      {
        id: 'tooHigh',
        region: 'leftArm',
        phase: 'peak',
        cue: 'Stop at shoulder height to keep tension on the delts.',
        severity: 0.5,
        test: (p) => {
          const s = p.both('shoulder');
          return s == null ? null : s <= 115;
        },
      },
      {
        id: 'bentArms',
        region: 'rightArm',
        cue: 'Keep your arms long with only a slight elbow bend.',
        test: (p) => {
          const e = p.both('elbow');
          return e == null ? null : e >= 135;
        },
      },
    ],
  },

  // ── Legs ────────────────────────────────────────────────────────────────────────────────
  {
    id: 'squat',
    name: 'Squat',
    category: 'legs',
    level: 1,
    equipment: 'none',
    view: 'side',
    muscles: ['quads', 'glutes', 'adductors'],
    setup: 'Camera side-on or in front at hip height, full body in frame.',
    cues: ['Feet shoulder width', 'Sit between your heels', 'Chest up, knees track over toes'],
    joints: LEG,
    signal: (p) => p.both('knee'),
    signalLabel: 'Knee angle',
    rest: 160,
    peak: 105,
    ideal: 80,
    position: {
      test: (p) => upright(45)(p) && (p.above('midHip', 'midAnkle') ?? 0) > 1,
      cue: 'Stand tall with your full body in frame.',
    },
    partialCue: 'Squat deeper: hips to knee height.',
    checks: [
      {
        id: 'chestDrop',
        region: 'torso',
        phase: 'peak',
        cue: 'Keep your chest up.',
        test: (p) => (p.trunkIncline == null ? null : p.trunkIncline <= 55),
      },
      {
        id: 'kneesCave',
        region: 'leftLeg',
        phase: 'peak',
        needs3D: true,
        cue: 'Push your knees out over your toes.',
        test: (p) => {
          const k = p.spread('knee', 'hip');
          const a = p.spread('ankle', 'hip');
          return k == null || a == null ? null : k >= a * 0.8;
        },
      },
    ],
  },
  {
    id: 'sumoSquat',
    name: 'Sumo Squat',
    category: 'legs',
    level: 1,
    equipment: 'none',
    view: 'front',
    muscles: ['adductors', 'glutes', 'quads'],
    setup: 'Face the camera, full body in frame.',
    cues: ['Wide stance, toes turned out', 'Knees push out', 'Torso stays tall'],
    joints: LEG,
    signal: (p) => p.both('knee'),
    signalLabel: 'Knee angle',
    rest: 155,
    peak: 110,
    ideal: 90,
    position: {
      test: (p) => {
        const w = p.spread('ankle', 'hip');
        return upright(40)(p) && (w == null || w >= 1.7);
      },
      cue: 'Take a wide stance, feet about twice hip width.',
    },
    partialCue: 'Sink lower between your heels.',
    checks: [
      {
        id: 'chestDrop',
        region: 'torso',
        cue: 'Keep your torso upright.',
        test: (p) => (p.trunkIncline == null ? null : p.trunkIncline <= 35),
      },
    ],
  },
  {
    id: 'jumpSquat',
    name: 'Jump Squat',
    category: 'legs',
    level: 2,
    equipment: 'none',
    view: 'side',
    muscles: ['quads', 'glutes', 'calves'],
    setup: 'Camera side-on with room above your head for the jump.',
    cues: ['Squat to parallel', 'Explode up through the floor', 'Land softly and absorb'],
    joints: LEG,
    signal: (p) => p.both('knee'),
    signalLabel: 'Knee angle',
    rest: 160,
    peak: 115,
    ideal: 90,
    position: {
      test: (p) => upright(45)(p) && (p.above('midHip', 'midAnkle') ?? 0) > 1,
      cue: 'Stand tall with room above your head.',
    },
    partialCue: 'Squat lower before you jump.',
    confirmMs: 1300, // the jump comes after the knees pass the rest angle on the way up
    require: [
      {
        id: 'jump',
        cue: 'Explode up into a jump.',
        test: (p, side, ctx) => (ctx.lift == null ? null : ctx.lift >= 0.12),
      },
    ],
    checks: [
      {
        id: 'chestDrop',
        region: 'torso',
        phase: 'peak',
        cue: 'Keep your chest up as you load the jump.',
        test: (p) => (p.trunkIncline == null ? null : p.trunkIncline <= 55),
      },
    ],
  },
  {
    id: 'lunge',
    name: 'Lunge',
    category: 'legs',
    level: 1,
    equipment: 'none',
    view: 'side',
    muscles: ['quads', 'glutes', 'hamstrings'],
    setup: 'Camera side-on, full body in frame.',
    cues: ['Long step forward', 'Back knee drops toward the floor', 'Torso tall'],
    joints: LEG,
    signal: (p) => p.min('knee'),
    signalLabel: 'Front knee angle',
    rest: 155,
    peak: 110,
    ideal: 90,
    position: { test: upright(35), cue: 'Stand tall, side-on to the camera.' },
    partialCue: 'Drop your back knee lower.',
    require: [
      {
        id: 'splitStance',
        phase: 'peak',
        cue: 'Take a longer step into a split stance.',
        test: (p) => (p.apart('ankle', 'ankle', 'left', 'right') ?? 0) >= 0.9,
      },
    ],
    checks: [
      {
        id: 'leanForward',
        region: 'torso',
        cue: 'Keep your torso upright.',
        test: (p) => (p.trunkIncline == null ? null : p.trunkIncline <= 30),
      },
    ],
  },
  {
    id: 'bulgarianSplitSquat',
    name: 'Bulgarian Split Squat',
    category: 'legs',
    level: 2,
    equipment: 'bench or chair',
    view: 'side',
    muscles: ['quads', 'glutes'],
    setup: 'Camera side-on, bench and both feet in frame.',
    cues: ['Rear foot on the bench', 'Front shin near vertical', 'Drop straight down'],
    joints: LEG,
    // The planted (front) leg is the one whose ankle is lower; the rear knee stays bent on the bench.
    signal: (p) => {
      const l = p.pt('ankle', 'left');
      const r = p.pt('ankle', 'right');
      if (!l || !r) return p.min('knee');
      return p.knee(l.y >= r.y ? 'left' : 'right');
    },
    signalLabel: 'Front knee angle',
    rest: 150,
    peak: 105,
    ideal: 85,
    position: {
      test: (p) => upright(40)(p) && Math.abs(p.above('ankle', 'ankle', 'left', 'right') ?? 0) >= 0.3,
      cue: 'Rest your back foot on a bench behind you.',
    },
    partialCue: 'Sink deeper on the front leg.',
    checks: [
      {
        id: 'leanForward',
        region: 'torso',
        cue: 'Stay tall through your torso.',
        test: (p) => (p.trunkIncline == null ? null : p.trunkIncline <= 40),
      },
    ],
  },
  {
    id: 'pistolSquat',
    name: 'Pistol Squat',
    category: 'legs',
    level: 3,
    equipment: 'none',
    view: 'side',
    sides: 'each',
    muscles: ['quads', 'glutes', 'balance'],
    setup: 'Camera side-on, full body in frame.',
    cues: ['Free leg straight out in front', 'Heel stays down', 'Arms forward for balance'],
    joints: LEG,
    signal: (p, side) => p.knee(side),
    signalLabel: 'Working knee angle',
    rest: 155,
    peak: 85,
    ideal: 60,
    position: { test: upright(50), cue: 'Stand on one leg, free leg in front.' },
    partialCue: 'Go deeper on the working leg.',
    require: [
      {
        id: 'freeLegStraight',
        phase: 'peak',
        cue: 'Keep your free leg straight and off the floor.',
        test: (p, side) => {
          const k = p.knee(otherSide(side));
          const h = p.hip(otherSide(side));
          return k != null && h != null && k >= 140 && h <= 140;
        },
      },
    ],
    checks: [],
  },
  {
    id: 'cossackSquat',
    name: 'Cossack Squat',
    category: 'legs',
    level: 2,
    equipment: 'none',
    view: 'front',
    sides: 'each',
    muscles: ['adductors', 'quads', 'glutes'],
    setup: 'Face the camera in a very wide stance, full body in frame.',
    cues: ['Shift onto one leg', 'Other leg straight, toes up', 'Chest up'],
    joints: LEG,
    signal: (p, side) => p.knee(side),
    signalLabel: 'Bent knee angle',
    rest: 150,
    peak: 95,
    ideal: 70,
    position: {
      test: (p) => {
        const w = p.spread('ankle', 'hip');
        return upright(45)(p) && (w == null || w >= 2);
      },
      cue: 'Step out into a very wide stance.',
    },
    partialCue: 'Sit deeper into the bent leg.',
    require: [
      {
        id: 'otherLegStraight',
        phase: 'peak',
        cue: 'Keep the other leg straight.',
        test: (p, side) => (p.knee(otherSide(side)) ?? 0) >= 145,
      },
    ],
    checks: [],
  },
  {
    id: 'gluteBridge',
    name: 'Glute Bridge',
    category: 'legs',
    level: 1,
    equipment: 'none',
    view: 'side',
    muscles: ['glutes', 'hamstrings'],
    setup: 'Lie on your back side-on to the camera, camera at floor level.',
    cues: ['Feet flat, knees bent', 'Drive through heels', 'Ribs down at the top'],
    joints: ['shoulder', 'hip', 'knee'],
    signal: (p) => p.both('hip'),
    signalLabel: 'Hip extension angle',
    rest: 140,
    peak: 158, // jitter pulls near-straight angles down; the 172° ideal still sets the depth score
    ideal: 172,
    position: {
      test: (p) => {
        const k = p.both('knee');
        return horizontal(50)(p) && k != null && k <= 130;
      },
      cue: 'Lie on your back with knees bent and feet flat.',
    },
    partialCue: 'Lift your hips higher.',
    checks: [
      {
        id: 'feetFar',
        region: 'leftLeg',
        phase: 'peak',
        cue: 'Walk your feet closer so your knees are at 90°.',
        test: (p) => {
          const k = p.both('knee');
          return k == null ? null : k <= 125;
        },
      },
    ],
  },
  {
    id: 'calfRaise',
    name: 'Calf Raise',
    category: 'legs',
    level: 1,
    equipment: 'none or step',
    view: 'side',
    muscles: ['calves'],
    setup: 'Camera side-on at shin height so your feet are clearly visible.',
    cues: ['Rise onto the balls of your feet', 'Pause at the top', 'Lower under control'],
    joints: ['ankle', 'heel', 'foot'],
    // Heel height above the toe as a fraction of foot length (sine of foot pitch): ~0 flat, ~0.5 high.
    signal: (p) => {
      const v = ['left', 'right']
        .filter((s) => p.visible('heel', s) && p.visible('foot', s))
        .map((s) => {
          const h = p.pt('heel', s);
          const f = p.pt('foot', s);
          const l = Math.hypot(f.x - h.x, f.y - h.y, (f.z || 0) - (h.z || 0));
          return l > 1e-6 ? (f.y - h.y) / l : null;
        })
        .filter((x) => x != null);
      return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
    },
    signalLabel: 'Heel lift',
    rest: 0.12,
    peak: 0.3,
    ideal: 0.45,
    position: {
      test: (p) => upright(25)(p) && (p.both('knee') ?? 180) >= 150,
      cue: 'Stand tall with straight legs.',
    },
    partialCue: 'Rise higher onto your toes.',
    checks: [
      {
        id: 'kneesBend',
        region: 'leftLeg',
        cue: 'Keep your knees straight; lift with your calves.',
        test: (p) => {
          const k = p.both('knee');
          return k == null ? null : k >= 150;
        },
      },
    ],
  },
  {
    id: 'hipHinge',
    name: 'Hip Hinge / Good Morning',
    category: 'legs',
    level: 1,
    equipment: 'none or dumbbells',
    view: 'side',
    muscles: ['hamstrings', 'glutes', 'lower back'],
    setup: 'Camera side-on at hip height.',
    cues: ['Push hips back', 'Soft knees', 'Flat back'],
    joints: ['shoulder', 'hip', 'knee'],
    signal: (p) => p.both('hip'),
    signalLabel: 'Hip angle',
    rest: 160,
    peak: 115,
    ideal: 95,
    position: { test: upright(25), cue: 'Stand tall, side-on to the camera.' },
    partialCue: 'Hinge further until your torso is near parallel.',
    checks: [
      {
        id: 'squatting',
        region: 'leftLeg',
        cue: 'Keep a soft knee; push your hips back instead of squatting.',
        test: (p) => {
          const k = p.both('knee');
          return k == null ? null : k >= 135;
        },
      },
    ],
  },

  // ── Core ────────────────────────────────────────────────────────────────────────────────
  {
    id: 'sitUp',
    name: 'Sit-Up',
    category: 'core',
    level: 1,
    equipment: 'none',
    view: 'side',
    muscles: ['abs', 'hip flexors'],
    setup: 'Lie side-on to the camera, camera at floor level.',
    cues: ['Knees bent, feet anchored', 'Curl up one vertebra at a time', 'Lower with control'],
    joints: ['shoulder', 'hip', 'knee'],
    signal: (p) => p.both('hip'),
    signalLabel: 'Hip angle',
    rest: 115,
    peak: 75,
    ideal: 60,
    position: {
      test: (p) => horizontal(55)(p) && (p.both('knee') ?? 180) <= 130,
      cue: 'Lie on your back with your knees bent.',
    },
    partialCue: 'Sit all the way up.',
    checks: [],
  },
  {
    id: 'legRaise',
    name: 'Lying Leg Raise',
    category: 'core',
    level: 1,
    equipment: 'none',
    view: 'side',
    muscles: ['lower abs', 'hip flexors'],
    setup: 'Lie side-on to the camera, camera at floor level.',
    cues: ['Lower back pressed down', 'Legs straight', 'Lower slowly'],
    joints: ['shoulder', 'hip', 'knee'],
    signal: (p) => p.both('hip'),
    signalLabel: 'Hip angle',
    rest: 160,
    peak: 110,
    ideal: 90,
    position: {
      test: (p) => horizontal(60)(p) && (p.both('knee') ?? 0) >= 140,
      cue: 'Lie flat on your back with straight legs.',
    },
    partialCue: 'Raise your legs to vertical.',
    checks: [
      {
        id: 'bentKnees',
        region: 'leftLeg',
        cue: 'Keep your legs straight.',
        test: (p) => {
          const k = p.both('knee');
          return k == null ? null : k >= 145;
        },
      },
    ],
  },
  {
    id: 'hangingLegRaise',
    name: 'Hanging Leg Raise',
    category: 'core',
    level: 2,
    equipment: 'pull-up bar',
    view: 'side',
    muscles: ['abs', 'hip flexors', 'grip'],
    setup: 'Camera side-on, bar and feet in frame.',
    cues: ['Dead hang, shoulders active', 'Raise straight legs to 90°', 'No swinging'],
    joints: ['shoulder', 'hip', 'knee'],
    signal: (p) => p.both('hip'),
    signalLabel: 'Hip angle',
    rest: 160,
    peak: 110,
    ideal: 90,
    position: {
      test: (p) => upright(30)(p) && (p.above('midWrist', 'nose') ?? -1) > 0.2,
      cue: 'Hang from the bar with straight arms.',
    },
    partialCue: 'Raise your legs to hip height.',
    checks: [
      {
        id: 'bentKnees',
        region: 'leftLeg',
        cue: 'Straighten your legs (bent legs make it a knee raise).',
        test: (p) => {
          const k = p.both('knee');
          return k == null ? null : k >= 140;
        },
      },
    ],
  },
  {
    id: 'vUp',
    name: 'V-Up',
    category: 'core',
    level: 2,
    equipment: 'none',
    view: 'side',
    muscles: ['abs', 'hip flexors'],
    setup: 'Lie side-on to the camera, camera at floor level.',
    cues: ['Start long and flat', 'Hands and feet meet over hips', 'Legs stay straight'],
    joints: ['shoulder', 'hip', 'knee'],
    signal: (p) => p.both('hip'),
    signalLabel: 'Hip angle',
    rest: 150,
    peak: 80,
    ideal: 60,
    position: { test: horizontal(55), cue: 'Lie flat on your back, arms overhead.' },
    partialCue: 'Fold higher: hands toward your feet.',
    require: [
      {
        id: 'shouldersUp',
        phase: 'peak',
        cue: 'Lift your shoulders off the floor too.',
        test: (p) => (p.trunkIncline ?? 90) <= 65,
      },
    ],
    checks: [
      {
        id: 'bentKnees',
        region: 'leftLeg',
        cue: 'Keep your legs straight.',
        test: (p) => {
          const k = p.both('knee');
          return k == null ? null : k >= 140;
        },
      },
    ],
  },
  {
    id: 'russianTwist',
    name: 'Russian Twist',
    category: 'core',
    level: 1,
    equipment: 'none or weight',
    view: 'front',
    sides: 'each',
    muscles: ['obliques', 'abs'],
    setup: 'Sit facing the camera, upper body and hips in frame.',
    cues: ['Lean back about 45°', 'Rotate from the ribs', 'Touch the floor beside each hip'],
    joints: ['shoulder', 'wrist', 'hip'],
    // Horizontal offset of the hands from the hips in shoulder widths, positive toward `side`.
    // In 2D the shoulders look narrower as the trunk turns, so the hips (which stay square)
    // set a floor on the width used for scale.
    signal: (p, side) => {
      const w = p.midWrist;
      const h = p.midHip;
      const sw = Math.max(p.shoulderWidth ?? 0, 1.5 * (p.hipWidth ?? 0)) || null;
      const ls = p.pt('shoulder', 'left');
      const rs = p.pt('shoulder', 'right');
      if (!w || !h || !sw || !ls || !rs) return null;
      const towardLeft = ls.x > rs.x ? 1 : -1;
      const off = ((w.x - h.x) / sw) * towardLeft;
      return Math.max(0, side === 'left' ? off : -off);
    },
    signalLabel: 'Hand offset (shoulder widths)',
    rest: 0.3,
    peak: 0.75,
    ideal: 1,
    position: { test: (p) => (p.both('hip') ?? 180) <= 140, cue: 'Sit with knees bent and lean back slightly.' },
    partialCue: 'Rotate further to each side.',
    checks: [],
  },
  {
    id: 'mountainClimber',
    name: 'Mountain Climber',
    category: 'core',
    level: 1,
    equipment: 'none',
    view: 'side',
    sides: 'each',
    muscles: ['core', 'hip flexors', 'shoulders'],
    setup: 'Camera side-on at floor level, full body in frame.',
    cues: ['Shoulders over wrists', 'Drive the knee to the chest', 'Hips level'],
    joints: ['shoulder', 'hip', 'knee'],
    signal: (p, side) => p.hip(side),
    signalLabel: 'Hip angle',
    rest: 150,
    peak: 105,
    ideal: 85,
    position: { test: horizontal(45), cue: 'Get into a high plank, side-on to the camera.' },
    partialCue: 'Bring your knee closer to your chest.',
    checks: [],
  },

  // ── Full body / conditioning ───────────────────────────────────────────────────────────
  {
    id: 'jumpingJack',
    name: 'Jumping Jack',
    category: 'cardio',
    level: 1,
    equipment: 'none',
    view: 'front',
    muscles: ['full body', 'calves', 'shoulders'],
    setup: 'Face the camera with room for your arms overhead.',
    cues: ['Arms all the way up', 'Feet jump wide', 'Land softly'],
    joints: ['hip', 'shoulder', 'elbow'],
    signal: (p) => p.both('shoulder'),
    signalLabel: 'Arm raise angle',
    rest: 45,
    peak: 130,
    ideal: 160,
    position: { test: upright(25), cue: 'Stand tall facing the camera.' },
    partialCue: 'Bring your arms all the way overhead.',
    require: [
      {
        id: 'feetWide',
        phase: 'peak',
        cue: 'Jump your feet out wider.',
        test: (p) => (p.spread('ankle', 'hip') ?? 0) >= 1.6,
      },
    ],
    checks: [],
  },
  {
    id: 'burpee',
    name: 'Burpee',
    category: 'cardio',
    level: 2,
    equipment: 'none',
    view: 'side',
    muscles: ['full body'],
    setup: 'Camera side-on, far enough back to see you standing and in a plank.',
    cues: ['Hands down, kick back to a plank', 'Chest to the floor (optional)', 'Jump up, hands overhead'],
    joints: ['shoulder', 'hip'],
    signal: (p) => p.trunkIncline,
    signalLabel: 'Torso angle from vertical',
    rest: 30,
    peak: 65,
    ideal: 80,
    position: { test: upright(30), cue: 'Stand tall, side-on to the camera.' },
    partialCue: 'Kick all the way back into a plank.',
    require: [
      {
        id: 'plank',
        phase: 'peak',
        cue: 'Kick your feet back into a full plank.',
        test: (p) => (p.both('knee') ?? 0) >= 140 && (p.both('hip') ?? 0) >= 140,
      },
    ],
    checks: [],
  },
  {
    id: 'highKnees',
    name: 'High Knees',
    category: 'cardio',
    level: 1,
    equipment: 'none',
    view: 'side',
    sides: 'each',
    muscles: ['hip flexors', 'quads', 'calves'],
    setup: 'Camera side-on or in front, full body in frame.',
    cues: ['Knees to hip height', 'Stay on the balls of your feet', 'Pump your arms'],
    joints: ['shoulder', 'hip', 'knee'],
    signal: (p, side) => p.hip(side),
    signalLabel: 'Hip angle',
    rest: 155,
    peak: 110,
    ideal: 90,
    position: { test: upright(30), cue: 'Stand tall with your full body in frame.' },
    partialCue: 'Drive your knees up to hip height.',
    checks: [
      {
        id: 'leanBack',
        region: 'torso',
        cue: 'Stay tall; avoid leaning back.',
        test: (p) => (p.trunkIncline == null ? null : p.trunkIncline <= 25),
      },
    ],
  },
].map((ex) => ({ sides: 'both', checks: [], require: [], concentric: phaseOrder(ex.id), ...ex }));

/**
 * Which half of a rep is the lifting (concentric) half, used to time rep speed:
 *   'out'   rest → peak is the lift (curl, pull-up, bridge, raise)
 *   'back'  the body lowers first and lifts on the way back to rest (squat, push-up)
 *   'cycle' rhythmic movements, timed over the whole rep
 */
function phaseOrder(id) {
  if (LIFT_OUT.has(id)) return 'out';
  if (CYCLIC.has(id)) return 'cycle';
  return 'back';
}

export const EXERCISE_BY_ID = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));

export const CATEGORIES = [
  { id: 'push', label: 'Push' },
  { id: 'pull', label: 'Pull' },
  { id: 'legs', label: 'Legs' },
  { id: 'core', label: 'Core' },
  { id: 'cardio', label: 'Conditioning' },
];

export const getExercise = (id) => EXERCISE_BY_ID[id] || null;
