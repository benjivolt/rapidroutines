import { EXERCISE_BY_ID } from "@motion/exercises.js";
import { HOLD_BY_ID } from "@motion/holds.js";

// Saved log entries stay small: the server caps each user's log at 256 KB, so detailed
// per-frame data is kept only in this browser (last session) and not uploaded.
export const MAX_LOG_ENTRIES = 400;

const LEGACY_NAMES = {
    bicepCurl: "Bicep Curl",
    squat: "Squat",
    pushup: "Push-Up",
    shoulderPress: "Shoulder Press",
    tricepExtension: "Tricep Extension",
    lunge: "Lunge",
    russianTwist: "Russian Twist",
};

export function exerciseName(id) {
    return EXERCISE_BY_ID[id]?.name || HOLD_BY_ID[id]?.name || LEGACY_NAMES[id] || humanize(id);
}

const humanize = (id = "") =>
    String(id)
        .replace(/([a-z])([A-Z])/g, "$1 $2")
        .replace(/^./, (c) => c.toUpperCase());

export function repEntry(summary, extra = {}) {
    return {
        exerciseType: summary.exerciseType,
        count: summary.reps,
        source: "repbot",
        score: summary.score,
        partials: summary.partials,
        durationSec: summary.durationSec,
        tempo: summary.tempo,
        sides: summary.sides || undefined,
        faults: summary.faults.slice(0, 3).map((f) => f.id),
        ...extra,
    };
}

export function holdEntry(summary) {
    return {
        exerciseType: summary.exerciseType,
        count: 1,
        mode: "hold",
        source: "holdbot",
        seconds: summary.seconds,
        bestStreak: summary.bestStreak,
        score: summary.score,
        level: summary.level || undefined,
        breaks: summary.breaks?.length ?? 0,
        steadiness: summary.steadiness ?? undefined,
    };
}

const dayKey = (d) => {
    const x = new Date(d);
    return `${x.getFullYear()}-${x.getMonth() + 1}-${x.getDate()}`;
};

/** Aggregate stats for the dashboard from the saved exercise log. */
export function computeStats(entries, now = new Date()) {
    const list = Array.isArray(entries) ? entries : [];
    const days = [];
    for (let i = 13; i >= 0; i -= 1) {
        const d = new Date(now);
        d.setHours(0, 0, 0, 0);
        d.setDate(d.getDate() - i);
        days.push({ key: dayKey(d), label: d.toLocaleDateString(undefined, { weekday: "narrow" }), value: 0, today: i === 0 });
    }
    const byKey = Object.fromEntries(days.map((d) => [d.key, d]));
    const active = new Set();
    let reps = 0;
    let holdSeconds = 0;
    let scoreSum = 0;
    let scoreN = 0;
    const weekAgo = now.getTime() - 7 * 864e5;
    let repsThisWeek = 0;
    const bests = {};

    for (const e of list) {
        const t = new Date(e.timestamp).getTime();
        if (!Number.isFinite(t)) continue;
        const k = dayKey(t);
        active.add(k);
        const isHold = e.mode === "hold";
        const n = isHold ? 0 : Number(e.count) || 0;
        reps += n;
        if (isHold) holdSeconds += Number(e.seconds) || 0;
        if (t >= weekAgo) repsThisWeek += n;
        if (byKey[k]) byKey[k].value += isHold ? Math.round((Number(e.seconds) || 0) / 10) : n;
        if (Number.isFinite(e.score)) {
            scoreSum += e.score;
            scoreN += 1;
        }
        const metric = isHold ? Number(e.seconds) || 0 : n;
        const prev = bests[e.exerciseType];
        if (!prev || metric > prev.value) bests[e.exerciseType] = { value: metric, unit: isHold ? "s" : "reps", timestamp: e.timestamp };
    }

    // Streak: consecutive days with activity ending today (or yesterday, so today isn't "lost" yet).
    let streak = 0;
    const cursor = new Date(now);
    cursor.setHours(0, 0, 0, 0);
    if (!active.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
    while (active.has(dayKey(cursor))) {
        streak += 1;
        cursor.setDate(cursor.getDate() - 1);
    }

    return {
        totalReps: reps,
        repsThisWeek,
        holdSeconds: Math.round(holdSeconds),
        sessions: list.length,
        avgScore: scoreN ? Math.round(scoreSum / scoreN) : null,
        streak,
        activeDays: active.size,
        days: days.slice(-14),
        bests: Object.entries(bests)
            .map(([id, b]) => ({ id, name: exerciseName(id), ...b }))
            .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)),
    };
}

const LAST_KEY = "rr:last-session";
export function saveLastSession(kind, data) {
    try {
        localStorage.setItem(`${LAST_KEY}:${kind}`, JSON.stringify({ ...data, savedAt: Date.now() }));
    } catch {
        /* storage full or blocked */
    }
}
export function loadLastSession(kind) {
    try {
        return JSON.parse(localStorage.getItem(`${LAST_KEY}:${kind}`) || "null");
    } catch {
        return null;
    }
}
