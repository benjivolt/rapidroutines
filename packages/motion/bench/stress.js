// Stress benchmark: the same exercises under the conditions that break webcam rep counters.
//   node bench/stress.js                 compare the raw engine with the stabilized engine
//   node bench/stress.js --md FILE       also write the table as Markdown
//   node bench/stress.js --check         exit 1 if the stabilized engine misses its floors (CI)
//
// Each trial mixes full reps with shallow attempts that must not count, then corrupts the
// landmarks the way BlazePose does in practice:
//   - heavy jitter (0.8 to 1.4% of the frame) and 4x extra depth noise on world landmarks
//   - spikes: a joint jumps 5 to 15% of the frame for 1 to 2 frames
//   - dropouts: a limb's visibility falls to 0.2 to 0.45 for 3 to 10 frames while its
//     position wanders
// The reference for depth and speed is the same rep sequence rendered without corruption.
import { writeFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { EXERCISES, Pose, PoseStabilizer, RepCounter } from '../src/index.js';
import { trial } from './stress-lib.js';

const TRIALS = Number(process.env.TRIALS || 24);
const ONLY = process.env.ONLY || null;

function run(ex, frames, aspect, stabilize) {
  const c = new RepCounter(ex);
  const st = stabilize ? new PoseStabilizer(process.env.STAB_OPTS ? JSON.parse(process.env.STAB_OPTS) : {}) : null;
  let us = 0;
  for (const f of frames) {
    const t0 = performance.now();
    const clean = st ? st.process(f.image, f.world, f.t, aspect) : f;
    c.update(new Pose(clean.image, clean.world, { aspect }), f.t);
    us += (performance.now() - t0) * 1000;
  }
  return { c, us: us / frames.length };
}

function score(result, reps, reference) {
  const got = result.c.total;
  const ref = reference.reps;
  let depthErr = 0;
  let n = 0;
  if (got === reference.total) {
    result.c.reps.forEach((rep, i) => {
      const truth = ref[i]?.extreme;
      if (truth != null && rep.extreme != null) {
        depthErr += Math.abs(rep.extreme - truth);
        n += 1;
      }
    });
  }
  const falseFaults = result.c.reps.filter((x) => x.faults.length).length;
  return { exact: got === reps, err: Math.abs(got - reps), depthErr: n ? depthErr / n : null, falseFaults, reps: result.c.reps.length };
}

const rows = [];
for (const ex of EXERCISES) {
  if (ONLY && ex.id !== ONLY) continue;
  const acc = { raw: { exact: 0, err: 0, depth: [], ff: 0, reps: 0, us: 0 }, stab: { exact: 0, err: 0, depth: [], ff: 0, reps: 0, us: 0 } };
  let total = 0;
  for (let i = 0; i < TRIALS; i += 1) {
    const { reps, reference, noisy, aspect } = trial(ex, 1000 + i * 7919 + ex.id.length * 131);
    total += reps;
    const refFaults = new Set(reference.reps.flatMap((x) => x.faults));
    for (const [key, stabilize] of [
      ['raw', false],
      ['stab', true],
    ]) {
      const res = run(ex, noisy, aspect, stabilize);
      const s = score(res, reps, reference);
      if (process.env.DEBUG && stabilize && !s.exact) console.log(ex.id, 'trial', i, 'expected', reps, 'got', res.c.total, 'partials', res.c.partials, 'ref', reference.total, 'aspect', aspect.toFixed(2), 'world', !!noisy[0].world);
      const a = acc[key];
      if (s.exact) a.exact += 1;
      a.err += s.err;
      if (s.depthErr != null) a.depth.push(s.depthErr);
      // A fault counts as false when the clean render of the same reps did not raise it.
      a.ff += res.c.reps.filter((x) => x.faults.some((id) => !refFaults.has(id))).length;
      a.reps += s.reps;
      a.us += res.us;
    }
  }
  const mean = (arr) => (arr.length ? arr.reduce((x, y) => x + y, 0) / arr.length : 0);
  const fmt = (a) => ({
    exact: (100 * a.exact) / TRIALS,
    repError: (100 * a.err) / total,
    depth: mean(a.depth),
    falseFault: a.reps ? (100 * a.ff) / a.reps : 0,
    us: a.us / TRIALS,
  });
  rows.push({ id: ex.id, name: ex.name, unit: ex.signalLabel?.includes('angle') ? '°' : '', raw: fmt(acc.raw), stab: fmt(acc.stab) });
}

const avg = (k, f) => rows.reduce((s, r) => s + r[k][f], 0) / rows.length;
const lines = [
  '# Motion engine stress benchmark',
  '',
  `${TRIALS} trials per exercise. Each trial has 3 to 9 full reps with shallow attempts mixed in that must not count,`,
  'heavy landmark jitter, 4x depth noise on world landmarks, joint spikes on 3% of frames and limb dropouts on 2% of',
  'frames. "Raw" is the counter fed MediaPipe-style landmarks directly; "Stabilized" runs them through PoseStabilizer',
  'first. Depth error compares each rep\'s deepest point with the same rep rendered without corruption. A false fault',
  'is a rep flagged for a fault that the clean render did not raise.',
  '',
  '| Exercise | Exact count raw | Exact count stabilized | Rep error raw | Rep error stabilized | Depth error raw | Depth error stabilized | False faults raw | False faults stabilized | µs / frame |',
  '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
  ...rows.map(
    (r) =>
      `| ${r.name} | ${r.raw.exact.toFixed(0)}% | ${r.stab.exact.toFixed(0)}% | ${r.raw.repError.toFixed(1)}% | ${r.stab.repError.toFixed(1)}% | ${r.raw.depth.toFixed(2)} | ${r.stab.depth.toFixed(2)} | ${r.raw.falseFault.toFixed(0)}% | ${r.stab.falseFault.toFixed(0)}% | ${r.stab.us.toFixed(1)} |`,
  ),
  `| **Average** | **${avg('raw', 'exact').toFixed(1)}%** | **${avg('stab', 'exact').toFixed(1)}%** | **${avg('raw', 'repError').toFixed(2)}%** | **${avg('stab', 'repError').toFixed(2)}%** | **${avg('raw', 'depth').toFixed(2)}** | **${avg('stab', 'depth').toFixed(2)}** | **${avg('raw', 'falseFault').toFixed(1)}%** | **${avg('stab', 'falseFault').toFixed(1)}%** | **${avg('stab', 'us').toFixed(1)}** |`,
  '',
  `Node ${process.version}, ${new Date().toISOString().slice(0, 10)}. µs / frame includes the stabilizer.`,
];
console.log(lines.join('\n'));
const mdIndex = process.argv.indexOf('--md');
if (mdIndex > -1) writeFileSync(process.argv[mdIndex + 1], `${lines.join('\n')}\n`);

if (process.argv.includes('--check')) {
  const floor = Number(process.env.STRESS_FLOOR || 90);
  const bad = rows.filter((r) => r.stab.exact < floor || r.stab.exact + 1e-9 < r.raw.exact - 10);
  if (avg('stab', 'exact') < avg('raw', 'exact')) bad.push({ id: 'average', stab: { exact: avg('stab', 'exact') } });
  if (bad.length) {
    console.error(`\nStress regression:\n  ${bad.map((r) => `${r.id}: ${r.stab.exact.toFixed(0)}% exact`).join('\n  ')}`);
    process.exit(1);
  }
  console.log('\nStress check passed.');
}
