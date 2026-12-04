import { MOBILITY_TESTS } from "@motion/mobility.js";
import { buildInsights } from "@/features/workouts/insights";
import { treeSummary } from "@/features/rapidtree/skills";
import { metricFor } from "@/features/tracker/catalog";

/**
 * A short plain-text summary of the user's training for the coach (max ~600 chars).
 * Only sent when the user turns on "Use my training data".
 */
export function buildProfile({ log = [], tracker = [], treeProgress = {}, scans = [] }) {
    const ins = buildInsights(log, tracker);
    const k = ins.kpis;
    const parts = [];
    if (ins.empty) parts.push("No workouts logged yet.");
    else {
        parts.push(`Streak ${k.streak} days, ${k.activeDays} active days total, ${k.volumeWeek} volume points in the last 7 days.`);
        const split = ins.split.filter((s) => s.value).sort((a, b) => b.value - a.value);
        const total = split.reduce((n, s) => n + s.value, 0);
        if (total) parts.push(`Split: ${split.map((s) => `${s.label.toLowerCase()} ${Math.round((s.value / total) * 100)}%`).join(", ")}.`);
        if (k.avgScore != null) parts.push(`Average camera form score ${k.avgScore}/100.`);
    }
    const bests = new Map();
    for (const e of tracker) {
        const m = metricFor(e);
        if (!m.value) continue;
        const k = String(e.exercise).trim().toLowerCase();
        const prev = bests.get(k);
        if (!prev || m.value > prev.value) bests.set(k, { ...m, name: prev?.name || String(e.exercise).trim() });
    }
    const top = [...bests.values()].slice(-5);
    if (top.length) parts.push(`Recent bests: ${top.map((m) => `${m.name} ${m.value} ${m.unit}`).join(", ")}.`);
    const tree = treeSummary(treeProgress);
    const next = tree.cats.filter((c) => c.next).map((c) => `${c.next.title} (${c.next.goal})`);
    if (tree.done) parts.push(`RapidTree: ${tree.done}/${tree.total} skills done.`);
    if (next.length) parts.push(`Working toward: ${next.slice(0, 4).join(", ")}.`);
    const scan = scans.at(-1);
    if (scan?.tests) {
        const weakest = MOBILITY_TESTS.map((t) => ({ area: t.area, score: scan.tests[t.id]?.score })).filter((t) => t.score != null).sort((a, b) => a.score - b.score)[0];
        parts.push(`Mobility ${scan.overall}/100${weakest ? `, weakest: ${weakest.area.toLowerCase()}` : ""}.`);
    }
    return parts.join(" ").slice(0, 600);
}
