import { OneEuroFilter, RollingMedian } from './filters.js';
import { clamp } from './geometry.js';

const VIEW_LABEL = { side: 'Turn side-on to the camera.', front: 'Face the camera.' };

/**
 * Generic rep counter. Every exercise is described by one scalar signal (usually a joint angle)
 * and two thresholds: `rest`, where a rep starts and ends, and `peak`, the depth a rep must reach.
 * The signal is normalized to progress u (0 at rest, 1 at peak) so the same state machine handles
 * movements whose angle shrinks (squat) and grows (shoulder press).
 *
 *   rest ──u>START──▶ moving ──u≥1──▶ peak ──u<PEAK_EXIT──▶ returning ──u≤0──▶ (count) rest
 *                       │                                       │
 *                       └──u≤0 without reaching peak──▶ partial  └──u≥1──▶ peak (bounce)
 */

const START = 0.2; // progress needed to leave rest
const PEAK_EXIT = 0.85; // hysteresis below the peak threshold
const PARTIAL_MIN = 0.45; // attempts shallower than this are treated as fidgeting, not partial reps
const FAULT_FRAMES = 3; // consecutive bad frames before a fault counts
const MIN_CYCLE_MS = 250;
const MAX_CYCLE_MS = 15000;
const CONFIRM_MS = 550; // extra time to satisfy requirements (e.g. a jump) after returning to rest
const CUE_THROTTLE_MS = 2500;
const POSITION_CUE_MS = 4000;
const POSITION_MEMORY_MS = 1500;
const TIMELINE_STEP_MS = 66;
const TIMELINE_MAX = 2400;
const TEMPO_TARGET_S = 0.45;
const SHAPE_POINTS = 20;
const TRACE_MAX = 600;
const VIEW_CUE_MS = 9000;
const VIEW_SETTLE = 20; // frames of view estimate before judging the camera angle

export class RepCounter {
  /**
   * @param {object} exercise  definition from exercises/
   * @param {{pairWindowMs?: number}} [opts]
   */
  constructor(exercise, opts = {}) {
    this.ex = exercise;
    this.sideKeys = exercise.sides === 'each' ? ['left', 'right'] : ['both'];
    this.pairWindowMs = opts.pairWindowMs ?? exercise.pairWindowMs ?? 0;
    this.reset();
  }

  reset() {
    this.trackers = Object.fromEntries(this.sideKeys.map((k) => [k, newTracker()]));
    this.reps = [];
    this.total = 0;
    this.partials = 0;
    this.faultCounts = {};
    this.cueTimes = {};
    this.timeline = [];
    this.startT = null;
    this.lastT = null;
    this.lastRepBySide = {};
    this.anklesRest = new RollingMedian(9);
    this.torsoRest = new RollingMedian(9);
    this.yawMed = new RollingMedian(31);
    this.shapes = [];
  }

  /** Feed one frame. Returns the live state for the UI plus the events this frame produced. */
  update(pose, tMs) {
    if (this.startT == null) this.startT = tMs;
    this.lastT = tMs;
    const events = [];
    const ex = this.ex;
    const lift = this.liftOf(pose);
    let primary = null;
    let visible = false;
    let inPosition = true;
    const activeFaults = new Set();

    for (const key of this.sideKeys) {
      const tr = this.trackers[key];
      const side = key === 'both' ? undefined : key;
      const ctx = { t: tMs, lift, side, phase: tr.phase };

      if (!this.jointsVisible(pose, side)) {
        tr.hidden += 1;
        if (tr.hidden > 45 && tr.phase !== 'rest') this.abandon(tr);
        continue;
      }
      tr.hidden = 0;
      visible = true;
      const conf = this.confidenceOf(pose, side);

      const raw = ex.signal(pose, side);
      if (raw == null || !Number.isFinite(raw)) continue;
      const s = tr.filter.filter(raw, tMs);
      const u = (s - ex.rest) / (ex.peak - ex.rest);
      tr.signal = s;
      tr.u = u;
      ctx.u = u;
      if (!primary || (tr.phase !== 'rest' && primary.phase === 'rest')) primary = tr;

      if (tr.phase === 'rest') {
        // The start position is judged only while truly at rest; a rep may begin if the body
        // was in position within the last POSITION_MEMORY_MS (the movement itself may break
        // the position test, e.g. a burpee leaving upright).
        if (u <= START) {
          const ok = ex.position ? ex.position.test(pose, side, ctx) !== false : true;
          if (ok) {
            tr.positionOkAt = tMs;
            if (key === this.sideKeys[0]) this.captureRestBaseline(pose);
          }
        }
        tr.inPosition = tMs - tr.positionOkAt <= POSITION_MEMORY_MS;
        if (!tr.inPosition) {
          inPosition = false;
          this.cue(events, `position:${ex.id}`, ex.position?.cue, tMs, POSITION_CUE_MS, 'position');
          continue;
        }
        if (u > START) this.beginCycle(tr, tMs);
        continue;
      }

      const cyc = tr.cycle;
      cyc.maxU = Math.max(cyc.maxU, u);
      if (cyc.trace.length < TRACE_MAX) cyc.trace.push(u);
      cyc.confSum += conf;
      cyc.confN += 1;
      if (pose.has3D) cyc.n3D += 1;
      const further = ex.peak < ex.rest ? s < cyc.extreme : s > cyc.extreme;
      if (further) {
        cyc.extreme = s;
        cyc.extremeT = tMs;
        cyc.extremeEnd = tMs;
      } else if (Math.abs(s - cyc.extreme) <= Math.abs(ex.peak - ex.rest) * 0.04) {
        cyc.extremeEnd = tMs;
      }
      if (tMs - cyc.start > MAX_CYCLE_MS) {
        this.abandon(tr);
        continue;
      }

      this.evaluate(pose, side, ctx, tr, events, activeFaults);

      switch (tr.phase) {
        case 'moving':
          if (u >= 1) {
            tr.phase = 'peak';
            cyc.peakT ??= tMs;
          } else if (u <= 0) {
            this.finishPartial(tr, events, tMs, cyc.maxU >= PARTIAL_MIN ? ex.partialCue : null);
          }
          break;
        case 'peak':
          if (u < PEAK_EXIT) {
            tr.phase = 'returning';
            cyc.peakEnd = tMs;
          }
          break;
        case 'returning':
          if (u >= 1) tr.phase = 'peak';
          else if (u <= 0) this.tryComplete(tr, key, events, tMs);
          break;
        case 'confirm':
          if (this.requirementsMet(tr)) this.complete(tr, key, events, tMs);
          else if (tMs > cyc.confirmUntil) this.finishPartial(tr, events, tMs, this.firstMissingCue(tr));
          break;
        default:
          break;
      }
    }

    if (visible) this.checkView(pose, primary, events, tMs);

    if (primary && tMs - (this.timeline.at(-1)?.t ?? -Infinity) >= TIMELINE_STEP_MS) {
      this.timeline.push({ t: tMs - this.startT, v: round1(primary.signal) });
      if (this.timeline.length > TIMELINE_MAX) this.timeline.splice(0, this.timeline.length - TIMELINE_MAX);
    }

    return {
      reps: this.total,
      sides: this.sideCounts(),
      partials: this.partials,
      phase: primary?.phase ?? 'rest',
      progress: primary ? clamp(primary.u ?? 0, 0, 1.2) : 0,
      signal: primary?.signal ?? null,
      visible,
      inPosition,
      faults: [...activeFaults],
      view: this.viewNow,
      events,
    };
  }

  /** 0..1: how clearly the joints this exercise needs are seen, from landmark visibility. */
  confidenceOf(pose, side) {
    const joints = this.ex.joints || [];
    if (!joints.length) return 1;
    const sideConf = (s) => Math.min(...joints.map((j) => pose.vis(j, s)));
    return side ? sideConf(side) : Math.max(sideConf('left'), sideConf('right'));
  }

  /** Learns the camera angle at rest and gives one setup tip when it does not suit the move. */
  checkView(pose, primary, events, tMs) {
    if (primary && primary.phase !== 'rest') return;
    const yaw = pose.yaw;
    if (yaw == null) return;
    this.yawMed.push(yaw);
    if (this.yawMed.values.length < VIEW_SETTLE) return;
    const y = this.yawMed.value();
    this.viewNow = y < 30 ? 'front' : y > 60 ? 'side' : 'diagonal';
    const want = this.ex.view;
    const wrong = (want === 'side' && y < 35) || (want === 'front' && y > 60);
    if (wrong) this.cue(events, `view:${this.ex.id}`, VIEW_LABEL[want], tMs, VIEW_CUE_MS, 'setup');
  }

  jointsVisible(pose, side) {
    const joints = this.ex.joints || [];
    if (side) return joints.every((j) => pose.visible(j, side));
    return ['left', 'right'].some((s) => joints.every((j) => pose.visible(j, s)));
  }

  liftOf(pose) {
    const ankleY = pose.midOf('ankle', 'img')?.y;
    const base = this.anklesRest.value();
    const torso = this.torsoRest.value();
    if (ankleY == null || base == null || !torso) return null;
    return (base - ankleY) / torso;
  }

  captureRestBaseline(pose) {
    const a = pose.midOf('ankle', 'img');
    const s = pose.midOf('shoulder', 'img');
    const h = pose.midOf('hip', 'img');
    if (a && s && h) {
      this.anklesRest.push(a.y);
      this.torsoRest.push(Math.hypot(s.x - h.x, s.y - h.y));
    }
  }

  beginCycle(tr, tMs) {
    tr.phase = 'moving';
    tr.cycle = {
      start: tMs,
      peakT: null,
      peakEnd: null,
      maxU: tr.u,
      extreme: tr.signal,
      extremeT: tMs,
      extremeEnd: tMs,
      faults: new Set(),
      bad: {},
      met: new Set(),
      confirmUntil: 0,
      trace: [tr.u],
      confSum: 0,
      confN: 0,
      n3D: 0,
    };
  }

  evaluate(pose, side, ctx, tr, events, activeFaults) {
    const cyc = tr.cycle;
    const nearPeak = ctx.u >= 0.9;
    for (const req of this.ex.require || []) {
      if (cyc.met.has(req.id)) continue;
      if (req.phase === 'peak' && !nearPeak) continue;
      if (req.test(pose, side, ctx) === true) cyc.met.add(req.id);
    }
    for (const check of this.ex.checks || []) {
      if (check.phase === 'peak' && !nearPeak) continue;
      if (check.phase === 'top' && ctx.u > 0.3) continue;
      if (check.needs3D && !pose.has3D) continue;
      const ok = check.test(pose, side, ctx);
      if (ok == null) continue;
      if (ok) {
        cyc.bad[check.id] = 0;
        continue;
      }
      cyc.bad[check.id] = (cyc.bad[check.id] || 0) + 1;
      if (cyc.bad[check.id] >= FAULT_FRAMES) {
        activeFaults.add(check.region || check.id);
        if (!cyc.faults.has(check.id)) {
          cyc.faults.add(check.id);
          this.cue(events, check.id, check.cue, ctx.t, CUE_THROTTLE_MS, 'form', check.severity || 1);
        }
      }
    }
  }

  requirementsMet(tr) {
    return (this.ex.require || []).every((r) => tr.cycle.met.has(r.id));
  }

  firstMissingCue(tr) {
    return (this.ex.require || []).find((r) => !tr.cycle.met.has(r.id))?.cue ?? this.ex.partialCue;
  }

  tryComplete(tr, key, events, tMs) {
    const cyc = tr.cycle;
    if (tMs - cyc.start < MIN_CYCLE_MS) {
      this.abandon(tr);
      return;
    }
    if (this.requirementsMet(tr)) {
      this.complete(tr, key, events, tMs);
    } else {
      tr.phase = 'confirm';
      cyc.confirmUntil = tMs + (this.ex.confirmMs ?? CONFIRM_MS);
      cyc.returnT = tMs;
    }
  }

  complete(tr, key, events, tMs) {
    const cyc = tr.cycle;
    const ex = this.ex;
    const end = cyc.returnT ?? tMs;
    // Tempo is timed to the true bottom of the rep (the signal's extreme), not the threshold.
    const peakT = cyc.extremeT ?? cyc.peakT ?? end;
    const peakEnd = Math.max(cyc.extremeEnd ?? peakT, peakT);
    const down = (peakT - cyc.start) / 1000;
    const up = (end - peakEnd) / 1000;
    const uIdeal = ex.ideal != null ? (ex.ideal - ex.rest) / (ex.peak - ex.rest) : 1;
    const depth = clamp(cyc.maxU / Math.max(uIdeal, 1), 0, 1);
    const form = clamp(
      1 - [...cyc.faults].reduce((sum, id) => sum + 0.25 * (ex.checks.find((c) => c.id === id)?.severity || 1), 0),
      0,
      1,
    );
    const tempo = (clamp(down / TEMPO_TARGET_S, 0, 1) + clamp(up / TEMPO_TARGET_S, 0, 1)) / 2;
    const score = Math.round(100 * (0.45 * depth + 0.4 * form + 0.15 * tempo));
    const side = key === 'both' ? null : key;
    // Rep speed: range travelled in the lifting half, per second (degrees or units per second).
    const travel = Math.abs(cyc.extreme - ex.rest);
    const liftS = ex.concentric === 'out' ? down : ex.concentric === 'cycle' ? (end - cyc.start) / 2000 : up;
    const speed = liftS > 0.05 ? travel / liftS : null;
    const confidence = cyc.confN ? (cyc.confSum / cyc.confN) * (cyc.n3D / cyc.confN >= 0.5 ? 1 : 0.9) : null;
    this.shapes.push(resample(cyc.trace, SHAPE_POINTS));

    let paired = false;
    if (side && this.pairWindowMs > 0) {
      const other = this.lastRepBySide[side === 'left' ? 'right' : 'left'];
      if (other && !other.paired && end - other.t <= this.pairWindowMs) {
        other.paired = true;
        paired = true;
      }
    }
    if (!paired) this.total += 1;

    const rep = {
      n: this.total,
      side,
      paired,
      t: end - this.startT,
      duration: round2((end - cyc.start) / 1000),
      down: round2(down),
      hold: round2((peakEnd - peakT) / 1000),
      up: round2(up),
      extreme: round1(cyc.extreme),
      depth: round2(depth),
      form: round2(form),
      tempo: round2(tempo),
      score,
      speed: round1(speed),
      confidence: round2(confidence),
      faults: [...cyc.faults],
    };
    for (const id of cyc.faults) this.faultCounts[id] = (this.faultCounts[id] || 0) + 1;
    this.reps.push(rep);
    if (side) this.lastRepBySide[side] = { t: end, paired };
    events.push({ type: 'rep', rep, total: this.total });
    tr.phase = 'rest';
    tr.cycle = null;
  }

  finishPartial(tr, events, tMs, cue) {
    if (cue) {
      this.partials += 1;
      events.push({ type: 'partial', cue });
    }
    tr.phase = 'rest';
    tr.cycle = null;
  }

  abandon(tr) {
    tr.phase = 'rest';
    tr.cycle = null;
  }

  cue(events, id, text, tMs, throttle, kind, severity = 1) {
    if (!text) return;
    if (tMs - (this.cueTimes[id] ?? -Infinity) < throttle) return;
    this.cueTimes[id] = tMs;
    events.push({ type: 'cue', id, text, kind, severity });
  }

  sideCounts() {
    if (this.ex.sides !== 'each') return null;
    const c = { left: 0, right: 0 };
    for (const r of this.reps) if (r.side) c[r.side] += 1;
    return c;
  }

  /** Aggregate statistics for the set, used by Form Replay and saved to the workout log. */
  summary() {
    const reps = this.reps;
    const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);
    const sd = (arr) => {
      const m = avg(arr);
      return arr.length > 1 ? Math.sqrt(avg(arr.map((v) => (v - m) ** 2))) : 0;
    };
    const scores = reps.map((r) => r.score);
    const extremes = reps.map((r) => r.extreme);
    const bySide = {};
    if (this.ex.sides === 'each') {
      for (const s of ['left', 'right']) {
        const rs = reps.filter((r) => r.side === s);
        bySide[s] = { reps: rs.length, score: round1(avg(rs.map((r) => r.score))), rom: round1(avg(rs.map((r) => r.extreme))) };
      }
    }
    const symmetry =
      bySide.left?.reps && bySide.right?.reps
        ? round2(Math.min(bySide.left.reps, bySide.right.reps) / Math.max(bySide.left.reps, bySide.right.reps))
        : null;
    // Fatigue: compare the average score of the last third of reps with the first third.
    const third = Math.max(1, Math.floor(reps.length / 3));
    const fatigue = reps.length >= 6 ? round1(avg(scores.slice(0, third)) - avg(scores.slice(-third))) : null;

    const speeds = reps.map((r) => r.speed).filter((v) => v != null);
    let speedLoss = null;
    if (speeds.length >= 4) {
      const best = Math.max(...speeds.slice(0, 3));
      const last = avg(speeds.slice(-2));
      speedLoss = best > 0 ? round2(Math.max(0, (best - last) / best)) : null;
    }
    const shape = this.consistency();

    return {
      exerciseType: this.ex.id,
      name: this.ex.name,
      reps: this.total,
      sides: this.sideCounts(),
      partials: this.partials,
      durationSec: this.startT != null ? round1((this.lastT - this.startT) / 1000) : 0,
      score: scores.length ? Math.round(avg(scores)) : null,
      bestScore: scores.length ? Math.max(...scores) : null,
      tempo: { down: round2(avg(reps.map((r) => r.down))), up: round2(avg(reps.map((r) => r.up))) },
      rom: { avg: round1(avg(extremes)), consistency: round1(sd(extremes)) },
      bySide,
      symmetry,
      fatigue,
      speed: { first: round1(speeds[0] ?? null), best: round1(speeds.length ? Math.max(...speeds) : null), last: round1(speeds.at(-1) ?? null), loss: speedLoss },
      consistency: shape.score,
      outliers: shape.outliers,
      confidence: round2(avg(reps.map((r) => r.confidence).filter((v) => v != null))),
      view: { expected: this.ex.view ?? null, seen: this.viewNow ?? null },
      faults: Object.entries(this.faultCounts)
        .map(([id, count]) => ({ id, count, cue: this.ex.checks.find((c) => c.id === id)?.cue }))
        .sort((a, b) => b.count - a.count),
      repDetails: reps,
      timeline: this.timeline,
      signal: { label: this.ex.signalLabel, rest: this.ex.rest, peak: this.ex.peak, ideal: this.ex.ideal ?? null },
    };
  }

  /**
   * How alike the reps are. Each rep's progress curve is resampled to a fixed length and compared
   * with the pointwise median of all reps; 1 means identical shapes. Reps far from the median
   * shape (a bounce, a pause, a cut-short lift) are listed as outliers.
   */
  consistency() {
    const shapes = this.shapes;
    if (shapes.length < 3) return { score: null, outliers: [] };
    const median = Array.from({ length: SHAPE_POINTS }, (_, i) => {
      const col = shapes.map((sh) => sh[i]).sort((a, b) => a - b);
      return col[Math.floor(col.length / 2)];
    });
    const devs = shapes.map((sh) => Math.sqrt(sh.reduce((s, v, i) => s + (v - median[i]) ** 2, 0) / SHAPE_POINTS));
    const sorted = [...devs].sort((a, b) => a - b);
    const typical = sorted[Math.floor(sorted.length / 2)];
    const outliers = devs
      .map((d, i) => ({ d, n: i + 1 }))
      .filter((x) => x.d > Math.max(0.12, typical * 2.5))
      .map((x) => x.n);
    const mean = devs.reduce((a, b) => a + b, 0) / devs.length;
    return { score: round2(clamp(1 - mean / 0.3, 0, 1)), outliers };
  }
}

/** Linear resample of a sequence to n points. */
function resample(arr, n) {
  if (!arr.length) return new Array(n).fill(0);
  if (arr.length === 1) return new Array(n).fill(arr[0]);
  const out = new Array(n);
  for (let i = 0; i < n; i += 1) {
    const x = (i / (n - 1)) * (arr.length - 1);
    const lo = Math.floor(x);
    const hi = Math.min(arr.length - 1, lo + 1);
    out[i] = arr[lo] + (arr[hi] - arr[lo]) * (x - lo);
  }
  return out;
}

function newTracker() {
  return {
    phase: 'rest',
    filter: new OneEuroFilter({ minCutoff: 1.4, beta: 0.02 }),
    signal: null,
    u: 0,
    cycle: null,
    hidden: 0,
    inPosition: true,
    positionOkAt: -Infinity,
  };
}

const round1 = (v) => (v == null || !Number.isFinite(v) ? null : Math.round(v * 10) / 10);
const round2 = (v) => (v == null || !Number.isFinite(v) ? null : Math.round(v * 100) / 100);
