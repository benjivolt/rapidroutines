import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import PropTypes from "prop-types";
import { ArrowDown, ArrowRight, ArrowUp, EyeOff, GripVertical, LayoutGrid, Plus, RotateCcw } from "lucide-react";
import { MOBILITY_TESTS } from "@motion/mobility.js";
import { coachNotes } from "@motion/coach/trends.js";
import { AreaChart } from "@/components/charts/area-chart";
import { Heatmap } from "@/components/charts/heatmap";
import { LineChart } from "@/components/charts/line-chart";
import { HBars } from "@/components/charts/hbars";
import { Radar } from "@/components/charts/radar";
import { EmptyChart } from "@/components/charts/kit";
import { useAuth } from "@/contexts/auth-context";
import { useExercises } from "@/contexts/exercise-context";
import { useMobilityScans } from "@/features/workouts/use-mobility-scans";
import { buildInsights } from "@/features/workouts/insights";
import { loadLastSession } from "@/features/workouts/log";
import { CountUp } from "@/components/ui/count-up";
import { PoseFigure } from "@/components/pose-figure";
import { POSES } from "@/features/library/poses";
import { sampleLog, sampleNextUp, sampleScans } from "@/features/workouts/sample";
import { SIZES, SPAN, useDashboardLayout } from "@/features/dashboard/use-layout";
import { cn } from "@/utils/cn";

const SOURCES = [
    { key: "repbot", label: "RepBot" },
    { key: "holdbot", label: "HoldBot" },
];
const SOURCE_LABEL = { repbot: "RepBot", holdbot: "HoldBot" };
const TONE_DOT = { good: "bg-positive", watch: "bg-caution" };

const toolLink = (note) =>
    note.id.startsWith("hold:") ? `/holdbot?hold=${note.exercise}` : `/repbot?exercise=${note.exercise}${note.fault ? `&focus=${note.fault}` : ""}`;

const fmtDay = (t) => new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric" });
const fmtTime = (s) => (s >= 60 ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}` : `${Math.round(s)} s`);

function Panel({ title, meta, children, className }) {
    return (
        <section className={cn("panel flex min-w-0 flex-col p-5", className)}>
            <header className="mb-5 flex items-baseline justify-between gap-3">
                <h2 className="text-sm text-fg">{title}</h2>
                {meta && <p className="text-xs text-fg-3">{meta}</p>}
            </header>
            <div className="flex-1">{children}</div>
        </section>
    );
}

Panel.propTypes = { title: PropTypes.node.isRequired, meta: PropTypes.node, children: PropTypes.node, className: PropTypes.string };

function Stat({ label, value, unit, change, delay = 0 }) {
    return (
        <div className="min-w-0 bg-surface px-5 pb-4 pt-4 [background-image:linear-gradient(180deg,rgb(255_255_255/0.025),transparent_70%)]">
            <p className="text-xs text-fg-3">{label}</p>
            <p className="mt-3 flex items-baseline text-fg">
                <span className="numeral text-[44px]">{value == null ? "–" : <CountUp value={value} delay={delay} />}</span>
                {unit && value != null && <span className="ml-1.5 text-sm text-fg-3">{unit}</span>}
            </p>
            <p className="mt-2.5 truncate text-xs text-fg-3">{change}</p>
        </div>
    );
}

Stat.propTypes = {
    label: PropTypes.string.isRequired,
    value: PropTypes.number,
    unit: PropTypes.string,
    change: PropTypes.node,
    delay: PropTypes.number,
};

function Change({ value, unit = "", against }) {
    if (value == null) return <span>{against}</span>;
    if (value === 0) return <span>Same as {against}</span>;
    return (
        <span>
            <span className={value > 0 ? "text-positive" : "text-negative"}>
                {value > 0 ? "+" : "−"}
                {Math.abs(value)}
                {unit}
            </span>{" "}
            vs {against}
        </span>
    );
}

Change.propTypes = { value: PropTypes.number, unit: PropTypes.string, against: PropTypes.string.isRequired };

/** What changed across sessions, measured by the camera. Each note opens the tool it came from. */
function CoachNotes({ notes }) {
    if (!notes.length) {
        return (
            <EmptyChart className="h-full min-h-[220px]">Train the same exercise on two different days and the coach compares them here</EmptyChart>
        );
    }
    return (
        <ul className="-mx-2 space-y-1">
            {notes.map((n) => (
                <li key={n.id}>
                    <Link
                        to={toolLink(n)}
                        className="group flex gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-raised"
                    >
                        <span
                            className={cn("mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full", TONE_DOT[n.tone] ?? "bg-fg-3")}
                            aria-hidden="true"
                        />
                        <span className="min-w-0 flex-1">
                            <span className="block text-sm text-fg">{n.title}</span>
                            <span className="mt-0.5 block text-sm text-fg-3">{n.detail}</span>
                        </span>
                        <ArrowRight
                            className="mt-1 h-4 w-4 shrink-0 text-fg-3 opacity-0 transition-opacity group-hover:opacity-100"
                            strokeWidth={1.5}
                        />
                    </Link>
                </li>
            ))}
        </ul>
    );
}

CoachNotes.propTypes = { notes: PropTypes.array.isRequired };

/** The last debrief from RepBot or HoldBot, whichever is newer, with its plan for next time. */
function NextUp({ sample = null }) {
    const last = useMemo(() => {
        if (sample) return sample;
        const rep = loadLastSession("repbot");
        const hold = loadLastSession("holdbot");
        const pick = [
            rep?.debrief && {
                kind: "rep",
                id: rep.summary?.exerciseType,
                at: rep.savedAt,
                name: rep.summary?.name,
                d: rep.debrief,
                to: `/repbot?exercise=${rep.summary?.exerciseType}`,
            },
            hold?.debrief && {
                kind: "hold",
                id: hold.result?.exerciseType,
                at: hold.savedAt,
                name: hold.result?.name,
                d: hold.debrief,
                to: `/holdbot?hold=${hold.result?.exerciseType}`,
            },
        ]
            .filter(Boolean)
            .sort((a, b) => (b.at ?? 0) - (a.at ?? 0))[0];
        return pick ?? null;
    }, [sample]);
    if (!last) {
        return (
            <div className="flex h-full flex-col justify-between gap-4">
                <PoseFigure id="squat" className="-mx-5 -mt-1 aspect-[16/9] w-[calc(100%+2.5rem)] max-w-none" label="A squat, performed by the figure" />
                <p className="text-sm leading-relaxed text-fg-2">
                    Finish a set in RepBot or a hold in HoldBot. The coach reads the reps, says where your form broke and sets the next target here.
                </p>
                <div className="flex flex-wrap gap-2">
                    <Link
                        to="/repbot"
                        className="btn-primary"
                    >
                        Open RepBot
                    </Link>
                    <Link
                        to="/holdbot"
                        className="btn-secondary"
                    >
                        Open HoldBot
                    </Link>
                </div>
            </div>
        );
    }
    return (
        <div className="flex h-full flex-col gap-4">
            {POSES[last.id] && (
                <PoseFigure id={last.id} className="-mx-5 -mt-1 aspect-[16/9] w-[calc(100%+2.5rem)] max-w-none" label={`${last.name}, performed by the figure`} />
            )}
            <div>
                <p className="text-xs text-fg-3">
                    {last.name}
                    {last.at ? `, ${fmtDay(last.at)}` : ""}
                </p>
                <p className="mt-1 text-fg">{last.d.headline}</p>
            </div>
            {last.d.next?.text && <p className="text-sm leading-relaxed text-fg-2">{last.d.next.text}</p>}
            {last.d.focus?.text && (
                <p className="border-l-2 border-accent pl-3 text-sm text-fg">
                    <span className="block text-xs text-fg-3">Focus</span>
                    {last.d.focus.text}
                </p>
            )}
            <Link
                to={last.to}
                className="btn-primary mt-auto self-start"
            >
                Start the next {last.kind === "hold" ? "hold" : "set"}{" "}
                <ArrowRight
                    className="h-4 w-4"
                    strokeWidth={1.5}
                />
            </Link>
        </div>
    );
}

NextUp.propTypes = { sample: PropTypes.object };

/** Every widget the dashboard can show, its default width and the widths it allows. */
const WIDGETS = [
    { id: "stats", title: "Key numbers", size: "xl", sizes: ["xl"] },
    { id: "volume", title: "Weekly volume", size: "l", sizes: ["m", "l", "xl"] },
    { id: "split", title: "Training split", size: "s", sizes: ["s", "m", "l"] },
    { id: "notes", title: "Coach notes", size: "l", sizes: ["m", "l", "xl"] },
    { id: "next", title: "Next up", size: "s", sizes: ["s", "m"] },
    { id: "consistency", title: "Consistency", size: "l", sizes: ["m", "l", "xl"] },
    { id: "score", title: "Form score", size: "s", sizes: ["s", "m", "l", "xl"] },
    { id: "top", title: "Top exercises", size: "m", sizes: ["s", "m", "l"] },
    { id: "mobility", title: "Mobility", size: "m", sizes: ["s", "m", "l"] },
    { id: "recent", title: "Recent sessions", size: "xl", sizes: ["l", "xl"] },
];
const WIDGET_BY_ID = Object.fromEntries(WIDGETS.map((w) => [w.id, w]));

/** Sample or this browser's sets, for visitors who have not signed in. */
function SampleBar({ source, onSource, localCount }) {
    return (
        <section
            aria-label="About this data"
            className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
        >
            <div className="min-w-0">
                <p className="text-sm text-fg">{source === "sample" ? "You're looking at sample data" : "Sets saved in this browser"}</p>
                <p className="mt-0.5 text-sm text-fg-3">
                    {source === "sample"
                        ? "Twelve weeks of a real training plan, counted by the same engine as your sets. Sign in and these charts fill with your own training, arranged the way you want."
                        : "Only this browser has them. Sign in to keep them on every device and to arrange the dashboard."}
                </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
                {localCount > 0 && (
                    <div
                        role="group"
                        aria-label="Data to show"
                        className="flex rounded-lg border border-line bg-sunken p-0.5"
                    >
                        {[
                            { id: "sample", label: "Sample" },
                            { id: "local", label: `My sets (${localCount})` },
                        ].map((o) => (
                            <button
                                key={o.id}
                                type="button"
                                aria-pressed={source === o.id}
                                onClick={() => onSource(o.id)}
                                className={cn(
                                    "h-8 rounded-md px-3 text-sm transition-colors",
                                    source === o.id ? "bg-raised text-fg shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]" : "text-fg-3 hover:text-fg",
                                )}
                            >
                                {o.label}
                            </button>
                        ))}
                    </div>
                )}
                <Link
                    to="/login"
                    className="btn-secondary"
                >
                    Sign in
                </Link>
                <Link
                    to="/signup"
                    className="btn-primary"
                >
                    Create account
                </Link>
            </div>
        </section>
    );
}

SampleBar.propTypes = { source: PropTypes.string.isRequired, onSource: PropTypes.func.isRequired, localCount: PropTypes.number.isRequired };

/** A new account has no sets yet: point at the first one, and let them preview what fills in. */
function FirstSetBar({ preview, onPreview }) {
    return (
        <section
            aria-label="About this data"
            className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
        >
            <div className="min-w-0">
                <p className="text-sm text-fg">{preview ? "Previewing sample data" : "Your dashboard fills in after your first set"}</p>
                <p className="mt-0.5 text-sm text-fg-3">
                    {preview
                        ? "Twelve weeks of a sample training plan. Your own sets replace it as soon as you record one."
                        : "Count one set in RepBot and the charts below start drawing. Preview them with sample data in the meantime."}
                </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                    type="button"
                    className="btn-secondary"
                    aria-pressed={preview}
                    onClick={() => onPreview(!preview)}
                >
                    {preview ? "Hide sample" : "Preview with sample"}
                </button>
                <Link
                    to="/repbot"
                    className="btn-primary"
                >
                    Start a set
                </Link>
            </div>
        </section>
    );
}

FirstSetBar.propTypes = { preview: PropTypes.bool.isRequired, onPreview: PropTypes.func.isRequired };

/** The controls a widget shows while the layout is being edited. */
function EditBar({ widget, item, index, count, onMove, onSize, onHide }) {
    const allowed = SIZES.filter((s) => widget.sizes.includes(s.id));
    return (
        <div className="mb-2 flex items-center gap-1.5 rounded-xl border border-line-strong bg-raised p-1">
            <span
                className="grid h-8 w-7 cursor-grab place-items-center text-fg-3 active:cursor-grabbing"
                aria-hidden="true"
            >
                <GripVertical size={16} strokeWidth={1.5} />
            </span>
            <span className="min-w-0 flex-1 truncate text-sm text-fg">{widget.title}</span>
            {allowed.length > 1 && (
                <div
                    role="group"
                    aria-label={`Width of ${widget.title}`}
                    className="hidden rounded-lg bg-sunken p-0.5 xl:flex"
                >
                    {allowed.map((s) => (
                        <button
                            key={s.id}
                            type="button"
                            title={s.name}
                            aria-label={s.name}
                            aria-pressed={item.size === s.id}
                            onClick={() => onSize(s.id)}
                            className={cn(
                                "num h-7 min-w-8 rounded-md px-2 text-xs transition-colors",
                                item.size === s.id ? "bg-raised-2 text-fg" : "text-fg-3 hover:text-fg",
                            )}
                        >
                            {s.label}
                        </button>
                    ))}
                </div>
            )}
            <button
                type="button"
                className="grid h-8 w-8 place-items-center rounded-lg text-fg-2 transition-colors hover:bg-raised-2 hover:text-fg disabled:opacity-30"
                aria-label={`Move ${widget.title} earlier`}
                disabled={index === 0}
                onClick={() => onMove(index - 1)}
            >
                <ArrowUp size={15} strokeWidth={1.5} />
            </button>
            <button
                type="button"
                className="grid h-8 w-8 place-items-center rounded-lg text-fg-2 transition-colors hover:bg-raised-2 hover:text-fg disabled:opacity-30"
                aria-label={`Move ${widget.title} later`}
                disabled={index === count - 1}
                onClick={() => onMove(index + 1)}
            >
                <ArrowDown size={15} strokeWidth={1.5} />
            </button>
            <button
                type="button"
                className="grid h-8 w-8 place-items-center rounded-lg text-fg-2 transition-colors hover:bg-raised-2 hover:text-fg"
                aria-label={`Hide ${widget.title}`}
                title="Hide"
                onClick={onHide}
            >
                <EyeOff size={15} strokeWidth={1.5} />
            </button>
        </div>
    );
}

EditBar.propTypes = {
    widget: PropTypes.object.isRequired,
    item: PropTypes.object.isRequired,
    index: PropTypes.number.isRequired,
    count: PropTypes.number.isRequired,
    onMove: PropTypes.func.isRequired,
    onSize: PropTypes.func.isRequired,
    onHide: PropTypes.func.isRequired,
};

/** Widgets glide to their new place when the order or a width changes (FLIP). */
function useGlide(deps) {
    const nodes = useRef(new Map());
    const last = useRef(new Map());
    useLayoutEffect(() => {
        const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        const next = new Map();
        for (const [id, el] of nodes.current) {
            if (!el?.isConnected) continue;
            const r = { x: el.offsetLeft, y: el.offsetTop };
            next.set(id, r);
            const p = last.current.get(id);
            if (!p || reduce) continue;
            const dx = p.x - r.x;
            const dy = p.y - r.y;
            if (!dx && !dy) continue;
            el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration: 380, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
        }
        last.current = next;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps);
    return (id) => (el) => {
        if (el) nodes.current.set(id, el);
        else nodes.current.delete(id);
    };
}

const DashboardPage = () => {
    const { isAuthenticated, user } = useAuth();
    const { exercises, isLoading } = useExercises();
    const { scans: myScans } = useMobilityScans();
    const [source, setSource] = useState("sample");
    const [editing, setEditing] = useState(false);
    const [dragId, setDragId] = useState(null);
    // The widget last swapped with, so two widgets of different sizes do not trade places back and forth.
    const swappedWith = useRef(null);

    const [preview, setPreview] = useState(false);

    // Visitors see the sample until they choose their own sets; a new account can preview it
    // until its first set is saved.
    const firstSet = isAuthenticated && !isLoading && exercises.length === 0;
    const sample = isAuthenticated ? firstSet && preview : source === "sample";
    const sampleData = useMemo(() => {
        const now = Date.now();
        return { log: sampleLog(now), scans: sampleScans(now), next: sampleNextUp(now) };
    }, []);
    const log = sample ? sampleData.log : exercises;
    const scans = sample ? sampleData.scans : myScans;

    const layout = useDashboardLayout(isAuthenticated ? user?.id || user?._id || user?.email : null, WIDGETS);
    const customizable = isAuthenticated;
    const items = customizable ? layout.items : WIDGETS.map((w) => ({ id: w.id, size: w.size, hidden: false }));
    const shown = items.filter((i) => !i.hidden);
    const hidden = items.filter((i) => i.hidden);
    const glide = useGlide([items]);

    const ins = useMemo(() => buildInsights(log), [log]);
    const notes = useMemo(() => coachNotes(log, { limit: 5 }), [log]);
    const k = ins.kpis;
    const volumeDelta = k.volumePrev ? Math.round(((k.volumeWeek - k.volumePrev) / k.volumePrev) * 100) : null;
    const latestScan = scans.at(-1);
    const prevScan = scans.at(-2);

    const weeks = useMemo(
        () =>
            ins.weekly.map((w) => ({
                label: w.label,
                current: w.current,
                value: SOURCES.reduce((n, s) => n + w.values[s.key], 0),
                parts: SOURCES.map((s) => ({ label: s.label, value: w.values[s.key] })),
            })),
        [ins.weekly],
    );
    const weekTotal = weeks.reduce((n, w) => n + w.value, 0);
    const split = useMemo(() => {
        const total = ins.split.reduce((n, s) => n + s.value, 0);
        return ins.split
            .filter((s) => s.value)
            .sort((a, b) => b.value - a.value)
            .map((s) => ({ id: s.key, name: s.label, value: Math.round((s.value / total) * 100), sub: `${s.value.toLocaleString()} pts` }));
    }, [ins.split]);

    // Each widget's content. Keys match WIDGETS.
    const render = {
        stats: () => (
            <section
                aria-label="Key numbers"
                className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line lg:grid-cols-4"
            >
                <Stat
                    label="Streak"
                    value={k.streak}
                    unit={k.streak === 1 ? "day" : "days"}
                    change={`Longest ${k.longest} days`}
                />
                <Stat
                    label="Volume, last 7 days"
                    value={k.volumeWeek}
                    delay={60}
                    unit="pts"
                    change={
                        <Change
                            value={volumeDelta}
                            unit="%"
                            against="prior 7 days"
                        />
                    }
                />
                <Stat
                    label="Form score"
                    value={k.avgScore}
                    delay={120}
                    unit={k.avgScore != null ? "/100" : undefined}
                    change={
                        <Change
                            value={k.scoreDelta}
                            against="previous 5 sets"
                        />
                    }
                />
                <Stat
                    label="Time under hold"
                    value={k.holdSeconds >= 120 ? Math.round(k.holdSeconds / 60) : k.holdSeconds}
                    unit={k.holdSeconds >= 120 ? "min" : "s"}
                    delay={180}
                    change={`${k.totalReps.toLocaleString()} reps in total`}
                />
            </section>
        ),
        volume: () => (
            <Panel
                title="Weekly volume"
                meta={`${weekTotal.toLocaleString()} pts in 12 weeks`}
                className="h-full"
            >
                {weekTotal ? (
                    <AreaChart
                        points={weeks}
                        unit="pts"
                        ariaLabel={`Weekly training volume for 12 weeks, ${weekTotal} points in total`}
                    />
                ) : (
                    <EmptyChart className="h-[300px]">Volume shows here after your first counted set</EmptyChart>
                )}
            </Panel>
        ),
        split: () => (
            <Panel
                title="Training split"
                meta="Share of volume"
                className="h-full"
            >
                {split.length ? (
                    <HBars
                        items={split}
                        lead
                        format={(v) => `${v}%`}
                    />
                ) : (
                    <EmptyChart className="h-[300px]">Your first set fills this in</EmptyChart>
                )}
            </Panel>
        ),
        notes: () => (
            <Panel
                title="Coach notes"
                meta="Last 6 weeks"
                className="h-full"
            >
                <CoachNotes notes={notes} />
            </Panel>
        ),
        next: () => (
            <Panel
                title="Next up"
                meta="From the last debrief"
                className="h-full"
            >
                <NextUp sample={sample ? sampleData.next : null} />
            </Panel>
        ),
        consistency: () => (
            <Panel
                title="Consistency"
                meta={`${ins.rhythm.days30} active days in the last 30`}
                className="h-full"
            >
                <Heatmap weeks={ins.heat} />
            </Panel>
        ),
        score: () => (
            <Panel
                title="Form score"
                meta={ins.scoreTrend.length ? `Last ${ins.scoreTrend.length} scored sets` : null}
                className="h-full"
            >
                {ins.scoreTrend.length > 1 ? (
                    <LineChart
                        points={ins.scoreTrend.map((s) => ({ value: s.value, label: fmtDay(s.t), sub: s.name }))}
                        domain={[0, 100]}
                        height={164}
                    />
                ) : (
                    <EmptyChart className="h-[164px]">Score two sets to see a trend</EmptyChart>
                )}
            </Panel>
        ),
        top: () => (
            <Panel
                title="Top exercises"
                meta="By volume"
                className="h-full"
            >
                {ins.top.length ? (
                    <HBars
                        items={ins.top.map((t) => ({ ...t, sub: `${t.sessions} ${t.sessions === 1 ? "session" : "sessions"}` }))}
                        unit="pts"
                        lead
                    />
                ) : (
                    <EmptyChart>The moves you train most land here</EmptyChart>
                )}
            </Panel>
        ),
        mobility: () => (
            <Panel
                title="Mobility"
                meta={latestScan ? `${latestScan.overall}/100 on ${fmdDayOr(latestScan.timestamp)}` : null}
                className="h-full"
            >
                {latestScan ? (
                    <>
                        <Radar
                            size={280}
                            items={MOBILITY_TESTS.map((t) => ({ label: t.area, value: latestScan.tests?.[t.id]?.score ?? 0 }))}
                            previous={prevScan ? MOBILITY_TESTS.map((t) => prevScan.tests?.[t.id]?.score ?? 0) : undefined}
                        />
                        {prevScan && <p className="mt-1 text-center text-xs text-fg-3">Dashed line: previous scan, {prevScan.overall}/100</p>}
                    </>
                ) : (
                    <EmptyChart className="h-56">Run a Mobility Scan to map your range, left against right</EmptyChart>
                )}
            </Panel>
        ),
        recent: () => (
            <Panel
                title="Recent sessions"
                meta={ins.recent.length ? `Last ${ins.recent.length}` : null}
            >
                {ins.recent.length ? (
                    <div className="-mx-5 -mb-5 overflow-x-auto">
                        <table className="w-full min-w-[560px] text-sm">
                            <thead>
                                <tr className="border-y border-line text-left text-xs text-fg-3">
                                    <th className="px-5 py-2 font-normal">Date</th>
                                    <th className="px-5 py-2 font-normal">Exercise</th>
                                    <th className="px-5 py-2 font-normal">Source</th>
                                    <th className="px-5 py-2 text-right font-normal">Result</th>
                                    <th className="px-5 py-2 text-right font-normal">Form held to</th>
                                    <th className="px-5 py-2 text-right font-normal">Score</th>
                                </tr>
                            </thead>
                            <tbody>
                                {ins.recent.map((e, i) => (
                                    <tr
                                        key={`${e.t}-${i}`}
                                        className="border-b border-line transition-colors last:border-0 hover:bg-raised/60"
                                    >
                                        <td className="num whitespace-nowrap px-5 py-2.5 text-xs tabular-nums text-fg-3">{fmtDay(e.t)}</td>
                                        <td className="px-5 py-2.5 text-fg">{e.name}</td>
                                        <td className="px-5 py-2.5 text-fg-2">{SOURCE_LABEL[e.source]}</td>
                                        <td className="num whitespace-nowrap px-5 py-2.5 text-right text-fg-2">
                                            {e.reps ? `${e.reps} reps` : e.seconds ? fmtTime(e.seconds) : "–"}
                                        </td>
                                        <td className="num whitespace-nowrap px-5 py-2.5 text-right text-fg-2">
                                            {e.heldTo != null && e.reps ? (
                                                e.heldTo >= e.reps ? (
                                                    "every rep"
                                                ) : (
                                                    `rep ${e.heldTo}`
                                                )
                                            ) : (
                                                <span className="text-fg-3">–</span>
                                            )}
                                        </td>
                                        <td className="num px-5 py-2.5 text-right text-fg">{e.score ?? <span className="text-fg-3">–</span>}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <EmptyChart className="h-28">Sets from RepBot and holds from HoldBot show here</EmptyChart>
                )}
            </Panel>
        ),
    };

    const onDragOver = (e, overId) => {
        if (!dragId) return;
        e.preventDefault();
        if (dragId === overId || swappedWith.current === overId) return;
        swappedWith.current = overId;
        const to = items.findIndex((i) => i.id === overId);
        if (to >= 0) layout.move(dragId, to);
    };

    return (
        <div className="mx-auto flex max-w-[1440px] flex-col gap-4">
            <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 pb-2">
                <div>
                    <h1 className="title">Dashboard</h1>
                    <p className="mt-1 text-sm text-fg-3">
                        {new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
                    </p>
                </div>
                {customizable &&
                    (editing ? (
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                className="btn-ghost px-3 text-sm"
                                onClick={layout.reset}
                                disabled={layout.isDefault}
                            >
                                <RotateCcw
                                    size={15}
                                    strokeWidth={1.5}
                                />
                                Reset layout
                            </button>
                            <button
                                type="button"
                                className="btn-primary"
                                onClick={() => setEditing(false)}
                            >
                                Done
                            </button>
                        </div>
                    ) : (
                        <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => setEditing(true)}
                        >
                            <LayoutGrid
                                size={15}
                                strokeWidth={1.5}
                            />
                            Arrange
                        </button>
                    ))}
            </header>

            {!isAuthenticated && (
                <SampleBar
                    source={source}
                    onSource={setSource}
                    localCount={exercises.length}
                />
            )}

            {firstSet && !editing && (
                <FirstSetBar
                    preview={preview}
                    onPreview={setPreview}
                />
            )}

            {editing && (
                <p
                    className="text-sm text-fg-3"
                    role="status"
                >
                    Drag a widget to move it, or use the arrows. Pick a width at the top of each one. Changes save as you make them.
                </p>
            )}

            <div className="relative grid grid-cols-6 gap-4">
                {shown.map((item, index) => {
                    const widget = WIDGET_BY_ID[item.id];
                    return (
                        <div
                            key={item.id}
                            ref={glide(item.id)}
                            className={cn(
                                SPAN[item.size],
                                "relative flex min-w-0 flex-col",
                                editing && "rounded-2xl outline-dashed outline-1 outline-offset-4 outline-line-strong",
                                dragId === item.id && "opacity-50",
                            )}
                            draggable={editing}
                            onDragStart={(e) => {
                                setDragId(item.id);
                                swappedWith.current = null;
                                e.dataTransfer.effectAllowed = "move";
                                e.dataTransfer.setData("text/plain", item.id);
                            }}
                            onDragEnd={() => {
                                setDragId(null);
                                swappedWith.current = null;
                            }}
                            onDragOver={(e) => onDragOver(e, item.id)}
                            onDrop={(e) => e.preventDefault()}
                        >
                            {editing && (
                                <EditBar
                                    widget={widget}
                                    item={item}
                                    index={index}
                                    count={shown.length}
                                    onMove={(to) => layout.move(item.id, items.indexOf(shown[to]))}
                                    onSize={(size) => layout.update(item.id, { size })}
                                    onHide={() => layout.update(item.id, { hidden: true })}
                                />
                            )}
                            <div className={cn("min-h-0 flex-1", editing && "pointer-events-none select-none")}>{render[item.id]()}</div>
                        </div>
                    );
                })}
            </div>

            {editing && hidden.length > 0 && (
                <section
                    aria-label="Hidden widgets"
                    className="rounded-2xl border border-dashed border-line-strong p-4"
                >
                    <p className="text-sm text-fg-2">Hidden</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                        {hidden.map((h) => (
                            <button
                                key={h.id}
                                type="button"
                                className="btn-secondary"
                                onClick={() => layout.update(h.id, { hidden: false })}
                            >
                                <Plus
                                    size={15}
                                    strokeWidth={1.5}
                                />
                                {WIDGET_BY_ID[h.id].title}
                            </button>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
};

const fmdDayOr = (t) => (t ? fmtDay(t) : "");

export default DashboardPage;
