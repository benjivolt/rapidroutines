import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import PropTypes from "prop-types";
import { ArrowLeft, ArrowRight, Check, Flag, RotateCcw } from "lucide-react";
import { MOBILITY_TESTS, MobilityTracker } from "@motion/mobility.js";
import { Pose } from "@motion/pose.js";
import { animate, params } from "@motion/synthetic.js";
import { MOBILITY_DEMOS } from "@motion/demos.js";
import { usePoseSession } from "@/features/motion/use-pose-session";
import { PoseStage } from "@/features/motion/pose-stage";
import { useMobilityScans } from "@/features/workouts/use-mobility-scans";
import { PageHeader } from "@/components/ui/page-header";
import { Radar } from "@/components/charts/radar";
import { cn } from "@/utils/cn";

const RATING_DOT = {
    limited: "bg-negative",
    average: "bg-caution",
    good: "bg-fg-2",
    excellent: "bg-positive",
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
            <span className="absolute left-3 top-3 rounded-md bg-black/55 px-2.5 py-1 text-xs text-white backdrop-blur sm:left-4 sm:top-4">
                {test.name}
            </span>
            <div className="absolute bottom-3 left-3 flex gap-2 sm:bottom-4 sm:left-4">
                {(test.sides === "each" ? ["left", "right"] : ["both"]).map((s) => (
                    <div key={s} className="min-w-[96px] rounded-xl bg-black/60 px-4 py-3 text-white backdrop-blur">
                        <p className="text-[11px] capitalize text-white/60">{s === "both" ? "Best" : `${s} best`}</p>
                        <p className="mt-1 font-mono text-3xl tabular-nums leading-none">
                            {live?.best?.[s] ?? "–"}
                            <span className="text-base text-white/50">{test.unit}</span>
                        </p>
                        <p className="mt-1.5 font-mono text-xs tabular-nums text-white/60">now {live?.live?.[s] != null ? Math.round(live.live[s]) : "–"}</p>
                    </div>
                ))}
            </div>
            {!liveVals.length && (
                <span className="absolute left-1/2 top-12 -translate-x-1/2 rounded-md bg-caution px-2.5 py-1 text-xs text-black sm:top-4">
                    Get into the test position
                </span>
            )}
        </div>
    );

    return (
        <div className="mx-auto flex max-w-[1440px] flex-col gap-5">
            <PageHeader
                title="Mobility Scan"
                description={finished ? null : `Test ${step + 1} of ${MOBILITY_TESTS.length}: ${test.name}`}
                actions={
                    finished ? (
                        <button type="button" className="btn-secondary" onClick={restart}>
                            <RotateCcw className="h-4 w-4" /> New scan
                        </button>
                    ) : null
                }
            />

            {!finished ? (
                <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
                    <div className="flex min-w-0 flex-col gap-4">
                        <PoseStage session={session} onDemo={() => startDemo()} hud={hud} setupHint={test.instructions} />
                        <div className="panel flex flex-wrap items-center gap-2 p-2">
                            <button type="button" className="btn-secondary" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
                                <ArrowLeft className="h-4 w-4" /> Back
                            </button>
                            <button type="button" className="btn-secondary" onClick={() => trackerRef.current.reset()}>
                                <RotateCcw className="h-4 w-4" /> Redo test
                            </button>
                            <span className="px-2 text-sm text-fg-3">{bestLive.length ? "Hold your end range, then continue" : "Move slowly to your end range"}</span>
                            <button type="button" className="btn-primary ml-auto" onClick={record}>
                                {step < MOBILITY_TESTS.length - 1 ? (
                                    <>
                                        Next test <ArrowRight className="h-4 w-4" />
                                    </>
                                ) : (
                                    <>
                                        <Flag className="h-4 w-4" /> See results
                                    </>
                                )}
                            </button>
                        </div>
                    </div>

                    <aside className="panel p-4">
                        <div className="flex items-baseline justify-between">
                            <p className="text-sm text-fg">Tests</p>
                            <p className="font-mono text-xs text-fg-3">
                                {Object.keys(results).length}/{MOBILITY_TESTS.length}
                            </p>
                        </div>
                        <ol className="mt-3 space-y-0.5">
                            {MOBILITY_TESTS.map((t, i) => {
                                const r = results[t.id];
                                return (
                                    <li key={t.id}>
                                        <button
                                            type="button"
                                            onClick={() => setStep(i)}
                                            className={cn(
                                                "flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm transition-colors",
                                                i === step ? "bg-raised shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]" : "hover:bg-raised/60",
                                            )}
                                        >
                                            <span
                                                className={cn(
                                                    "grid h-6 w-6 shrink-0 place-items-center rounded-full border font-mono text-[11px]",
                                                    r ? "border-transparent text-positive" : i === step ? "border-fg-2 text-fg" : "border-line-strong text-fg-3",
                                                )}
                                            >
                                                {r ? <Check className="h-3.5 w-3.5" /> : i + 1}
                                            </span>
                                            <span className="min-w-0 flex-1">
                                                <span className="block text-fg">{t.name}</span>
                                                <span className="block text-xs text-fg-3">{t.area}</span>
                                            </span>
                                            {r?.value != null && <span className="font-mono text-xs tabular-nums text-fg-2">{r.value}°</span>}
                                        </button>
                                    </li>
                                );
                            })}
                        </ol>

                    </aside>
                </div>
            ) : (
                <MobilityReport results={results} previous={previous} savedState={savedState} />
            )}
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
        <div className="grid gap-4 lg:grid-cols-5 animate-rise-in">
            <section className="panel p-5 lg:col-span-2">
                <p className="text-xs text-fg-3">Mobility score</p>
                <div className="mt-2 flex items-baseline gap-2">
                    <p className="font-mono text-4xl tabular-nums text-fg">{overall ?? "–"}</p>
                    <p className="text-sm text-fg-3">/100</p>
                    {trend != null && (
                        <span className="ml-auto text-xs text-fg-3">
                            <span className={trend >= 0 ? "text-positive" : "text-negative"}>
                                {trend >= 0 ? "+" : "−"}
                                {Math.abs(trend)}
                            </span>{" "}
                            vs last scan
                        </span>
                    )}
                </div>
                <Radar items={radarItems} previous={prevItems} />
                {previous && <p className="text-center text-xs text-fg-3">Dashed line: previous scan</p>}
                <p className="mt-3 text-xs text-fg-3">
                    {savedState === "saved" ? "Saved. " : savedState === "error" ? "Not saved. " : ""}Ratings use general adult ranges, for tracking
                    progress, not diagnosis.
                </p>
            </section>

            <section className="panel overflow-hidden lg:col-span-3">
                <table className="w-full text-sm">
                    <thead className="border-b border-line text-left text-xs text-fg-3">
                        <tr>
                            <th className="px-5 py-3 font-normal">Test</th>
                            <th className="px-5 py-3 font-normal">Result</th>
                            <th className="px-5 py-3 font-normal">Rating</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map(({ test, r }) => (
                            <tr key={test.id} className="border-t border-line">
                                <td className="px-5 py-3">
                                    <p className="text-fg">{test.name}</p>
                                    <p className="text-xs text-fg-3">{test.area}</p>
                                </td>
                                <td className="px-5 py-3 font-mono tabular-nums text-fg-2">
                                    {r?.value != null ? `${r.value}°` : "Skipped"}
                                    {r?.best && test.sides === "each" && r.value != null && (
                                        <span className="block text-xs text-fg-3">
                                            L {r.best.left ?? "–"}° · R {r.best.right ?? "–"}°
                                        </span>
                                    )}
                                </td>
                                <td className="px-5 py-3">
                                    {r?.rating ? (
                                        <span className="inline-flex items-center gap-2 capitalize text-fg-2">
                                            <span className={cn("h-1.5 w-1.5 rounded-full", RATING_DOT[r.rating])} aria-hidden="true" />
                                            {r.rating}
                                        </span>
                                    ) : (
                                        <span className="text-fg-3">–</span>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </section>

            <section className="panel p-5 lg:col-span-5">
                <p className="text-sm text-fg">What to work on</p>
                <div className="mt-3 grid gap-4 md:grid-cols-2">
                    <div>
                        <p className="text-sm text-fg-2">
                            {weakest.length
                                ? `Most limited: ${weakest.map((x) => x.test.area.toLowerCase()).join(" and ")}. Two or three short sessions a week:`
                                : "Finish at least one test to get recommendations."}
                        </p>
                        <ul className="mt-3 flex flex-wrap gap-2">
                            {stretches.map((s) => (
                                <li key={s}>
                                    <Link to={`/library?q=${encodeURIComponent(s)}`} className="inline-flex h-8 items-center rounded-lg border border-line bg-raised px-3 text-sm text-fg transition-colors hover:border-line-strong">
                                        {s}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div>
                        <p className="text-sm text-fg">Left and right</p>
                        {imbalances.length ? (
                            <ul className="mt-2 space-y-1.5 text-sm text-fg-2">
                                {imbalances.map((x) => (
                                    <li key={x.test.id}>
                                        {x.test.name}: <span className="font-mono">{x.r.asymmetry}°</span> gap. Start on the tighter side and give it an extra set.
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="mt-2 text-sm text-fg-2">No gap of 8° or more</p>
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
