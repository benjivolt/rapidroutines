import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES, HOLDS, HoldJudge, MOBILITY_TESTS, MobilityTracker, OneEuroFilter, Pose, RepCounter, geometry } from '../src/index.js';
import { skeleton, params } from '../src/synthetic.js';

describe('geometry', () => {
  const P = (x, y, z = 0) => ({ x, y, z });
  it('measures joint angles', () => {
    assert.equal(Math.round(geometry.angleAt(P(0, 0), P(0, 1), P(1, 1))), 90);
    assert.equal(Math.round(geometry.angleAt(P(0, 0), P(0, 1), P(0, 2))), 180);
    assert.equal(Math.round(geometry.angleAt(P(0, 0, 1), P(0, 0, 0), P(1, 0, 0))), 90);
    assert.equal(geometry.angleAt(P(0, 0), P(0, 0), P(1, 1)), null);
    assert.equal(geometry.angleAt(null, P(0, 0), P(1, 1)), null);
  });

  it('measures inclination from vertical in either direction', () => {
    assert.equal(Math.round(geometry.inclination(P(0, 1), P(0, 0))), 0);
    assert.equal(Math.round(geometry.inclination(P(0, 0), P(0, 1))), 0);
    assert.equal(Math.round(geometry.inclination(P(0, 0), P(1, 0))), 90);
    assert.equal(Math.round(geometry.inclination(P(0, 0), P(1, -1))), 45);
  });

  it('measures sag below a line', () => {
    assert.ok(geometry.belowLine(P(0, 0), P(2, 0), P(1, 0.2)) > 0);
    assert.ok(geometry.belowLine(P(0, 0), P(2, 0), P(1, -0.2)) < 0);
  });
});

describe('OneEuroFilter', () => {
  it('smooths jitter on a still signal and follows a step', () => {
    const f = new OneEuroFilter();
    let out;
    for (let i = 0; i < 60; i += 1) out = f.filter(100 + (i % 2 ? 3 : -3), i * 33);
    assert.ok(Math.abs(out - 100) < 1.5, `still: ${out}`);
    for (let i = 60; i < 90; i += 1) out = f.filter(150, i * 33);
    assert.ok(Math.abs(out - 150) < 2, `step: ${out}`);
  });

  it('ignores invalid samples', () => {
    const f = new OneEuroFilter();
    f.filter(10, 0);
    assert.equal(f.filter(NaN, 33), 10);
    assert.equal(f.filter(null, 66), 10);
  });
});

describe('Pose', () => {
  it('reads joint angles from the synthetic skeleton', () => {
    const s = skeleton(params({ view: 'side', both: { elbow: 90, knee: 60 } }));
    const p = new Pose(s.image, s.world);
    assert.equal(Math.round(p.elbow('left')), 90);
    assert.equal(Math.round(p.knee('right')), 120);
    assert.equal(Math.round(p.trunkIncline), 0);
    const p2 = new Pose(s.image, null);
    assert.equal(Math.round(p2.elbow('left')), 90);
  });

  it('corrects for the frame aspect ratio in 2D', () => {
    const s = skeleton(params({ view: 'side', both: { elbow: 90 } }));
    const squashed = s.image.map((q) => ({ ...q, x: 0.5 + (q.x - 0.5) / (16 / 9) }));
    assert.equal(Math.round(new Pose(squashed, null, { aspect: 16 / 9 }).elbow('left')), 90);
  });
});

describe('garbage input never throws', () => {
  const junk = [[], null, undefined, 'x', [null, 1, 'a'], Array.from({ length: 33 }, () => ({ x: NaN, y: NaN })), Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 1 }))];
  it('rep counters', () => {
    for (const ex of EXERCISES) {
      const c = new RepCounter(ex);
      junk.forEach((j, i) => {
        const r = c.update(new Pose(j, j), i * 33);
        assert.equal(r.reps, 0);
      });
      assert.ok(c.summary());
    }
  });
  it('hold judges and mobility trackers', () => {
    for (const h of HOLDS) {
      const judge = new HoldJudge(h);
      junk.forEach((j, i) => judge.update(new Pose(j, j), i * 33));
      assert.equal(judge.summary().seconds, 0);
    }
    for (const t of MOBILITY_TESTS) {
      const tracker = new MobilityTracker(t);
      junk.forEach((j, i) => tracker.update(new Pose(j, j), i * 33));
      assert.ok(tracker.result());
    }
  });
});
