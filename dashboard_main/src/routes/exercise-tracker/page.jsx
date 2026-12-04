import { useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import PropTypes from "prop-types";
import { CalendarDays, Copy, Download, Dumbbell, Plus, Search, Trash2, Trophy, X } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { LineChart } from "@/components/charts/line-chart";
import { StackedColumns } from "@/components/charts/stacked-columns";
import { EmptyChart } from "@/components/charts/kit";
import { useAuth } from "@/contexts/auth-context";
import { useTracker } from "@/contexts/tracker-context";
import { SPLIT, categorize } from "@/features/workouts/insights";
import { EXERCISE_OPTIONS, TEMPLATES, entryVolume, findPRs, isTimed, metricFor, progressFor, toCsv, todayIso } from "@/features/tracker/catalog";
import { Footer } from "@/layouts/footer";
import { cn } from "@/utils/cn";

const blankRow = (exercise = "") => ({ key: Math.random().toString(36).slice(2), exercise, sets: 3, reps: "", time: "", weight: "", rpe: "" });

const fmtDate = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });

function describe(e) {
    const parts = [`${e.sets || 1} ×`];
    parts.push(Number(e.reps) ? `${e.reps}` : `${e.time || 0} s`);
    if (e.weight && e.weight !== "Bodyweight") parts.push(`@ ${e.weight} ${e.weightUnit}`);
    return parts.join(" ");
}

function Row({ row, unit, onChange, onRemove, canRemove }) {
    const timed = isTimed(row.exercise);
    const set = (k) => (ev) => onChange({ ...row, [k]: ev.target.value });
    return (
        <div className="grid grid-cols-6 items-end gap-2 rounded-xl bg-slate-50 p-2.5 sm:grid-cols-12">
            <label className="col-span-6 sm:col-span-4">
                <span className="mb-1 block text-[11px] font-medium text-slate-500">Exercise</span>
                <input className="field h-10" list="tracker-exercises" value={row.exercise} onChange={set("exercise")} placeholder="e.g. Pull-ups" required />
            </label>
            <label className="col-span-2 sm:col-span-2">
                <span className="mb-1 block text-[11px] font-medium text-slate-500">Sets</span>
                <input className="field h-10 tabular-nums" type="number" min="1" max="50" value={row.sets} onChange={set("sets")} />
            </label>
            {timed ? (
                <label className="col-span-2 sm:col-span-2">
                    <span className="mb-1 block text-[11px] font-medium text-slate-500">Seconds</span>
                    <input className="field h-10 tabular-nums" type="number" min="1" max="3600" value={row.time} onChange={set("time")} />
                </label>
            ) : (
                <label className="col-span-2 sm:col-span-2">
                    <span className="mb-1 block text-[11px] font-medium text-slate-500">Reps</span>
                    <input className="field h-10 tabular-nums" type="number" min="1" max="500" value={row.reps} onChange={set("reps")} />
                </label>
            )}
            <label className="col-span-2 sm:col-span-2">
                <span className="mb-1 block text-[11px] font-medium text-slate-500">Load ({unit})</span>
                <input className="field h-10 tabular-nums" type="number" min="0" step="0.5" value={row.weight} onChange={set("weight")} placeholder="BW" />
            </label>
            <label className="col-span-3 sm:col-span-1">
                <span className="mb-1 block text-[11px] font-medium text-slate-500">RPE</span>
                <input className="field h-10 px-2 tabular-nums" type="number" min="1" max="10" value={row.rpe} onChange={set("rpe")} />
            </label>
            <div className="col-span-3 flex justify-end sm:col-span-1">
                <button type="button" onClick={onRemove} disabled={!canRemove} className="btn-ghost h-10 disabled:opacity-30" aria-label="Remove exercise">
                    <X className="h-4 w-4" />
                </button>
            </div>
        </div>
    );
}

Row.propTypes = { row: PropTypes.object.isRequired, unit: PropTypes.string, onChange: PropTypes.func, onRemove: PropTypes.func, canRemove: PropTypes.bool };

const ExerciseTrackerPage = () => {
    const { isAuthenticated } = useAuth();
    const { entries, loading, addEntries, removeEntries } = useTracker();
    const location = useLocation();
    const [rows, setRows] = useState(() => {
        const prefill = location.state?.prefill;
        return Array.isArray(prefill) && prefill.length ? prefill.slice(0, 12).map((n) => blankRow(String(n))) : [blankRow()];
    });
    const [date, setDate] = useState(todayIso());
    const [unit, setUnit] = useState(() => localStorage.getItem("rr:weight-unit") || "kg");
    const [notes, setNotes] = useState("");
    const [toast, setToast] = useState(null);
    const [query, setQuery] = useState("");
    const [pick, setPick] = useState(null);
    const [showAll, setShowAll] = useState(false);

    const prs = useMemo(() => findPRs(entries), [entries]);
    const names = useMemo(() => {
        // One entry per exercise regardless of case; show the first spelling used.
        const count = new Map();
        for (const e of entries) {
            const k = String(e.exercise).trim().toLowerCase();
            const cur = count.get(k) || { name: String(e.exercise).trim(), n: 0 };
            cur.n += 1;
            count.set(k, cur);
        }
        return [...count.values()].sort((a, b) => b.n - a.n).map((c) => c.name);
    }, [entries]);
    const selected = pick && names.includes(pick) ? pick : names[0];
    const progress = useMemo(() => (selected ? progressFor(entries, selected) : { points: [], unit: "" }), [entries, selected]);

    const stats = useMemo(() => {
        const since = todayIso(-6);
        const week = entries.filter((e) => e.date >= since);
        const sinceMonth = todayIso(-29);
        return {
            workouts: new Set(week.map((e) => e.date)).size,
            sets: week.reduce((n, e) => n + (Number(e.sets) || 1), 0),
            tonnage: Math.round(week.reduce((n, e) => n + entryVolume(e).tonnage, 0)),
            prsMonth: entries.filter((e) => prs.has(e.id) && e.date >= sinceMonth).length,
        };
    }, [entries, prs]);

    const weekly = useMemo(() => {
        const monday = new Date();
        monday.setHours(0, 0, 0, 0);
        monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
        const cols = [];
        for (let w = 7; w >= 0; w -= 1) {
            const from = new Date(monday);
            from.setDate(from.getDate() - w * 7);
            const to = new Date(from);
            to.setDate(to.getDate() + 7);
            const values = Object.fromEntries(SPLIT.map((s) => [s.key, 0]));
            for (const e of entries) {
                const d = new Date(`${e.date}T12:00:00`);
                if (d >= from && d < to) {
                    const c = categorize(e.exercise);
                    if (c in values) values[c] += entryVolume(e).points;
                }
            }
            cols.push({ key: from.toISOString(), label: from.toLocaleDateString(undefined, { month: "short", day: "numeric" }), values, current: w === 0 });
        }
        return cols;
    }, [entries]);

    const history = useMemo(() => {
        const q = query.trim().toLowerCase();
        const list = [...entries]
            .filter((e) => !q || String(e.exercise).toLowerCase().includes(q))
            .sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.timestamp).localeCompare(String(a.timestamp)));
        const groups = [];
        for (const e of list) {
            if (groups.at(-1)?.date !== e.date) groups.push({ date: e.date, items: [] });
            groups.at(-1).items.push(e);
        }
        return groups;
    }, [entries, query]);
    const shownGroups = showAll ? history : history.slice(0, 6);

    const flash = (msg, tone = "ok") => {
        setToast({ msg, tone });
        setTimeout(() => setToast(null), 3500);
    };

    const setUnitPersist = (u) => {
        setUnit(u);
        localStorage.setItem("rr:weight-unit", u);
    };

    const loadTemplate = (t) =>
        setRows(t.items.map(([exercise, sets, reps, time]) => ({ ...blankRow(exercise), sets, reps: reps || "", time: time || "" })));

    const repeatLast = () => {
        if (!entries.length) return;
        const lastDate = [...entries].sort((a, b) => String(b.date).localeCompare(String(a.date)))[0].date;
        const items = entries.filter((e) => e.date === lastDate);
        setRows(items.map((e) => ({ ...blankRow(e.exercise), sets: e.sets, reps: e.reps || "", time: e.time || "", weight: e.weight === "Bodyweight" ? "" : e.weight, rpe: e.rpe || "" })));
    };

    const save = async (ev) => {
        ev.preventDefault();
        const valid = rows.filter((r) => r.exercise.trim() && (Number(r.reps) > 0 || Number(r.time) > 0));
        if (!valid.length) return flash("Add an exercise with reps or seconds.", "warn");
        const items = valid.map((r) => ({
            exercise: r.exercise.trim(),
            sets: String(Math.max(1, Number(r.sets) || 1)),
            reps: Number(r.reps) > 0 ? String(r.reps) : "",
            time: Number(r.time) > 0 ? String(r.time) : "",
            weight: Number(r.weight) > 0 ? String(r.weight) : "Bodyweight",
            weightUnit: unit,
            rpe: Number(r.rpe) > 0 ? Number(r.rpe) : undefined,
            notes: notes.trim() || undefined,
            date,
        }));
        const ok = await addEntries(items);
        if (!ok) return flash("Could not save. Check your connection and try again.", "warn");
        const newPRs = findPRs([...entries, ...items.map((it, i) => ({ ...it, id: `new-${i}` }))]);
        const hits = items.filter((_, i) => newPRs.has(`new-${i}`));
        flash(hits.length ? `Saved. New PR: ${hits.map((h) => `${h.exercise} (${metricFor(h).value} ${metricFor(h).unit})`).join(", ")}` : `Saved ${items.length} ${items.length === 1 ? "exercise" : "exercises"}.`);
        setRows([blankRow()]);
        setNotes("");
    };

    const remove = async (e) => {
        if (!window.confirm(`Delete ${e.exercise} on ${fmtDate(e.date)}?`)) return;
        if (!(await removeEntries([e.id]))) flash("Could not delete. Try again.", "warn");
    };

    const exportCsv = () => {
        const blob = new Blob([toCsv(entries)], { type: "text/csv" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `rapidroutines-log-${todayIso()}.csv`;
        a.click();
        URL.revokeObjectURL(a.href);
    };

    return (
        <div className="flex flex-col gap-5">
            <PageHeader
                eyebrow="Plan & progress"
                title="Exercise Tracker"
                description={isAuthenticated ? "Log any workout. PRs are detected automatically." : "Log any workout. Saved in this browser until you sign in."}
                actions={
                    entries.length > 0 && (
                        <button type="button" onClick={exportCsv} className="btn-secondary">
                            <Download className="h-4 w-4" /> Export CSV
                        </button>
                    )
                }
            />

            {toast && (
                <div role="status" className={cn("fixed bottom-4 right-4 z-50 max-w-sm rounded-xl px-4 py-3 text-sm font-medium shadow-lg animate-cue-in", toast.tone === "ok" ? "bg-slate-900 text-white" : "bg-amber-100 text-amber-900")}>
                    {toast.msg.includes("PR") && <Trophy className="mr-1.5 inline h-4 w-4 text-amber-400" />}
                    {toast.msg}
                </div>
            )}

            <datalist id="tracker-exercises">
                {[...new Set([...names, ...EXERCISE_OPTIONS])].map((n) => (
                    <option key={n} value={n} />
                ))}
            </datalist>

            <form onSubmit={save} className="panel p-5 animate-rise-in">
                <div className="mb-4 flex flex-wrap items-center gap-2">
                    <h2 className="mr-auto font-semibold">Log a workout</h2>
                    <label className="flex items-center gap-2 text-sm text-slate-600">
                        <CalendarDays className="h-4 w-4 text-slate-400" />
                        <input type="date" className="field h-9 w-auto" value={date} max={todayIso()} onChange={(e) => setDate(e.target.value || todayIso())} aria-label="Workout date" />
                    </label>
                    <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold" role="radiogroup" aria-label="Weight unit">
                        {["kg", "lbs"].map((u) => (
                            <button key={u} type="button" role="radio" aria-checked={unit === u} onClick={() => setUnitPersist(u)} className={cn("rounded-md px-2.5 py-1.5", unit === u ? "bg-white text-slate-900 shadow-sm" : "text-slate-600")}>
                                {u}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="mb-3 flex flex-wrap gap-1.5">
                    <span className="mr-1 self-center text-xs text-slate-500">Start from</span>
                    {TEMPLATES.map((t) => (
                        <button key={t.id} type="button" onClick={() => loadTemplate(t)} className="chip bg-slate-100 text-slate-700 hover:bg-slate-200">
                            {t.label}
                        </button>
                    ))}
                    {entries.length > 0 && (
                        <button type="button" onClick={repeatLast} className="chip bg-brand-50 text-brand-700 hover:bg-brand-100">
                            <Copy className="h-3 w-3" /> Repeat last workout
                        </button>
                    )}
                </div>

                <div className="space-y-2">
                    {rows.map((r, i) => (
                        <Row
                            key={r.key}
                            row={r}
                            unit={unit}
                            canRemove={rows.length > 1}
                            onChange={(next) => setRows(rows.map((x, j) => (j === i ? next : x)))}
                            onRemove={() => setRows(rows.filter((_, j) => j !== i))}
                        />
                    ))}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button type="button" onClick={() => setRows([...rows, blankRow()])} className="btn-secondary h-9">
                        <Plus className="h-4 w-4" /> Add exercise
                    </button>
                    <input className="field h-9 min-w-[12rem] flex-1" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={200} placeholder="Notes (optional)" aria-label="Notes" />
                    <button type="submit" className="btn-primary h-9">
                        Save workout
                    </button>
                </div>
            </form>

            <section aria-label="This week" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {[
                    ["Workouts, 7 days", stats.workouts],
                    ["Sets, 7 days", stats.sets],
                    [`Tonnage, 7 days`, stats.tonnage ? `${(unit === "lbs" ? stats.tonnage / 0.45359237 : stats.tonnage).toLocaleString(undefined, { maximumFractionDigits: 0 })} ${unit}` : "–"],
                    ["PRs, 30 days", stats.prsMonth],
                ].map(([label, value]) => (
                    <div key={label} className="panel p-4">
                        <p className="text-xs font-medium text-slate-500">{label}</p>
                        <p className="mt-1.5 text-2xl font-semibold tabular-nums text-slate-900">{value}</p>
                    </div>
                ))}
            </section>

            <div className="grid gap-5 lg:grid-cols-2">
                <section className="panel p-5">
                    <div className="mb-3 flex items-center justify-between gap-3">
                        <h2 className="font-semibold">Progress</h2>
                        {names.length > 0 && (
                            <select className="field h-9 w-auto max-w-[60%] text-sm" value={selected} onChange={(e) => setPick(e.target.value)} aria-label="Exercise to chart">
                                {names.map((n) => (
                                    <option key={n}>{n}</option>
                                ))}
                            </select>
                        )}
                    </div>
                    {progress.points.length > 1 ? (
                        <LineChart
                            points={progress.points.map((p) => ({ value: p.value, label: fmtDate(p.date), sub: progress.unit }))}
                            format={(v) => `${v}`}
                        />
                    ) : (
                        <EmptyChart className="h-48">{names.length ? "Log this exercise on two days to see a trend" : "Your best set per day will chart here"}</EmptyChart>
                    )}
                    {progress.points.length > 1 && (
                        <p className="mt-2 text-xs text-slate-500">
                            Best {progress.unit} per day · first {progress.points[0].value}, best {Math.max(...progress.points.map((p) => p.value))}
                        </p>
                    )}
                </section>
                <section className="panel p-5">
                    <h2 className="mb-3 font-semibold">Weekly volume by area</h2>
                    {entries.length ? <StackedColumns columns={weekly} series={SPLIT} unit="pts" /> : <EmptyChart className="h-48">No workouts logged yet</EmptyChart>}
                </section>
            </div>

            <section className="panel p-5" aria-labelledby="history-title">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <h2 id="history-title" className="font-semibold">
                        History <span className="font-normal text-slate-500">· {entries.length}</span>
                    </h2>
                    <label className="relative">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input className="field h-9 w-56 pl-9 text-sm" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter by exercise" aria-label="Filter history" />
                    </label>
                </div>
                {loading ? (
                    <div className="space-y-2">
                        {[0, 1, 2].map((i) => (
                            <div key={i} className="skeleton h-12" />
                        ))}
                    </div>
                ) : history.length === 0 ? (
                    <div className="rounded-xl bg-slate-50 px-6 py-10 text-center text-sm text-slate-500">
                        <Dumbbell className="mx-auto mb-2 h-6 w-6 text-slate-300" />
                        {query ? "No matches." : "Nothing logged yet. Start from a template above."}
                    </div>
                ) : (
                    <ol className="space-y-4">
                        {shownGroups.map((g) => (
                            <li key={g.date}>
                                <p className="eyebrow mb-1.5">{fmtDate(g.date)}</p>
                                <ul className="divide-y divide-slate-100 rounded-xl border border-slate-100">
                                    {g.items.map((e) => (
                                        <li key={e.id} className="group flex items-center gap-3 px-3 py-2.5 text-sm">
                                            <span className="min-w-0 flex-1">
                                                <span className="font-medium text-slate-900">{e.exercise}</span>
                                                {prs.has(e.id) && (
                                                    <span className="chip ml-2 bg-amber-50 text-amber-700">
                                                        <Trophy className="h-3 w-3" /> PR
                                                    </span>
                                                )}
                                                {e.notes && <span className="block truncate text-xs text-slate-500">{e.notes}</span>}
                                            </span>
                                            <span className="tabular-nums text-slate-600">{describe(e)}</span>
                                            {e.rpe && <span className="hidden text-xs text-slate-500 sm:inline">RPE {e.rpe}</span>}
                                            <button type="button" onClick={() => remove(e)} className="rounded-md p-1 text-slate-300 opacity-0 transition hover:text-rose-600 focus:opacity-100 group-hover:opacity-100" aria-label={`Delete ${e.exercise}`}>
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            </li>
                        ))}
                    </ol>
                )}
                {history.length > 6 && (
                    <button type="button" onClick={() => setShowAll(!showAll)} className="mt-4 text-sm font-medium text-brand-700 hover:underline">
                        {showAll ? "Show less" : `Show all ${history.length} days`}
                    </button>
                )}
                <p className="mt-4 text-xs text-slate-500">
                    Camera sessions from <Link to="/repbot" className="font-medium text-brand-700 underline underline-offset-2">RepBot</Link> and <Link to="/holdbot" className="font-medium text-brand-700 underline underline-offset-2">HoldBot</Link> are saved separately and appear on the dashboard.
                </p>
            </section>

            <Footer />
        </div>
    );
};

export default ExerciseTrackerPage;
