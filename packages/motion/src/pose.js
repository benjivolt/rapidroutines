import { LM, PAIRED, SIDES, sideIndex } from './landmarks.js';
import { angleAt, belowLine, dist, horizontalDist, inclination, isPoint, mid, signedLean } from './geometry.js';

export const VISIBILITY_MIN = 0.5;

// MediaPipe normalizes image x (and the relative depth z) by frame width and y by frame height.
// Scaling x and z by width/height puts all three axes in the same unit so angles are not distorted.
const fix = (p, aspect) => (isPoint(p) ? { x: p.x * aspect, y: p.y, z: (p.z || 0) * aspect } : null);

/**
 * A single analysed frame. Joint angles come from MediaPipe's metric 3D world landmarks when
 * they are available, which makes them independent of camera angle; otherwise from the 2D image
 * landmarks, corrected for the frame's aspect ratio. Translation-dependent measures (jumps) always
 * use the image landmarks because world landmarks are centred on the hips.
 */
export class Pose {
  /**
   * @param {Array<{x,y,z,visibility}>} image   normalized image landmarks (33)
   * @param {Array<{x,y,z}>} [world]            world landmarks in metres (33), optional
   * @param {{aspect?: number}} [opts]          frame width / height, used for 2D fallback
   */
  constructor(image, world, { aspect = 1 } = {}) {
    this.image = Array.isArray(image) ? image : [];
    this.world = Array.isArray(world) && world.length >= 33 && world.every(isPoint) ? world : null;
    this.aspect = aspect > 0 ? aspect : 1;
    this.has3D = !!this.world;
    this._cache = new Map();
  }

  static from(image, world, opts) {
    return new Pose(image, world, opts);
  }

  index(name, side) {
    if (side) return LM[PAIRED[name]?.[sideIndex(side)]] ?? LM[name];
    return LM[name];
  }

  /** Visibility (0..1) of a landmark, from the image landmarks. */
  vis(name, side) {
    const p = this.image[this.index(name, side)];
    if (!isPoint(p)) return 0;
    return Number.isFinite(p.visibility) ? p.visibility : 1;
  }

  visible(name, side, min = VISIBILITY_MIN) {
    return this.vis(name, side) >= min;
  }

  /** Point in the analysis space (world metres, or aspect-corrected image). */
  pt(name, side) {
    const i = this.index(name, side);
    if (i == null) return null;
    if (this.world) return isPoint(this.world[i]) ? this.world[i] : null;
    return fix(this.image[i], this.aspect);
  }

  /** Raw image point (normalized, aspect-corrected x). Includes whole-body translation. */
  img(name, side) {
    const i = this.index(name, side);
    return i == null ? null : fix(this.image[i], this.aspect);
  }

  memo(key, fn) {
    if (!this._cache.has(key)) this._cache.set(key, fn());
    return this._cache.get(key);
  }

  // Midpoints -----------------------------------------------------------------------------
  midOf(name, space = 'pt') {
    return this.memo(`mid:${name}:${space}`, () => {
      const a = this[space](name, 'left');
      const b = this[space](name, 'right');
      if (isPoint(a) && isPoint(b)) return mid(a, b);
      return isPoint(a) ? a : isPoint(b) ? b : null;
    });
  }

  get midShoulder() {
    return this.midOf('shoulder');
  }
  get midHip() {
    return this.midOf('hip');
  }
  get midAnkle() {
    return this.midOf('ankle');
  }
  get midWrist() {
    return this.midOf('wrist');
  }
  get midKnee() {
    return this.midOf('knee');
  }

  /** Torso length (mid-shoulder to mid-hip); the body's unit of length for scale-free checks. */
  get torso() {
    return this.memo('torso', () => {
      const s = this.midShoulder;
      const h = this.midHip;
      const d = s && h ? dist(s, h) : 0;
      return d > 1e-6 ? d : this.has3D ? 0.5 : 0.25;
    });
  }

  get shoulderWidth() {
    return this.memo('sw', () => {
      const a = this.pt('shoulder', 'left');
      const b = this.pt('shoulder', 'right');
      return a && b ? horizontalDist(a, b, this.has3D) : null;
    });
  }

  get hipWidth() {
    return this.memo('hw', () => {
      const a = this.pt('hip', 'left');
      const b = this.pt('hip', 'right');
      return a && b ? horizontalDist(a, b, this.has3D) : null;
    });
  }

  /** Horizontal distance between the left and right copies of a joint, in shoulder widths. */
  spread(name, ref = 'shoulder') {
    const a = this.pt(name, 'left');
    const b = this.pt(name, 'right');
    const base = ref === 'hip' ? this.hipWidth : this.shoulderWidth;
    if (!a || !b || !base || base < 1e-6) return null;
    // Side-on, left-right spread runs along the depth axis, which BlazePose estimates worst.
    // Checks that depend on it are skipped rather than guessed.
    if (this.world && this.yaw != null && this.yaw > SIDE_ON) return null;
    const s3 = horizontalDist(a, b, this.has3D) / base;
    // Facing the camera, left-right spread is purely horizontal in the image, which is far more
    // precise than BlazePose depth. Blend toward the image ratio as the body squares up.
    const w = this.world && this.yaw != null ? Math.min(1, Math.max(0, (FRONT_FULL - this.yaw) / FRONT_SPAN + 1)) : 0;
    if (!w) return s3;
    const ia = this.img(name, 'left');
    const ib = this.img(name, 'right');
    const ra = this.img(ref, 'left');
    const rb = this.img(ref, 'right');
    if (!ia || !ib || !ra || !rb) return s3;
    const rw = Math.abs(rb.x - ra.x);
    if (rw < 1e-6) return s3;
    const s2 = Math.abs(ib.x - ia.x) / rw;
    return w * s2 + (1 - w) * s3;
  }

  // Camera view ---------------------------------------------------------------------------
  /**
   * Body yaw relative to the camera in degrees: 0 when facing it (or facing away), 90 when
   * side-on. From the depth spread of the shoulder and hip lines when 3D is available, otherwise
   * from how narrow the shoulders look against the torso.
   */
  get yaw() {
    return this.memo('yaw', () => {
      if (this.world) {
        let sum = 0;
        let w = 0;
        for (const j of ['shoulder', 'hip']) {
          const a = this.pt(j, 'left');
          const b = this.pt(j, 'right');
          if (!a || !b) continue;
          const dx = Math.abs(b.x - a.x);
          const dz = Math.abs((b.z || 0) - (a.z || 0));
          const len = Math.hypot(dx, dz);
          if (len < 1e-6) continue;
          sum += Math.atan2(dz, dx) * (180 / Math.PI) * len;
          w += len;
        }
        if (w) return sum / w;
      }
      const a = this.img('shoulder', 'left');
      const b = this.img('shoulder', 'right');
      const s = this.midOf('shoulder', 'img');
      const h = this.midOf('hip', 'img');
      if (!a || !b || !s || !h) return null;
      const torso = Math.hypot(s.x - h.x, s.y - h.y);
      if (torso < 1e-6) return null;
      const ratio = Math.hypot(b.x - a.x, b.y - a.y) / torso / SHOULDER_TO_TORSO;
      return Math.acos(Math.min(1, ratio)) * (180 / Math.PI);
    });
  }

  /** 'front', 'diagonal' or 'side', from yaw. */
  get view() {
    const y = this.yaw;
    if (y == null) return null;
    return y < 30 ? 'front' : y > 60 ? 'side' : 'diagonal';
  }

  /**
   * Weight given to image-plane angles. Side-on, a sagittal joint angle lies in the image plane,
   * where BlazePose is most precise; its depth estimate is the noisiest axis. So the more side-on
   * the body is, the more the 2D angle is trusted over the 3D one.
   */
  get planarWeight() {
    return this.memo('planar', () => {
      if (!this.world) return 0;
      const y = this.yaw;
      return y == null ? 0 : Math.min(1, Math.max(0, (y - PLANAR_FROM) / (PLANAR_FULL - PLANAR_FROM))) * PLANAR_MAX;
    });
  }

  // Joint angles --------------------------------------------------------------------------
  angle(a, b, c, side) {
    const pa = this.pt(a, side);
    const pb = this.pt(b, side);
    const pc = this.pt(c, side);
    const a3 = angleAt(pa, pb, pc);
    let w = this.planarWeight;
    if (!w || a3 == null) return a3;
    // Only when this joint's own plane faces the camera: a flared elbow or a knee caving in
    // moves out of the image plane, and its 2D angle would be wrong.
    w *= facing(pa, pb, pc);
    if (!w) return a3;
    const a2 = angleAt(flat(this.img(a, side)), flat(this.img(b, side)), flat(this.img(c, side)));
    if (a2 == null) return a3;
    // Large disagreement also means the movement left the image plane.
    w *= Math.min(1, Math.max(0, 1 - (Math.abs(a2 - a3) - AGREE_DEG) / AGREE_SPAN));
    return w * a2 + (1 - w) * a3;
  }

  elbow(side) {
    return this.angle('shoulder', 'elbow', 'wrist', side);
  }
  /** Angle between the trunk side (hip) and the upper arm, i.e. how far the arm is raised. */
  shoulder(side) {
    return this.angle('hip', 'shoulder', 'elbow', side);
  }
  hip(side) {
    return this.angle('shoulder', 'hip', 'knee', side);
  }
  knee(side) {
    return this.angle('hip', 'knee', 'ankle', side);
  }
  /** Angle knee-ankle-toe: about 90 standing flat, larger when the heel lifts. */
  ankle(side) {
    return this.angle('knee', 'ankle', 'foot', side);
  }
  /** Straightness of the shoulder-hip-ankle line: 180 is a perfectly straight body. */
  bodyLine(side) {
    return this.angle('shoulder', 'hip', 'ankle', side);
  }

  /**
   * Average of a per-side measure over the sides that are visible enough. Side-on filming hides
   * the far limb, so one good side is enough.
   */
  both(measure, joints = defaultJoints(measure)) {
    return this.memo(`both:${measure}`, () => {
      let sum = 0;
      let n = 0;
      for (const side of SIDES) {
        if (!joints.every((j) => this.visible(j, side))) continue;
        const v = this[measure](side);
        if (v != null) {
          sum += v;
          n += 1;
        }
      }
      return n ? sum / n : null;
    });
  }

  min(measure, joints = defaultJoints(measure)) {
    return this.pick(measure, joints, Math.min);
  }

  max(measure, joints = defaultJoints(measure)) {
    return this.pick(measure, joints, Math.max);
  }

  pick(measure, joints, fn) {
    const vals = SIDES.filter((s) => joints.every((j) => this.visible(j, s)))
      .map((s) => this[measure](s))
      .filter((v) => v != null);
    return vals.length ? fn(...vals) : null;
  }

  sideVisible(measure, side, joints = defaultJoints(measure)) {
    return joints.every((j) => this.visible(j, side));
  }

  // Whole-body orientation -----------------------------------------------------------------
  /** Trunk angle from vertical: 0 upright (or inverted), 90 lying or in a plank. */
  get trunkIncline() {
    return this.memo('trunkIncline', () => inclination(this.midHip, this.midShoulder));
  }

  /** Signed side-bend of the trunk in the image plane (front view). */
  get trunkLean() {
    return this.memo('trunkLean', () => signedLean(this.midHip, this.midShoulder));
  }

  /** Thigh angle from vertical, averaged over visible sides. */
  get thighIncline() {
    return this.memo('thighIncline', () => {
      const v = SIDES.filter((s) => this.visible('hip', s) && this.visible('knee', s)).map((s) =>
        inclination(this.pt('hip', s), this.pt('knee', s)),
      );
      return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
    });
  }

  /** Whole-leg angle from vertical (hip to ankle), averaged over visible sides. */
  get legIncline() {
    return this.memo('legIncline', () => {
      const v = SIDES.filter((s) => this.visible('hip', s) && this.visible('ankle', s)).map((s) =>
        inclination(this.pt('hip', s), this.pt('ankle', s)),
      );
      return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
    });
  }

  /**
   * Height of point a above point b in torso lengths (positive when a is higher).
   * Names may be 'midShoulder' style getters or paired joint names with a side.
   */
  above(a, b, sideA, sideB) {
    const pa = this.resolve(a, sideA);
    const pb = this.resolve(b, sideB ?? sideA);
    if (!pa || !pb) return null;
    return (pb.y - pa.y) / this.torso;
  }

  resolve(name, side) {
    if (name && typeof name === 'object') return name;
    if (name in MID_GETTERS) return this[name];
    return this.pt(name, side);
  }

  /** How far the hips sit below the shoulder-ankle line, in torso lengths (negative = piked). */
  sag(side) {
    const vals = (side ? [side] : SIDES)
      .filter((s) => ['shoulder', 'hip', 'ankle'].every((j) => this.visible(j, s)))
      .map((s) => belowLine(this.pt('shoulder', s), this.pt('ankle', s), this.pt('hip', s)))
      .filter((v) => v != null);
    if (!vals.length) return null;
    return vals.reduce((a, b) => a + b, 0) / vals.length / this.torso;
  }

  /** Horizontal distance between two points, in torso lengths. */
  apart(a, b, sideA, sideB) {
    const pa = this.resolve(a, sideA);
    const pb = this.resolve(b, sideB ?? sideA);
    if (!pa || !pb) return null;
    return horizontalDist(pa, pb, this.has3D) / this.torso;
  }

  /** True when the core body landmarks are confidently detected. */
  get bodyVisible() {
    return SIDES.some((s) => this.visible('shoulder', s) && this.visible('hip', s));
  }
}

const SHOULDER_TO_TORSO = 0.72; // shoulder width over torso length, facing the camera
const PLANAR_FROM = 50;
const PLANAR_FULL = 75;
const PLANAR_MAX = 0.8;
const SIDE_ON = 65; // yaw (deg) past which left-right spread is not measured
const FRONT_FULL = 20; // yaw (deg) up to which spreads come fully from the image
const FRONT_SPAN = 15; // and fade back to 3D over this many degrees
const AGREE_DEG = 12;
const AGREE_SPAN = 18;
const flat = (p) => (p ? { x: p.x, y: p.y, z: 0 } : null);

/** 0..1: how squarely the plane through a, b, c faces the camera (normal along depth). */
function facing(a, b, c) {
  const ux = a.x - b.x;
  const uy = a.y - b.y;
  const uz = (a.z || 0) - (b.z || 0);
  const vx = c.x - b.x;
  const vy = c.y - b.y;
  const vz = (c.z || 0) - (b.z || 0);
  const nx = uy * vz - uz * vy;
  const ny = uz * vx - ux * vz;
  const nz = ux * vy - uy * vx;
  const n = Math.hypot(nx, ny, nz);
  if (n < 1e-9) return 0; // straight limb: the plane is undefined, keep the 3D angle
  return Math.min(1, Math.max(0, (Math.abs(nz) / n - 0.72) / 0.2));
}

const MID_GETTERS = { midShoulder: 1, midHip: 1, midAnkle: 1, midWrist: 1, midKnee: 1 };

const JOINTS_FOR = {
  elbow: ['shoulder', 'elbow', 'wrist'],
  shoulder: ['hip', 'shoulder', 'elbow'],
  hip: ['shoulder', 'hip', 'knee'],
  knee: ['hip', 'knee', 'ankle'],
  ankle: ['knee', 'ankle', 'foot'],
  bodyLine: ['shoulder', 'hip', 'ankle'],
};

export const defaultJoints = (measure) => JOINTS_FOR[measure] || [];
