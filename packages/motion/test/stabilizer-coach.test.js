import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISE_BY_ID, HOLD_BY_ID, HoldJudge, Pose, PoseStabilizer, RepCounter } from '../src/index.js';
import { animate, params } from '../src/synthetic.js';
import { HOLD_DEMOS, REP_DEMOS, repKeyframes } from '../src/demos.js';
import { trial } from '../bench/stress-lib.js';
import {
  LiveCoach,
  coachNotes,
  formHeldTo,
  holdDebrief,
  repContext,
  repDebrief,
  scanDebrief,
  setRecord,
  suggestedQuestions,
  variations,
} from '../src/coach/index.js';

const count = (id, frames, { stabilize = true, aspect = 1 } = {}) => {
  const c = new RepCounter(EXERCISE_BY_ID[id]);
  const st = stabilize ? new PoseStabilizer() : null;
  for (const f of frames) {
    const x = st ? st.process(f.image, f.world, f.t, aspect) : f;
    c.update(new Pose(x.image, x.world, { aspect }), f.t);
  }
  return c;
};

/** Clean reps followed by reps with a fault, as one continuous set. */
function fatigueSet(id, fault, clean = 5, bad = 3) {
  const demo = REP_DEMOS[id];
  const badPeak = params(demo.peak, demo.faults[fault]);
  return animate([
    ...repKeyframes(id, { reps: clean }),
    ...repKeyframes(id, { reps: bad, peakOverride: badPeak }).slice(1),
  ]);
}

describe('PoseStabilizer', () => {
  it('passes clean landmarks through almost unchanged', () => {
    const frames = animate(repKeyframes('squat', { reps: 2 }));
    const st = new PoseStabilizer();
    let maxErr = 0;
    for (const f of frames) {
      const out = st.process(f.image, f.world, f.t);
      for (let i = 11; i < 33; i += 1) maxErr = Math.max(maxErr, Math.abs(out.image[i].x - f.image[i].x), Math.abs(out.image[i].y - f.image[i].y));
    }
    assert.ok(maxErr < 0.03, `max deviation ${maxErr}`);
  });

  it('rejects a one-frame spike and holds the joint', () => {
    const frames = animate([{ pose: REP_DEMOS.squat.rest, hold: 1 }]);
    const st = new PoseStabilizer();
    let spiked;
    frames.forEach((f, i) => {
      const image = f.image.map((p) => ({ ...p }));
      if (i === 20) image[25].x += 0.2;
      const out = st.process(image, f.world, f.t);
      if (i === 20) spiked = out.image[25].x;
    });
    assert.ok(Math.abs(spiked - frames[20].image[25].x) < 0.02, `spike leaked: ${spiked} vs ${frames[20].image[25].x}`);
    assert.ok(st.stats.spikes >= 1);
  });

  it('holds a steadily tracked joint through a short dropout', () => {
    const frames = animate([{ pose: REP_DEMOS.squat.rest, hold: 1.5 }]);
    const st = new PoseStabilizer();
    let vis;
    frames.forEach((f, i) => {
      const image = f.image.map((p) => ({ ...p }));
      if (i >= 30 && i < 34) image[27].visibility = 0.1;
      const out = st.process(image, f.world, f.t);
      if (i === 33) vis = out.image[27].visibility;
    });
    assert.ok(vis >= 0.5);
  });

  it('does not hold a joint that was never steadily visible', () => {
    const frames = animate([{ pose: REP_DEMOS.squat.rest, hold: 1 }]);
    const st = new PoseStabilizer();
    let vis;
    frames.forEach((f, i) => {
      const image = f.image.map((p) => ({ ...p, visibility: p.visibility }));
      image[28].visibility = i % 3 === 0 ? 0.6 : 0.1; // flickering far side
      const out = st.process(image, f.world, f.t).image[28].visibility;
      if (i % 3 !== 0) vis = out;
    });
    assert.ok(vis < 0.5);
  });

  it('beats the raw engine under heavy corruption', () => {
    let raw = 0;
    let stab = 0;
    let n = 0;
    for (const id of ['pushup', 'squat', 'pullUp', 'gluteBridge', 'lunge']) {
      for (let i = 0; i < 6; i += 1) {
        const { reps, noisy, aspect } = trial(EXERCISE_BY_ID[id], 500 + i * 31 + id.length);
        if (count(id, noisy, { stabilize: false, aspect }).total === reps) raw += 1;
        if (count(id, noisy, { aspect }).total === reps) stab += 1;
        n += 1;
      }
    }
    assert.ok(stab >= raw, `stabilized ${stab}/${n} vs raw ${raw}/${n}`);
    assert.ok(stab / n >= 0.9, `stabilized ${stab}/${n}`);
  });
});

describe('camera view', () => {
  it('reads side-on and facing poses', () => {
    const side = animate([{ pose: REP_DEMOS.squat.rest, hold: 0.1 }])[0];
    const front = animate([{ pose: REP_DEMOS.shoulderPress.rest, hold: 0.1 }])[0];
    assert.equal(new Pose(side.image, side.world).view, 'side');
    assert.equal(new Pose(front.image, front.world).view, 'front');
    assert.equal(new Pose(front.image, null).view, 'front');
  });

  it('tells you to turn when filmed from the wrong angle', () => {
    const facing = params(REP_DEMOS.squat.rest, { view: 'front' });
    const frames = animate([{ pose: facing, hold: 2 }]);
    const c = new RepCounter(EXERCISE_BY_ID.squat);
    const events = [];
    for (const f of frames) events.push(...c.update(new Pose(f.image, f.world), f.t).events);
    assert.ok(events.some((e) => e.type === 'cue' && e.kind === 'setup' && /side-on/.test(e.text)));
  });
});

describe('rep metrics', () => {
  it('measures speed loss when reps slow down', () => {
    const frames = animate([...repKeyframes('squat', { reps: 3, up: 0.5 }), ...repKeyframes('squat', { reps: 3, up: 1.2 }).slice(1)]);
    const s = count('squat', frames, { stabilize: false }).summary();
    assert.equal(s.reps, 6);
    assert.ok(s.speed.loss > 0.4 && s.speed.loss < 0.7, `loss ${s.speed.loss}`);
  });

  it('reports no real speed loss at a steady pace', () => {
    const s = count('pushup', animate(repKeyframes('pushup', { reps: 6 })), { stabilize: false }).summary();
    assert.ok(s.speed.loss < 0.1, `loss ${s.speed.loss}`);
    assert.ok(s.consistency > 0.9, `consistency ${s.consistency}`);
    assert.ok(s.confidence > 0.9);
  });

  it('times the lifting half for pull-ups', () => {
    const frames = animate([...repKeyframes('pullUp', { reps: 3, down: 0.6 }), ...repKeyframes('pullUp', { reps: 3, down: 1.2 }).slice(1)]);
    const s = count('pullUp', frames, { stabilize: false }).summary();
    assert.ok(s.speed.loss > 0.35, `loss ${s.speed.loss}`);
  });
});

describe('hold breaks', () => {
  it('records when and why a hold broke', () => {
    const j = new HoldJudge(HOLD_BY_ID.plank);
    const frames = animate([
      { pose: HOLD_DEMOS.plank.good, hold: 4 },
      { pose: HOLD_DEMOS.plank.bad, move: 0.3, hold: 1.5 },
      { pose: HOLD_DEMOS.plank.good, move: 0.3, hold: 2 },
    ]);
    for (const f of frames) j.update(new Pose(f.image, f.world), f.t);
    const s = j.summary();
    assert.ok(s.breaks.length >= 1);
    assert.ok(s.firstBreak.at > 3 && s.firstBreak.at < 5.5, `first break ${s.firstBreak.at}`);
    assert.ok(s.faults.length >= 1 && s.faults[0].seconds > 0.5);
    assert.ok(s.steadiness > 0.5);
  });
});

describe('LiveCoach', () => {
  const formCue = (id) => ({ type: 'cue', kind: 'form', id, text: `fix ${id}`, severity: 1 });
  const rep = (faults) => ({ type: 'rep', rep: { faults } });

  it('waits for a fault to show up twice before cueing it', () => {
    const lc = new LiveCoach();
    assert.equal(lc.update([formCue('hipsSag')], 0), null);
    lc.update([rep(['hipsSag'])], 500);
    const out = lc.update([formCue('hipsSag')], 6000);
    assert.equal(out.kind, 'form');
    assert.match(out.text, /straight line/);
  });

  it('coaches one fault at a time and fades after three cues', () => {
    const lc = new LiveCoach({ minGapMs: 0 });
    lc.update([rep(['hipsSag', 'hipsPike'])], 0);
    assert.equal(lc.update([formCue('hipsSag')], 10).id, 'hipsSag');
    assert.equal(lc.update([formCue('hipsPike')], 20), null);
    lc.update([formCue('hipsSag')], 30);
    lc.update([formCue('hipsSag')], 40);
    assert.equal(lc.update([formCue('hipsSag')], 50), null);
  });

  it('praises a fixed fault once, then frees the focus', () => {
    const lc = new LiveCoach({ minGapMs: 0 });
    lc.update([rep(['hipsSag'])], 0);
    lc.update([formCue('hipsSag')], 10);
    lc.update([rep([])], 20);
    const out = lc.update([rep([])], 30);
    assert.equal(out.kind, 'praise');
    assert.equal(lc.update([rep([])], 40), null);
    lc.update([rep(['hipsPike'])], 50);
    assert.equal(lc.update([formCue('hipsPike')], 60).id, 'hipsPike');
  });

  it('cues a primed focus on its first appearance and holds other faults back', () => {
    const lc = new LiveCoach({ minGapMs: 0 }).prime('hipsSag');
    assert.equal(lc.update([formCue('hipsPike')], 0), null);
    assert.equal(lc.update([formCue('hipsSag')], 10).id, 'hipsSag');
    lc.update([rep([])], 20);
    assert.equal(lc.update([rep([])], 30).kind, 'praise');
    assert.equal(lc.primed, null);
  });

  it('always passes setup and depth cues', () => {
    const lc = new LiveCoach();
    assert.equal(lc.update([{ type: 'cue', kind: 'setup', id: 'view', text: 'Turn side-on.' }], 0).kind, 'setup');
    assert.equal(lc.update([{ type: 'partial', cue: 'Go lower.' }], 10).kind, 'partial');
  });
});

describe('repDebrief', () => {
  it('finds where form broke from fatigue and trims the next set', () => {
    const s = count('pushup', fatigueSet('pushup', 'hipsSag', 5, 3), { stabilize: false }).summary();
    assert.equal(s.reps, 8);
    const broke = formHeldTo(s);
    assert.equal(broke.held, 5);
    const d = repDebrief(s);
    assert.match(d.headline, /form held to rep 5/);
    assert.equal(d.findings[0].id, 'formBreak');
    assert.deepEqual(d.findings[0].reps, [6, 7, 8]);
    assert.equal(d.next.kind, 'trim');
    assert.equal(d.next.reps, 5);
    assert.match(d.focus.text, /straight line/);
  });

  it('calls a fault on every rep a habit and suggests an easier variation', () => {
    const demo = REP_DEMOS.pushup;
    const s = count('pushup', animate(repKeyframes('pushup', { reps: 4, peakOverride: params(demo.peak, demo.faults.hipsSag) })), { stabilize: false }).summary();
    const d = repDebrief(s);
    assert.equal(d.findings[0].id, 'habit');
    assert.equal(d.next.kind, 'easier');
  });

  it('rewards a clean steady set with more reps', () => {
    const s = count('squat', animate(repKeyframes('squat', { reps: 8 })), { stabilize: false }).summary();
    const d = repDebrief(s);
    assert.match(d.headline, /all clean/);
    assert.equal(d.next.kind, 'more');
    assert.equal(d.next.reps, 10);
  });

  it('compares with the last session', () => {
    const s = count('squat', animate(repKeyframes('squat', { reps: 6 })), { stabilize: false }).summary();
    const prev = { ...setRecord(s, Date.now() - 864e5), reps: 4, score: 70 };
    const d = repDebrief(s, [prev]);
    assert.deepEqual(d.compare.parts[0], { label: 'Reps', now: 6, before: 4 });
  });

  it('builds a short grounded context and questions from findings', () => {
    const s = count('pushup', fatigueSet('pushup', 'hipsSag', 5, 3), { stabilize: false }).summary();
    const d = repDebrief(s);
    const ctx = repContext(s, d, []);
    assert.ok(ctx.length < 2400);
    assert.match(ctx, /Reps counted: 8/);
    assert.match(ctx, /6: \d+/);
    const qs = suggestedQuestions(d, 'rep');
    assert.ok(qs[0].includes('rep 6'));
  });
});

describe('holdDebrief and scanDebrief', () => {
  it('prescribes practice holds below the first break', () => {
    const d = holdDebrief({
      exerciseType: 'plank',
      name: 'Plank',
      seconds: 25,
      bestStreak: 15,
      score: 80,
      target: 60,
      reachedTarget: false,
      breaks: [{ at: 15, streak: 15, id: 'line', label: 'Body in a straight line' }],
      firstBreak: { at: 15, streak: 15, id: 'line', label: 'Body in a straight line' },
      faults: [{ id: 'line', seconds: 3, label: 'Body in a straight line', cue: 'Lift your hips.' }],
      steadiness: 0.8,
    });
    assert.match(d.headline, /first break at 15 s/);
    assert.equal(d.next.kind, 'practice');
    assert.equal(d.next.seconds, 10);
  });

  it('names the limiting area and the tighter side', () => {
    const d = scanDebrief({
      overall: 55,
      tests: {
        overheadReach: { value: 140, best: { left: 140, right: 160 }, score: 30, rating: 'limited' },
        deepSquat: { value: 100, best: { both: 100 }, score: 80, rating: 'good' },
      },
    });
    assert.match(d.headline, /Shoulders/);
    assert.ok(d.findings.some((f) => /left side 20° tighter/.test(f.title)));
    assert.ok(d.next.drills.length >= 1);
  });
});

describe('coachNotes', () => {
  it('reports rep and depth progress across sessions', () => {
    const day = 864e5;
    const now = Date.parse('2026-12-01T12:00:00Z');
    const entries = [8, 9, 11, 12].map((reps, i) => ({
      exerciseType: 'pushup',
      source: 'repbot',
      count: reps,
      score: 70 + i * 4,
      depth: 0.8 + i * 0.04,
      faults: i < 3 ? ['hipsSag'] : [],
      timestamp: new Date(now - (4 - i) * 3 * day).toISOString(),
    }));
    const notes = coachNotes(entries, { now });
    assert.ok(notes.some((n) => n.id === 'reps:pushup' && /8 to 12/.test(n.title)));
    assert.ok(notes.some((n) => n.id === 'depth:pushup'));
    const fault = notes.find((n) => n.id === 'fault:pushup');
    assert.equal(fault.fault, 'hipsSag', 'the note carries the fault so the tool can watch for it');
    assert.doesNotMatch(fault.title, /\bin in\b/);
  });

  it('reports where form now holds to, with the direction', () => {
    const now = Date.parse('2026-12-01T12:00:00Z');
    const entries = [5, 7, 10].map((heldTo, i) => ({
      exerciseType: 'pushup',
      source: 'repbot',
      count: 12,
      heldTo,
      timestamp: new Date(now - (3 - i) * 2 * 864e5).toISOString(),
    }));
    const note = coachNotes(entries, { now }).find((n) => n.id === 'held:pushup');
    assert.match(note.title, /rep 10/);
    assert.equal(note.detail, 'Up from rep 5 over 3 sessions.');
  });

  it('needs at least two sessions', () => {
    assert.deepEqual(coachNotes([{ exerciseType: 'squat', count: 5, timestamp: new Date().toISOString() }]), []);
  });
});

describe('variations', () => {
  it('walks the push-up family', () => {
    assert.equal(variations('widePushup').easier.id, 'pushup');
    assert.equal(variations('widePushup').harder.id, 'diamondPushup');
    assert.equal(variations('pushup').easier, null);
    assert.match(variations('pushup').offCamera, /incline/);
  });
});
