import { useMemo } from "react";
import { Link } from "react-router-dom";
import PropTypes from "prop-types";
import { Activity, ArrowDownRight, ArrowRight, ArrowUpRight, Dumbbell, Flame, MessageSquare, ScanLine, Target, Timer, TreePine, Zap } from "lucide-react";
import { MOBILITY_TESTS } from "@motion/mobility.js";
import { ExerciseLog } from "@/components/exercise-log";
import { SavedExercises } from "@/components/saved-exercises";
import { RecentChatbotChats } from "@/components/recent-chatbot-chats";
import { Heatmap } from "@/components/charts/heatmap";
import { LineChart } from "@/components/charts/line-chart";
import { Donut } from "@/components/charts/donut";
import { StackedColumns } from "@/components/charts/stacked-columns";
import { HBars } from "@/components/charts/hbars";
import { Radar } from "@/components/charts/radar";
import { EmptyChart } from "@/components/charts/kit";
import { SERIES } from "@/components/charts/scale";
import { useAuth } from "@/contexts/auth-context";
import { useExercises } from "@/contexts/exercise-context";
import { useTracker } from "@/contexts/tracker-context";
import { useRapidTree } from "@/contexts/rapidtree-context";
import { useMobilityScans } from "@/features/workouts/use-mobility-scans";
import { buildInsights } from "@/features/workouts/insights";
import { treeSummary } from "@/features/rapidtree/skills";
import { Footer } from "@/layouts/footer";
import { cn } from "@/utils/cn";

const TOOLS = [
    { to: "/repbot", icon: Activity, name: "RepBot", text: "Count reps, score form", tone: "bg-brand-50 text-brand-700" },
    { to: "/holdbot", icon: Timer, name: "HoldBot", text: "Time skill holds", tone: "bg-violet-50 text-violet-700" },
    { to: "/mobility", icon: ScanLine, name: "Mobility Scan", text: "Measure range of motion", tone: "bg-emerald-50 text-emerald-700" },
    { to: "/exercise-tracker", icon: Dumbbell, name: "Log a workout", text: "Sets, reps, weight", tone: "bg-amber-50 text-amber-700" },
];

const SOURCES = [
    { key: "repbot", label: "RepBot" },
    { key: "holdbot", label: "HoldBot" },
    { key: "tracker", label: "Tracker" },
];

function greeting() {
    const h = new Date().getHours();
    return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

function Card({ title, aside, children, className }) {
    return (
        <section className={cn("panel flex flex-col p-5 animate-rise-in", className)}>
            <div className="mb-4 flex items-baseline justify-between gap-3">
                <h2 className="font-semibold text-slate-900">{title}</h2>
                {aside && <div className="text-xs text-slate-500">{aside}</div>}
            </div>
            <div className="flex-1">{children}</div>
        </section>
    );
}

Card.propTypes = { title: PropTypes.node.isRequired, aside: PropTypes.node, children: PropTypes.node, className: PropTypes.string };

function Kpi({ icon: Icon, label, value, unit, delta, deltaUnit = "", hint, tone }) {
    const up = delta > 0;
    return (
        <div className="panel p-4 animate-rise-in">
            <div className="flex items-center gap-2 text-slate-500">
                <span className={cn("grid h-7 w-7 place-items-center rounded-lg", tone)}>
                    <Icon className="h-4 w-4" />
                </span>
                <span className="text-xs font-medium">{label}</span>
            </div>
            <p className="mt-3 text-[28px] font-semibold leading-none tracking-tight tabular-nums text-slate-900">
                {value ?? "–"}
                {unit && value != null && <span className="ml-1 text-sm font-medium text-slate-500">{unit}</span>}
            </p>
            <div className="mt-2 flex items-center gap-2 text-xs">
                {delta != null && delta !== 0 && (
                    <span className={cn("inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-semibold", up ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700")}>
                        {up ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                        {Math.abs(delta)}
                        {deltaUnit}
                    </span>
                )}
                {hint && <span className="truncate text-slate-500">{hint}</span>}
            </div>
        </div>
    );
}

Kpi.propTypes = {
    icon: PropTypes.elementType.isRequired,
    label: PropTypes.string.isRequired,
    value: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    unit: PropTypes.string,
    delta: PropTypes.number,
    deltaUnit: PropTypes.string,
    hint: PropTypes.string,
    tone: PropTypes.string,
};

const fmtDay = (t) => new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric" });

const DashboardPage = () => {
    const { isAuthenticated, user } = useAuth();
    const { exercises } = useExercises();
    const { entries } = useTracker();
    const { treeProgress } = useRapidTree();
    const { scans } = useMobilityScans();

    const ins = useMemo(() => buildInsights(exercises, entries), [exercises, entries]);
    const tree = useMemo(() => treeSummary(treeProgress), [treeProgress]);
    const k = ins.kpis;
    const firstName = user?.name?.split(" ")[0];
    const volumeDelta = k.volumePrev ? Math.round(((k.volumeWeek - k.volumePrev) / k.volumePrev) * 100) : null;
    const latestScan = scans.at(-1);
    const prevScan = scans.at(-2);
    const weekHasData = ins.weekly.some((w) => Object.values(w.values).some(Boolean));
    const nextSkills = tree.cats.filter((c) => c.next).slice(0, 3);

    return (
        <div className="flex flex-col gap-5">
            <header className="flex flex-wrap items-end justify-between gap-3 animate-rise-in">
                <div>
                    <p className="eyebrow text-brand-600">{new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</p>
                    <h1 className="title mt-1">{isAuthenticated ? `${greeting()}${firstName ? `, ${firstName}` : ""}` : "Dashboard"}</h1>
                </div>
                <div className="flex gap-2">
                    {!isAuthenticated && (
                        <Link to="/login" className="btn-secondary">
                            Sign in to sync
                        </Link>
                    )}
                    <Link to="/repbot" className="btn-primary">
                        <Zap className="h-4 w-4" /> Quick set
                    </Link>
                </div>
            </header>

            <section aria-label="Tools" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                {TOOLS.map((t, i) => (
                    <Link
                        key={t.to}
                        to={t.to}
                        className="panel group flex items-center gap-3 p-3.5 transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
                        style={{ animation: `rise-in .45s ${i * 0.04}s both` }}
                    >
                        <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-xl", t.tone)}>
                            <t.icon className="h-5 w-5" />
                        </span>
                        <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-slate-900">{t.name}</span>
                            <span className="block truncate text-xs text-slate-500">{t.text}</span>
                        </span>
                        <ArrowRight className="hidden h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500 sm:block" />
                    </Link>
                ))}
            </section>

            <section aria-label="Key numbers" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Kpi icon={Flame} tone="bg-rose-50 text-rose-600" label="Streak" value={k.streak} unit={k.streak === 1 ? "day" : "days"} hint={`Best ${k.longest}`} />
                <Kpi icon={Activity} tone="bg-brand-50 text-brand-700" label="Volume, 7 days" value={k.volumeWeek.toLocaleString()} unit="pts" delta={volumeDelta} deltaUnit="%" hint="vs prior week" />
                <Kpi icon={Target} tone="bg-emerald-50 text-emerald-700" label="Form score" value={k.avgScore} delta={k.scoreDelta} hint="last 5 vs 5 before" />
                <Kpi
                    icon={Timer}
                    tone="bg-violet-50 text-violet-700"
                    label="Time under hold"
                    value={k.holdSeconds >= 120 ? Math.round(k.holdSeconds / 60) : k.holdSeconds}
                    unit={k.holdSeconds >= 120 ? "min" : "s"}
                    hint={`${k.totalReps.toLocaleString()} reps total`}
                />
            </section>

            <div className="grid gap-5 lg:grid-cols-5">
                <Card title="Consistency" aside={`${k.activeDays} active days`} className="lg:col-span-3">
                    <Heatmap weeks={ins.heat} />
                    <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-4">
                        {[
                            ["Last 30 days", `${ins.rhythm.days30} days`],
                            ["Per active day", `${ins.rhythm.perActiveDay} pts`],
                            ["Best day", ins.rhythm.bestDay ? `${ins.rhythm.bestDay.value} pts` : "–"],
                            ["Favourite day", ins.rhythm.topWeekday || "–"],
                        ].map(([label, value]) => (
                            <div key={label}>
                                <dt className="text-xs text-slate-500">{label}</dt>
                                <dd className="mt-0.5 text-sm font-semibold tabular-nums text-slate-900">{value}</dd>
                            </div>
                        ))}
                    </dl>
                </Card>
                <Card title="Training split" aside="by volume" className="lg:col-span-2">
                    {ins.empty ? <EmptyChart>Log a session to see your split</EmptyChart> : <Donut items={ins.split} centerLabel="points" />}
                </Card>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
                <Card title="Weekly volume" aside="last 10 weeks">
                    {weekHasData ? <StackedColumns columns={ins.weekly} series={SOURCES} /> : <EmptyChart className="h-52">No training in the last 10 weeks</EmptyChart>}
                </Card>
                <Card title="Form score" aside={ins.scoreTrend.length ? `last ${ins.scoreTrend.length} sets` : null}>
                    {ins.scoreTrend.length > 1 ? (
                        <LineChart
                            points={ins.scoreTrend.map((s) => ({ value: s.value, label: fmtDay(s.t), sub: s.name }))}
                            domain={[0, 100]}
                            color={SERIES[2]}
                        />
                    ) : (
                        <EmptyChart className="h-52">Score two RepBot or HoldBot sets to see a trend</EmptyChart>
                    )}
                </Card>
            </div>

            <div className="grid gap-5 lg:grid-cols-3">
                <Card title="Top exercises" aside="volume">
                    {ins.top.length ? (
                        <HBars items={ins.top.map((t) => ({ ...t, sub: `${t.sessions} ${t.sessions === 1 ? "session" : "sessions"}` }))} unit="pts" />
                    ) : (
                        <EmptyChart>Nothing logged yet</EmptyChart>
                    )}
                </Card>
                <Card
                    title="Mobility"
                    aside={
                        latestScan ? (
                            <span>
                                <span className="font-semibold text-slate-900">{latestScan.overall}</span>/100 · {fmtDay(latestScan.timestamp)}
                            </span>
                        ) : null
                    }
                >
                    {latestScan ? (
                        <>
                            <Radar
                                size={280}
                                items={MOBILITY_TESTS.map((t) => ({ label: t.area, value: latestScan.tests?.[t.id]?.score ?? 0 }))}
                                previous={prevScan ? MOBILITY_TESTS.map((t) => prevScan.tests?.[t.id]?.score ?? 0) : undefined}
                            />
                            {prevScan && <p className="mt-1 text-center text-xs text-slate-500">Dashed: previous scan ({prevScan.overall})</p>}
                        </>
                    ) : (
                        <EmptyChart className="h-56">
                            <Link to="/mobility" className="btn-secondary">
                                <ScanLine className="h-4 w-4" /> Run a scan
                            </Link>
                        </EmptyChart>
                    )}
                </Card>
                <Card
                    title="RapidTree"
                    aside={
                        <span>
                            <span className="font-semibold text-slate-900">{tree.done}</span>/{tree.total} skills
                        </span>
                    }
                >
                    <ul className="space-y-2.5">
                        {tree.cats.map((c, i) => (
                            <li key={c.id}>
                                <div className="mb-1 flex justify-between text-xs">
                                    <span className="font-medium text-slate-700">{c.label}</span>
                                    <span className="tabular-nums text-slate-500">
                                        {c.done}/{c.total}
                                    </span>
                                </div>
                                <div className="h-2 rounded-full bg-slate-100">
                                    <div
                                        className="h-full rounded-full"
                                        style={{ width: `${Math.max(c.done ? 4 : 0, (c.done / c.total) * 100)}%`, background: SERIES[i], animation: `grow-x .6s ${i * 0.05}s both` }}
                                    />
                                </div>
                            </li>
                        ))}
                    </ul>
                    {nextSkills.length > 0 && (
                        <div className="mt-4 border-t border-slate-100 pt-3">
                            <p className="eyebrow mb-2">Up next</p>
                            <div className="flex flex-wrap gap-1.5">
                                {nextSkills.map((c) => (
                                    <Link key={c.id} to={`/rapidtree?skill=${c.next.id}&path=${c.id}`} className="chip bg-slate-100 text-slate-700 hover:bg-slate-200">
                                        <TreePine className="h-3 w-3" /> {c.next.title}
                                    </Link>
                                ))}
                            </div>
                        </div>
                    )}
                </Card>
            </div>

            {isAuthenticated ? (
                <>
                    <div className="grid gap-5 lg:grid-cols-2">
                        <ExerciseLog maxItems={6} />
                        <div className="panel overflow-hidden">
                            <SavedExercises maxItems={4} />
                        </div>
                    </div>
                    <div className="panel overflow-hidden">
                        <RecentChatbotChats maxItems={2} />
                    </div>
                </>
            ) : (
                <section className="panel flex flex-col items-start gap-4 p-5 sm:flex-row sm:items-center">
                    <p className="flex-1 text-sm text-slate-600">
                        <span className="font-semibold text-slate-900">Save camera sessions and skills.</span> Sign in to keep RepBot and HoldBot history, streaks and
                        RapidTree progress.
                    </p>
                    <div className="flex gap-2">
                        <Link to="/login" className="btn-secondary">
                            Sign in
                        </Link>
                        <Link to="/signup" className="btn-primary">
                            Create account
                        </Link>
                    </div>
                </section>
            )}

            <Link to="/chatbot" className="panel group flex items-center gap-3 p-4 transition hover:border-slate-300">
                <MessageSquare className="h-5 w-5 text-slate-400" />
                <span className="flex-1 text-sm">
                    <span className="font-semibold">Ask the coach</span> <span className="text-slate-500">· routines, progressions, form fixes</span>
                </span>
                <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5" />
            </Link>

            <Footer />
        </div>
    );
};

export default DashboardPage;
