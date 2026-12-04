import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { HOLDS, MOBILITY_TESTS, MobilityTracker, Pose, mobilityScore, rate } from '../src/index.js';
import { animate, params } from '../src/synthetic.js';
import { HOLD_DEMOS, MOBILITY_DEMOS } from '../src/demos.js';
import { runHold } from './helpers.js';

describe('HoldBot', () => {
  for (const hold of HOLDS) {
    const demo = HOLD_DEMOS[hold.id];
    it(`${hold.id}: times a good hold`, () => {
      const { last, summary } = runHold(hold.id, demo.good, 4, { noise: 0.003 });
      assert.ok(last.inForm, JSON.stringify(last.criteria.filter((c) => !c.ok)));
      assert.ok(summary.seconds >= 3.7 && summary.seconds <= 4.05, `held ${summary.seconds}s`);
      assert.ok(summary.score >= 90, `score ${summary.score}`);
    });

    it(`${hold.id}: does not time a broken hold`, () => {
      const { summary, events } = runHold(hold.id, demo.bad, 3);
      assert.equal(summary.seconds, 0);
      assert.ok(events.some((e) => e.type === 'cue'));
    });
  }

  it('forgives a short wobble but stops on a real break', () => {
    const { judge } = runHold('plank', HOLD_DEMOS.plank.good, 0);
    const frames = animate([
      { pose: HOLD_DEMOS.plank.good, hold: 2 },
      { pose: HOLD_DEMOS.plank.bad, hold: 0.15 },
      { pose: HOLD_DEMOS.plank.good, hold: 2 },
      { pose: HOLD_DEMOS.plank.bad, hold: 3 },
    ]);
    const events = [];
    for (const f of frames) events.push(...judge.update(new Pose(f.image, f.world), f.t).events);
    const s = judge.summary();
    assert.ok(s.bestStreak >= 4, `best streak ${s.bestStreak}`);
    assert.ok(events.some((e) => e.type === 'complete'));
  });

  it('detects front lever progressions', () => {
    assert.equal(runHold('frontLever', HOLD_DEMOS.frontLever.good, 1).summary.level, 'full');
    assert.equal(runHold('frontLever', HOLD_DEMOS.frontLever.tuck, 1).summary.level, 'tuck');
  });

  it('detects planche lean vs planche', () => {
    assert.equal(runHold('planche', HOLD_DEMOS.planche.good, 1).summary.level, 'full');
    assert.equal(runHold('planche', HOLD_DEMOS.planche.lean, 1).summary.level, 'lean');
  });

  it('detects tuck L-sit', () => {
    assert.equal(runHold('lSit', HOLD_DEMOS.lSit.tuck, 1).summary.level, 'tuckLSit');
    assert.equal(runHold('lSit', HOLD_DEMOS.lSit.good, 1).summary.level, 'lSit');
  });

  it('fires a target event once', () => {
    const plank = HOLDS.find((h) => h.id === 'plank');
    const target = plank.target;
    plank.target = 2;
    try {
      const { events, summary } = runHold('plank', HOLD_DEMOS.plank.good, 3);
      assert.equal(events.filter((e) => e.type === 'target').length, 1);
      assert.equal(summary.reachedTarget, true);
    } finally {
      plank.target = target;
    }
  });
});

describe('Mobility Scan', () => {
  for (const test of MOBILITY_TESTS) {
    it(`${test.id}: measures the end range`, () => {
      const demo = MOBILITY_DEMOS[test.id];
      const start = params({ view: demo.pose.view, pitch: demo.pose.pitch });
      const frames = animate([{ pose: start, hold: 0.3 }, { pose: demo.pose, move: 1.2, hold: 1 }, { pose: start, move: 1 }], { noise: 0.002 });
      const tracker = new MobilityTracker(test);
      for (const f of frames) tracker.update(new Pose(f.image, f.world), f.t);
      const best = tracker.best();
      for (const [side, expected] of Object.entries(demo.expect)) {
        assert.ok(best[side] != null, `${side} not measured`);
        assert.ok(Math.abs(best[side] - expected) <= 5, `${side}: ${best[side]} vs ${expected}`);
      }
      const r = tracker.result();
      assert.ok(r.score >= 0 && r.score <= 100);
    });
  }

  it('rates and scores against the bands', () => {
    const t = MOBILITY_TESTS.find((x) => x.id === 'overheadReach');
    assert.equal(rate(t, 140), 'limited');
    assert.equal(rate(t, 160), 'average');
    assert.equal(rate(t, 170), 'good');
    assert.equal(rate(t, 180), 'excellent');
    assert.ok(mobilityScore(t, 140) < mobilityScore(t, 170));
    assert.equal(mobilityScore(t, 200), 100);
    assert.equal(mobilityScore(t, null), 0);
  });

  it('ignores single-frame spikes', () => {
    const t = MOBILITY_TESTS.find((x) => x.id === 'deepSquat');
    const tracker = new MobilityTracker(t);
    const frames = animate([{ pose: params({ view: 'side', both: { hipFlex: 60, knee: 60 } }), hold: 1 }]);
    frames[10] = animate([{ pose: params({ view: 'side', both: { hipFlex: 130, knee: 150 } }), hold: 0.04 }])[0];
    frames[10].t = frames[9].t + 33;
    for (const f of frames) tracker.update(new Pose(f.image, f.world), f.t);
    assert.ok(tracker.best().both < 70, `best ${tracker.best().both}`);
  });
});

describe('Mobility Scan: two-sided tests', () => {
  for (const test of MOBILITY_TESTS.filter((t) => t.sides === 'each')) {
    it(`${test.id}: measures each side without leaking the other leg or arm`, () => {
      const demo = MOBILITY_DEMOS[test.id];
      const start = params({ view: demo.pose.view, pitch: demo.pose.pitch });
      const mirrored = { ...demo.pose, left: demo.pose.right, right: demo.pose.left, trunkSide: -(demo.pose.trunkSide || 0) };
      const frames = animate(
        [{ pose: start, hold: 0.3 }, { pose: demo.pose, move: 1.2, hold: 1 }, { pose: start, move: 1 }, { pose: mirrored, move: 1.2, hold: 1 }, { pose: start, move: 1 }],
        { noise: 0.002 },
      );
      const tracker = new MobilityTracker(test);
      for (const f of frames) tracker.update(new Pose(f.image, f.world), f.t);
      const expected = demo.expect.left;
      const best = tracker.best();
      assert.ok(Math.abs(best.left - expected) <= 5, `left ${best.left} vs ${expected}`);
      assert.ok(Math.abs(best.right - expected) <= 5, `right ${best.right} vs ${expected}`);
      assert.ok(tracker.result().asymmetry <= 5);
    });
  }
});
