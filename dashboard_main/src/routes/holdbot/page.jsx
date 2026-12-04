import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import PropTypes from "prop-types";
import { Check, CircleDashed, Flag, RotateCcw, TreePine, Volume2, VolumeX, X } from "lucide-react";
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
                <div className="flex min-w-0 flex-col gap-4">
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
                                {[5, 10, 15, 20, 30, 45, 60, 90, 120].map((n) => (
                                    <option key={n} value={n}>
                                        {n} s
                                    </option>
                                ))}
                            </select>
                        </label>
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

function HoldResult({ result, target, hold, treeDone, canMark, onMark, signedIn }) {
    const pb = result.seconds > (result.best || 0) && result.best > 0;
    return (
        <section className="panel flex flex-wrap items-center gap-5 p-5 animate-rise-in" aria-live="polite">
            <div className="min-w-0 flex-1">
                <p className={cn("text-xs", pb ? "text-accent" : "text-fg-3")}>{pb ? "New personal best" : "Hold complete"}</p>
                <p className="mt-1 text-xl text-fg">
                    {hold.name} <span className="ml-1 font-mono tabular-nums">{fmt(result.seconds)}</span>
                    <span className="font-mono text-fg-3">/{target} s</span>
                </p>
                <p className="mt-1 text-sm text-fg-3">
                    Form {result.score ?? "–"}, longest unbroken {fmt(result.bestStreak)} s{result.levelLabel ? `, ${result.levelLabel}` : ""}
                    {!signedIn && ". Sign in to keep holds"}
                </p>
            </div>
            {canMark &&
                (treeDone ? (
                    <span className="flex items-center gap-1.5 text-sm text-fg-3">
                        <Check className="h-4 w-4 text-positive" strokeWidth={1.5} /> Marked in RapidTree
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
