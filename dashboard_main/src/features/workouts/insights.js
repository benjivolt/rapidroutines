import { EXERCISES, EXERCISE_BY_ID } from "@motion/exercises.js";
import { HOLD_BY_ID } from "@motion/holds.js";
import { exerciseName } from "./log";

/** Training split categories, in fixed colour order (see charts/palette). */
export const SPLIT = [
    { key: "push", label: "Push" },
    { key: "pull", label: "Pull" },
    { key: "legs", label: "Legs" },
    { key: "core", label: "Core" },
    { key: "cardio", label: "Cardio" },
    { key: "holds", label: "Holds" },
];

const NAME_TO_CAT = Object.fromEntries(EXERCISES.map((e) => [e.name.toLowerCase(), e.category]));
const KEYWORDS = [
    ["holds", /plank|hold|lever|planche|l-?sit|v-?sit|handstand|wall sit|crow|frog|flag|hang|superman/],
    ["core", /sit-?up|crunch|leg raise|knee raise|v-?up|twist|hollow|dead ?bug|ab |abs|core|wiper|dragon/],
    ["push", /push|dip|press|bench|tricep|chest/],
    ["pull", /pull|row|chin|curl|lat|bicep|muscle-?up|deadlift/],
    ["legs", /squat|lunge|leg|calf|glute|hip|step|bridge|hinge/],
    ["cardio", /run|jump|burpee|cardio|bike|knee|sprint|jack|climber|rope|walk/],
];

/** Category of a tracker exercise name ("Pull-Ups" → pull). Unknown names return "other". */
export function categorize(name = "") {
    const n = String(name).toLowerCase().trim();
    if (NAME_TO_CAT[n]) return NAME_TO_CAT[n];
    for (const [cat, re] of KEYWORDS) if (re.test(n)) return cat;
    return "other";
}

/** Category of a camera-log entry. */
export function logCategory(e) {
    if (e.mode === "hold" || HOLD_BY_ID[e.exerciseType]) return "holds";
    return EXERCISE_BY_ID[e.exerciseType]?.category || categorize(exerciseName(e.exerciseType));
}

const num = (v) => {
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : 0;
};

/** Volume points: reps count 1, every 10 s held counts 1. */
export function trackerVolume(t) {
    const sets = Math.max(1, num(t.sets));
    const reps = num(t.reps);
    return reps ? sets * reps : Math.round((sets * num(t.time)) / 10);
}

const startOfDay = (t) => {
    const d = new Date(t);
    d.setHours(0, 0, 0, 0);
    return d;
};
const dayKey = (d) => {
    const x = new Date(d);
    return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};
const trackerTime = (t) => {
    const ts = new Date(t.timestamp).getTime();
    if (Number.isFinite(ts)) return ts;
    const d = new Date(`${t.date}T12:00:00`).getTime();
    return Number.isFinite(d) ? d : NaN;
};

/**
 * Everything the dashboard charts need, from the camera log (RepBot/HoldBot)
 * and the manual tracker. Pure function of its inputs plus `now`.
 */
export function buildInsights(log = [], tracker = [], now = new Date()) {
    const events = [];
    for (const e of Array.isArray(log) ? log : []) {
        const t = new Date(e.timestamp).getTime();
        if (!Number.isFinite(t)) continue;
        const hold = e.mode === "hold";
        events.push({
            t,
            source: hold ? "holdbot" : "repbot",
            id: e.exerciseType,
            name: exerciseName(e.exerciseType),
            cat: logCategory(e),
            volume: hold ? Math.round(num(e.seconds) / 10) : num(e.count),
            reps: hold ? 0 : num(e.count),
            seconds: hold ? num(e.seconds) : 0,
            score: Number.isFinite(e.score) ? e.score : null,
        });
    }
    for (const x of Array.isArray(tracker) ? tracker : []) {
        const t = trackerTime(x);
        if (!Number.isFinite(t)) continue;
        const sets = Math.max(1, num(x.sets));
        events.push({
            t,
            source: "tracker",
            id: `t:${String(x.exercise).toLowerCase()}`,
            name: x.exercise,
            cat: categorize(x.exercise),
            volume: trackerVolume(x),
            reps: sets * num(x.reps),
            seconds: num(x.reps) ? 0 : sets * num(x.time),
            score: null,
        });
    }
    events.sort((a, b) => a.t - b.t);

    const today = startOfDay(now);
    const byDay = new Map();
    for (const e of events) {
        e.day = dayKey(e.t);
        byDay.set(e.day, (byDay.get(e.day) || 0) + e.volume);
    }

    // Heatmap: 17 full weeks ending this week, Monday first.
    const WEEKS = 17;
    const monday = new Date(today);
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    const start = new Date(monday);
    start.setDate(start.getDate() - (WEEKS - 1) * 7);
    const heat = [];
    for (let w = 0; w < WEEKS; w += 1) {
        const col = [];
        for (let d = 0; d < 7; d += 1) {
            const day = new Date(start);
            day.setDate(start.getDate() + w * 7 + d);
            const key = dayKey(day);
            col.push({ key, date: day, value: byDay.get(key) || 0, future: day > today });
        }
        heat.push(col);
    }

    // Weekly volume by source, last 12 weeks (one pass over the events).
    const WK = 12;
    const weekly = [];
    const starts = [];
    for (let w = WK - 1; w >= 0; w -= 1) {
        const from = new Date(monday);
        from.setDate(from.getDate() - w * 7);
        starts.push(from.getTime());
        weekly.push({
            key: dayKey(from),
            label: from.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
            values: { repbot: 0, holdbot: 0, tracker: 0 },
            current: w === 0,
        });
    }
    const weekEnd = starts[WK - 1] + 7 * 864e5 + 36e5; // +1 h covers a DST shift
    for (const e of events) {
        if (e.t < starts[0] || e.t >= weekEnd) continue;
        let i = WK - 1;
        while (i > 0 && e.t < starts[i]) i -= 1;
        weekly[i].values[e.source] += e.volume;
    }

    // Form score trend: last 30 scored camera sessions.
    const scoreTrend = events
        .filter((e) => e.score != null)
        .slice(-30)
        .map((e) => ({ t: e.t, value: e.score, name: e.name, source: e.source }));

    // Training split by volume.
    const splitTotals = Object.fromEntries(SPLIT.map((s) => [s.key, 0]));
    let other = 0;
    for (const e of events) {
        if (e.cat in splitTotals) splitTotals[e.cat] += e.volume;
        else other += e.volume;
    }
    const split = SPLIT.map((s) => ({ ...s, value: splitTotals[s.key] }));

    // Top exercises by volume.
    const byEx = new Map();
    for (const e of events) {
        const cur = byEx.get(e.id) || { id: e.id, name: e.name, value: 0, sessions: 0 };
        cur.value += e.volume;
        cur.sessions += 1;
        byEx.set(e.id, cur);
    }
    const top = [...byEx.values()].sort((a, b) => b.value - a.value).slice(0, 6);

    // KPIs.
    const weekAgo = today.getTime() - 6 * 864e5;
    const twoWeeksAgo = weekAgo - 7 * 864e5;
    const volumeWeek = events.filter((e) => e.t >= weekAgo).reduce((n, e) => n + e.volume, 0);
    const volumePrev = events.filter((e) => e.t >= twoWeeksAgo && e.t < weekAgo).reduce((n, e) => n + e.volume, 0);
    const scores = scoreTrend.map((s) => s.value);
    const recentScores = scores.slice(-5);
    const olderScores = scores.slice(-10, -5);
    const avg = (a) => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null);

    let streak = 0;
    const cursor = new Date(today);
    if (!byDay.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
    while (byDay.has(dayKey(cursor))) {
        streak += 1;
        cursor.setDate(cursor.getDate() - 1);
    }
    let longest = 0;
    let run = 0;
    let prev = null;
    for (const key of [...byDay.keys()].sort()) {
        const d = new Date(`${key}T12:00:00`);
        run = prev && Math.round((d - prev) / 864e5) === 1 ? run + 1 : 1;
        longest = Math.max(longest, run);
        prev = d;
    }

    // Rhythm: last 30 days.
    const monthAgo = today.getTime() - 29 * 864e5;
    const recentDays = [...byDay.entries()].filter(([key]) => new Date(`${key}T12:00:00`).getTime() >= monthAgo);
    const best = [...byDay.entries()].sort((x, y) => y[1] - x[1])[0];
    const weekdayTotals = Array(7).fill(0);
    for (const [key, v] of byDay) weekdayTotals[new Date(`${key}T12:00:00`).getDay()] += v;
    const topWeekday = weekdayTotals.some(Boolean) ? weekdayTotals.indexOf(Math.max(...weekdayTotals)) : null;
    const rhythm = {
        days30: recentDays.length,
        perActiveDay: recentDays.length ? Math.round(recentDays.reduce((n, [, v]) => n + v, 0) / recentDays.length) : 0,
        bestDay: best ? { date: new Date(`${best[0]}T12:00:00`), value: best[1] } : null,
        topWeekday: topWeekday == null ? null : new Date(2024, 0, 7 + topWeekday).toLocaleDateString(undefined, { weekday: "long" }),
    };

    return {
        empty: events.length === 0,
        rhythm,
        events,
        heat,
        weekly,
        scoreTrend,
        split,
        other,
        top,
        recent: events.slice(-8).reverse(),
        kpis: {
            streak,
            longest,
            activeDays: byDay.size,
            sessions: events.length,
            volumeWeek,
            volumePrev,
            totalReps: events.reduce((n, e) => n + e.reps, 0),
            holdSeconds: Math.round(events.reduce((n, e) => n + e.seconds, 0)),
            avgScore: avg(scores),
            scoreDelta: recentScores.length && olderScores.length ? avg(recentScores) - avg(olderScores) : null,
        },
    };
}
