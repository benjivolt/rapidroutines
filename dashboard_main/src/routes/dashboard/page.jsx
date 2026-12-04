import { useMemo } from "react";
import { Link } from "react-router-dom";
import PropTypes from "prop-types";
import { MOBILITY_TESTS } from "@motion/mobility.js";
import { AreaChart } from "@/components/charts/area-chart";
import { Heatmap } from "@/components/charts/heatmap";
import { LineChart } from "@/components/charts/line-chart";
import { HBars } from "@/components/charts/hbars";
import { Radar } from "@/components/charts/radar";
import { EmptyChart } from "@/components/charts/kit";
import { useAuth } from "@/contexts/auth-context";
import { useExercises } from "@/contexts/exercise-context";
import { useTracker } from "@/contexts/tracker-context";
import { useRapidTree } from "@/contexts/rapidtree-context";
import { useMobilityScans } from "@/features/workouts/use-mobility-scans";
import { buildInsights } from "@/features/workouts/insights";
import { treeSummary } from "@/features/rapidtree/skills";
import { cn } from "@/utils/cn";

const SOURCES = [
    { key: "repbot", label: "RepBot" },
    { key: "holdbot", label: "HoldBot" },
    { key: "tracker", label: "Planned sessions" },
];
const SOURCE_LABEL = { repbot: "RepBot", holdbot: "HoldBot", tracker: "Planner" };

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

function Stat({ label, value, unit, change }) {
    return (
        <div className="min-w-0 bg-surface px-5 py-4">
            <p className="text-xs text-fg-3">{label}</p>
            <p className="mt-2 font-mono text-[28px] leading-none tabular-nums text-fg">
                {value ?? "–"}
                {unit && value != null && <span className="ml-1.5 font-sans text-sm text-fg-3">{unit}</span>}
            </p>
            <p className="mt-2 truncate text-xs text-fg-3">{change}</p>
        </div>
    );
}

Stat.propTypes = { label: PropTypes.string.isRequired, value: PropTypes.oneOfType([PropTypes.number, PropTypes.string]), unit: PropTypes.string, change: PropTypes.node };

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

const DashboardPage = () => {
    const { isAuthenticated } = useAuth();
    const { exercises } = useExercises();
    const { entries } = useTracker();
    const { treeProgress } = useRapidTree();
    const { scans } = useMobilityScans();

    const ins = useMemo(() => buildInsights(exercises, entries), [exercises, entries]);
    const tree = useMemo(() => treeSummary(treeProgress), [treeProgress]);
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
                    <p className="mt-1 text-sm text-fg-3">{new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</p>
                </div>
                {!isAuthenticated && (
                    <p className="text-sm text-fg-3">
                        Saved in this browser.{" "}
                        <Link to="/login" className="text-fg underline-offset-4 hover:underline">
                            Sign in to sync
                        </Link>
                    </p>
                )}
            </header>

            <section aria-label="Key numbers" className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line lg:grid-cols-4">
                <Stat label="Streak" value={k.streak} unit={k.streak === 1 ? "day" : "days"} change={`Longest ${k.longest} days`} />
                <Stat label="Volume, last 7 days" value={k.volumeWeek.toLocaleString()} unit="pts" change={<Change value={volumeDelta} unit="%" against="prior 7 days" />} />
                <Stat label="Form score" value={k.avgScore} unit={k.avgScore != null ? "/100" : undefined} change={<Change value={k.scoreDelta} against="previous 5 sets" />} />
                <Stat
                    label="Time under hold"
                    value={k.holdSeconds >= 120 ? Math.round(k.holdSeconds / 60) : k.holdSeconds}
                    unit={k.holdSeconds >= 120 ? "min" : "s"}
                    change={`${k.totalReps.toLocaleString()} reps in total`}
                />
            </section>

            <div className="grid gap-4 xl:grid-cols-3">
                <Panel title="Weekly volume" meta={`${weekTotal.toLocaleString()} pts in 12 weeks`} className="xl:col-span-2">
                    {weekTotal ? (
                        <AreaChart points={weeks} unit="pts" ariaLabel={`Weekly training volume for 12 weeks, ${weekTotal} points in total`} />
                    ) : (
                        <EmptyChart className="h-[300px]">Volume shows here after your first counted set</EmptyChart>
                    )}
                </Panel>
                <Panel title="Training split" meta="Share of volume">
                    {split.length ? <HBars items={split} lead format={(v) => `${v}%`} /> : <EmptyChart className="h-[300px]">No sessions yet</EmptyChart>}
                </Panel>
            </div>

            <div className="grid gap-4 xl:grid-cols-3">
                <Panel title="Consistency" meta={`${ins.rhythm.days30} active days in the last 30`} className="xl:col-span-2">
                    <Heatmap weeks={ins.heat} />
                </Panel>
                <Panel title="Form score" meta={ins.scoreTrend.length ? `Last ${ins.scoreTrend.length} scored sets` : null}>
                    {ins.scoreTrend.length > 1 ? (
                        <LineChart points={ins.scoreTrend.map((s) => ({ value: s.value, label: fmtDay(s.t), sub: s.name }))} domain={[0, 100]} height={164} />
                    ) : (
                        <EmptyChart className="h-[164px]">Score two sets to see a trend</EmptyChart>
                    )}
                </Panel>
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
                <Panel title="Top exercises" meta="By volume">
                    {ins.top.length ? (
                        <HBars items={ins.top.map((t) => ({ ...t, sub: `${t.sessions} ${t.sessions === 1 ? "session" : "sessions"}` }))} unit="pts" lead />
                    ) : (
                        <EmptyChart>No sessions yet</EmptyChart>
                    )}
                </Panel>
                <Panel title="Mobility" meta={latestScan ? `${latestScan.overall}/100 on ${fmdDayOr(latestScan.timestamp)}` : null}>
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
                        <EmptyChart className="h-56">No mobility scan yet</EmptyChart>
                    )}
                </Panel>
                <Panel title="RapidTree" meta={`${tree.done} of ${tree.total} skills`}>
                    <ul className="space-y-3">
                        {tree.cats.map((c, i) => (
                            <li key={c.id}>
                                <div className="mb-1 flex justify-between text-xs">
                                    <span className="text-fg-2">{c.label}</span>
                                    <span className="font-mono tabular-nums text-fg-3">
                                        {c.done}/{c.total}
                                    </span>
                                </div>
                                <div className="h-1.5 rounded-full bg-raised">
                                    <div
                                        className="h-full rounded-full bg-accent"
                                        style={{ width: `${(c.done / c.total) * 100}%`, animation: `grow-x .6s ${i * 0.05}s cubic-bezier(0.22,1,0.36,1) both` }}
                                    />
                                </div>
                            </li>
                        ))}
                    </ul>
                </Panel>
            </div>

            <Panel title="Recent sessions" meta={ins.recent.length ? `Last ${ins.recent.length}` : null}>
                {ins.recent.length ? (
                    <div className="-mx-5 -mb-5 overflow-x-auto">
                        <table className="w-full min-w-[560px] text-sm">
                            <thead>
                                <tr className="border-y border-line text-left text-xs text-fg-3">
                                    <th className="px-5 py-2 font-normal">Date</th>
                                    <th className="px-5 py-2 font-normal">Exercise</th>
                                    <th className="px-5 py-2 font-normal">Source</th>
                                    <th className="px-5 py-2 text-right font-normal">Result</th>
                                    <th className="px-5 py-2 text-right font-normal">Score</th>
                                </tr>
                            </thead>
                            <tbody>
                                {ins.recent.map((e, i) => (
                                    <tr key={`${e.t}-${i}`} className="border-b border-line transition-colors last:border-0 hover:bg-raised/60">
                                        <td className="whitespace-nowrap px-5 py-2.5 font-mono text-xs tabular-nums text-fg-3">{fmtDay(e.t)}</td>
                                        <td className="px-5 py-2.5 text-fg">{e.name}</td>
                                        <td className="px-5 py-2.5 text-fg-2">{SOURCE_LABEL[e.source]}</td>
                                        <td className="whitespace-nowrap px-5 py-2.5 text-right font-mono tabular-nums text-fg-2">
                                            {e.reps ? `${e.reps} reps` : e.seconds ? fmtTime(e.seconds) : "–"}
                                        </td>
                                        <td className="px-5 py-2.5 text-right font-mono tabular-nums text-fg">{e.score ?? <span className="text-fg-3">–</span>}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <EmptyChart className="h-28">Sessions from RepBot, HoldBot and the planner show here</EmptyChart>
                )}
            </Panel>
        </div>
    );
};

const fmdDayOr = (t) => (t ? fmtDay(t) : "");

export default DashboardPage;
