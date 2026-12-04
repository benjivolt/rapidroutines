import { OneEuroFilter, RollingMedian } from './filters.js';
import { LANDMARK_COUNT } from './landmarks.js';

/**
 * Cleans raw BlazePose landmarks before anything measures them. BlazePose has no anatomical
 * model, so its output jumps, flickers in and out of visibility, and lets bone lengths drift,
 * mostly along depth. Four stages, all per landmark:
 *
 * 1. Spike rejection. Each joint's next position is predicted from its recent velocity. A jump
 *    far from the prediction (in torso lengths, so it works at any distance from the camera) is
 *    held for up to two frames; a jump that persists is accepted as real movement.
 * 2. Visibility hysteresis and gap hold. A joint becomes tracked at visibility 0.5 and stays
 *    tracked down to 0.3, so it does not flicker on the threshold. A joint that was tracked
 *    steadily and then drops out holds its last position for a short gap.
 * 3. Confidence-adaptive smoothing. One Euro filters whose cutoff falls with visibility;
 *    world depth, the noisiest axis, is smoothed harder than x and y.
 * 4. Bone lengths (world landmarks). Limb lengths are learned from clear frames. When a bone's
 *    3D length strays, its depth component is solved again from the more reliable x and y.
 *
 * The output has the same shape as MediaPipe's, so the rest of the engine is unchanged.
 * Visibility in the output means "safe to measure": a tracked or held joint reports at least
 * TRACKED_VIS.
 */

const ENTER_VIS = 0.5;
const KEEP_VIS = 0.3;
const TRACKED_VIS = 0.55;
const STABLE_FRAMES = 8;
const MAX_GAP_MS = 300;
const SPIKE_TORSO = 0.32; // distance from the prediction, in torso lengths per 33 ms
const SPIKE_WORLD = 0.4; // torso lengths per 33 ms in world space
const NOISE_MULT = 4;
const MAX_SPIKE_FRAMES = 2;
const BONE_TOL = 0.08;
const BONE_MIN_SAMPLES = 12;

// Parent → child bones whose length is enforced, with points that move with the child.
const BONES = [
  [11, 13, []],
  [13, 15, [17, 19, 21]],
  [12, 14, []],
  [14, 16, [18, 20, 22]],
  [23, 25, []],
  [25, 27, [29, 31]],
  [24, 26, []],
  [26, 28, [30, 32]],
];

const IMG = { minCutoff: 1.6, beta: 4, dCutoff: 1 };
const WXY = { minCutoff: 1.6, beta: 1.2, dCutoff: 1 };
const WZ = { minCutoff: 1.1, beta: 0.6, dCutoff: 1 };

const finite = (p) => !!p && Number.isFinite(p.x) && Number.isFinite(p.y);

function newJoint() {
  return {
    fx: new OneEuroFilter(IMG),
    fy: new OneEuroFilter(IMG),
    wx: new OneEuroFilter(WXY),
    wy: new OneEuroFilter(WXY),
    wz: new OneEuroFilter(WZ),
    tracked: false,
    streak: 0,
    spikeN: 0,
    lastT: null,
    raw: null, // last accepted raw image point
    rawW: null,
    vx: 0,
    vy: 0,
    noise: 0.05,
    noiseW: 0.05,
    out: null,
    outW: null,
    goodT: -Infinity,
  };
}

export class PoseStabilizer {
  constructor({ maxGapMs = MAX_GAP_MS, bones = true, smooth = true } = {}) {
    this.maxGapMs = maxGapMs;
    this.useBones = bones;
    this.smooth = smooth;
    this.reset();
  }

  reset() {
    this.joints = Array.from({ length: LANDMARK_COUNT }, newJoint);
    this.torso = new RollingMedian(15);
    this.worldTorso = new RollingMedian(15);
    this.boneLen = BONES.map(() => new RollingMedian(41));
    this.lastT = null;
    this.stats = { spikes: 0, held: 0, bonesFixed: 0, frames: 0 };
  }

  /** Torso length in aspect-corrected image units, from the raw frame, as the spike scale. */
  scale(image, aspect) {
    const ok = (i) => finite(image[i]) && (image[i].visibility ?? 1) >= ENTER_VIS;
    if (ok(11) && ok(12) && ok(23) && ok(24)) {
      const sx = ((image[11].x + image[12].x) / 2) * aspect;
      const sy = (image[11].y + image[12].y) / 2;
      const hx = ((image[23].x + image[24].x) / 2) * aspect;
      const hy = (image[23].y + image[24].y) / 2;
      this.torso.push(Math.hypot(sx - hx, sy - hy));
    }
    return Math.max(this.torso.value() ?? 0.2, 0.04);
  }

  worldScale(world) {
    if (world && finite(world[11]) && finite(world[12]) && finite(world[23]) && finite(world[24])) {
      const s = { x: (world[11].x + world[12].x) / 2, y: (world[11].y + world[12].y) / 2, z: ((world[11].z || 0) + (world[12].z || 0)) / 2 };
      const h = { x: (world[23].x + world[24].x) / 2, y: (world[23].y + world[24].y) / 2, z: ((world[23].z || 0) + (world[24].z || 0)) / 2 };
      this.worldTorso.push(Math.hypot(s.x - h.x, s.y - h.y, s.z - h.z));
    }
    return Math.max(this.worldTorso.value() ?? 0.5, 0.1);
  }

  /**
   * @param {Array} image   33 normalized image landmarks with visibility
   * @param {Array} [world] 33 world landmarks in metres
   * @param {number} tMs    timestamp
   * @param {number} [aspect] frame width / height
   * @returns {{image: Array, world: Array|null}}
   */
  process(image, world, tMs, aspect = 1) {
    if (!Array.isArray(image) || image.length < LANDMARK_COUNT) return { image, world: world ?? null };
    const hasWorld = Array.isArray(world) && world.length >= LANDMARK_COUNT && world.every(finite);
    if (this.lastT != null && tMs - this.lastT > 1000) this.reset(); // long pause: start fresh
    const frameDt = this.lastT == null ? 33 : Math.max(tMs - this.lastT, 1);
    this.lastT = tMs;
    this.stats.frames += 1;
    const scale = this.scale(image, aspect);
    const wScale = hasWorld ? this.worldScale(world) : 0.5;
    const outImage = new Array(LANDMARK_COUNT);
    const outWorld = hasWorld ? new Array(LANDMARK_COUNT) : null;

    for (let i = 0; i < LANDMARK_COUNT; i += 1) {
      const raw = image[i];
      const J = this.joints[i];
      if (!finite(raw)) {
        outImage[i] = raw;
        if (outWorld) outWorld[i] = world[i];
        continue;
      }
      const vis = Number.isFinite(raw.visibility) ? raw.visibility : 1;
      const rawW = hasWorld ? world[i] : null;
      let good = vis >= ENTER_VIS || (J.tracked && vis >= KEEP_VIS);

      // 1. Spike rejection against a velocity prediction.
      if (good && J.raw && J.lastT != null && tMs - J.lastT <= 200) {
        const dt = tMs - J.lastT;
        const px = J.raw.x + J.vx * dt;
        const py = J.raw.y + J.vy * dt;
        const steps = Math.max(1, dt / 33);
        // A spike is far from both the predicted and the last position, and well outside this
        // joint's usual frame-to-frame noise.
        const dPred = Math.hypot((raw.x - px) * aspect, raw.y - py) / scale;
        const dLast = Math.hypot((raw.x - J.raw.x) * aspect, raw.y - J.raw.y) / scale;
        const d = Math.min(dPred, dLast) / steps;
        const limit = Math.max(SPIKE_TORSO, NOISE_MULT * J.noise);
        let dW = 0;
        if (rawW && J.rawW) dW = Math.hypot(rawW.x - J.rawW.x, rawW.y - J.rawW.y) / wScale / steps;
        if ((d > limit || dW > Math.max(SPIKE_WORLD, NOISE_MULT * J.noiseW)) && J.spikeN < MAX_SPIKE_FRAMES) {
          J.spikeN += 1;
          this.stats.spikes += 1;
          good = false;
        } else {
          J.spikeN = 0;
          J.noise += 0.05 * (Math.min(d, limit) - J.noise);
          J.noiseW += 0.05 * (Math.min(dW, SPIKE_WORLD * 2) - J.noiseW);
        }
      }

      if (good) {
        if (J.raw && J.lastT != null) {
          const dt = Math.max(tMs - J.lastT, 1);
          // Light smoothing of the velocity used for prediction.
          J.vx = 0.5 * J.vx + 0.5 * ((raw.x - J.raw.x) / dt);
          J.vy = 0.5 * J.vy + 0.5 * ((raw.y - J.raw.y) / dt);
        }
        J.raw = { x: raw.x, y: raw.y };
        J.rawW = rawW ? { x: rawW.x, y: rawW.y, z: rawW.z || 0 } : null;
        J.lastT = tMs;
        J.goodT = tMs;
        J.streak = J.tracked ? J.streak + 1 : 1;
        J.tracked = true;
        // 3. Smoothing; uncertain joints are smoothed harder.
        const k = 0.45 + 0.55 * Math.min(1, vis);
        const x = this.smooth ? filt(J.fx, raw.x, tMs, k) : raw.x;
        const y = this.smooth ? filt(J.fy, raw.y, tMs, k) : raw.y;
        J.out = { x, y, z: raw.z ?? 0, visibility: Math.max(vis, TRACKED_VIS), presence: raw.presence };
        if (rawW) {
          J.outW = this.smooth
            ? { x: filt(J.wx, rawW.x, tMs, k), y: filt(J.wy, rawW.y, tMs, k), z: filt(J.wz, rawW.z || 0, tMs, k), visibility: rawW.visibility }
            : { ...rawW };
        }
        outImage[i] = J.out;
        if (outWorld) outWorld[i] = J.outW ?? rawW;
        continue;
      }

      // 2. Hold the last position through a short gap if the joint was steady before it.
      const isSpike = J.spikeN > 0;
      const canHold = J.out && (isSpike || (J.streak >= STABLE_FRAMES && tMs - J.goodT <= this.maxGapMs));
      if (canHold) {
        this.stats.held += 1;
        // Follow the predicted path for a frame or two, then stay put.
        const dt = Math.min(tMs - J.goodT, 66);
        outImage[i] = { ...J.out, x: J.out.x + J.vx * dt * 0.5, y: J.out.y + J.vy * dt * 0.5, visibility: TRACKED_VIS };
        if (outWorld) outWorld[i] = J.outW ?? rawW;
        if (!isSpike) J.tracked = vis >= KEEP_VIS;
        continue;
      }

      // Lost: pass the raw point through with its own visibility and start over next time.
      J.tracked = false;
      J.streak = 0;
      J.spikeN = 0;
      J.raw = null;
      J.rawW = null;
      J.vx = 0;
      J.vy = 0;
      for (const f of [J.fx, J.fy, J.wx, J.wy, J.wz]) f.reset();
      outImage[i] = raw;
      if (outWorld) outWorld[i] = rawW;
    }

    if (outWorld && this.useBones) this.fixBones(outWorld, outImage, frameDt);
    return { image: outImage, world: outWorld };
  }

  /** 4. Learn limb lengths on clear frames and re-solve depth for bones that stray. */
  fixBones(world, image) {
    BONES.forEach(([a, b, carry], k) => {
      const pa = world[a];
      const pb = world[b];
      if (!finite(pa) || !finite(pb)) return;
      const vx = pb.x - pa.x;
      const vy = pb.y - pa.y;
      const vz = (pb.z || 0) - (pa.z || 0);
      const L = Math.hypot(vx, vy, vz);
      const clear = (image[a]?.visibility ?? 0) >= 0.8 && (image[b]?.visibility ?? 0) >= 0.8;
      if (clear && L > 0.05 && L < 0.8) this.boneLen[k].push(L);
      if (this.boneLen[k].values.length < BONE_MIN_SAMPLES) return;
      const ref = this.boneLen[k].value();
      if (Math.abs(L / ref - 1) <= BONE_TOL) return;
      const xy2 = vx * vx + vy * vy;
      let nx = vx;
      let ny = vy;
      let nz;
      if (xy2 < ref * ref) {
        nz = Math.sign(vz || 1) * Math.sqrt(ref * ref - xy2);
      } else {
        const s = ref / Math.sqrt(xy2);
        nx = vx * s;
        ny = vy * s;
        nz = 0;
      }
      const shift = { x: pa.x + nx - pb.x, y: pa.y + ny - pb.y, z: (pa.z || 0) + nz - (pb.z || 0) };
      for (const j of [b, ...carry]) {
        const p = world[j];
        if (finite(p)) world[j] = { ...p, x: p.x + shift.x, y: p.y + shift.y, z: (p.z || 0) + shift.z };
      }
      this.stats.bonesFixed += 1;
    });
  }
}

/** One Euro step with the cutoff scaled by confidence k (0..1). */
function filt(f, v, t, k) {
  const saved = f.minCutoff;
  f.minCutoff = saved * k;
  const out = f.filter(v, t);
  f.minCutoff = saved;
  return out;
}
