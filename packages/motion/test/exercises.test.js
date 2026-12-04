import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES, getExercise } from '../src/index.js';
import { animate, params } from '../src/synthetic.js';
import { REP_DEMOS, repKeyframes } from '../src/demos.js';
import { runCounter, simulate, cues } from './helpers.js';

const unilateralAlternating = (ex) => ex.sides === 'each' && !ex.pairWindowMs;

describe('exercise library', () => {
  it('has 30 exercises with unique ids and complete definitions', () => {
    assert.equal(EXERCISES.length, 30);
    assert.equal(new Set(EXERCISES.map((e) => e.id)).size, 30);
    for (const ex of EXERCISES) {
      for (const key of ['id', 'name', 'category', 'signal', 'rest', 'peak', 'joints', 'setup', 'cues', 'muscles']) {
        assert.ok(ex[key] != null, `${ex.id} is missing ${key}`);
      }
      assert.notEqual(ex.rest, ex.peak, ex.id);
      if (ex.ideal != null) {
        const dir = Math.sign(ex.peak - ex.rest);
        assert.equal(Math.sign(ex.ideal - ex.peak) || dir, dir, `${ex.id}: ideal must lie beyond peak`);
      }
      assert.ok(REP_DEMOS[ex.id], `${ex.id} has no synthetic demo`);
    }
  });

  it('keeps the ids used by existing workout logs', () => {
    for (const id of ['bicepCurl', 'squat', 'pushup', 'shoulderPress', 'tricepExtension', 'lunge', 'russianTwist']) {
      assert.ok(getExercise(id), id);
    }
  });
});

for (const ex of EXERCISES) {
  describe(`${ex.name} (${ex.id})`, () => {
    it('counts every rep from 3D world landmarks', () => {
      const { counter } = runCounter(ex.id, simulate(ex.id, { reps: 6 }));
      assert.equal(counter.total, 6);
    });

    it('counts every rep from 2D image landmarks on a 16:9 frame', () => {
      const aspect = 16 / 9;
      const { counter } = runCounter(ex.id, simulate(ex.id, { reps: 6 }, { world: false, aspect }), { aspect });
      assert.equal(counter.total, 6);
    });

    it('is robust to landmark jitter', () => {
      for (const seed of [3, 11, 29]) {
        const { counter } = runCounter(ex.id, simulate(ex.id, { reps: 6 }, { noise: 0.005, seed }));
        assert.equal(counter.total, 6, `seed ${seed}`);
      }
    });

    it('counts fast and slow tempos', () => {
      const fast = runCounter(ex.id, simulate(ex.id, { reps: 5, down: 0.35, up: 0.3, hold: 0.05, rest: 0.2 }));
      const slow = runCounter(ex.id, simulate(ex.id, { reps: 3, down: 2.2, up: 1.8, hold: 0.6, rest: 0.8 }));
      assert.equal(fast.counter.total, 5, 'fast');
      assert.equal(slow.counter.total, 3, 'slow');
      // The burpee demo is a fixed multi-stage sequence, so tempo options do not apply to it.
      if (!REP_DEMOS[ex.id].sequence) {
        const tempo = slow.summary.tempo;
        assert.ok(tempo.down > 0.8 && tempo.up > 0.6, `slow tempo measured as ${JSON.stringify(tempo)}`);
        assert.ok(fast.summary.tempo.down < tempo.down, 'fast reps measure faster than slow reps');
      }
    });

    it('does not count half reps', () => {
      const { counter, events } = runCounter(ex.id, simulate(ex.id, { reps: 4, depth: 0.5 }));
      assert.equal(counter.total, 0);
      assert.ok(events.every((e) => e.type !== 'rep'));
    });

    it('does not count while standing still', () => {
      const frames = animate([{ pose: REP_DEMOS[ex.id].rest, hold: 6 }], { noise: 0.004 });
      assert.equal(runCounter(ex.id, frames).counter.total, 0);
    });

    it('produces a scored summary', () => {
      const { summary } = runCounter(ex.id, simulate(ex.id, { reps: 6 }));
      assert.equal(summary.reps, 6);
      assert.equal(summary.repDetails.length, ex.pairWindowMs ? 6 : 6);
      assert.ok(summary.score >= 60 && summary.score <= 100, `score ${summary.score}`);
      for (const r of summary.repDetails) {
        assert.ok(r.depth > 0 && r.depth <= 1);
        assert.ok(r.duration > 0);
      }
      assert.ok(summary.timeline.length > 10);
      if (unilateralAlternating(ex)) {
        assert.deepEqual(summary.sides, { left: 3, right: 3 });
        assert.equal(summary.symmetry, 1);
      }
    });
  });
}

describe('form faults', () => {
  for (const [id, demo] of Object.entries(REP_DEMOS).filter(([, d]) => d.faults)) {
    for (const [faultId, override] of Object.entries(demo.faults)) {
      it(`${id}: flags ${faultId}`, () => {
        const bad = params(demo.peak, override);
        const { events, summary } = runCounter(id, simulate(id, { reps: 3, peakOverride: bad }));
        assert.ok(cues(events).includes(faultId), `cues: ${cues(events).join(', ')}`);
        assert.ok(summary.faults.some((f) => f.id === faultId));
      });
    }
  }

  it('lowers the score of faulty reps', () => {
    const clean = runCounter('pushup', simulate('pushup', { reps: 3 })).summary.score;
    const bad = params(REP_DEMOS.pushup.peak, REP_DEMOS.pushup.faults.hipsSag);
    const faulty = runCounter('pushup', simulate('pushup', { reps: 3, peakOverride: bad })).summary.score;
    assert.ok(faulty < clean - 5, `${faulty} vs ${clean}`);
  });
});

describe('rep requirements', () => {
  it('jump squat needs a jump', () => {
    const { counter, events } = runCounter('jumpSquat', simulate('jumpSquat', { reps: 3, jump: false }));
    assert.equal(counter.total, 0);
    assert.ok(events.some((e) => e.type === 'partial' && /jump/i.test(e.cue)));
  });

  it('jumping jack needs the feet to go wide', () => {
    const { counter } = runCounter('jumpingJack', simulate('jumpingJack', { reps: 3, peakOverride: REP_DEMOS.jumpingJack.missing }));
    assert.equal(counter.total, 0);
  });

  it('pull-up needs the chin over the bar', () => {
    const half = params(REP_DEMOS.pullUp.peak, { both: { shoulderAbd: 125, elbow: 95 } });
    const { counter } = runCounter('pullUp', simulate('pullUp', { reps: 3, peakOverride: half }));
    assert.equal(counter.total, 0);
  });
});

describe('bilateral and unilateral counting', () => {
  it('merges both arms curling together into one rep', () => {
    const { counter, summary } = runCounter('bicepCurl', simulate('bicepCurl', { reps: 4, peakOverride: REP_DEMOS.bicepCurl.peak }));
    assert.equal(counter.total, 4);
    assert.deepEqual(summary.sides, { left: 4, right: 4 });
  });

  it('counts alternating curls per arm', () => {
    const { counter, summary } = runCounter('bicepCurl', simulate('bicepCurl', { reps: 6 }));
    assert.equal(counter.total, 6);
    assert.deepEqual(summary.sides, { left: 3, right: 3 });
  });
});

describe('cross-exercise rejection', () => {
  const cases = [
    ['squat', 'pushup'],
    ['pushup', 'squat'],
    ['bicepCurl', 'squat'],
    ['jumpingJack', 'pushup'],
    ['squat', 'pullUp'],
    ['sitUp', 'squat'],
    ['lateralRaise', 'bicepCurl'],
    ['legRaise', 'hangingLegRaise'],
  ];
  for (const [doing, selected] of cases) {
    it(`doing ${doing} does not count as ${selected}`, () => {
      const frames = animate(repKeyframes(doing, { reps: 4 }));
      assert.equal(runCounter(selected, frames).counter.total, 0);
    });
  }
});

describe('visibility', () => {
  it('pauses when the needed joints leave the frame', () => {
    const frames = simulate('squat', { reps: 3 });
    for (const f of frames) for (const i of [23, 24, 25, 26, 27, 28]) f.image[i].visibility = 0.1;
    const { counter, last } = runCounter('squat', frames);
    assert.equal(counter.total, 0);
    assert.equal(last.visible, false);
  });

  it('works with only the near side visible (side-on filming)', () => {
    const frames = simulate('pushup', { reps: 4 }, { occlude: 'right' });
    assert.equal(runCounter('pushup', frames).counter.total, 4);
  });
});
