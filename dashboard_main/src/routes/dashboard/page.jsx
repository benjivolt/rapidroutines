import { useMemo } from "react";
import { Link } from "react-router-dom";
import PropTypes from "prop-types";
import { ArrowRight } from "lucide-react";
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
function NextUp() {
    const last = useMemo(() => {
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
    }, []);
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

const DashboardPage = () => {
    const { isAuthenticated } = useAuth();
    const { exercises } = useExercises();
    const { scans } = useMobilityScans();

    const ins = useMemo(() => buildInsights(exercises), [exercises]);
    const notes = useMemo(() => coachNotes(exercises, { limit: 5 }), [exercises]);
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

    return (
        <div className="mx-auto flex max-w-[1440px] flex-col gap-4">
            <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 pb-2">
                <div>
                    <h1 className="title">Dashboard</h1>
                    <p className="mt-1 text-sm text-fg-3">
                        {new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
                    </p>
                </div>
                {!isAuthenticated && (
                    <p className="text-sm text-fg-3">
                        Saved in this browser.{" "}
                        <Link
                            to="/login"
                            className="text-fg underline-offset-4 hover:underline"
                        >
                            Sign in to sync
                        </Link>
                    </p>
                )}
            </header>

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

            <div className="grid gap-4 xl:grid-cols-3">
                <Panel
                    title="Weekly volume"
                    meta={`${weekTotal.toLocaleString()} pts in 12 weeks`}
                    className="xl:col-span-2"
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
                <Panel
                    title="Training split"
                    meta="Share of volume"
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
            </div>

            <div className="grid gap-4 xl:grid-cols-3">
                <Panel
                    title="Coach notes"
                    meta="Last 6 weeks"
                    className="xl:col-span-2"
                >
                    <CoachNotes notes={notes} />
                </Panel>
                <Panel
                    title="Next up"
                    meta="From your last debrief"
                >
                    <NextUp />
                </Panel>
            </div>

            <div className="grid gap-4 xl:grid-cols-3">
                <Panel
                    title="Consistency"
                    meta={`${ins.rhythm.days30} active days in the last 30`}
                    className="xl:col-span-2"
                >
                    <Heatmap weeks={ins.heat} />
                </Panel>
                <Panel
                    title="Form score"
                    meta={ins.scoreTrend.length ? `Last ${ins.scoreTrend.length} scored sets` : null}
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
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
                <Panel
                    title="Top exercises"
                    meta="By volume"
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
                <Panel
                    title="Mobility"
                    meta={latestScan ? `${latestScan.overall}/100 on ${fmdDayOr(latestScan.timestamp)}` : null}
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
            </div>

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
                                        <td className="whitespace-nowrap px-5 py-2.5 num text-xs tabular-nums text-fg-3">{fmtDay(e.t)}</td>
                                        <td className="px-5 py-2.5 text-fg">{e.name}</td>
                                        <td className="px-5 py-2.5 text-fg-2">{SOURCE_LABEL[e.source]}</td>
                                        <td className="whitespace-nowrap px-5 py-2.5 text-right num text-fg-2">
                                            {e.reps ? `${e.reps} reps` : e.seconds ? fmtTime(e.seconds) : "–"}
                                        </td>
                                        <td className="whitespace-nowrap px-5 py-2.5 text-right num text-fg-2">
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
                                        <td className="px-5 py-2.5 text-right num text-fg">
                                            {e.score ?? <span className="text-fg-3">–</span>}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <EmptyChart className="h-28">Sets from RepBot and holds from HoldBot show here</EmptyChart>
                )}
            </Panel>
        </div>
    );
};

const fmdDayOr = (t) => (t ? fmtDay(t) : "");

export default DashboardPage;
