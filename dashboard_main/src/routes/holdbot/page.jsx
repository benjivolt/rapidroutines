import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import PropTypes from "prop-types";
import { Award, Check, CircleDashed, Flag, Medal, RotateCcw, TreePine, Volume2, VolumeX, X } from "lucide-react";
import { HOLDS, HOLD_BY_ID, HoldJudge, LEVEL_LABELS } from "@motion/holds.js";
import { Pose } from "@motion/pose.js";
import { animate } from "@motion/synthetic.js";
import { HOLD_DEMOS } from "@motion/demos.js";
import { usePoseSession } from "@/features/motion/use-pose-session";
import { PoseStage } from "@/features/motion/pose-stage";
import { say, setVoice, voiceSupported } from "@/features/motion/voice";
import { holdEntry } from "@/features/workouts/log";
import { PageHeader } from "@/components/ui/page-header";
import { ProgressRing } from "@/components/ui/progress-ring";
import { useExercises } from "@/contexts/exercise-context";
import { useAuth } from "@/contexts/auth-context";
import { useRapidTree } from "@/contexts/rapidtree-context";
import { Footer } from "@/layouts/footer";
import { cn } from "@/utils/cn";

const fmt = (s) => {
    const v = Math.max(0, s || 0);
    return v >= 60 ? `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, "0")}` : v.toFixed(1);
};

const HoldBotPage = () => {
    const [params] = useSearchParams();
    const [holdId, setHoldId] = useState(() => (HOLD_BY_ID[params.get("hold")] ? params.get("hold") : "plank"));
    const hold = HOLD_BY_ID[holdId];
    const [target, setTarget] = useState(hold.target);
    const [live, setLive] = useState(null);
    const [cue, setCue] = useState(null);
    const [result, setResult] = useState(null);
    const [voiceOn, setVoiceOn] = useState(false);
    const [treeDone, setTreeDone] = useState(false);
    const judgeRef = useRef(new HoldJudge(hold));
    const lastPush = useRef(0);
    const lastSpoken = useRef(0);
    const targetSaid = useRef(false);
    const { exercises, addExercise } = useExercises();
    const { isAuthenticated } = useAuth();
    const { treeProgress, updateTreeProgress } = useRapidTree();

    useEffect(() => setVoice(voiceOn), [voiceOn]);
    useEffect(() => () => setVoice(false), []);

    const best = useMemo(
        () => exercises.filter((e) => e.mode === "hold" && e.exerciseType === holdId).reduce((m, e) => Math.max(m, Number(e.seconds) || 0), 0),
        [exercises, holdId],
    );

    const complete = useCallback(
        async (summary) => {
            setResult({ ...summary, best });
            targetSaid.current = false;
            judgeRef.current = new HoldJudge(HOLD_BY_ID[summary.exerciseType]);
            if (summary.seconds >= 1 && isAuthenticated) await addExercise(holdEntry(summary));
            say(`${Math.round(summary.seconds)} seconds${summary.seconds > best && best ? ". New personal best!" : ""}`, { interrupt: true });
        },
        [addExercise, best, isAuthenticated],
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
        setResult(null);
        setTreeDone(false);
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
        if (s.seconds > 0) complete(s);
        else judgeRef.current.reset();
        setLive(null);
    };

    const markTree = async () => {
        const skill = hold.treeSkill;
        if (!skill) return;
        const cat = treeProgress?.[skill.category] ? [...treeProgress[skill.category]] : [];
        const i = cat.findIndex((x) => x.id === skill.id);
        if (i >= 0) cat[i] = { ...cat[i], isCompleted: true };
        else cat.push({ id: skill.id, isCompleted: true, isLocked: false });
        await updateTreeProgress({ ...treeProgress, [skill.category]: cat });
        setTreeDone(true);
    };

    const seconds = live?.seconds ?? 0;
    const pct = target ? Math.min(1, seconds / target) : 0;

    const hud = live && (
        <div className="pointer-events-none absolute inset-0 z-10">
            <div className="absolute left-3 top-3 flex flex-col gap-2 sm:left-4 sm:top-4">
                <span className="rounded-full bg-black/55 px-3 py-1 text-xs font-semibold text-white backdrop-blur">{hold.name}</span>
                {live.level && <span className="rounded-full bg-violet-500/90 px-3 py-1 text-xs font-semibold text-white">{LEVEL_LABELS[live.level] || live.level}</span>}
            </div>
            {cue && !live.inForm && (
                <div key={cue.key} className="absolute left-1/2 top-12 max-w-[85%] -translate-x-1/2 rounded-xl bg-rose-600/90 px-4 py-2 text-center text-sm font-semibold text-white animate-cue-in sm:top-4">
                    {cue.text}
                </div>
            )}
            <div className="absolute bottom-3 left-3 rounded-2xl bg-black/60 p-3 backdrop-blur sm:bottom-4 sm:left-4">
                <ProgressRing value={pct} size={104} stroke={8} color={live.inForm ? "#34d399" : "#fbbf24"} track="rgba(255,255,255,.15)" label={`${fmt(seconds)} seconds held`}>
                    <div className="text-center text-white">
                        <p className="text-3xl font-semibold tabular-nums leading-none">{fmt(seconds)}</p>
                        <p className="mt-1 text-[10px] uppercase tracking-wider text-slate-300">{live.inForm ? "holding" : live.counting ? "hold it" : "paused"}</p>
                    </div>
                </ProgressRing>
            </div>
            <div className="absolute bottom-4 right-4 rounded-xl bg-black/60 px-3 py-2 text-right text-white backdrop-blur">
                <p className="text-[10px] uppercase tracking-wider text-slate-300">Form</p>
                <p className="text-2xl font-semibold tabular-nums">{live.quality}</p>
            </div>
        </div>
    );

    return (
        <div className="flex flex-col gap-6">
            <PageHeader
                eyebrow="Train · HoldBot"
                title="HoldBot"
                description="A judge for static holds. The clock only runs while your body is actually in position, and lever and planche holds report which progression you're holding."
                actions={
                    voiceSupported() && (
                        <button type="button" onClick={() => setVoiceOn((v) => !v)} className="btn-secondary" aria-pressed={voiceOn}>
                            {voiceOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                            Voice {voiceOn ? "on" : "off"}
                        </button>
                    )
                }
            />

            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
                <div className="flex min-w-0 flex-col gap-4">
                    <PoseStage session={session} onDemo={() => startDemo()} hud={hud} setupHint={hold.setup} />

                    <div className="panel flex flex-wrap items-center gap-3 p-3">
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
                        <label className="ml-auto flex items-center gap-2 text-sm text-slate-600">
                            Target
                            <select className="field h-9 w-24 py-0" value={target} onChange={(e) => setTarget(Number(e.target.value))}>
                                {[5, 10, 15, 20, 30, 45, 60, 90, 120].map((n) => (
                                    <option key={n} value={n}>
                                        {n}s
                                    </option>
                                ))}
                            </select>
                        </label>
                        <span className="chip bg-slate-100 text-slate-600">
                            <Medal className="h-3.5 w-3.5" /> Best {best ? `${fmt(best)}s` : "–"}
                        </span>
                    </div>

                    {result && (
                        <HoldResult
                            result={result}
                            target={target}
                            hold={hold}
                            treeDone={treeDone}
                            canMark={isAuthenticated && !!hold.treeSkill && result.seconds >= target && (result.score ?? 0) >= 70}
                            onMark={markTree}
                            signedIn={isAuthenticated}
                        />
                    )}
                </div>

                <aside className="flex flex-col gap-4">
                    <div className="panel p-2">
                        <p className="px-3 pb-1 pt-2 font-semibold">Holds</p>
                        <ul role="listbox" aria-label="Holds">
                            {HOLDS.map((h) => (
                                <li key={h.id}>
                                    <button
                                        type="button"
                                        role="option"
                                        aria-selected={h.id === holdId}
                                        onClick={() => setHoldId(h.id)}
                                        className={cn(
                                            "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition",
                                            h.id === holdId ? "bg-brand-50 font-semibold text-brand-800 ring-1 ring-brand-200" : "text-slate-700 hover:bg-slate-50",
                                        )}
                                    >
                                        {h.name}
                                        <span className="text-xs font-normal text-slate-400">{h.target}s goal</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="panel p-4">
                        <p className="font-semibold">Form checklist</p>
                        <p className="mt-0.5 text-xs text-slate-500">All must pass for the clock to run.</p>
                        <ul className="mt-3 space-y-2">
                            {hold.criteria.map((c) => {
                                const r = live?.criteria?.find((x) => x.id === c.id);
                                const state = !r ? "idle" : r.ok ? "ok" : "bad";
                                return (
                                    <li key={c.id} className="flex items-center gap-2.5 text-sm">
                                        <span
                                            className={cn(
                                                "grid h-6 w-6 place-items-center rounded-full transition-colors",
                                                state === "ok" ? "bg-emerald-100 text-emerald-700" : state === "bad" ? "bg-rose-100 text-rose-600" : "bg-slate-100 text-slate-400",
                                            )}
                                        >
                                            {state === "ok" ? <Check className="h-3.5 w-3.5" /> : state === "bad" ? <X className="h-3.5 w-3.5" /> : <CircleDashed className="h-3.5 w-3.5" />}
                                        </span>
                                        <span className={cn(state === "bad" ? "text-slate-900" : "text-slate-600")}>{c.label}</span>
                                        {r?.value != null && (
                                            <span className="ml-auto text-xs tabular-nums text-slate-400">{Math.abs(r.value) < 5 ? r.value.toFixed(2) : `${Math.round(r.value)}°`}</span>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                </aside>
            </div>
            <Footer />
        </div>
    );
};

function HoldResult({ result, target, hold, treeDone, canMark, onMark, signedIn }) {
    const pb = result.seconds > (result.best || 0) && result.best > 0;
    return (
        <section className="panel flex flex-wrap items-center gap-5 p-5 animate-rise-in" aria-live="polite">
            <div className={cn("grid h-14 w-14 place-items-center rounded-2xl", result.seconds >= target ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-500")}>
                <Award className="h-7 w-7" />
            </div>
            <div className="min-w-0 flex-1">
                <p className="eyebrow text-brand-600">{pb ? "New personal best" : "Hold complete"}</p>
                <p className="mt-0.5 text-xl font-semibold">
                    {hold.name}: <span className="tabular-nums">{fmt(result.seconds)}s</span>
                    <span className="text-slate-400"> / {target}s</span>
                </p>
                <p className="text-sm text-slate-600">
                    Form {result.score ?? "–"} · longest unbroken {fmt(result.bestStreak)}s{result.levelLabel ? ` · ${result.levelLabel}` : ""}
                    {!signedIn && " · Sign in to save holds"}
                </p>
            </div>
            {canMark &&
                (treeDone ? (
                    <span className="chip bg-emerald-50 text-emerald-700">
                        <Check className="h-3.5 w-3.5" /> Marked in RapidTree
                    </span>
                ) : (
                    <button type="button" className="btn-primary" onClick={onMark}>
                        <TreePine className="h-4 w-4" /> Mark skill complete
                    </button>
                ))}
            {treeDone && (
                <Link to="/rapidtree" className="btn-secondary">
                    Open RapidTree
                </Link>
            )}
        </section>
    );
}

HoldResult.propTypes = {
    result: PropTypes.object.isRequired,
    target: PropTypes.number,
    hold: PropTypes.object.isRequired,
    treeDone: PropTypes.bool,
    canMark: PropTypes.bool,
    onMark: PropTypes.func,
    signedIn: PropTypes.bool,
};

export default HoldBotPage;
