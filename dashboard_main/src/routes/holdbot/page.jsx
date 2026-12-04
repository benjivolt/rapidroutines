import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import PropTypes from "prop-types";
import { Check, CircleDashed, Flag, RotateCcw, Volume2, VolumeX, X } from "lucide-react";
import { HOLDS, HOLD_BY_ID, HoldJudge, LEVEL_LABELS } from "@motion/holds.js";
import { Pose } from "@motion/pose.js";
import { animate } from "@motion/synthetic.js";
import { HOLD_DEMOS } from "@motion/demos.js";
import { holdDebrief } from "@motion/coach/debrief.js";
import { holdContext } from "@motion/coach/context.js";
import { usePoseSession } from "@/features/motion/use-pose-session";
import { PoseStage } from "@/features/motion/pose-stage";
import { say, setVoice, voiceSupported } from "@/features/motion/voice";
import { holdEntry, loadLastSession, saveLastSession } from "@/features/workouts/log";
import { CoachPanel } from "@/features/coach/coach-panel";
import { holdHistory } from "@/features/coach/history";
import { PageHeader } from "@/components/ui/page-header";
import { ProgressRing } from "@/components/ui/progress-ring";
import { useExercises } from "@/contexts/exercise-context";
import { useAuth } from "@/contexts/auth-context";
import { cn } from "@/utils/cn";

const fmt = (s) => {
    const v = Math.max(0, s || 0);
    return v >= 60 ? `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, "0")}` : v.toFixed(1);
};

const TARGETS = [5, 10, 15, 20, 30, 45, 60, 90, 120];

function restore() {
    const last = loadLastSession("holdbot");
    if (!last?.result) return null;
    return last;
}

const HoldBotPage = () => {
    const [params] = useSearchParams();
    const [holdId, setHoldId] = useState(() => (HOLD_BY_ID[params.get("hold")] ? params.get("hold") : "plank"));
    const hold = HOLD_BY_ID[holdId];
    const [target, setTarget] = useState(hold.target);
    const [live, setLive] = useState(null);
    const [cue, setCue] = useState(null);
    const [last, setLast] = useState(restore);
    const result = last?.result?.exerciseType === holdId ? last.result : null;
    const [saved, setSaved] = useState(null);
    const [voiceOn, setVoiceOn] = useState(false);
    const stageRef = useRef(null);
    const judgeRef = useRef(new HoldJudge(hold));
    const lastPush = useRef(0);
    const lastSpoken = useRef(0);
    const targetSaid = useRef(false);
    const { exercises, addExercise } = useExercises();
    const { isAuthenticated } = useAuth();
    const logRef = useRef(exercises);
    logRef.current = exercises;

    useEffect(() => setVoice(voiceOn), [voiceOn]);
    useEffect(() => () => setVoice(false), []);

    const best = useMemo(
        () => exercises.filter((e) => e.mode === "hold" && e.exerciseType === holdId).reduce((m, e) => Math.max(m, Number(e.seconds) || 0), 0),
        [exercises, holdId],
    );

    const complete = useCallback(
        async (raw) => {
            targetSaid.current = false;
            judgeRef.current = new HoldJudge(HOLD_BY_ID[raw.exerciseType]);
            // A blip of form (under a second) is not a hold; keep the last real result on screen.
            if (raw.seconds < 1) return;
            // Judge against the target you chose, not only the default for the hold.
            const summary = { ...raw, target, reachedTarget: raw.seconds >= target, best };
            const history = holdHistory(logRef.current, summary.exerciseType);
            const debrief = holdDebrief(summary, history);
            const context = holdContext(summary, debrief, history);
            const next = { result: summary, debrief, context };
            setLast(next);
            saveLastSession("holdbot", next);
            const pb = summary.seconds > best && best > 0;
            say(`${Math.round(summary.seconds)} seconds${pb ? ". New personal best" : ""}. ${debrief.focus?.text ?? ""}`, { interrupt: true });
            const ok = await addExercise(holdEntry(summary));
            setSaved(!ok ? "error" : isAuthenticated ? "saved" : "local");
        },
        [addExercise, best, isAuthenticated, target],
    );

    const onFrame = useCallback(
        ({ image, world, aspect, t }) => {
            if (!image) return null;
            const r = judgeRef.current.update(new Pose(image, world, { aspect }), t);
            for (const e of r.events) {
                if (e.type === "cue") {
                    setCue({ text: e.text, key: t });
                    say(e.text);
                } else if (e.type === "start") say("Timer started", { interrupt: true });
                else if (e.type === "complete") complete(e.summary);
            }
            if (r.counting) {
                const whole = Math.floor(r.seconds);
                if (whole && whole % 10 === 0 && whole !== lastSpoken.current) {
                    lastSpoken.current = whole;
                    say(String(whole), { interrupt: true });
                }
                if (target && r.seconds >= target && !targetSaid.current) {
                    targetSaid.current = true;
                    say("Target reached", { interrupt: true });
                }
            }
            const now = performance.now();
            if (r.events.length || now - lastPush.current > 80) {
                lastPush.current = now;
                setLive(r);
            }
            return r;
        },
        [complete, target],
    );

    const session = usePoseSession({ onFrame });

    useEffect(() => {
        judgeRef.current = new HoldJudge(hold);
        setTarget(hold.target);
        setLive(null);
        setSaved(null);
        if (session.source === "demo") startDemo(hold.id);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [hold]);

    const startDemo = (id = holdId) => {
        judgeRef.current = new HoldJudge(HOLD_BY_ID[id]);
        const d = HOLD_DEMOS[id];
        session.startDemo(
            animate(
                [
                    { pose: d.bad, hold: 1.2 },
                    { pose: d.good, move: 1, hold: 8 },
                    { pose: d.bad, move: 0.8, hold: 3.5 },
                ],
                { noise: 0.0015 },
            ),
        );
    };

    const stopAndScore = () => {
        const s = judgeRef.current.summary();
        if (s.seconds >= 1) complete(s);
        else judgeRef.current.reset();
        setLive(null);
    };

    const applyNext = (next) => {
        if (next.seconds) setTarget(next.seconds);
        stageRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    const seconds = live?.seconds ?? 0;
    const pct = target ? Math.min(1, seconds / target) : 0;

    const hud = live && (
        <div className="pointer-events-none absolute inset-0 z-10">
            <div className="absolute left-3 top-3 flex flex-col gap-2 sm:left-4 sm:top-4">
                <span className="rounded-md bg-black/55 px-2.5 py-1 text-xs text-white backdrop-blur">{hold.name}</span>
                {live.level && <span className="rounded-md bg-black/55 px-2.5 py-1 text-xs text-white/80 backdrop-blur">{LEVEL_LABELS[live.level] || live.level}</span>}
            </div>
            {cue && !live.inForm && (
                <div key={cue.key} className="absolute left-1/2 top-12 max-w-[85%] -translate-x-1/2 rounded-lg bg-negative/90 px-3 py-1.5 text-center text-sm text-white animate-cue-in sm:top-4">
                    {cue.text}
                </div>
            )}
            <div className="absolute bottom-3 left-3 rounded-xl bg-black/60 p-3 backdrop-blur sm:bottom-4 sm:left-4">
                <ProgressRing value={pct} size={104} stroke={5} color={live.inForm ? "#4cc38a" : "#e2a336"} track="rgba(255,255,255,.15)" label={`${fmt(seconds)} seconds held`}>
                    <div className="text-center text-white">
                        <p className="font-mono text-3xl tabular-nums leading-none">{fmt(seconds)}</p>
                        <p className="mt-1 text-[11px] text-white/60">{live.inForm ? "holding" : live.counting ? "hold it" : "paused"}</p>
                    </div>
                </ProgressRing>
            </div>
            <div className="absolute bottom-4 right-4 rounded-xl bg-black/60 px-3 py-2 text-right text-white backdrop-blur">
                <p className="text-[11px] text-white/60">Form</p>
                <p className="font-mono text-2xl tabular-nums">{live.quality}</p>
            </div>
        </div>
    );

    return (
        <div className="mx-auto flex max-w-[1440px] flex-col gap-5">
            <PageHeader
                title="HoldBot"
                description="The clock runs only while your form holds"
                actions={
                    voiceSupported() && (
                        <button
                            type="button"
                            onClick={() => setVoiceOn((v) => !v)}
                            className="btn-secondary w-9 px-0"
                            aria-pressed={voiceOn}
                            aria-label={voiceOn ? "Turn voice off" : "Turn voice on"}
                            title={voiceOn ? "Voice on" : "Voice off"}
                        >
                            {voiceOn ? <Volume2 className="h-4 w-4" strokeWidth={1.5} /> : <VolumeX className="h-4 w-4" strokeWidth={1.5} />}
                        </button>
                    )
                }
            />

            <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
                <div ref={stageRef} className="flex min-w-0 scroll-mt-4 flex-col gap-4">
                    <PoseStage session={session} onDemo={() => startDemo()} hud={hud} setupHint={hold.setup} />

                    <div className="panel flex flex-wrap items-center gap-2 p-2">
                        <button type="button" className="btn-primary" onClick={stopAndScore} disabled={!seconds}>
                            <Flag className="h-4 w-4" /> End hold
                        </button>
                        <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => {
                                judgeRef.current.reset();
                                setLive(null);
                            }}
                        >
                            <RotateCcw className="h-4 w-4" /> Reset
                        </button>
                        <span className="ml-auto text-sm text-fg-3">
                            Best <span className="font-mono tabular-nums text-fg">{best ? `${fmt(best)} s` : "–"}</span>
                        </span>
                        <label className="flex items-center gap-2 pl-3 pr-1 text-sm text-fg-3">
                            Target
                            <select className="field h-9 w-24 py-0 font-mono" value={target} onChange={(e) => setTarget(Number(e.target.value))}>
                                {(TARGETS.includes(target) ? TARGETS : [...TARGETS, target].sort((a, b) => a - b)).map((n) => (
                                    <option key={n} value={n}>
                                        {n} s
                                    </option>
                                ))}
                            </select>
                        </label>
                    </div>

                    {result && (
                        <>
                            <CoachPanel
                                debrief={last.debrief}
                                tool="hold"
                                subject={`${hold.name} hold`}
                                context={last.context}
                                onApply={applyNext}
                                actionLabel={(n) => (n.seconds ? `Set target to ${n.seconds} s` : null)}
                                status={<SaveStatus saved={saved} />}
                            />
                            <HoldResult result={result} hold={hold} />
                        </>
                    )}
                </div>

                <aside className="flex flex-col gap-4">
                    <div className="panel p-2">
                        <p className="px-3 pb-2 pt-2 text-sm text-fg">Holds</p>
                        <ul role="listbox" aria-label="Holds">
                            {HOLDS.map((h) => (
                                <li key={h.id}>
                                    <button
                                        type="button"
                                        role="option"
                                        aria-selected={h.id === holdId}
                                        onClick={() => setHoldId(h.id)}
                                        className={cn(
                                            "flex h-9 w-full items-center justify-between rounded-lg px-3 text-left text-sm transition-colors",
                                            h.id === holdId ? "bg-raised text-fg shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]" : "text-fg-2 hover:bg-raised/60 hover:text-fg",
                                        )}
                                    >
                                        {h.name}
                                        <span className="font-mono text-xs text-fg-3">{h.target} s</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="panel p-4">
                        <p className="text-sm text-fg">Form checks</p>
                        <ul className="mt-3 space-y-2">
                            {hold.criteria.map((c) => {
                                const r = live?.criteria?.find((x) => x.id === c.id);
                                const state = !r ? "idle" : r.ok ? "ok" : "bad";
                                return (
                                    <li key={c.id} className="flex items-center gap-2.5 text-sm">
                                        <span
                                            className={cn(
                                                "grid h-5 w-5 place-items-center rounded-full transition-colors",
                                                state === "ok" ? "text-positive" : state === "bad" ? "text-negative" : "text-fg-3",
                                            )}
                                        >
                                            {state === "ok" ? <Check className="h-3.5 w-3.5" /> : state === "bad" ? <X className="h-3.5 w-3.5" /> : <CircleDashed className="h-3.5 w-3.5" />}
                                        </span>
                                        <span className={cn(state === "bad" ? "text-fg" : "text-fg-2")}>{c.label}</span>
                                        {r?.value != null && (
                                            <span className="ml-auto font-mono text-xs tabular-nums text-fg-3">{Math.abs(r.value) < 5 ? r.value.toFixed(2) : `${Math.round(r.value)}°`}</span>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                </aside>
            </div>
        </div>
    );
};

function SaveStatus({ saved }) {
    if (saved === "error") return <span className="text-sm text-negative">Not saved. Check your connection</span>;
    if (!saved) return null;
    return (
        <span className="flex items-center gap-3 text-sm text-fg-3">
            <span className="flex items-center gap-1.5">
                <Check className="h-4 w-4 text-positive" strokeWidth={1.5} /> {saved === "local" ? "Saved on this device" : "Saved"}
            </span>
            {saved === "local" && (
                <Link to="/signup" className="text-fg-2 underline-offset-4 hover:text-fg hover:underline">
                    Sign up to sync
                </Link>
            )}
        </span>
    );
}

SaveStatus.propTypes = { saved: PropTypes.string };

/** The hold over time: bar height is form quality, colour says whether the clock was running. */
function HoldResult({ result, hold }) {
    const pb = result.seconds > (result.best || 0) && result.best > 0;
    const bins = useMemo(() => {
        const tl = result.timeline ?? [];
        const n = Math.min(160, tl.length);
        if (!n) return [];
        const size = tl.length / n;
        return Array.from({ length: n }, (_, i) => {
            const part = tl.slice(Math.floor(i * size), Math.max(Math.floor(i * size) + 1, Math.floor((i + 1) * size)));
            return { q: part.reduce((a, p) => a + p.q, 0) / part.length, ok: part.filter((p) => p.ok).length >= part.length / 2 };
        });
    }, [result.timeline]);
    return (
        <section className="panel p-5 sm:p-6" aria-labelledby="hold-trace">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p id="hold-trace" className="text-sm text-fg">
                    {hold.name} <span className="ml-1 font-mono tabular-nums">{fmt(result.seconds)}</span>
                    <span className="font-mono text-fg-3">/{result.target} s</span>
                    {pb && <span className="ml-2 text-xs text-accent">New personal best</span>}
                </p>
                <p className="text-xs text-fg-3">
                    Longest unbroken <span className="font-mono tabular-nums text-fg-2">{fmt(result.bestStreak)} s</span>
                    {result.levelLabel ? ` · ${result.levelLabel}` : ""}
                </p>
            </div>
            {bins.length > 1 && (
                <>
                    <div className="mt-4 flex h-20 items-end gap-px" role="img" aria-label={`Form quality over the hold, ${result.breaks?.length ?? 0} breaks`}>
                        {bins.map((b, i) => (
                            <span key={i} className={cn("flex-1 rounded-t-[2px]", b.ok ? "bg-positive/70" : "bg-fg-3/40")} style={{ height: `${Math.max(4, b.q)}%` }} />
                        ))}
                    </div>
                    <div className="mt-2 flex items-center gap-4 text-xs text-fg-3">
                        <span className="flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-sm bg-positive/70" /> Clock running
                        </span>
                        <span className="flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-sm bg-fg-3/40" /> Out of position
                        </span>
                        <span className="ml-auto">Bar height is form quality</span>
                    </div>
                </>
            )}
        </section>
    );
}

HoldResult.propTypes = {
    result: PropTypes.object.isRequired,
    hold: PropTypes.object.isRequired,
};

export default HoldBotPage;
