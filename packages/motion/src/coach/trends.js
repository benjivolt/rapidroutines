import { EXERCISE_BY_ID } from '../exercises.js';
import { HOLD_BY_ID } from '../holds.js';
import { faultLabel } from './ladders.js';

/**
 * Coach notes for the dashboard: what changed across sessions, computed from the saved log.
 * Each note names the exercise, the measure, the size of the change and the sessions it covers.
 *
 * @param {Array} entries  saved log entries ({exerciseType, source, count, score, seconds,
 *                         depth, heldTo, faults, timestamp})
 * @returns {Array<{id, tone, title, detail, exercise, weight}>} at most `limit` notes
 */
export function coachNotes(entries, { now = Date.now(), days = 42, limit = 4 } = {}) {
  const since = now - days * 864e5;
  const by = new Map();
  for (const e of Array.isArray(entries) ? entries : []) {
    const t = Date.parse(e.timestamp);
    if (!Number.isFinite(t) || t < since || !e.exerciseType) continue;
    const key = `${e.source === 'holdbot' || e.mode === 'hold' ? 'hold' : 'rep'}:${e.exerciseType}`;
    if (!by.has(key)) by.set(key, []);
    by.get(key).push({ ...e, t });
  }
  const notes = [];
  for (const [key, list] of by) {
    list.sort((a, b) => a.t - b.t);
    const sessions = groupByDay(list);
    if (sessions.length < 2) continue;
    const [kind, id] = key.split(':');
    if (kind === 'hold') notes.push(...holdNotes(id, sessions));
    else notes.push(...repNotes(id, sessions));
  }
  return notes.sort((a, b) => b.weight - a.weight).slice(0, limit);
}

/** One summary per training day: the best set of that day. */
function groupByDay(list) {
  const days = new Map();
  for (const e of list) {
    const d = new Date(e.t);
    const k = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    const cur = days.get(k);
    const better = !cur || (e.seconds ?? e.count ?? 0) * 1000 + (e.score ?? 0) > (cur.seconds ?? cur.count ?? 0) * 1000 + (cur.score ?? 0);
    if (better) days.set(k, e);
  }
  return [...days.values()].sort((a, b) => a.t - b.t);
}

function slope(ys) {
  const n = ys.length;
  const mx = (n - 1) / 2;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  ys.forEach((y, x) => {
    num += (x - mx) * (y - my);
    den += (x - mx) ** 2;
  });
  return den ? num / den : 0;
}

function repNotes(id, sessions) {
  const ex = EXERCISE_BY_ID[id];
  const name = ex?.name ?? id;
  const out = [];
  const recent = sessions.slice(-5);
  const first = recent[0];
  const last = recent.at(-1);
  const span = `over ${recent.length} sessions`;

  const reps = recent.map((s) => s.count ?? 0);
  if (last.count != null && first.count != null && last.count !== first.count && Math.abs(slope(reps)) >= 0.5) {
    const up = last.count > first.count;
    out.push({
      id: `reps:${id}`,
      tone: up ? 'good' : 'watch',
      title: `${name}: ${first.count} to ${last.count} reps`,
      detail: `${up ? 'Up' : 'Down'} ${Math.abs(last.count - first.count)} ${span}.`,
      exercise: id,
      weight: Math.abs(last.count - first.count) / Math.max(1, first.count),
    });
  }
  const held = recent.filter((s) => s.heldTo != null);
  if (held.length >= 2 && held.at(-1).heldTo !== held[0].heldTo) {
    const up = held.at(-1).heldTo > held[0].heldTo;
    out.push({
      id: `held:${id}`,
      tone: up ? 'good' : 'watch',
      title: `${name}: form now holds to rep ${held.at(-1).heldTo}`,
      detail: `${up ? 'Up' : 'Down'} from rep ${held[0].heldTo} over ${held.length} sessions.`,
      exercise: id,
      weight: 0.6 + Math.abs(held.at(-1).heldTo - held[0].heldTo) / 10,
    });
  }
  const depths = recent.filter((s) => s.depth != null).map((s) => s.depth);
  if (depths.length >= 3) {
    const change = depths.at(-1) - depths[0];
    if (Math.abs(change) >= 0.05) {
      out.push({
        id: `depth:${id}`,
        tone: change > 0 ? 'good' : 'watch',
        title: `${name}: depth ${change > 0 ? 'up' : 'down'} ${Math.round(Math.abs(change) * 100)} points`,
        detail: `${Math.round(depths[0] * 100)}% to ${Math.round(depths.at(-1) * 100)}% of full range ${span}.`,
        exercise: id,
        weight: Math.abs(change) * 4,
      });
    }
  }
  const counts = {};
  for (const s of recent) for (const f of s.faults ?? []) counts[f] = (counts[f] || 0) + 1;
  const [fault, n] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0] ?? [];
  if (fault && n >= 3) {
    out.push({
      id: `fault:${id}`,
      tone: 'watch',
      title: `${name}: ${faultLabel(ex, fault)}, ${n} of the last ${recent.length} sessions`,
      detail: 'A recurring habit. Start a set from here and the coach watches for it first.',
      exercise: id,
      fault,
      weight: 0.5 + n / 10,
    });
  }
  return out;
}

function holdNotes(id, sessions) {
  const hold = HOLD_BY_ID[id];
  const name = hold?.name ?? id;
  const recent = sessions.slice(-5);
  const a = recent[0].seconds ?? 0;
  const b = recent.at(-1).seconds ?? 0;
  if (Math.abs(b - a) < 3) return [];
  return [
    {
      id: `hold:${id}`,
      tone: b > a ? 'good' : 'watch',
      title: `${name}: ${Math.round(a)} s to ${Math.round(b)} s`,
      detail: `Best clean hold ${b > a ? 'up' : 'down'} over ${recent.length} sessions.`,
      exercise: id,
      weight: Math.abs(b - a) / Math.max(5, a),
    },
  ];
}
