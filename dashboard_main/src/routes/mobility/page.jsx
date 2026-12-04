import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import PropTypes from "prop-types";
import { ArrowLeft, ArrowRight, Check, Flag, RotateCcw, Sparkles } from "lucide-react";
import { MOBILITY_TESTS, MobilityTracker } from "@motion/mobility.js";
import { Pose } from "@motion/pose.js";
import { animate, params } from "@motion/synthetic.js";
import { MOBILITY_DEMOS } from "@motion/demos.js";
import { usePoseSession } from "@/features/motion/use-pose-session";
import { PoseStage } from "@/features/motion/pose-stage";
import { useMobilityScans } from "@/features/workouts/use-mobility-scans";
import { PageHeader } from "@/components/ui/page-header";
import { Radar } from "@/components/charts/radar";
import { Footer } from "@/layouts/footer";
import { cn } from "@/utils/cn";

const RATING_STYLE = {
    limited: "bg-rose-50 text-rose-700",
    average: "bg-amber-50 text-amber-700",
    good: "bg-sky-50 text-sky-700",
    excellent: "bg-emerald-50 text-emerald-700",
};

const MobilityPage = () => {
    const [step, setStep] = useState(0);
    const [results, setResults] = useState({});
    const [live, setLive] = useState(null);
    const [finished, setFinished] = useState(false);
    const [savedState, setSavedState] = useState(null);
    const [previous, setPrevious] = useState(null);
    const test = MOBILITY_TESTS[step];
    const trackerRef = useRef(new MobilityTracker(test));
    const lastPush = useRef(0);
    const { scans, addScan } = useMobilityScans();

    const onFrame = useCallback(({ image, world, aspect, t }) => {
        if (!image) return null;
        const r = trackerRef.current.update(new Pose(image, world, { aspect }), t);
        const now = performance.now();
        if (now - lastPush.current > 80) {
            lastPush.current = now;
            setLive(r);
        }
        return null;
    }, []);

    const session = usePoseSession({ onFrame });

    useEffect(() => {
        trackerRef.current = new MobilityTracker(test);
        setLive(null);
        if (session.source === "demo") startDemo(test.id);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [test]);

    const startDemo = (id = test.id) => {
        const t = MOBILITY_TESTS.find((x) => x.id === id);
        trackerRef.current = new MobilityTracker(t);
        const d = MOBILITY_DEMOS[id];
        const start = params({ view: d.pose.view, pitch: d.pose.pitch });
        const keys = [{ pose: start, hold: 0.6 }, { pose: d.pose, move: 1.6, hold: 1.5 }, { pose: start, move: 1.2, hold: 0.6 }];
        if (t.sides === "each") {
            // Mirror the demo so both sides get measured.
            const mirrored = { ...d.pose, left: d.pose.right, right: d.pose.left, trunkSide: -(d.pose.trunkSide || 0) };
            keys.push({ pose: mirrored, move: 1.6, hold: 1.5 }, { pose: start, move: 1.2, hold: 0.6 });
        }
        session.startDemo(animate(keys, { noise: 0.001 }));
    };

    const record = () => {
        const r = trackerRef.current.result();
        const next = { ...results, [test.id]: r };
        setResults(next);
        if (step < MOBILITY_TESTS.length - 1) setStep(step + 1);
        else finish(next);
    };

    const finish = async (res = results) => {
        setFinished(true);
        setPrevious(scans.at(-1) ?? null);
        session.stop();
        const measured = Object.values(res).filter((r) => r.value != null);
        if (!measured.length) return;
        const ok = await addScan({
            overall: Math.round(measured.reduce((s, r) => s + r.score, 0) / measured.length),
            tests: Object.fromEntries(Object.values(res).map((r) => [r.id, { value: r.value, best: r.best, score: r.score, rating: r.rating }])),
        });
        setSavedState(ok ? "saved" : "error");
    };

    const restart = () => {
        setResults({});
        setStep(0);
        setFinished(false);
        setSavedState(null);
    };

    const bestLive = live?.best ? Object.values(live.best).filter((v) => v != null) : [];
    const liveVals = live?.live ? Object.entries(live.live).filter(([, v]) => v != null) : [];

    const hud = (
        <div className="pointer-events-none absolute inset-0 z-10">
            <span className="absolute left-3 top-3 rounded-full bg-black/55 px-3 py-1 text-xs font-semibold text-white backdrop-blur sm:left-4 sm:top-4">
                {test.name} · {test.area}
            </span>
            <div className="absolute bottom-3 left-3 flex gap-2 sm:bottom-4 sm:left-4">
                {(test.sides === "each" ? ["left", "right"] : ["both"]).map((s) => (
                    <div key={s} className="min-w-[96px] rounded-2xl bg-black/60 px-4 py-2.5 text-white backdrop-blur">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-300">{s === "both" ? "Best" : `${s} best`}</p>
                        <p className="text-3xl font-semibold tabular-nums leading-none">
                            {live?.best?.[s] ?? "–"}
                            <span className="text-base text-slate-300">{test.unit}</span>
                        </p>
                        <p className="mt-1 text-xs tabular-nums text-slate-300">now {live?.live?.[s] != null ? Math.round(live.live[s]) : "–"}</p>
                    </div>
                ))}
            </div>
            {!liveVals.length && (
                <span className="absolute left-1/2 top-12 -translate-x-1/2 rounded-full bg-amber-500/90 px-3 py-1 text-xs font-semibold text-white sm:top-4">
                    Get into the test position
                </span>
            )}
        </div>
    );

    return (
        <div className="flex flex-col gap-6">
            <PageHeader
                eyebrow="Assess · Mobility Scan"
                title="Mobility Scan"
                description="Six guided range-of-motion tests build your mobility profile, point out left/right imbalances, and suggest the stretches that would help most."
                actions={
                    finished ? (
                        <button type="button" className="btn-secondary" onClick={restart}>
                            <RotateCcw className="h-4 w-4" /> New scan
                        </button>
                    ) : null
                }
            />

            {!finished ? (
                <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
                    <div className="flex min-w-0 flex-col gap-4">
                        <PoseStage session={session} onDemo={() => startDemo()} hud={hud} setupHint={test.instructions} />
                        <div className="panel flex flex-wrap items-center gap-3 p-3">
                            <button type="button" className="btn-secondary" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
                                <ArrowLeft className="h-4 w-4" /> Back
                            </button>
                            <button type="button" className="btn-secondary" onClick={() => trackerRef.current.reset()}>
                                <RotateCcw className="h-4 w-4" /> Redo test
                            </button>
                            <span className="text-sm text-slate-500">{bestLive.length ? "Hold your end range for a moment, then continue." : "Move slowly to your end range."}</span>
                            <button type="button" className="btn-primary ml-auto" onClick={record}>
                                {step < MOBILITY_TESTS.length - 1 ? (
                                    <>
                                        Next test <ArrowRight className="h-4 w-4" />
                                    </>
                                ) : (
                                    <>
                                        <Flag className="h-4 w-4" /> See my profile
                                    </>
                                )}
                            </button>
                        </div>
                    </div>

                    <aside className="panel p-4">
                        <p className="font-semibold">Test {step + 1} of {MOBILITY_TESTS.length}</p>
                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                            <div className="h-full rounded-full bg-brand-600 transition-all duration-500" style={{ width: `${(step / MOBILITY_TESTS.length) * 100}%` }} />
                        </div>
                        <ol className="mt-4 space-y-1">
                            {MOBILITY_TESTS.map((t, i) => {
                                const r = results[t.id];
                                return (
                                    <li key={t.id}>
                                        <button
                                            type="button"
                                            onClick={() => setStep(i)}
                                            className={cn(
                                                "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition",
                                                i === step ? "bg-brand-50 ring-1 ring-brand-200" : "hover:bg-slate-50",
                                            )}
                                        >
                                            <span
                                                className={cn(
                                                    "grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-semibold",
                                                    r ? "bg-emerald-100 text-emerald-700" : i === step ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-500",
                                                )}
                                            >
                                                {r ? <Check className="h-3.5 w-3.5" /> : i + 1}
                                            </span>
                                            <span className="min-w-0 flex-1">
                                                <span className="block font-medium text-slate-900">{t.name}</span>
                                                <span className="block text-xs text-slate-500">{t.area}</span>
                                            </span>
                                            {r?.value != null && <span className="text-xs tabular-nums text-slate-500">{r.value}°</span>}
                                        </button>
                                    </li>
                                );
                            })}
                        </ol>
                        <div className="mt-4 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
                            <p className="font-medium text-slate-900">How to do this test</p>
                            <p className="mt-1">{test.instructions}</p>
                        </div>
                    </aside>
                </div>
            ) : (
                <MobilityReport results={results} previous={previous} savedState={savedState} />
            )}
            <Footer />
        </div>
    );
};

function MobilityReport({ results, previous, savedState }) {
    const rows = MOBILITY_TESTS.map((t) => ({ test: t, r: results[t.id] }));
    const measured = rows.filter((x) => x.r?.value != null);
    const overall = measured.length ? Math.round(measured.reduce((s, x) => s + x.r.score, 0) / measured.length) : null;
    const weakest = [...measured].sort((a, b) => a.r.score - b.r.score).slice(0, 2);
    const stretches = [...new Set(weakest.flatMap((x) => x.test.stretches))].slice(0, 4);
    const imbalances = measured.filter((x) => (x.r.asymmetry ?? 0) >= 8);
    const radarItems = MOBILITY_TESTS.map((t) => ({ label: t.area, value: results[t.id]?.score ?? 0 }));
    const prevItems = previous ? MOBILITY_TESTS.map((t) => previous.tests?.[t.id]?.score ?? 0) : null;

    const trend = previous && overall != null ? overall - (previous.overall ?? 0) : null;

    return (
        <div className="grid gap-6 lg:grid-cols-5 animate-rise-in">
            <section className="panel p-5 lg:col-span-2">
                <p className="eyebrow text-brand-600">Mobility profile</p>
                <div className="mt-1 flex items-baseline gap-2">
                    <p className="text-4xl font-semibold tabular-nums">{overall ?? "–"}</p>
                    <p className="text-sm text-slate-500">/ 100</p>
                    {trend != null && (
                        <span className={cn("chip ml-auto", trend >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700")}>
                            {trend >= 0 ? "+" : ""}
                            {trend} since last scan
                        </span>
                    )}
                </div>
                <Radar items={radarItems} previous={prevItems} />
                {previous && <p className="text-center text-xs text-slate-500">Dashed outline: your previous scan</p>}
                <p className="mt-3 text-xs text-slate-500">
                    {savedState === "saved" ? "Saved to your history." : savedState === "error" ? "Could not save this scan." : ""} Ratings use broad
                    adult reference ranges. They are for tracking your own progress, not a medical assessment.
                </p>
            </section>

            <section className="panel overflow-hidden lg:col-span-3">
                <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
                        <tr>
                            <th className="px-4 py-3 font-semibold">Test</th>
                            <th className="px-4 py-3 font-semibold">Result</th>
                            <th className="px-4 py-3 font-semibold">Rating</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map(({ test, r }) => (
                            <tr key={test.id} className="border-t border-slate-100">
                                <td className="px-4 py-3">
                                    <p className="font-medium text-slate-900">{test.name}</p>
                                    <p className="text-xs text-slate-500">{test.area}</p>
                                </td>
                                <td className="px-4 py-3 tabular-nums text-slate-700">
                                    {r?.value != null ? `${r.value}°` : "Skipped"}
                                    {r?.best && test.sides === "each" && r.value != null && (
                                        <span className="block text-xs text-slate-400">
                                            L {r.best.left ?? "–"}° · R {r.best.right ?? "–"}°
                                        </span>
                                    )}
                                </td>
                                <td className="px-4 py-3">
                                    {r?.rating ? <span className={cn("chip capitalize", RATING_STYLE[r.rating])}>{r.rating}</span> : <span className="text-slate-400">–</span>}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </section>

            <section className="panel p-5 lg:col-span-5">
                <p className="flex items-center gap-2 font-semibold">
                    <Sparkles className="h-4 w-4 text-brand-600" /> What to work on
                </p>
                <div className="mt-3 grid gap-4 md:grid-cols-2">
                    <div>
                        <p className="text-sm text-slate-600">
                            {weakest.length
                                ? `Your most limited areas are ${weakest.map((x) => x.test.area.toLowerCase()).join(" and ")}. Two or three short sessions a week with these stretches will help:`
                                : "Complete at least one test to get recommendations."}
                        </p>
                        <ul className="mt-3 flex flex-wrap gap-2">
                            {stretches.map((s) => (
                                <li key={s}>
                                    <Link to={`/library?q=${encodeURIComponent(s)}`} className="chip bg-brand-50 text-brand-700 hover:bg-brand-100">
                                        {s}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div>
                        <p className="text-sm font-medium text-slate-900">Left/right balance</p>
                        {imbalances.length ? (
                            <ul className="mt-2 space-y-1.5 text-sm text-slate-600">
                                {imbalances.map((x) => (
                                    <li key={x.test.id}>
                                        {x.test.name}: {x.r.asymmetry}° difference. Start stretches on your tighter side and give it an extra set.
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="mt-2 text-sm text-slate-600">No meaningful imbalance (8° or more) was found.</p>
                        )}
                    </div>
                </div>
            </section>
        </div>
    );
}

MobilityReport.propTypes = {
    results: PropTypes.object.isRequired,
    previous: PropTypes.object,
    savedState: PropTypes.string,
};

export default MobilityPage;
