import { MOBILITY_TESTS } from "@motion/mobility.js";

/**
 * A sample athlete's last twelve weeks, shown on the dashboard before sign-in so every chart has
 * something real to draw. Entries have the exact shape RepBot and HoldBot save, so the charts
 * and the coach's notes run through the same code they use for your own sets.
 */

const DAY = 864e5;

/** Deterministic, so the sample looks the same on every visit. */
function rng(seed) {
    let s = seed >>> 0;
    return () => {
        s = (s + 0x6d2b79f5) >>> 0;
        let t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// Which days of the week the athlete trains (0 = Sunday), and what each day holds.
const PLAN = {
    1: ["pushup", "squat", "plank"],
    2: ["pullUp", "lunge", "hollowBody"],
    4: ["pushup", "squat", "gluteBridge"],
    6: ["pullUp", "pushup", "plank", "lunge"],
};

const lerp = (a, b, t) => a + (b - a) * t;

function repSet(id, p, r, at) {
    // p runs 0 → 1 across the six weeks: more reps, form that holds longer, higher scores.
    const base = {
        pushup: { reps: [11, 17], held: [6, 13], score: [72, 88], fault: "hipsSag" },
        squat: { reps: [15, 21], held: [9, 17], score: [76, 90], fault: "kneesCave", depth: [0.82, 0.95] },
        pullUp: { reps: [5, 8], held: [4, 7], score: [70, 83], fault: "kipping" },
        lunge: { reps: [10, 14], held: [8, 12], score: [74, 86], fault: "splitStance" },
        gluteBridge: { reps: [14, 18], held: [12, 18], score: [80, 91] },
    }[id];
    const count = Math.round(lerp(base.reps[0], base.reps[1], p) + (r() - 0.5) * 2);
    const heldTo = Math.min(count, Math.round(lerp(base.held[0], base.held[1], p) + (r() - 0.5) * 2));
    // Most habits fade: early sessions show the fault most of the time, later ones rarely.
    // Knees caving in the squat hangs on, so the coach still has something to watch.
    const faulty = base.fault && r() < (id === "squat" ? lerp(0.9, 0.75, p) : lerp(0.85, 0.2, p));
    return {
        exerciseType: id,
        count,
        source: "repbot",
        score: Math.round(lerp(base.score[0], base.score[1], p) + (r() - 0.5) * 4),
        heldTo,
        depth: base.depth ? Math.round(lerp(base.depth[0], base.depth[1], p) * 100) / 100 : undefined,
        durationSec: Math.round(count * lerp(2.6, 2.3, p)),
        faults: faulty ? [base.fault] : [],
        timestamp: new Date(at).toISOString(),
    };
}

function holdSet(id, p, r, at) {
    const base = { plank: [32, 58], hollowBody: [18, 34] }[id];
    const seconds = Math.round(lerp(base[0], base[1], p) + (r() - 0.5) * 4);
    return {
        exerciseType: id,
        count: 1,
        mode: "hold",
        source: "holdbot",
        seconds,
        bestStreak: seconds,
        score: Math.round(lerp(74, 89, p) + (r() - 0.5) * 4),
        breaks: r() < lerp(0.6, 0.15, p) ? 1 : 0,
        timestamp: new Date(at).toISOString(),
    };
}

/** Twelve weeks of sets ending today. */
export function sampleLog(now = Date.now()) {
    const r = rng(20261206);
    const today = new Date(now);
    today.setHours(0, 0, 0, 0);
    const out = [];
    const span = 83;
    for (let d = span; d >= 0; d -= 1) {
        const day = new Date(today.getTime() - d * DAY);
        let moves = PLAN[day.getDay()];
        // A week off in the middle, a missed day later, and the last three days always trained.
        if ((d >= 45 && d <= 51) || d === 24) moves = null;
        if (d <= 2) moves = PLAN[day.getDay()] ?? ["pushup", "squat", "plank"];
        if (!moves) continue;
        const p = 1 - d / span;
        // Today's sets finished an hour ago; other days in the early evening.
        let at = d === 0 ? now - 3600e3 - moves.length * 6 * 60e3 : day.getTime() + (17.5 + r() * 2) * 3600e3;
        for (const id of moves) {
            out.push(id === "plank" || id === "hollowBody" ? holdSet(id, p, r, at) : repSet(id, p, r, at));
            at += (4 + r() * 4) * 60e3;
        }
    }
    return out.filter((e) => Date.parse(e.timestamp) <= now);
}

/** Two mobility scans three weeks apart; the later one shows the hamstrings opening up. */
export function sampleScans(now = Date.now()) {
    const first = { overheadReach: 71, straightLegRaise: 48, forwardFold: 52, deepSquat: 66, sideBend: 74, ankleDorsiflexion: 58 };
    const second = { overheadReach: 74, straightLegRaise: 61, forwardFold: 60, deepSquat: 70, sideBend: 75, ankleDorsiflexion: 63 };
    const scan = (scores, at) => {
        const tests = Object.fromEntries(MOBILITY_TESTS.map((t) => [t.id, { score: scores[t.id] ?? 60 }]));
        const vals = Object.values(tests).map((t) => t.score);
        return { overall: Math.round(vals.reduce((a, b) => a + b, 0) / vals.length), tests, timestamp: new Date(at).toISOString() };
    };
    return [scan(first, now - 24 * DAY), scan(second, now - 3 * DAY)];
}

/** The debrief the sample athlete got after yesterday's push-ups. */
export function sampleNextUp(now = Date.now()) {
    return {
        kind: "rep",
        id: "pushup",
        name: "Push-Up",
        at: now - 3600e3,
        to: "/repbot?exercise=pushup",
        d: {
            headline: "Form held to rep 13 of 17",
            next: { text: "Next set: 15 reps. Stop at the first rep where your hips drop." },
            focus: { text: "Squeeze your glutes so your hips stay level with your shoulders." },
        },
    };
}
