import { EXERCISES } from "@motion/exercises.js";
import { HOLDS } from "@motion/holds.js";

const LEGACY = [
    "Push-ups", "Pull-ups", "Squats", "Dips", "Planks", "Burpees", "Jump Rope", "Deadlifts", "Bench Press", "Tuck Planche", "Straddle Planche",
    "Crow Pose", "Frog Pose", "Front Lever", "Muscle Ups", "Pistol Squats", "Dragon Squats", "One Arm Push-ups", "Clap Push-ups", "Back Lever",
    "Pike Press", "Dragon Flag", "Human Flag", "Side Plank", "Inverted Rows", "Ring Dips", "Leg Raises", "Barbell Rows", "Chin-ups",
    "Incline Push-ups", "Hip Thrusts", "Tricep Dips", "Wall Sit", "Superman Hold", "Jumping Lunges", "Mountain Climbers", "Glute Bridges",
    "Box Jumps", "Squat Jumps", "Archer Pull-ups", "Archer Push-ups", "Wide Push-ups", "Decline Push-ups", "Handstand Push-ups",
    "Bulgarian Split Squats", "Wall Walks", "Planche Push-ups", "L-sit Hold", "V-sit Hold",
];
const GYM = ["Back Squat", "Front Squat", "Overhead Press", "Romanian Deadlift", "Lat Pulldown", "Seated Cable Row", "Leg Press", "Dumbbell Press", "Kettlebell Swing", "Farmer Carry", "Running", "Cycling", "Rowing Machine"];

/** Suggestions for the exercise field, de-duplicated case-insensitively. */
export const EXERCISE_OPTIONS = [...new Map([...LEGACY, ...EXERCISES.map((e) => e.name), ...HOLDS.map((h) => h.name), ...GYM].map((n) => [n.toLowerCase(), n])).values()].sort((a, b) =>
    a.localeCompare(b),
);

const TIMED = /plank|hold|lever|planche$|crow|frog|flag|wall sit|hang|handstand$|l-?sit|v-?sit|running|cycling|rowing machine|jump rope|carry/i;
/** Whether an exercise is usually logged by time rather than reps. */
export const isTimed = (name = "") => TIMED.test(name) && !/push-?up|pull-?up|press|row(s)?$/i.test(name);

export const TEMPLATES = [
    { id: "push", label: "Push day", items: [["Push-ups", 3, 12], ["Dips", 3, 10], ["Pike Press", 3, 8], ["Diamond Push-Up", 3, 10]] },
    { id: "pull", label: "Pull day", items: [["Pull-ups", 4, 6], ["Inverted Rows", 3, 10], ["Chin-ups", 3, 6], ["Dead Hang", 3, 0, 40]] },
    { id: "legs", label: "Leg day", items: [["Squats", 4, 15], ["Bulgarian Split Squats", 3, 10], ["Glute Bridges", 3, 15], ["Calf Raise", 3, 20]] },
    { id: "core", label: "Core", items: [["Hanging Leg Raise", 3, 10], ["Planks", 3, 0, 60], ["Russian Twist", 3, 20], ["Hollow Body Hold", 3, 0, 30]] },
    { id: "full", label: "Full body", items: [["Burpees", 3, 10], ["Push-ups", 3, 15], ["Squats", 3, 20], ["Pull-ups", 3, 6], ["Planks", 2, 0, 45]] },
];

const LB_TO_KG = 0.45359237;
const num = (v) => {
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : 0;
};

/** Load in kg (0 for bodyweight). */
export function loadKg(e) {
    if (!e.weight || e.weight === "Bodyweight") return 0;
    const w = num(e.weight);
    return e.weightUnit === "lbs" ? w * LB_TO_KG : w;
}

/** Estimated one-rep max (Epley), kg. Only for weighted sets of 1–12 reps. */
export function e1rm(e) {
    const w = loadKg(e);
    const r = num(e.reps);
    if (!w || !r || r > 12) return 0;
    return r === 1 ? w : w * (1 + r / 30);
}

/** The headline metric for an entry, used for PRs and progress charts. */
export function metricFor(e) {
    if (loadKg(e) && num(e.reps)) return { kind: "e1rm", value: Math.round(e1rm(e) || loadKg(e)), unit: "kg e1RM" };
    if (num(e.reps)) return { kind: "reps", value: num(e.reps), unit: "reps" };
    if (num(e.time)) return { kind: "time", value: num(e.time), unit: "s" };
    return { kind: "none", value: 0, unit: "" };
}

const key = (name) => String(name || "").trim().toLowerCase();

/** Ids of entries that set a new best for their exercise at the time they were logged. */
export function findPRs(entries) {
    const sorted = [...entries].sort((a, b) => String(a.date).localeCompare(String(b.date)) || String(a.timestamp).localeCompare(String(b.timestamp)));
    const best = new Map();
    const prs = new Set();
    for (const e of sorted) {
        const m = metricFor(e);
        if (!m.value) continue;
        const k = `${key(e.exercise)}|${m.kind}`;
        const prev = best.get(k);
        if (prev != null && m.value > prev) prs.add(e.id);
        if (prev == null || m.value > prev) best.set(k, m.value);
    }
    return prs;
}

/** Best metric for one exercise, per day, oldest first. */
export function progressFor(entries, name) {
    const k = key(name);
    const byDay = new Map();
    let unit = "";
    for (const e of entries) {
        if (key(e.exercise) !== k) continue;
        const m = metricFor(e);
        if (!m.value) continue;
        unit = m.unit;
        byDay.set(e.date, Math.max(byDay.get(e.date) || 0, m.value));
    }
    return { unit, points: [...byDay.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, value]) => ({ date, value })) };
}

/** Sets × reps (or sets × seconds / 10) and lifted tonnage for an entry. */
export function entryVolume(e) {
    const sets = Math.max(1, num(e.sets));
    return { points: num(e.reps) ? sets * num(e.reps) : Math.round((sets * num(e.time)) / 10), tonnage: sets * num(e.reps) * loadKg(e) };
}

export function toCsv(entries) {
    const cols = ["date", "exercise", "sets", "reps", "time", "weight", "weightUnit", "rpe", "notes"];
    const esc = (v) => {
        const s = v == null ? "" : String(v);
        return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    return [cols.join(","), ...entries.map((e) => cols.map((c) => esc(e[c])).join(","))].join("\n");
}

/** Local date as YYYY-MM-DD, optionally offset by whole days. */
export const todayIso = (offsetDays = 0) => {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
