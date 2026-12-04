/**
 * Synthetic skeleton: forward kinematics from joint angles to the 33 MediaPipe landmarks.
 * Used by the test suite to exercise every algorithm with known ground truth, by the benchmark,
 * and by the app's camera-free demo mode.
 *
 * Coordinates follow MediaPipe: x right, y down, z toward the camera is negative. World
 * landmarks are metres centred on the hip midpoint; image landmarks are normalized 0..1.
 * All angle parameters are degrees. Limb flexion is 0 when straight.
 */

const D = Math.PI / 180;
const V = (x, y, z) => ({ x, y, z });
const add = (a, b) => V(a.x + b.x, a.y + b.y, a.z + b.z);
const mul = (a, k) => V(a.x * k, a.y * k, a.z * k);
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const cross = (a, b) => V(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
const len = (a) => Math.sqrt(dot(a, a));
const unit = (a) => {
  const l = len(a);
  return l < 1e-9 ? V(0, 0, 0) : mul(a, 1 / l);
};
/** Rotate v about unit axis k by angle a (Rodrigues). */
const rot = (v, k, a) => add(add(mul(v, Math.cos(a)), mul(cross(k, v), Math.sin(a))), mul(k, dot(k, v) * (1 - Math.cos(a))));
/** Rotate direction v toward direction h by angle a (degrees), in the plane they span. */
function toward(v, h, deg, ...fallbacks) {
  let axis = cross(v, h);
  for (const f of fallbacks) {
    if (len(axis) > 1e-4) break;
    axis = cross(v, f);
  }
  if (len(axis) < 1e-6) return v;
  return unit(rot(v, unit(axis), deg * D));
}
/** Rotate a frame's (a, b) pair so a tips toward b by deg. */
const tip = (a, b, deg) => [add(mul(a, Math.cos(deg * D)), mul(b, Math.sin(deg * D))), add(mul(b, Math.cos(deg * D)), mul(a, -Math.sin(deg * D)))];

const GROUND = 0.95;

export const SEGMENTS = {
  hipHalf: 0.1,
  shoulderHalf: 0.18,
  trunk: 0.5,
  upperArm: 0.3,
  forearm: 0.27,
  thigh: 0.43,
  shin: 0.42,
};

const LIMB_KEYS = ['shoulderFlex', 'shoulderAbd', 'elbow', 'hipFlex', 'hipAbd', 'knee', 'shinAbd', 'ankle'];

export const NEUTRAL = Object.freeze({
  view: 'front',
  yaw: 0,
  pitch: 0,
  roll: 0,
  trunkFlex: 0,
  trunkSide: 0,
  trunkTwist: 0,
  lift: 0,
  shift: 0,
  elbowHint: 'auto',
  left: Object.freeze(Object.fromEntries(LIMB_KEYS.map((k) => [k, 0]))),
  right: Object.freeze(Object.fromEntries(LIMB_KEYS.map((k) => [k, 0]))),
});

/** Deep-merge partial pose parameters. `both` applies to left and right. */
export function params(...parts) {
  const out = { ...NEUTRAL, left: { ...NEUTRAL.left }, right: { ...NEUTRAL.right } };
  for (const p of parts) {
    if (!p) continue;
    for (const [k, v] of Object.entries(p)) {
      if (k === 'both') {
        Object.assign(out.left, v);
        Object.assign(out.right, v);
      } else if (k === 'left' || k === 'right') Object.assign(out[k], v);
      else out[k] = v;
    }
  }
  return out;
}

/** Linear interpolation between two parameter sets (numbers only; strings snap at t ≥ 0.5). */
export function blend(a, b, t) {
  const mix = (x, y) => (typeof x === 'number' && typeof y === 'number' ? x + (y - x) * t : t < 0.5 ? x : y);
  const out = {};
  for (const k of Object.keys(a)) {
    if (k === 'left' || k === 'right') {
      out[k] = {};
      for (const j of Object.keys(a[k])) out[k][j] = mix(a[k][j], b[k][j]);
    } else out[k] = mix(a[k], b[k]);
  }
  return out;
}

function bodyFrame(p) {
  let U = V(0, -1, 0);
  let F = V(0, 0, -1);
  const yaw = (p.view === 'side' ? 90 : p.view === 'diagonal' ? 45 : 0) + p.yaw;
  F = rot(F, V(0, -1, 0), yaw * D); // yaw 90: facing +x
  let L = cross(U, F);
  [U, F] = tip(U, F, p.pitch); // lean whole body forward (90 = prone, -90 = supine)
  [U, L] = tip(U, L, p.roll); // lie on the side
  L = cross(U, F);
  return { U: unit(U), F: unit(F), L: unit(L) };
}

function trunkFrame(pelvis, p) {
  let { U, F, L } = pelvis;
  [U, F] = tip(U, F, p.trunkFlex);
  [U, L] = tip(U, L, p.trunkSide);
  [F, L] = tip(F, L, p.trunkTwist);
  return { U, F, L };
}

/**
 * Build landmarks for one parameter set.
 * @returns {{image: object[], world: object[]}}
 */
export function skeleton(param, { visibility = 0.98, occlude = null } = {}) {
  const p = param.left ? param : params(param);
  const S = SEGMENTS;
  const pel = bodyFrame(p);
  const tr = trunkFrame(pel, p);
  const pts = new Array(33);
  const root = V(0, 0, 0);

  const midShoulder = add(root, mul(tr.U, S.trunk));
  const sides = { left: 1, right: -1 };
  const idx = {
    left: { shoulder: 11, elbow: 13, wrist: 15, pinky: 17, index: 19, thumb: 21, hip: 23, knee: 25, ankle: 27, heel: 29, foot: 31 },
    right: { shoulder: 12, elbow: 14, wrist: 16, pinky: 18, index: 20, thumb: 22, hip: 24, knee: 26, ankle: 28, heel: 30, foot: 32 },
  };

  for (const [side, sg] of Object.entries(sides)) {
    const q = p[side];
    const I = idx[side];
    // Arm, in the trunk frame. O points away from the body midline on this side.
    const O = mul(tr.L, sg);
    const shoulder = add(midShoulder, mul(O, S.shoulderHalf));
    let upper = unit(add(mul(tr.U, -Math.cos(q.shoulderFlex * D)), mul(tr.F, Math.sin(q.shoulderFlex * D))));
    upper = toward(upper, O, q.shoulderAbd, tr.U, tr.F);
    const elbow = add(shoulder, mul(upper, S.upperArm));
    const hint =
      p.elbowHint === 'back' ? mul(tr.F, -1) : p.elbowHint === 'up' ? tr.U : Math.abs(dot(upper, tr.F)) > 0.95 ? tr.U : tr.F;
    const fore = toward(upper, hint, q.elbow, O, tr.U);
    const wrist = add(elbow, mul(fore, S.forearm));
    pts[I.shoulder] = shoulder;
    pts[I.elbow] = elbow;
    pts[I.wrist] = wrist;
    pts[I.index] = add(wrist, mul(fore, 0.08));
    pts[I.pinky] = add(add(wrist, mul(fore, 0.07)), mul(O, 0.02));
    pts[I.thumb] = add(add(wrist, mul(fore, 0.04)), mul(O, -0.03));

    // Leg, in the pelvis frame.
    const Op = mul(pel.L, sg);
    const hip = add(root, mul(Op, S.hipHalf));
    let thigh = unit(add(mul(pel.U, -Math.cos(q.hipFlex * D)), mul(pel.F, Math.sin(q.hipFlex * D))));
    thigh = toward(thigh, Op, q.hipAbd, pel.U, pel.F);
    const knee = add(hip, mul(thigh, S.thigh));
    const kneeHint = Math.abs(dot(thigh, pel.F)) > 0.95 ? mul(pel.U, -1) : mul(pel.F, -1);
    let shin = toward(thigh, kneeHint, q.knee, Op, pel.U);
    if (q.shinAbd) shin = toward(shin, Op, q.shinAbd, pel.F, pel.U);
    const ankle = add(knee, mul(shin, S.shin));
    let footN = unit(add(pel.F, mul(shin, -dot(pel.F, shin))));
    if (len(footN) < 0.5) footN = unit(add(pel.U, mul(shin, -dot(pel.U, shin))));
    const [f2, s2] = tip(footN, shin, q.ankle);
    pts[I.hip] = hip;
    pts[I.knee] = knee;
    pts[I.ankle] = ankle;
    pts[I.heel] = add(add(ankle, mul(f2, -0.05)), mul(s2, 0.06));
    pts[I.foot] = add(add(ankle, mul(f2, 0.15)), mul(s2, 0.06));
  }

  // Head.
  const nose = add(add(midShoulder, mul(tr.U, 0.22)), mul(tr.F, 0.09));
  pts[0] = nose;
  const eye = (o, s) => add(add(nose, mul(tr.U, 0.03)), mul(tr.L, o * s));
  pts[1] = eye(0.02, 1);
  pts[2] = eye(0.033, 1);
  pts[3] = eye(0.045, 1);
  pts[4] = eye(0.02, -1);
  pts[5] = eye(0.033, -1);
  pts[6] = eye(0.045, -1);
  pts[7] = add(add(midShoulder, mul(tr.U, 0.2)), mul(tr.L, 0.075));
  pts[8] = add(add(midShoulder, mul(tr.U, 0.2)), mul(tr.L, -0.075));
  pts[9] = add(add(nose, mul(tr.U, -0.035)), mul(tr.L, 0.025));
  pts[10] = add(add(nose, mul(tr.U, -0.035)), mul(tr.L, -0.025));

  // Ground the figure: the lowest point (usually a foot or hand) rests on the floor, so knees
  // bending in a squat lower the hips instead of lifting the feet.
  const lowest = Math.max(...pts.map((q) => q.y));
  const offset = V(p.shift, GROUND - lowest - p.lift, 0);
  const SCALE = 0.36;
  const world = pts.map((q) => ({ x: q.x, y: q.y, z: q.z, visibility }));
  const image = pts.map((q, i) => ({
    x: 0.5 + (q.x + offset.x) * SCALE,
    y: 0.5 + (q.y + offset.y) * SCALE,
    z: q.z * SCALE,
    visibility: occlude && isSide(i, occlude) ? 0.2 : visibility,
  }));
  return { image, world };
}

const isSide = (i, side) => {
  if (i < 11) return false;
  const left = i % 2 === 1;
  return side === 'left' ? left : !left;
};

/** Deterministic PRNG so noisy tests are reproducible. */
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gauss(r) {
  const u = Math.max(r(), 1e-9);
  const v = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

const ease = (t) => 0.5 - 0.5 * Math.cos(Math.PI * t);

/**
 * Render a list of keyframes into timestamped frames.
 * keyframes: [{ pose: params, move?: seconds to reach it, hold?: seconds to stay }]
 */
export function animate(keyframes, { fps = 30, noise = 0, seed = 7, world = true, occlude = null, aspect = 1 } = {}) {
  const r = rng(seed);
  const frames = [];
  const dt = 1000 / fps;
  let t = 0;
  let prev = keyframes[0].pose;
  const push = (pose) => {
    const { image, world: w } = skeleton(pose, { occlude });
    if (noise) {
      for (const q of image) {
        q.x += gauss(r) * noise;
        q.y += gauss(r) * noise;
      }
      for (const q of w) {
        q.x += gauss(r) * noise * 2.5;
        q.y += gauss(r) * noise * 2.5;
        q.z += gauss(r) * noise * 2.5;
      }
    }
    if (aspect !== 1) {
      for (const q of image) {
        q.x = 0.5 + (q.x - 0.5) / aspect;
        q.z /= aspect; // MediaPipe expresses image z in frame-width units, like x
      }
    }
    frames.push({ t, image, world: world ? w : null });
    t += dt;
  };
  for (const kf of keyframes) {
    const moveN = Math.round((kf.move || 0) * fps);
    for (let i = 1; i <= moveN; i += 1) push(blend(prev, kf.pose, ease(i / moveN)));
    if (!moveN) push(kf.pose);
    const holdN = Math.round((kf.hold || 0) * fps);
    for (let i = 0; i < holdN; i += 1) push(kf.pose);
    prev = kf.pose;
  }
  return frames;
}
