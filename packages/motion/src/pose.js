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
    return horizontalDist(a, b, this.has3D) / base;
  }

  // Joint angles --------------------------------------------------------------------------
  angle(a, b, c, side) {
    return angleAt(this.pt(a, side), this.pt(b, side), this.pt(c, side));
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
