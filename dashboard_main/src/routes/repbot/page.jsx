import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Check, Flag, RotateCcw, Search, Volume2, VolumeX } from "lucide-react";
import PropTypes from "prop-types";
import { CATEGORIES, EXERCISES, getExercise } from "@motion/exercises.js";
import { Pose } from "@motion/pose.js";
import { RepCounter } from "@motion/rep-counter.js";
import { animate } from "@motion/synthetic.js";
import { repKeyframes } from "@motion/demos.js";
import { usePoseSession } from "@/features/motion/use-pose-session";
import { PoseStage } from "@/features/motion/pose-stage";
import { say, setVoice, voiceSupported } from "@/features/motion/voice";
import { repEntry, saveLastSession, loadLastSession } from "@/features/workouts/log";
import { FormReplay } from "@/components/form-replay";
import { PageHeader } from "@/components/ui/page-header";
import { Segmented } from "@/components/ui/segmented";
import { useExercises } from "@/contexts/exercise-context";
import { useAuth } from "@/contexts/auth-context";
import { cn } from "@/utils/cn";

const VIEW_LABEL = { side: "Side view", front: "Facing camera", diagonal: "45° angle" };
const LEVELS = ["", "Beginner", "Intermediate", "Advanced"];
const REST_OPTIONS = [0, 30, 60, 90, 120];

const initialLive = { reps: 0, sides: null, partials: 0, phase: "rest", progress: 0, visible: true, inPosition: true, faults: [] };

const RepBotPage = () => {
    const [params, setParams] = useSearchParams();
    const [exerciseId, setExerciseId] = useState(() => (getExercise(params.get("exercise")) ? params.get("exercise") : "squat"));
    const exercise = getExercise(exerciseId);
    const [live, setLive] = useState(initialLive);
    const [cue, setCue] = useState(null);
    const [summary, setSummary] = useState(() => loadLastSession("repbot")?.summary ?? null);
    const [sets, setSets] = useState([]);
    const [target, setTarget] = useState(0);
    const [restSec, setRestSec] = useState(60);
    const [restLeft, setRestLeft] = useState(0);
    const [quality, setQuality] = useState("fast");
    const [voiceOn, setVoiceOn] = useState(false);
    const [saved, setSaved] = useState(null);
    const counterRef = useRef(new RepCounter(exercise));
    const cueTimer = useRef(null);
    const lastPush = useRef(0);
    const { addExercise } = useExercises();
    const { isAuthenticated } = useAuth();

    useEffect(() => setVoice(voiceOn), [voiceOn]);
    useEffect(() => () => setVoice(false), []);

    const showCue = useCallback((text, kind) => {
        setCue({ text, kind, key: Date.now() });
        clearTimeout(cueTimer.current);
        cueTimer.current = setTimeout(() => setCue(null), 2600);
    }, []);

    const finishSet = useCallback(
        async (reason) => {
            const counter = counterRef.current;
            const s = counter.summary();
            counter.reset();
            setLive(initialLive);
            if (!s.reps && !s.partials) return;
            setSummary(s);
            saveLastSession("repbot", { summary: s });
            setSets((prev) => [...prev, { reps: s.reps, score: s.score, name: s.name }]);
            if (reason === "target") say("Set complete. Nice work.", { interrupt: true });
            if (restSec) setRestLeft(restSec);
            if (s.reps > 0 && isAuthenticated) {
                const ok = await addExercise(repEntry(s));
                setSaved(ok ? "saved" : "error");
            } else setSaved(s.reps > 0 ? "guest" : null);
        },
        [addExercise, isAuthenticated, restSec],
    );

    const onFrame = useCallback(
        ({ image, world, aspect, t }) => {
            if (!image) return null;
            const r = counterRef.current.update(new Pose(image, world, { aspect }), t);
            for (const e of r.events) {
                if (e.type === "rep") say(String(e.total), { interrupt: true });
                else if (e.type === "cue") {
                    showCue(e.text, e.kind);
                    say(e.text);
                } else if (e.type === "partial") {
                    showCue(e.cue, "partial");
                    say(e.cue);
                }
            }
            const now = performance.now();
            if (r.events.length || now - lastPush.current > 66) {
                lastPush.current = now;
                setLive(r);
            }
            if (target && r.reps >= target && r.events.some((e) => e.type === "rep")) setTimeout(() => finishSet("target"), 450);
            return r;
        },
        [finishSet, showCue, target],
    );

    const session = usePoseSession({ onFrame, quality });

    // Switching exercise starts a fresh counter.
    useEffect(() => {
        counterRef.current = new RepCounter(exercise);
        setLive(initialLive);
        setSets([]);
        setParams((p) => {
            const next = new URLSearchParams(p);
            next.set("exercise", exercise.id);
            return next;
        }, { replace: true });
        if (session.source === "demo") startDemo(exercise.id);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [exercise]);

    useEffect(() => {
        if (!restLeft) return undefined;
        const id = setTimeout(() => {
            setRestLeft((s) => s - 1);
            if (restLeft === 4) say("Next set in three", { interrupt: true });
            if (restLeft === 1) say("Go", { interrupt: true });
        }, 1000);
        return () => clearTimeout(id);
    }, [restLeft]);

    const startDemo = (id = exerciseId) => {
        counterRef.current.reset();
        session.startDemo(animate(repKeyframes(id, { reps: 8, down: 0.9, up: 0.8 }), { noise: 0.0015, seed: 4 }));
    };

    const hud = (
        <RepHud exercise={exercise} live={live} cue={cue} target={target} />
    );

    return (
        <div className="mx-auto flex max-w-[1440px] flex-col gap-5">
            <PageHeader
                title="RepBot"
                actions={
                    <>
                        {voiceSupported() && (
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
                        )}
                        <Segmented
                            label="Model quality"
                            size="sm"
                            value={quality}
                            onChange={setQuality}
                            options={[
                                { value: "fast", label: "Fast" },
                                { value: "accurate", label: "Accurate" },
                            ]}
                        />
                    </>
                }
            />

            <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
                <div className="flex min-w-0 flex-col gap-4">
                    <PoseStage session={session} onDemo={() => startDemo()} hud={hud} setupHint={exercise.setup} />

                    <div className="panel flex flex-wrap items-center gap-2 p-2">
                        <button type="button" onClick={() => finishSet("manual")} className="btn-primary" disabled={!live.reps && !live.partials}>
                            <Flag className="h-4 w-4" /> Finish set
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                counterRef.current.reset();
                                setLive(initialLive);
                            }}
                            className="btn-secondary"
                        >
                            <RotateCcw className="h-4 w-4" /> Reset
                        </button>
                        <label className="ml-auto flex items-center gap-2 text-sm text-fg-3">
                            Target
                            <select className="field h-9 w-20 py-0 font-mono" value={target} onChange={(e) => setTarget(Number(e.target.value))}>
                                <option value={0}>None</option>
                                {[5, 8, 10, 12, 15, 20, 25, 30].map((n) => (
                                    <option key={n} value={n}>
                                        {n}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label className="flex items-center gap-2 pr-1 text-sm text-fg-3">
                            Rest
                            <select className="field h-9 w-20 py-0 font-mono" value={restSec} onChange={(e) => setRestSec(Number(e.target.value))}>
                                {REST_OPTIONS.map((n) => (
                                    <option key={n} value={n}>
                                        {n ? `${n} s` : "Off"}
                                    </option>
                                ))}
                            </select>
                        </label>
                    </div>

                    {restLeft > 0 && (
                        <div className="panel flex items-center gap-4 p-4 animate-rise-in" role="status">
                            <p className="w-14 font-mono text-3xl tabular-nums text-accent">{restLeft}</p>
                            <div className="flex-1">
                                <p className="text-fg">Rest</p>
                                <p className="text-sm text-fg-3">Next set starts when you move</p>
                            </div>
                            <button type="button" className="btn-secondary" onClick={() => setRestLeft(0)}>
                                Skip
                            </button>
                        </div>
                    )}

                    {sets.length > 0 && (
                        <ol className="flex flex-wrap gap-x-6 gap-y-1 px-1 text-sm text-fg-3" aria-label="Sets this session">
                            {sets.map((s, i) => (
                                <li key={i}>
                                    Set {i + 1} <span className="ml-1 font-mono tabular-nums text-fg">{s.reps}</span> reps
                                    {s.score != null && <span className="ml-1 font-mono tabular-nums text-fg-2">· {s.score}</span>}
                                </li>
                            ))}
                        </ol>
                    )}

                    <FormReplay
                        summary={summary}
                        actions={
                            saved === "saved" ? (
                                <span className="flex items-center gap-1.5 text-sm text-fg-3">
                                    <Check className="h-4 w-4 text-positive" strokeWidth={1.5} /> Saved
                                </span>
                            ) : saved === "guest" ? (
                                <Link to="/signup" className="btn-secondary">
                                    Sign up to keep sets
                                </Link>
                            ) : saved === "error" ? (
                                <span className="text-sm text-negative">Not saved. Check your connection</span>
                            ) : null
                        }
                    />
                </div>

                <ExercisePicker value={exerciseId} onChange={setExerciseId} />
            </div>
        </div>
    );
};

function RepHud({ exercise, live, cue, target }) {
    const pct = Math.min(1, live.progress || 0);
    return (
        <div className="pointer-events-none absolute inset-0 z-10">
            <div className="absolute left-3 top-3 flex flex-col items-start gap-2 sm:left-4 sm:top-4">
                <span className="rounded-md bg-black/55 px-2.5 py-1 text-xs text-white backdrop-blur">{exercise.name}</span>
                {!live.visible && <span className="rounded-md bg-caution px-2.5 py-1 text-xs text-black">Step into frame</span>}
                {live.visible && !live.inPosition && <span className="rounded-md bg-caution px-2.5 py-1 text-xs text-black">Get into the start position</span>}
            </div>

            {cue && (
                <div
                    key={cue.key}
                    className={cn(
                        "absolute left-1/2 top-12 max-w-[85%] -translate-x-1/2 rounded-lg px-3 py-1.5 text-center text-sm text-white backdrop-blur animate-cue-in sm:top-4",
                        cue.kind === "form" ? "bg-negative/90" : cue.kind === "partial" ? "bg-[#7a5a1e]/90" : "bg-black/70",
                    )}
                    role="status"
                >
                    {cue.text}
                </div>
            )}

            <div className="absolute bottom-3 left-3 flex items-end gap-3 sm:bottom-4 sm:left-4">
                <div className="rounded-xl bg-black/60 px-4 py-3 text-white backdrop-blur">
                    <p className="text-[11px] text-white/60">Reps</p>
                    <p className="mt-1 font-mono text-5xl leading-none tabular-nums">
                        <span key={live.reps} className="inline-block animate-pop">
                            {live.reps}
                        </span>
                        {target ? <span className="text-2xl text-white/45">/{target}</span> : null}
                    </p>
                    {live.sides && (
                        <p className="mt-1.5 font-mono text-xs tabular-nums text-white/60">
                            L {live.sides.left} · R {live.sides.right}
                        </p>
                    )}
                </div>
            </div>

            <div className="absolute bottom-4 right-4 top-14 flex w-1.5 flex-col justify-end overflow-hidden rounded-full bg-white/15" aria-hidden="true">
                <div className="absolute left-0 right-0 border-t border-white/50" style={{ bottom: `${(1 / 1.2) * 100}%` }} />
                <div
                    className={cn("w-full rounded-full transition-[height] duration-100", pct >= 1 ? "bg-positive" : "bg-accent")}
                    style={{ height: `${(Math.min(1.2, live.progress || 0) / 1.2) * 100}%` }}
                />
            </div>
        </div>
    );
}

RepHud.propTypes = {
    exercise: PropTypes.object.isRequired,
    live: PropTypes.object.isRequired,
    cue: PropTypes.object,
    target: PropTypes.number,
};

function ExercisePicker({ value, onChange }) {
    const [query, setQuery] = useState("");
    const [category, setCategory] = useState("all");
    const selected = getExercise(value);
    const list = useMemo(() => {
        const q = query.trim().toLowerCase();
        return EXERCISES.filter(
            (e) =>
                (category === "all" || e.category === category) &&
                (!q || e.name.toLowerCase().includes(q) || e.muscles.some((m) => m.includes(q))),
        );
    }, [query, category]);

    return (
        <aside className="panel flex max-h-[calc(100vh-128px)] flex-col overflow-hidden xl:sticky xl:top-0">
            <div className="border-b border-line p-4">
                <div className="flex items-baseline justify-between">
                    <p className="text-sm text-fg">Exercises</p>
                    <span className="font-mono text-xs text-fg-3">{list.length}</span>
                </div>
                <label className="relative mt-3 block">
                    <span className="sr-only">Search exercises</span>
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-3" />
                    <input className="field h-9 pl-9" placeholder="Search" value={query} onChange={(e) => setQuery(e.target.value)} />
                </label>
                <div className="mt-3 flex flex-wrap gap-1.5">
                    {[{ id: "all", label: "All" }, ...CATEGORIES].map((c) => (
                        <button
                            key={c.id}
                            type="button"
                            onClick={() => setCategory(c.id)}
                            className={cn(
                                "h-7 rounded-md px-2.5 text-xs transition-colors",
                                category === c.id ? "bg-fg text-canvas" : "text-fg-3 hover:bg-raised hover:text-fg",
                            )}
                        >
                            {c.label}
                        </button>
                    ))}
                </div>
            </div>

            <ul className="min-h-0 flex-1 overflow-y-auto p-2" role="listbox" aria-label="Exercises">
                {list.map((e) => (
                    <li key={e.id}>
                        <button
                            type="button"
                            role="option"
                            aria-selected={e.id === value}
                            onClick={() => onChange(e.id)}
                            className={cn(
                                "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors",
                                e.id === value ? "bg-raised shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]" : "hover:bg-raised/60",
                            )}
                        >
                            <span className="flex gap-0.5" aria-label={LEVELS[e.level]}>
                                {[1, 2, 3].map((l) => (
                                    <span key={l} className={cn("h-3 w-[3px] rounded-full", l <= e.level ? "bg-fg-2" : "bg-raised-2")} />
                                ))}
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm text-fg">{e.name}</span>
                                <span className="block truncate text-xs text-fg-3">{e.muscles.slice(0, 3).join(", ")}</span>
                            </span>
                        </button>
                    </li>
                ))}
                {!list.length && <li className="p-4 text-sm text-fg-3">No matches</li>}
            </ul>

            {selected && (
                <div className="border-t border-line p-4 text-sm">
                    <div className="flex items-baseline justify-between gap-2">
                        <p className="text-fg">{selected.name}</p>
                        <p className="text-xs text-fg-3">{VIEW_LABEL[selected.view] || selected.view}</p>
                    </div>
                    <ul className="mt-2 space-y-1.5 text-fg-2">
                        {selected.cues.map((c) => (
                            <li key={c} className="flex gap-2">
                                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-fg-3" aria-hidden="true" />
                                {c}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </aside>
    );
}

ExercisePicker.propTypes = { value: PropTypes.string, onChange: PropTypes.func.isRequired };

export default RepBotPage;
