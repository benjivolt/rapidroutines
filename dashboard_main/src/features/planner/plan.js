import { EXERCISE_BY_ID } from "@motion/exercises.js";
import { HOLD_BY_ID } from "@motion/holds.js";

/*
 * Weekly program generator. A plan stores only its settings and a log of finished
 * sessions; every week's sessions are derived from those settings, so the same plan
 * always produces the same program and progression can be recomputed at any time.
 */

export const GOALS = [
    { id: "strength", label: "Strength", sets: 4, mul: 0.7, hold: 1.1, rest: 120 },
    { id: "muscle", label: "Muscle", sets: 4, mul: 1, hold: 1, rest: 75 },
    { id: "endurance", label: "Endurance", sets: 3, mul: 1.4, hold: 1.2, rest: 40 },
    { id: "general", label: "General fitness", sets: 3, mul: 1, hold: 1, rest: 60 },
];

export const LEVELS = [
    { id: 1, label: "Beginner", mul: 0.8 },
    { id: 2, label: "Intermediate", mul: 1 },
    { id: 3, label: "Advanced", mul: 1.25 },
];

export const EQUIPMENT = [
    { id: "bar", label: "Pull-up bar" },
    { id: "dumbbells", label: "Dumbbells" },
    { id: "bands", label: "Bands" },
    { id: "bench", label: "Bench or chair" },
];

export const LENGTHS = [20, 30, 45, 60];
const EXERCISES_PER_LENGTH = { 20: 4, 30: 5, 45: 6, 60: 7 };

/** Monday first, values are Date#getDay(). */
export const WEEKDAYS = [
    { dow: 1, short: "Mon", long: "Monday" },
    { dow: 2, short: "Tue", long: "Tuesday" },
    { dow: 3, short: "Wed", long: "Wednesday" },
    { dow: 4, short: "Thu", long: "Thursday" },
    { dow: 5, short: "Fri", long: "Friday" },
    { dow: 6, short: "Sat", long: "Saturday" },
    { dow: 0, short: "Sun", long: "Sunday" },
];

export const PHASES = ["Base", "Build", "Peak", "Deload"];

// [id, category, level, needs (any one of), base reps]. Holds use their own target time.
const LOAD = ["dumbbells", "bands"];
const POOL = [
    ["pushup", "push", 1, [], 10],
    ["widePushup", "push", 1, [], 10],
    ["diamondPushup", "push", 2, [], 8],
    ["pikePushup", "push", 2, [], 8],
    ["dip", "push", 2, ["bench"], 8],
    ["shoulderPress", "push", 1, LOAD, 10],
    ["tricepExtension", "push", 1, LOAD, 10],
    ["pullUp", "pull", 2, ["bar"], 5],
    ["invertedRow", "pull", 1, [], 8],
    ["bicepCurl", "pull", 1, LOAD, 10],
    ["lateralRaise", "pull", 1, LOAD, 12],
    ["squat", "legs", 1, [], 15],
    ["lunge", "legs", 1, [], 10],
    ["bulgarianSplitSquat", "legs", 2, ["bench"], 8],
    ["gluteBridge", "legs", 1, [], 15],
    ["sumoSquat", "legs", 1, [], 15],
    ["cossackSquat", "legs", 2, [], 6],
    ["jumpSquat", "legs", 2, [], 10],
    ["pistolSquat", "legs", 3, [], 4],
    ["hipHinge", "legs", 1, [], 12],
    ["calfRaise", "legs", 1, [], 20],
    ["legRaise", "core", 1, [], 10],
    ["hangingLegRaise", "core", 2, ["bar"], 8],
    ["vUp", "core", 2, [], 10],
    ["sitUp", "core", 1, [], 15],
    ["russianTwist", "core", 1, [], 12],
    ["mountainClimber", "cardio", 1, [], 20],
    ["burpee", "cardio", 2, [], 10],
    ["jumpingJack", "cardio", 1, [], 30],
    ["highKnees", "cardio", 1, [], 20],
    ["plank", "hold", 1, []],
    ["hollowBody", "hold", 1, []],
    ["wallSit", "hold", 1, []],
    ["sidePlank", "hold", 1, []],
    ["deadHang", "hold", 1, ["bar"]],
    ["lSit", "hold", 2, []],
    ["handstand", "hold", 3, []],
    ["frontLever", "hold", 3, ["bar"]],
    ["planche", "hold", 3, []],
]
    .map(([id, category, level, needs, base]) => {
        const hold = HOLD_BY_ID[id];
        const ex = EXERCISE_BY_ID[id];
        if (!hold && !ex) return null;
        return {
            id,
            category,
            level,
            needs,
            kind: hold ? "hold" : "rep",
            name: (hold || ex).name,
            base: hold ? hold.target : base,
            sides: ex?.sides === "each",
        };
    })
    .filter(Boolean);

export const POOL_BY_ID = Object.fromEntries(POOL.map((p) => [p.id, p]));

// The order in which each kind of day fills its slots. Sessions take the first N slots
// that have an exercise available, so shorter sessions keep the most important work.
const TEMPLATES = {
    full: { label: "Full body", slots: ["legs", "push", "pull", "core", "hold", "legs", "push", "cardio", "pull"] },
    upper: { label: "Upper body", slots: ["push", "pull", "push", "pull", "hold", "core", "push", "pull"] },
    lower: { label: "Lower body", slots: ["legs", "legs", "core", "legs", "hold", "cardio", "legs", "core"] },
    push: { label: "Push", slots: ["push", "push", "push", "hold", "core", "push", "cardio"] },
    pull: { label: "Pull", slots: ["pull", "pull", "core", "pull", "hold", "core", "pull"] },
    legs: { label: "Legs", slots: ["legs", "legs", "legs", "core", "hold", "legs", "cardio"] },
    conditioning: { label: "Conditioning", slots: ["cardio", "legs", "push", "cardio", "core", "hold", "cardio", "pull"] },
};

const SPLITS = {
    1: ["full"],
    2: ["full", "full"],
    3: ["full", "full", "full"],
    4: ["upper", "lower", "upper", "lower"],
    5: ["push", "pull", "legs", "upper", "lower"],
    6: ["push", "pull", "legs", "push", "pull", "legs"],
    7: ["push", "pull", "legs", "conditioning", "push", "pull", "legs"],
};

const LETTERS = ["A", "B", "C"];

export const DEFAULT_SETTINGS = { goal: "general", level: 1, days: [1, 3, 5], minutes: 30, equipment: [] };

const DAY_MS = 86400000;
export const isoDay = (d = new Date()) => {
    const x = new Date(d);
    return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};
const localDate = (iso) => new Date(`${iso}T00:00:00`);

/** Monday of the week that contains `d`. */
export function mondayOf(d = new Date()) {
    const x = new Date(d);
    x.setHours(0, 0, 0, 0);
    x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
    return x;
}

/** Zero-based week of the plan that contains `d`. */
export function weekIndexOf(plan, d = new Date()) {
    return Math.max(0, Math.round((mondayOf(d) - mondayOf(localDate(plan.start))) / (7 * DAY_MS)));
}

export const phaseOf = (week) => PHASES[week % 4];

const available = (p, settings) => p.level <= settings.level && (!p.needs.length || p.needs.some((n) => settings.equipment.includes(n)));

/** Training days in the week's order (Monday first). */
export const orderedDays = (days) => WEEKDAYS.filter((w) => days.includes(w.dow)).map((w) => w.dow);

/** Sets, reps or seconds and rest for one exercise in a given week. */
export function prescribe(p, settings, week) {
    const goal = GOALS.find((g) => g.id === settings.goal) || GOALS[3];
    const lvl = LEVELS.find((l) => l.id === settings.level) || LEVELS[0];
    const phase = week % 4;
    const block = Math.floor(week / 4);
    const deload = phase === 3;
    const sets = Math.max(2, goal.sets - (settings.minutes <= 20 ? 1 : 0) - (deload ? 1 : 0));
    // Harder moves than the athlete's level get fewer reps, easier ones a few more.
    const fit = p.level < settings.level ? 1.2 : 1;
    if (p.kind === "hold") {
        const grow = deload ? 0.8 : 1 + 0.1 * phase + 0.15 * block;
        const seconds = Math.max(10, Math.round((p.base * goal.hold * lvl.mul * grow * fit) / 5) * 5);
        return { sets, seconds, rest: Math.max(45, goal.rest) };
    }
    const start = Math.max(3, Math.round(p.base * goal.mul * lvl.mul * fit));
    const reps = deload ? Math.max(3, start - 2) : start + phase + 2 * block;
    return { sets, reps, rest: goal.rest };
}

/** The sessions of one week of the plan: [{ dow, focus, label, items: [...] }]. */
export function buildWeek(settings, week = 0) {
    const days = orderedDays(settings.days);
    const split = SPLITS[Math.min(7, Math.max(1, days.length))] || [];
    const count = EXERCISES_PER_LENGTH[settings.minutes] || 5;
    const seen = {};
    return days.map((dow, i) => {
        const focus = settings.goal === "endurance" && split[i] === "full" && i === days.length - 1 && days.length > 2 ? "conditioning" : split[i];
        const variant = (seen[focus] = (seen[focus] ?? -1) + 1);
        const slots = [...TEMPLATES[focus].slots];
        if (settings.goal === "endurance" && !slots.slice(0, 3).includes("cardio")) slots.splice(2, 0, "cardio");
        const used = new Set();
        const perCat = {};
        const items = [];
        for (const cat of slots) {
            if (items.length >= count) break;
            const options = POOL.filter((p) => p.category === cat && !used.has(p.id) && available(p, settings)).sort((a, b) => b.level - a.level);
            if (!options.length) continue;
            const k = (perCat[cat] = (perCat[cat] ?? -1) + 1);
            const pick = options[(variant * 2 + k) % options.length];
            used.add(pick.id);
            items.push({ id: pick.id, name: pick.name, kind: pick.kind, category: pick.category, sides: pick.sides, ...prescribe(pick, settings, week) });
        }
        const repeats = split.filter((f) => f === focus).length > 1;
        return {
            dow,
            focus,
            label: `${TEMPLATES[focus].label}${repeats ? ` ${LETTERS[variant] || variant + 1}` : ""}`,
            items,
            minutes: estimateMinutes(items),
        };
    });
}

/** About how long a session takes: 40 s per set of reps (or the hold), plus rest, plus warm-up. */
export function estimateMinutes(items) {
    const sec = items.reduce((n, it) => n + it.sets * ((it.kind === "hold" ? it.seconds : 40) * (it.sides ? 2 : 1) + it.rest) - it.rest, 0);
    return Math.round(sec / 60 + 5);
}

/** The scheduled date of a session in a given plan week. */
export function sessionDate(plan, week, dow) {
    const d = mondayOf(localDate(plan.start));
    d.setDate(d.getDate() + week * 7 + ((dow + 6) % 7));
    return d;
}

/** Sessions scheduled from the plan's first day up to and including today, and how many were done. */
export function adherence(plan, now = new Date()) {
    const startDay = localDate(plan.start);
    const today = new Date(now);
    today.setHours(23, 59, 59, 999);
    let scheduled = 0;
    for (let d = new Date(startDay); d <= today; d.setDate(d.getDate() + 1)) if (plan.days.includes(d.getDay())) scheduled += 1;
    const doneDays = new Set((plan.log || []).map((l) => l.date));
    return { scheduled, done: doneDays.size, rate: scheduled ? Math.min(100, Math.round((doneDays.size / scheduled) * 100)) : null };
}

/** A fresh plan from settings, starting this week. */
export function createPlan(settings, now = new Date()) {
    return { version: 1, ...settings, start: isoDay(now), created: new Date(now).toISOString(), log: [] };
}

/** Format a target: "3 × 12", "3 × 10 each side", "3 × 0:45". */
export function targetText(it) {
    const per = it.kind === "hold" ? clock(it.seconds) : `${it.reps}`;
    return `${it.sets} × ${per}${it.sides ? " each side" : ""}`;
}

export const clock = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
