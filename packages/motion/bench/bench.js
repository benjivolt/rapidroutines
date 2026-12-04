// Accuracy and speed benchmark for the motion engine.
//   node bench/bench.js            prints a table
//   node bench/bench.js --md FILE  also writes it as Markdown
//   node bench/bench.js --check    exits 1 on any miscount, false rep or mistimed hold (used in CI)
import { writeFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { EXERCISES, HOLDS, HoldJudge, Pose, RepCounter } from '../src/index.js';
import { animate, rng } from '../src/synthetic.js';
import { HOLD_DEMOS, REP_DEMOS, repKeyframes } from '../src/demos.js';

const TRIALS = Number(process.env.TRIALS || 40);
const rand = rng(2026);
const pick = (lo, hi) => lo + (hi - lo) * rand();

function trial(ex) {
  const reps = 3 + Math.floor(rand() * 8);
  const speed = pick(0.35, 1.8);
  const mode2D = rand() < 0.4;
  const aspect = mode2D && rand() < 0.5 ? 16 / 9 : 1;
  const frames = animate(
    repKeyframes(ex.id, { reps, down: speed, up: speed * pick(0.6, 1.1), hold: pick(0, 0.4), rest: pick(0.15, 0.8) }),
    { noise: pick(0, 0.007), seed: Math.floor(rand() * 1e6), world: !mode2D, aspect, occlude: rand() < 0.2 && ex.sides !== 'each' ? 'right' : null, fps: rand() < 0.3 ? 24 : 30 },
  );
  const c = new RepCounter(ex);
  for (const f of frames) c.update(new Pose(f.image, f.world, { aspect }), f.t);
  return { expected: reps, got: c.total };
}

function idle(ex) {
  const frames = animate([{ pose: REP_DEMOS[ex.id].rest, hold: 20 }], { noise: 0.006, seed: 99 });
  const c = new RepCounter(ex);
  for (const f of frames) c.update(new Pose(f.image, f.world), f.t);
  return c.total;
}

function speed(ex) {
  const frames = animate(repKeyframes(ex.id, { reps: 10 }));
  const poses = frames.map((f) => [f.image, f.world, f.t]);
  const c = new RepCounter(ex);
  const N = 4;
  const t0 = performance.now();
  for (let k = 0; k < N; k += 1) {
    c.reset();
    for (const [img, w, t] of poses) c.update(new Pose(img, w), t);
  }
  return ((performance.now() - t0) * 1000) / (N * poses.length);
}

const rows = [];
for (const ex of EXERCISES) {
  let exact = 0;
  let absErr = 0;
  let total = 0;
  for (let i = 0; i < TRIALS; i += 1) {
    const r = trial(ex);
    if (r.got === r.expected) exact += 1;
    absErr += Math.abs(r.got - r.expected);
    total += r.expected;
  }
  rows.push({
    id: ex.id,
    name: ex.name,
    exact: (100 * exact) / TRIALS,
    repError: (100 * absErr) / total,
    falsePositives: idle(ex),
    usPerFrame: speed(ex),
  });
}

const holdRows = HOLDS.map((h) => {
  const frames = animate([{ pose: HOLD_DEMOS[h.id].good, hold: 10 }], { noise: 0.004, seed: 5 });
  const j = new HoldJudge(h);
  for (const f of frames) j.update(new Pose(f.image, f.world), f.t);
  const bad = animate([{ pose: HOLD_DEMOS[h.id].bad, hold: 10 }], { noise: 0.004, seed: 6 });
  const jb = new HoldJudge(h);
  for (const f of bad) jb.update(new Pose(f.image, f.world), f.t);
  return { id: h.id, timed: j.summary().seconds, falseTime: jb.summary().seconds };
});

const avg = (k) => rows.reduce((s, r) => s + r[k], 0) / rows.length;
const lines = [
  `# Motion engine benchmark`,
  '',
  `${TRIALS} randomized trials per exercise: 3–10 reps, 0.35–1.8 s per phase, landmark noise up to 0.7% of the frame,`,
  `40% 2D-only (half of those 16:9), 20% with the far side occluded (bilateral moves only; single-side moves need both sides`,
  `in view), 24 or 30 fps. Plus 20 s of noisy idle per exercise.`,
  '',
  '| Exercise | Exact count | Rep error | False reps (20 s idle) | µs / frame |',
  '| --- | ---: | ---: | ---: | ---: |',
  ...rows.map((r) => `| ${r.name} | ${r.exact.toFixed(0)}% | ${r.repError.toFixed(1)}% | ${r.falsePositives} | ${r.usPerFrame.toFixed(1)} |`),
  `| **Average** | **${avg('exact').toFixed(1)}%** | **${avg('repError').toFixed(2)}%** | **${rows.reduce((s, r) => s + r.falsePositives, 0)}** | **${avg('usPerFrame').toFixed(1)}** |`,
  '',
  '| Hold | Timed of 10 s (good form) | Timed of 10 s (broken form) |',
  '| --- | ---: | ---: |',
  ...holdRows.map((h) => `| ${h.id} | ${h.timed.toFixed(1)} s | ${h.falseTime.toFixed(1)} s |`),
  '',
  `Node ${process.version}, ${new Date().toISOString().slice(0, 10)}. At 30 fps a frame budget is 33,333 µs.`,
];
console.log(lines.join('\n'));
const mdIndex = process.argv.indexOf('--md');
if (mdIndex > -1) writeFileSync(process.argv[mdIndex + 1], `${lines.join('\n')}\n`);

if (process.argv.includes('--check')) {
  const bad = [
    ...rows.filter((r) => r.exact < 100 || r.falsePositives > 0).map((r) => `${r.id}: ${r.exact}% exact, ${r.falsePositives} false reps`),
    ...holdRows.filter((h) => h.timed < 9.5 || h.falseTime > 0.5).map((h) => `${h.id}: timed ${h.timed}s good, ${h.falseTime}s broken`),
  ];
  if (bad.length) {
    console.error(`\nBenchmark regression:\n  ${bad.join('\n  ')}`);
    process.exit(1);
  }
  console.log('\nBenchmark check passed.');
}
