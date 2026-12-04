import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import PropTypes from "prop-types";
import { ArrowUpRight, Check, ChevronLeft, ChevronRight, Minus, Pause, Play, Plus, X } from "lucide-react";
import { Segmented } from "@/components/ui/segmented";
import { useTracker } from "@/contexts/tracker-context";
import { usePlan } from "@/features/planner/use-plan";
import {
    DEFAULT_SETTINGS,
    EQUIPMENT,
    GOALS,
    LENGTHS,
    LEVELS,
    WEEKDAYS,
    adherence,
    buildWeek,
    clock,
    createPlan,
    isoDay,
    phaseOf,
    sessionDate,
    targetText,
    weekIndexOf,
} from "@/features/planner/plan";
import { cn } from "@/utils/cn";

const RUN_KEY = "rr:plan-run";
const fmtDate = (d) => d.toLocaleDateString(undefined, { month: "short", day: "numeric" });

const readRun = () => {
    try {
        return JSON.parse(localStorage.getItem(RUN_KEY) || "null");
    } catch {
        return null;
    }
};
const writeRun = (run) => {
    try {
        if (run) localStorage.setItem(RUN_KEY, JSON.stringify(run));
        else localStorage.removeItem(RUN_KEY);
    } catch {
        /* ignore */
    }
};

const toolLink = (it) => (it.kind === "hold" ? `/holdbot?hold=${it.id}` : `/repbot?exercise=${it.id}`);

function Field({ label, children }) {
    return (
        <div className="grid gap-2 sm:grid-cols-[160px_1fr] sm:items-center">
            <p className="text-sm text-fg-2">{label}</p>
            <div className="min-w-0">{children}</div>
        </div>
    );
}

Field.propTypes = { label: PropTypes.string.isRequired, children: PropTypes.node };

function Toggle({ on, onClick, children, label }) {
    return (
        <button
            type="button"
            aria-pressed={on}
            aria-label={label}
            onClick={onClick}
            className={cn(
                "h-8 rounded-md border px-3 text-sm transition-colors",
                on ? "border-transparent bg-fg text-canvas" : "border-line text-fg-2 hover:border-line-strong hover:text-fg",
            )}
        >
            {children}
        </button>
    );
}

Toggle.propTypes = { on: PropTypes.bool, onClick: PropTypes.func, children: PropTypes.node, label: PropTypes.string };

/* ------------------------------------------------------------------ setup */

function Setup({ initial, onSave, onCancel }) {
    const [s, setS] = useState(initial);
    const set = (k, v) => setS((x) => ({ ...x, [k]: v }));
    const toggle = (k, v) => set(k, s[k].includes(v) ? s[k].filter((x) => x !== v) : [...s[k], v]);
    const week = useMemo(() => (s.days.length ? buildWeek(s, 0) : []), [s]);

    return (
        <div className="mx-auto flex max-w-[1440px] flex-col gap-6">
            <header>
                <h1 className="title">{onCancel ? "Edit plan" : "Build your plan"}</h1>
                <p className="mt-1 text-sm text-fg-3">A weekly program from bodyweight moves RepBot and HoldBot can check</p>
            </header>
            <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
                <section className="panel space-y-5 p-6">
                    <Field label="Goal">
                        <Segmented label="Goal" value={s.goal} onChange={(v) => set("goal", v)} options={GOALS.map((g) => ({ value: g.id, label: g.label }))} className="flex-wrap" />
                    </Field>
                    <Field label="Level">
                        <Segmented label="Level" value={s.level} onChange={(v) => set("level", v)} options={LEVELS.map((l) => ({ value: l.id, label: l.label }))} />
                    </Field>
                    <Field label="Training days">
                        <div className="flex flex-wrap gap-1.5">
                            {WEEKDAYS.map((d) => (
                                <Toggle key={d.dow} on={s.days.includes(d.dow)} onClick={() => toggle("days", d.dow)} label={d.long}>
                                    {d.short}
                                </Toggle>
                            ))}
                        </div>
                    </Field>
                    <Field label="Session length">
                        <Segmented label="Session length" value={s.minutes} onChange={(v) => set("minutes", v)} options={LENGTHS.map((m) => ({ value: m, label: `${m} min` }))} />
                    </Field>
                    <Field label="Equipment">
                        <div className="flex flex-wrap gap-1.5">
                            {EQUIPMENT.map((e) => (
                                <Toggle key={e.id} on={s.equipment.includes(e.id)} onClick={() => toggle("equipment", e.id)}>
                                    {e.label}
                                </Toggle>
                            ))}
                        </div>
                    </Field>
                    <div className="flex items-center gap-2 border-t border-line pt-5">
                        <button type="button" className="btn-primary" disabled={!s.days.length} onClick={() => onSave(s)}>
                            {onCancel ? "Save plan" : "Start this plan"}
                        </button>
                        {onCancel && (
                            <button type="button" className="btn-ghost px-3 text-sm" onClick={onCancel}>
                                Cancel
                            </button>
                        )}
                        {!s.days.length && <p className="text-sm text-fg-3">Pick at least one day</p>}
                    </div>
                </section>

                <section className="panel p-5" aria-label="Week preview">
                    <header className="mb-4 flex items-baseline justify-between">
                        <h2 className="text-sm text-fg">Week 1</h2>
                        <p className="text-xs text-fg-3">{week.length} sessions</p>
                    </header>
                    {week.length ? (
                        <ol className="divide-y divide-line">
                            {week.map((day) => (
                                <li key={day.dow} className="py-3 first:pt-0 last:pb-0">
                                    <div className="flex items-baseline justify-between gap-3">
                                        <p className="text-sm text-fg">
                                            <span className="mr-2 inline-block w-8 font-mono text-xs text-fg-3">{WEEKDAYS.find((w) => w.dow === day.dow).short}</span>
                                            {day.label}
                                        </p>
                                        <p className="font-mono text-xs tabular-nums text-fg-3">{day.minutes} min</p>
                                    </div>
                                    <p className="mt-1 pl-10 text-xs leading-relaxed text-fg-3">{day.items.map((it) => it.name).join(", ")}</p>
                                </li>
                            ))}
                        </ol>
                    ) : (
                        <p className="py-10 text-center text-sm text-fg-3">No training days picked</p>
                    )}
                </section>
            </div>
        </div>
    );
}

Setup.propTypes = { initial: PropTypes.object.isRequired, onSave: PropTypes.func.isRequired, onCancel: PropTypes.func };

/* ----------------------------------------------------------------- runner */

function Stepper({ value, onChange, step = 1, min = 0, format = (v) => v, label }) {
    return (
        <div className="flex items-center gap-3" role="group" aria-label={label}>
            <button type="button" className="btn-secondary size-11 px-0" onClick={() => onChange(Math.max(min, value - step))} aria-label={`Less ${label}`}>
                <Minus size={16} strokeWidth={1.5} />
            </button>
            <output className="min-w-[4ch] text-center font-mono text-[44px] leading-none tabular-nums text-fg">{format(value)}</output>
            <button type="button" className="btn-secondary size-11 px-0" onClick={() => onChange(value + step)} aria-label={`More ${label}`}>
                <Plus size={16} strokeWidth={1.5} />
            </button>
        </div>
    );
}

Stepper.propTypes = { value: PropTypes.number.isRequired, onChange: PropTypes.func.isRequired, step: PropTypes.number, min: PropTypes.number, format: PropTypes.func, label: PropTypes.string };

function useTick(active) {
    const [, setN] = useState(0);
    useEffect(() => {
        if (!active) return undefined;
        const id = setInterval(() => setN((n) => n + 1), 250);
        return () => clearInterval(id);
    }, [active]);
}

function Runner({ session, run, setRun, onFinish, onQuit }) {
    const items = session.items;
    const i = Math.min(run.current, items.length - 1);
    const it = items[i];
    const done = run.results[i] || [];
    const setNo = Math.min(done.length + 1, it.sets);
    const [amount, setAmount] = useState(it.kind === "hold" ? it.seconds : it.reps);
    const [holdStart, setHoldStart] = useState(null);
    const resting = run.restUntil && run.restUntil > Date.now();
    useTick(true);
    const now = Date.now();
    const elapsed = Math.floor((now - run.startedAt) / 1000);
    const restLeft = resting ? Math.ceil((run.restUntil - now) / 1000) : 0;
    const held = holdStart ? Math.floor((now - holdStart) / 1000) : 0;
    const totalSets = items.reduce((n, x) => n + x.sets, 0);
    const doneSets = Object.values(run.results).reduce((n, r) => n + r.length, 0);

    useEffect(() => {
        setAmount(it.kind === "hold" ? it.seconds : it.reps);
        setHoldStart(null);
    }, [i, it.kind, it.seconds, it.reps]);

    const logSet = (value) => {
        const results = { ...run.results, [i]: [...done, value] };
        const finishedItem = results[i].length >= it.sets;
        const next = finishedItem ? items.findIndex((_, k) => (results[k] || []).length < items[k].sets) : i;
        if (finishedItem && next === -1) {
            onFinish({ ...run, results });
            return;
        }
        setRun({ ...run, results, current: next, restUntil: Date.now() + it.rest * 1000 });
    };

    return (
        <div className="mx-auto flex max-w-[1440px] flex-col gap-4">
            <header className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="title">{session.label}</h1>
                    <p className="mt-1 font-mono text-sm tabular-nums text-fg-3">
                        {clock(elapsed)} · {doneSets}/{totalSets} sets
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <button type="button" className="btn-ghost px-3 text-sm" onClick={onQuit}>
                        Discard
                    </button>
                    <button type="button" className="btn-secondary" onClick={() => onFinish(run)} disabled={!doneSets}>
                        Finish early
                    </button>
                </div>
            </header>
            <div className="h-1 overflow-hidden rounded-full bg-raised">
                <div className="h-full rounded-full bg-accent transition-[width] duration-500 ease-out" style={{ width: `${(doneSets / totalSets) * 100}%` }} />
            </div>

            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
                <section className="panel flex min-h-[420px] flex-col items-center justify-center gap-8 p-8 text-center" aria-live="polite">
                    {resting ? (
                        <>
                            <p className="text-sm text-fg-3">Rest</p>
                            <p className="font-mono text-[88px] leading-none tabular-nums text-fg">{clock(restLeft)}</p>
                            <p className="text-sm text-fg-2">
                                Next: {it.name}, set {setNo} of {it.sets}
                            </p>
                            <div className="flex gap-2">
                                <button type="button" className="btn-secondary" onClick={() => setRun({ ...run, restUntil: run.restUntil + 15000 })}>
                                    +15 s
                                </button>
                                <button type="button" className="btn-primary" onClick={() => setRun({ ...run, restUntil: 0 })}>
                                    Skip rest
                                </button>
                            </div>
                        </>
                    ) : (
                        <>
                            <div>
                                <p className="text-sm text-fg-3">
                                    Set {setNo} of {it.sets}
                                    {it.sides ? " · each side" : ""}
                                </p>
                                <h2 className="mt-2 text-[28px] font-medium leading-tight text-fg">{it.name}</h2>
                            </div>
                            {it.kind === "hold" ? (
                                holdStart ? (
                                    <>
                                        <p className={cn("font-mono text-[88px] leading-none tabular-nums", held >= it.seconds ? "text-accent" : "text-fg")}>{clock(held)}</p>
                                        <p className="text-sm text-fg-3">Target {clock(it.seconds)}</p>
                                        <button type="button" className="btn-primary h-11 px-6" onClick={() => logSet({ seconds: held })}>
                                            <Pause size={16} strokeWidth={1.5} /> Stop and log
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <Stepper value={amount} onChange={setAmount} step={5} min={5} format={clock} label="seconds" />
                                        <div className="flex flex-wrap justify-center gap-2">
                                            <button type="button" className="btn-secondary h-11 px-5" onClick={() => setHoldStart(Date.now())}>
                                                <Play size={16} strokeWidth={1.5} /> Start timer
                                            </button>
                                            <button type="button" className="btn-primary h-11 px-6" onClick={() => logSet({ seconds: amount })}>
                                                <Check size={16} strokeWidth={1.5} /> Log {clock(amount)}
                                            </button>
                                        </div>
                                    </>
                                )
                            ) : (
                                <>
                                    <Stepper value={amount} onChange={setAmount} min={0} label="reps" />
                                    <button type="button" className="btn-primary h-11 px-6" onClick={() => logSet({ reps: amount })}>
                                        <Check size={16} strokeWidth={1.5} /> Log {amount} {amount === 1 ? "rep" : "reps"}
                                    </button>
                                </>
                            )}
                            <Link to={toolLink(it)} className="link inline-flex items-center gap-1 text-sm">
                                Check form in {it.kind === "hold" ? "HoldBot" : "RepBot"} <ArrowUpRight size={14} strokeWidth={1.5} />
                            </Link>
                        </>
                    )}
                </section>

                <section className="panel p-2" aria-label="Exercises">
                    <ol>
                        {items.map((x, k) => {
                            const r = run.results[k] || [];
                            const complete = r.length >= x.sets;
                            return (
                                <li key={x.id}>
                                    <button
                                        type="button"
                                        onClick={() => setRun({ ...run, current: k, restUntil: 0 })}
                                        className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-raised", k === i && "bg-raised")}
                                    >
                                        <span
                                            className={cn(
                                                "grid size-5 shrink-0 place-items-center rounded-full border font-mono text-[10px]",
                                                complete ? "border-transparent bg-accent text-accent-ink" : "border-line-strong text-fg-3",
                                            )}
                                        >
                                            {complete ? <Check size={12} strokeWidth={2} /> : k + 1}
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className={cn("block truncate text-sm", complete ? "text-fg-3" : "text-fg")}>{x.name}</span>
                                            <span className="block font-mono text-xs tabular-nums text-fg-3">{targetText(x)}</span>
                                        </span>
                                        <span className="font-mono text-xs tabular-nums text-fg-3">
                                            {r.length}/{x.sets}
                                        </span>
                                    </button>
                                </li>
                            );
                        })}
                    </ol>
                </section>
            </div>
        </div>
    );
}

Runner.propTypes = {
    session: PropTypes.object.isRequired,
    run: PropTypes.object.isRequired,
    setRun: PropTypes.func.isRequired,
    onFinish: PropTypes.func.isRequired,
    onQuit: PropTypes.func.isRequired,
};

/* ------------------------------------------------------------------ plan */

function Stat({ label, value, sub }) {
    return (
        <div className="min-w-0 bg-surface px-5 py-4">
            <p className="text-xs text-fg-3">{label}</p>
            <p className="mt-2 font-mono text-[28px] leading-none tabular-nums text-fg">{value}</p>
            <p className="mt-2 truncate text-xs text-fg-3">{sub}</p>
        </div>
    );
}

Stat.propTypes = { label: PropTypes.string.isRequired, value: PropTypes.node, sub: PropTypes.node };

const PlannerPage = () => {
    const { plan, loading, save, logSession } = usePlan();
    const { addEntries } = useTracker();
    const [editing, setEditing] = useState(false);
    const [run, setRunState] = useState(readRun);
    const [offset, setOffset] = useState(0);
    const [selected, setSelected] = useState(null);
    const [notice, setNotice] = useState(null);
    const noticeTimer = useRef(null);

    const setRun = (r) => {
        setRunState(r);
        writeRun(r);
    };

    const today = new Date();
    const thisWeek = plan ? weekIndexOf(plan, today) : 0;
    const week = Math.max(0, thisWeek + offset);
    const sessions = useMemo(() => (plan ? buildWeek(plan, week) : []), [plan, week]);
    const doneDates = useMemo(() => new Set((plan?.log || []).map((l) => l.date)), [plan]);
    const todayIso = isoDay(today);
    const todays = offset === 0 ? sessions.find((s) => s.dow === today.getDay()) : null;
    const nextUp = offset === 0 ? sessions.find((s) => sessionDate(plan, week, s.dow) >= new Date(todayIso + "T00:00:00") && !doneDates.has(isoDay(sessionDate(plan, week, s.dow)))) : null;
    const shown = sessions.find((s) => s.dow === selected) || todays || nextUp || sessions[0];

    useEffect(() => () => clearTimeout(noticeTimer.current), []);

    if (loading) {
        return (
            <div className="mx-auto flex max-w-[1440px] flex-col gap-4" aria-busy="true">
                <div className="skeleton h-8 w-48" />
                <div className="skeleton h-24 w-full" />
                <div className="skeleton h-72 w-full" />
            </div>
        );
    }

    if (!plan || editing) {
        const initial = plan ? { goal: plan.goal, level: plan.level, days: plan.days, minutes: plan.minutes, equipment: plan.equipment } : DEFAULT_SETTINGS;
        return (
            <Setup
                initial={initial}
                onCancel={plan ? () => setEditing(false) : undefined}
                onSave={async (s) => {
                    // Editing keeps the start date and log so progression and history carry on.
                    await save(plan ? { ...plan, ...s } : createPlan(s));
                    setEditing(false);
                    setOffset(0);
                    setSelected(null);
                }}
            />
        );
    }

    const runSession = run && sessions.length ? buildWeek(plan, run.week).find((s) => s.dow === run.dow) : null;
    if (run && runSession) {
        return (
            <Runner
                session={runSession}
                run={run}
                setRun={setRun}
                onQuit={() => setRun(null)}
                onFinish={async (r) => {
                    const date = isoDay(sessionDate(plan, r.week, r.dow) > today ? today : sessionDate(plan, r.week, r.dow));
                    const entries = runSession.items
                        .map((it, k) => {
                            const res = r.results[k] || [];
                            if (!res.length) return null;
                            const avg = (key) => Math.round(res.reduce((n, x) => n + (x[key] || 0), 0) / res.length);
                            return {
                                exercise: it.name,
                                sets: res.length,
                                reps: it.kind === "hold" ? "" : avg("reps"),
                                time: it.kind === "hold" ? avg("seconds") : "",
                                weight: "Bodyweight",
                                weightUnit: "kg",
                                date,
                                source: "planner",
                            };
                        })
                        .filter(Boolean);
                    const sets = entries.reduce((n, e) => n + e.sets, 0);
                    if (entries.length) {
                        await addEntries(entries);
                        await logSession({ date, week: r.week, dow: r.dow, label: runSession.label, sets, durationSec: Math.round((Date.now() - r.startedAt) / 1000) });
                    }
                    setRun(null);
                    setNotice(entries.length ? `${runSession.label} saved: ${sets} ${sets === 1 ? "set" : "sets"}` : null);
                    clearTimeout(noticeTimer.current);
                    noticeTimer.current = setTimeout(() => setNotice(null), 6000);
                }}
            />
        );
    }

    const adh = adherence(plan, today);
    const weekDone = sessions.filter((s) => doneDates.has(isoDay(sessionDate(plan, week, s.dow)))).length;
    const goal = GOALS.find((g) => g.id === plan.goal);
    const level = LEVELS.find((l) => l.id === plan.level);
    const shownDate = shown ? sessionDate(plan, week, shown.dow) : null;
    const shownDone = shownDate && doneDates.has(isoDay(shownDate));
    const recent = [...(plan.log || [])].reverse().slice(0, 8);

    return (
        <div className="mx-auto flex max-w-[1440px] flex-col gap-4">
            <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 pb-2">
                <div>
                    <h1 className="title">Planner</h1>
                    <p className="mt-1 text-sm text-fg-3">
                        {goal?.label} · {level?.label} · {plan.days.length} days · {plan.minutes} min
                    </p>
                </div>
                <button type="button" className="btn-secondary" onClick={() => setEditing(true)}>
                    Edit plan
                </button>
            </header>

            {notice && (
                <p role="status" className="animate-cue-in rounded-xl border border-line bg-surface px-4 py-3 text-sm text-fg-2">
                    <Check size={14} strokeWidth={2} className="mr-2 inline text-positive" />
                    {notice}. It counts toward your dashboard.
                </p>
            )}

            <section aria-label="Plan numbers" className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line lg:grid-cols-4">
                <Stat label="This week" value={`${weekDone}/${sessions.length}`} sub={offset === 0 ? "Sessions done" : `Week ${week + 1}`} />
                <Stat label="Phase" value={phaseOf(thisWeek)} sub={`Week ${thisWeek + 1} · block of 4`} />
                <Stat label="Adherence" value={adh.rate != null ? `${adh.rate}%` : "–"} sub={`${adh.done} of ${adh.scheduled} scheduled sessions`} />
                <Stat label="Sessions logged" value={(plan.log || []).length} sub={`Since ${fmtDate(new Date(plan.start + "T00:00:00"))}`} />
            </section>

            <section className="panel p-5" aria-label="Week">
                <header className="mb-4 flex items-center justify-between gap-3">
                    <h2 className="text-sm text-fg">
                        Week {week + 1} <span className="text-fg-3">· {phaseOf(week)}</span>
                    </h2>
                    <div className="flex items-center gap-1">
                        {offset !== 0 && (
                            <button type="button" className="btn-ghost h-8 px-2 text-xs" onClick={() => setOffset(0)}>
                                This week
                            </button>
                        )}
                        <button type="button" className="btn-ghost size-8" onClick={() => setOffset((o) => o - 1)} disabled={week === 0} aria-label="Previous week">
                            <ChevronLeft size={16} strokeWidth={1.5} />
                        </button>
                        <button type="button" className="btn-ghost size-8" onClick={() => setOffset((o) => o + 1)} aria-label="Next week">
                            <ChevronRight size={16} strokeWidth={1.5} />
                        </button>
                    </div>
                </header>
                <div className="grid grid-cols-7 gap-1.5">
                    {WEEKDAYS.map((d) => {
                        const s = sessions.find((x) => x.dow === d.dow);
                        const date = sessionDate(plan, week, d.dow);
                        const iso = isoDay(date);
                        const isToday = iso === todayIso;
                        const done = doneDates.has(iso);
                        const active = s && shown?.dow === d.dow;
                        const Tag = s ? "button" : "div";
                        return (
                            <Tag
                                key={d.dow}
                                {...(s ? { type: "button", onClick: () => setSelected(d.dow), "aria-pressed": active } : {})}
                                className={cn(
                                    "flex min-h-[84px] flex-col justify-between rounded-xl border p-2.5 text-left transition-colors sm:p-3",
                                    s ? "border-line bg-raised/40 hover:border-line-strong" : "border-dashed border-line",
                                    active && "border-line-strong bg-raised",
                                )}
                            >
                                <span className="flex items-center justify-between text-xs">
                                    <span className={isToday ? "text-fg" : "text-fg-3"}>{d.short}</span>
                                    <span className={cn("font-mono tabular-nums", isToday ? "rounded bg-fg px-1 text-canvas" : "text-fg-3")}>{date.getDate()}</span>
                                </span>
                                {s ? (
                                    <span className="mt-2 flex items-end justify-between gap-1">
                                        <span className="line-clamp-2 text-xs text-fg-2 sm:text-sm">{s.label}</span>
                                        {done && <Check size={14} strokeWidth={2} className="shrink-0 text-accent" aria-label="Done" />}
                                    </span>
                                ) : (
                                    <span className="mt-2 text-xs text-fg-3">Rest</span>
                                )}
                            </Tag>
                        );
                    })}
                </div>
            </section>

            <div className="grid gap-4 xl:grid-cols-3">
                {shown && (
                    <section className="panel flex flex-col p-5 xl:col-span-2" aria-label="Session">
                        <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <h2 className="text-base text-fg">{shown.label}</h2>
                                <p className="mt-0.5 text-xs text-fg-3">
                                    {shownDate.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })} · {shown.items.length} exercises · about {shown.minutes} min
                                </p>
                            </div>
                            {shownDone ? (
                                <p className="flex h-9 items-center gap-1.5 text-sm text-fg-2">
                                    <Check size={16} strokeWidth={1.5} className="text-accent" /> Done
                                </p>
                            ) : (
                                <button
                                    type="button"
                                    className="btn-primary"
                                    onClick={() => setRun({ week, dow: shown.dow, startedAt: Date.now(), current: 0, results: {}, restUntil: 0 })}
                                >
                                    <Play size={14} strokeWidth={1.5} /> Start session
                                </button>
                            )}
                        </header>
                        <div className="-mx-5 -mb-5 overflow-x-auto">
                            <table className="w-full min-w-[520px] text-sm">
                                <thead>
                                    <tr className="border-y border-line text-left text-xs text-fg-3">
                                        <th className="w-10 px-5 py-2 font-normal">#</th>
                                        <th className="px-2 py-2 font-normal">Exercise</th>
                                        <th className="px-2 py-2 text-right font-normal">Target</th>
                                        <th className="px-2 py-2 text-right font-normal">Rest</th>
                                        <th className="px-5 py-2 text-right font-normal">Camera</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {shown.items.map((it, k) => (
                                        <tr key={it.id} className="border-b border-line last:border-0">
                                            <td className="px-5 py-3 font-mono text-xs tabular-nums text-fg-3">{k + 1}</td>
                                            <td className="px-2 py-3 text-fg">{it.name}</td>
                                            <td className="whitespace-nowrap px-2 py-3 text-right font-mono tabular-nums text-fg-2">{targetText(it)}</td>
                                            <td className="whitespace-nowrap px-2 py-3 text-right font-mono tabular-nums text-fg-3">{it.rest} s</td>
                                            <td className="px-5 py-3 text-right">
                                                <Link to={toolLink(it)} className="inline-flex items-center gap-1 text-xs text-fg-2 hover:text-fg">
                                                    {it.kind === "hold" ? "HoldBot" : "RepBot"}
                                                    <ArrowUpRight size={12} strokeWidth={1.5} />
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </section>
                )}

                <section className="panel flex flex-col p-5" aria-label="History">
                    <header className="mb-4 flex items-baseline justify-between">
                        <h2 className="text-sm text-fg">History</h2>
                        {recent.length > 0 && (
                            <button
                                type="button"
                                className="text-xs text-fg-3 hover:text-fg"
                                onClick={() => {
                                    if (window.confirm("Start a new plan? Your logged sessions stay on the dashboard.")) save(null);
                                }}
                            >
                                New plan
                            </button>
                        )}
                    </header>
                    {recent.length ? (
                        <ul className="divide-y divide-line">
                            {recent.map((l, k) => (
                                <li key={`${l.date}-${k}`} className="flex items-baseline justify-between gap-3 py-2.5 first:pt-0">
                                    <span className="min-w-0">
                                        <span className="block truncate text-sm text-fg">{l.label}</span>
                                        <span className="font-mono text-xs tabular-nums text-fg-3">{fmtDate(new Date(l.date + "T00:00:00"))}</span>
                                    </span>
                                    <span className="whitespace-nowrap font-mono text-xs tabular-nums text-fg-2">
                                        {l.sets} {l.sets === 1 ? "set" : "sets"} · {clock(l.durationSec || 0)}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="flex flex-1 items-center justify-center py-10 text-center text-sm text-fg-3">Finished sessions show here</p>
                    )}
                </section>
            </div>
            {run && !runSession && (
                <p className="text-sm text-fg-3">
                    An unfinished session no longer matches this plan.{" "}
                    <button type="button" className="text-fg underline-offset-4 hover:underline" onClick={() => setRun(null)}>
                        <X size={12} className="mr-0.5 inline" />
                        Clear it
                    </button>
                </p>
            )}
        </div>
    );
};

export default PlannerPage;
