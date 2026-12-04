import { EXERCISE_BY_ID } from '../exercises.js';
import { HOLD_BY_ID, LEVEL_LABELS } from '../holds.js';
import { MOBILITY_BY_ID } from '../mobility.js';
import { cueFor, faultLabel, variations } from './ladders.js';

/**
 * Turns what the camera measured into a coach's debrief: a headline, findings that each point
 * at the reps and numbers behind them, one focus for next time, a next-set target and the change
 * since last time. Everything here is computed on the device from the session numbers; nothing
 * is guessed, and a finding is only made when the data supports it.
 */

const pct = (v) => `${Math.round(v * 100)}%`;
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const list = (nums) => {
  if (nums.length <= 2) return nums.join(' and ');
  return `${nums.slice(0, -1).join(', ')} and ${nums.at(-1)}`;
};
const repList = (nums) => (nums.length === 1 ? `rep ${nums[0]}` : `reps ${list(nums)}`);

/**
 * Compact record of a set, kept on the device so the coach can compare sessions.
 * @param {object} s RepCounter summary
 */
export function setRecord(s, t = Date.now()) {
  const reps = s.repDetails ?? [];
  const depth = reps.length ? reps.reduce((a, r) => a + (r.depth ?? 0), 0) / reps.length : null;
  return {
    t,
    exercise: s.exerciseType,
    reps: s.reps,
    score: s.score,
    depth: depth == null ? null : Math.round(depth * 100) / 100,
    heldTo: formHeldTo(s)?.held ?? s.reps,
    speedLoss: s.speed?.loss ?? null,
    faults: (s.faults ?? []).slice(0, 3).map((f) => f.id),
  };
}

/**
 * The rep where form broke down and stayed broken: the first rep from which one fault shows up
 * on most of the remaining reps. Returns null when form held, or when the fault was there from
 * the first rep (that is a technique habit, not fatigue).
 */
export function formHeldTo(s) {
  const reps = (s.repDetails ?? []).filter((r) => !r.paired);
  if (reps.length < 3) return null;
  const ids = new Set(reps.flatMap((r) => r.faults));
  let best = null;
  for (const id of ids) {
    const has = reps.map((r) => r.faults.includes(id));
    for (let i = 0; i < reps.length; i += 1) {
      if (!has[i]) continue;
      const rest = has.slice(i);
      const share = rest.filter(Boolean).length / rest.length;
      if (share >= 0.6 && (rest.length >= 2 || i === reps.length - 1)) {
        if (!best || i < best.index) best = { index: i, id };
        break;
      }
    }
  }
  if (!best) return null;
  return { held: best.index, from: best.index + 1, id: best.id, fromStart: best.index === 0 };
}

/** Rep where speed first fell below 75% of the best of the opening reps. */
function speedStop(reps) {
  const sp = reps.map((r) => r.speed).filter((v) => v != null);
  if (sp.length < 4) return null;
  const best = Math.max(...sp.slice(0, 3));
  const i = reps.findIndex((r, k) => k >= 2 && r.speed != null && r.speed < best * 0.75);
  return i === -1 ? null : i + 1;
}

/**
 * RepBot set debrief.
 * @param {object} s        RepCounter summary
 * @param {Array}  history  earlier setRecord()s for the same exercise, oldest first
 */
export function repDebrief(s, history = []) {
  const ex = EXERCISE_BY_ID[s.exerciseType];
  const reps = (s.repDetails ?? []).filter((r) => !r.paired);
  const findings = [];
  const n = s.reps;
  if (!n) {
    return {
      headline: s.partials ? `${plural(s.partials, 'attempt')}, none reached full depth` : 'No reps counted',
      findings: s.partials ? [{ id: 'depth', kind: 'fix', title: 'Go deeper to count', detail: ex?.partialCue ?? '' }] : [],
      focus: s.partials && ex?.partialCue ? { text: ex.partialCue, id: 'depth' } : null,
      next: null,
      compare: null,
      stats: [],
    };
  }

  // Form: did it hold, break late (fatigue) or never hold (technique)?
  const broke = formHeldTo(s);
  const topFault = s.faults?.[0];
  if (broke && !broke.fromStart) {
    findings.push({
      id: 'formBreak',
      kind: 'fix',
      title: `Form held for ${plural(broke.held, 'rep')}`,
      detail: `From rep ${broke.from} your ${faultLabel(ex, broke.id)}. That is fatigue, not technique: the early reps were clean.`,
      reps: reps.slice(broke.held).filter((r) => r.faults.includes(broke.id)).map((r) => r.n),
      fault: broke.id,
    });
  } else if (topFault && topFault.count >= Math.max(2, Math.ceil(reps.length / 2))) {
    findings.push({
      id: 'habit',
      kind: 'fix',
      title: `${capital(faultLabel(ex, topFault.id))} on ${topFault.count} of ${reps.length} reps`,
      detail: 'It showed up from the start, so it is a movement habit to fix with lighter, slower reps.',
      reps: reps.filter((r) => r.faults.includes(topFault.id)).map((r) => r.n),
      fault: topFault.id,
    });
  } else if (!s.faults?.length) {
    findings.push({ id: 'clean', kind: 'good', title: `${n === 1 ? 'The rep was' : `All ${n} reps were`} clean`, detail: 'No form faults on any rep.' });
  }

  // Depth.
  const depth = reps.length ? reps.reduce((a, r) => a + r.depth, 0) / reps.length : 1;
  const shallow = reps.filter((r) => r.depth < 0.8).map((r) => r.n);
  if (depth < 0.85 && shallow.length) {
    findings.push({
      id: 'depth',
      kind: 'fix',
      title: `Depth averaged ${pct(depth)} of full range`,
      detail: `${capital(repList(shallow))} stopped short. ${ex?.partialCue ?? ''}`.trim(),
      reps: shallow,
    });
  } else if (depth >= 0.95 && reps.length >= 3) {
    findings.push({ id: 'depth', kind: 'good', title: 'Full range on every rep', detail: `Average depth ${pct(depth)} of full range.` });
  }
  if (s.partials >= 2) {
    findings.push({ id: 'partials', kind: 'info', title: `${plural(s.partials, 'attempt')} not counted`, detail: 'They did not reach the depth a rep needs.' });
  }

  // Speed across the set.
  const loss = s.speed?.loss;
  const stopAt = speedStop(reps);
  if (loss != null && loss >= 0.3) {
    findings.push({
      id: 'speed',
      kind: 'info',
      title: `Rep speed fell ${pct(loss)}`,
      detail: stopAt
        ? `From rep ${stopAt} you were lifting at under three quarters of your best speed, which usually means only a few good reps are left.`
        : 'You slowed down a lot by the end of the set.',
      reps: stopAt ? [stopAt] : [],
    });
  } else if (loss != null && loss < 0.15 && reps.length >= 6) {
    findings.push({
      id: 'speed',
      kind: 'good',
      title: 'Speed held steady',
      detail: loss <= 0.03 ? 'Your last reps were as fast as your first, so there were reps in the tank.' : `Only ${pct(loss)} slower at the end, so there were reps in the tank.`,
    });
  }

  // Tempo: lowering too fast on movements that lower first.
  if (ex?.concentric === 'back' && s.tempo?.down != null && s.tempo.down < 0.45 && reps.length >= 3) {
    findings.push({
      id: 'tempo',
      kind: 'fix',
      title: `Lowering took ${s.tempo.down.toFixed(1)} s`,
      detail: 'Dropping fast lets momentum do the work. Take about 2 seconds on the way down.',
    });
  }

  // Left and right.
  if (s.bySide?.left?.reps && s.bySide?.right?.reps) {
    const L = s.bySide.left;
    const R = s.bySide.right;
    const weak = L.score < R.score ? 'left' : 'right';
    const gap = Math.abs((L.score ?? 0) - (R.score ?? 0));
    if (gap >= 10 || Math.abs(L.reps - R.reps) >= 2) {
      findings.push({
        id: 'sides',
        kind: 'fix',
        title: `${capital(weak)} side scored ${Math.round(gap)} points lower`,
        detail: `Left ${L.reps} reps at ${Math.round(L.score)}, right ${R.reps} reps at ${Math.round(R.score)}. Start your next set with the ${weak} side.`,
      });
    }
  }

  // Consistency.
  if (s.outliers?.length && reps.length >= 5) {
    findings.push({
      id: 'consistency',
      kind: 'info',
      title: `${capital(repList(s.outliers))} moved differently`,
      detail: 'The path of the movement changed on these reps: a bounce, a pause or a rushed finish.',
      reps: s.outliers,
    });
  }

  // Camera.
  if (s.confidence != null && s.confidence < 0.7) {
    findings.push({ id: 'camera', kind: 'info', title: 'Camera view was partly blocked', detail: `${ex?.setup ?? ''} Some numbers from this set may be off.`.trim() });
  } else if (s.view?.seen && s.view.expected && s.view.seen !== s.view.expected && s.view.expected !== 'diagonal') {
    findings.push({ id: 'camera', kind: 'info', title: `Filmed from the ${s.view.seen}`, detail: `${ex?.name} reads best from the ${s.view.expected}. ${ex?.setup ?? ''}`.trim() });
  }

  // Focus: the one thing to work on.
  const fix = findings.find((f) => f.kind === 'fix');
  const focus = fix
    ? { id: fix.id, text: fix.fault ? cueFor(ex, fix.fault) : fix.id === 'depth' ? ex?.partialCue : fix.id === 'tempo' ? 'Two seconds down, then drive up.' : fix.detail }
    : null;

  const next = nextSet(s, ex, { broke, depth, stopAt, loss, reps });
  const compare = compareSet(s, history, depth);
  const stats = [
    { id: 'score', label: 'Score', value: s.score },
    broke && !broke.fromStart ? { id: 'held', label: 'Form held to', value: `rep ${broke.held}` } : null,
    loss != null ? { id: 'loss', label: 'Speed loss', value: pct(loss) } : null,
    { id: 'depth', label: 'Depth', value: pct(depth) },
  ].filter(Boolean);

  return { headline: headline(s, broke, depth, findings), findings: findings.slice(0, 4), focus, next, compare, stats };
}

function headline(s, broke, depth, findings) {
  const n = plural(s.reps, 'rep');
  if (broke && !broke.fromStart) return `${n}, form held to rep ${broke.held}`;
  const habit = findings.find((f) => f.id === 'habit');
  if (habit) return `${n}, ${habit.title.charAt(0).toLowerCase()}${habit.title.slice(1)}`;
  if (depth < 0.85) return `${n}, most short of full depth`;
  if (!s.faults?.length) return `${n}, all clean`;
  return `${n} at a score of ${s.score}`;
}

/** Next-set target from what broke first: form, depth or speed. */
function nextSet(s, ex, { broke, depth, stopAt, loss, reps }) {
  const v = variations(s.exerciseType);
  if (broke && !broke.fromStart) {
    return { reps: Math.max(1, broke.held), text: `Stop at rep ${Math.max(1, broke.held)}, before your form slips. Rest 90 s, then repeat.`, kind: 'trim' };
  }
  const habit = broke?.fromStart || (s.faults?.[0]?.count ?? 0) >= Math.ceil(reps.length / 2);
  if (habit || depth < 0.7) {
    if (v.easier) return { reps: s.reps, text: `Switch to ${v.easier.name} for ${s.reps} reps until the movement is clean, then come back.`, kind: 'easier', exercise: v.easier.id };
    if (v.offCamera) return { reps: s.reps, text: `Try ${v.offCamera} until the movement is clean, or slow down to 3 s on the way down.`, kind: 'easier' };
    return { reps: s.reps, text: 'Same reps, slower: 3 seconds on the way down.', kind: 'slower' };
  }
  if (stopAt && loss >= 0.35) {
    return { reps: Math.max(1, stopAt - 1), text: `Aim for ${stopAt - 1} reps and keep every one fast.`, kind: 'trim' };
  }
  if ((s.score ?? 0) >= 85 && (loss == null || loss < 0.25)) {
    if (s.reps >= 15 && v.harder) return { reps: Math.max(5, Math.round(s.reps / 2)), text: `Ready for ${v.harder.name}. Start with ${Math.max(5, Math.round(s.reps / 2))} reps.`, kind: 'harder', exercise: v.harder.id };
    return { reps: s.reps + 2, text: `Add two: ${s.reps + 2} reps with the same form.`, kind: 'more' };
  }
  return { reps: s.reps, text: `Repeat ${s.reps} reps with the focus below.`, kind: 'repeat' };
}

function compareSet(s, history, depth) {
  const prev = history.at(-1);
  if (!prev) return null;
  const parts = [];
  if (prev.reps != null) parts.push({ label: 'Reps', now: s.reps, before: prev.reps });
  if (prev.score != null && s.score != null) parts.push({ label: 'Score', now: s.score, before: prev.score });
  if (prev.depth != null) parts.push({ label: 'Depth', now: Math.round(depth * 100), before: Math.round(prev.depth * 100), unit: '%' });
  if (prev.heldTo != null && formHeldTo(s)) parts.push({ label: 'Form held to', now: formHeldTo(s).held, before: prev.heldTo });
  return { when: prev.t, parts };
}

/**
 * HoldBot debrief.
 * @param {object} s       HoldJudge summary
 * @param {Array}  history earlier hold summaries for the same hold, oldest first ({t, seconds, bestStreak})
 */
export function holdDebrief(s, history = []) {
  const hold = HOLD_BY_ID[s.exerciseType];
  const findings = [];
  const clean = s.firstBreak ? s.firstBreak.at : s.seconds;
  const target = s.target ?? hold?.target ?? null;
  if (!s.seconds) {
    return { headline: 'The hold did not start', findings: [], focus: s.faults?.[0] ? { id: s.faults[0].id, text: s.faults[0].cue } : null, next: null, compare: null, stats: [] };
  }
  if (s.firstBreak) {
    findings.push({
      id: 'break',
      kind: 'fix',
      title: `First break at ${s.firstBreak.at.toFixed(0)} s`,
      detail: `${s.firstBreak.label} failed${s.breaks.length > 1 ? `, and the hold broke ${s.breaks.length} times in all` : ''}.`,
    });
  } else {
    findings.push({ id: 'clean', kind: 'good', title: 'No breaks', detail: `Every one of the ${s.seconds.toFixed(0)} seconds counted.` });
  }
  const worst = s.faults?.[0];
  if (worst && worst.seconds >= 1) {
    findings.push({ id: 'fault', kind: 'fix', title: `${worst.label} was off for ${worst.seconds.toFixed(0)} s`, detail: worst.cue });
  }
  if (s.steadiness != null) {
    if (s.steadiness < 0.6) findings.push({ id: 'steady', kind: 'info', title: 'A lot of shaking', detail: 'Your position wobbled while you held it. Shorter, tighter holds build control faster.' });
    else if (s.steadiness >= 0.85) findings.push({ id: 'steady', kind: 'good', title: 'Very steady', detail: 'Your position barely moved while you held it.' });
  }
  if (target && s.reachedTarget) findings.push({ id: 'target', kind: 'good', title: `Target of ${target} s reached`, detail: '' });

  const focus = worst ? { id: worst.id, text: worst.cue } : null;
  let next;
  if (target && s.reachedTarget && !s.firstBreak && (s.steadiness ?? 1) >= 0.7) {
    next = { text: `Clean and steady past ${target} s. Add 10 s, or try the next progression.`, kind: 'harder', seconds: target + 10 };
  } else {
    const sec = Math.max(5, Math.round((clean * 0.8) / 5) * 5);
    next = { text: `${sec} s holds, 4 sets with 60 s rest. Stop each one before your form breaks.`, kind: 'practice', seconds: sec, sets: 4 };
  }
  const prev = history.at(-1);
  const compare = prev ? { when: prev.t, parts: [{ label: 'Held', now: Math.round(s.seconds), before: Math.round(prev.seconds), unit: 's' }] } : null;
  const head = s.firstBreak ? `${s.seconds.toFixed(0)} s held, first break at ${s.firstBreak.at.toFixed(0)} s` : `${s.seconds.toFixed(0)} s held without a break`;
  const stats = [
    { id: 'clean', label: 'Clean time', value: `${Math.round(clean)} s` },
    { id: 'score', label: 'Score', value: s.score },
    s.steadiness != null ? { id: 'steady', label: 'Steadiness', value: pct(s.steadiness) } : null,
    s.level ? { id: 'level', label: 'Level', value: LEVEL_LABELS[s.level] ?? s.level } : null,
  ].filter(Boolean);
  return { headline: head, findings: findings.slice(0, 4), focus, next, compare, stats };
}

/**
 * Mobility Scan debrief: the limiting area, left-right gaps and what to stretch.
 * @param {object} scan     { tests: { id: { value, best, score, rating } }, overall }
 * @param {object} previous an earlier scan in the same shape, or null
 */
export function scanDebrief(scan, previous = null) {
  const rows = Object.entries(scan?.tests ?? {})
    .map(([id, r]) => ({ id, test: MOBILITY_BY_ID[id], ...r }))
    .filter((r) => r.test && r.value != null);
  if (!rows.length) return { headline: 'No tests measured', findings: [], focus: null, next: null, compare: null, stats: [] };
  const sorted = [...rows].sort((a, b) => a.score - b.score);
  const low = sorted[0];
  const findings = [];
  findings.push({
    id: 'limit',
    kind: low.score < 50 ? 'fix' : 'info',
    title: `${low.test.area} is your limiting area`,
    detail: `${low.test.name} measured ${low.value}${low.test.unit}, rated ${low.rating}.`,
  });
  for (const r of rows) {
    const b = r.best ?? {};
    if (b.left == null || b.right == null) continue;
    const hi = Math.max(b.left, b.right);
    const gap = Math.abs(b.left - b.right);
    if (hi > 0 && gap / hi >= 0.1 && gap >= 5) {
      const tight = b.left < b.right ? 'left' : 'right';
      findings.push({ id: `gap:${r.id}`, kind: 'fix', title: `${r.test.name}: ${tight} side ${gap}${r.test.unit} tighter`, detail: `Left ${b.left}${r.test.unit}, right ${b.right}${r.test.unit}. Give the ${tight} side an extra set.` });
    }
  }
  const best = sorted.at(-1);
  if (best && best.id !== low.id && best.score >= 75) findings.push({ id: 'best', kind: 'good', title: `${best.test.area} is a strength`, detail: `${best.test.name} rated ${best.rating}.` });

  const drills = (low.test.stretches ?? []).slice(0, 2);
  const next = { text: drills.length ? `${drills.join(' and ')}, 2 sets of 45 s, three times a week. Rescan in two weeks.` : 'Rescan in two weeks.', kind: 'drills', drills };
  let compare = null;
  if (previous?.tests) {
    const parts = rows
      .filter((r) => previous.tests[r.id]?.value != null)
      .map((r) => ({ label: r.test.name, now: r.value, before: previous.tests[r.id].value, unit: r.test.unit }));
    if (parts.length) compare = { when: previous.timestamp ? Date.parse(previous.timestamp) : null, parts };
  }
  return {
    headline: `${low.test.area} limits you most`,
    findings: findings.slice(0, 4),
    focus: { id: low.id, text: low.test.instructions },
    next,
    compare,
    stats: [{ id: 'overall', label: 'Overall', value: scan.overall }],
  };
}

const capital = (t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);
