import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Check, Flag, Info, RotateCcw, Search, Target, Volume2, VolumeX } from "lucide-react";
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
import { Footer } from "@/layouts/footer";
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
        <div className="flex flex-col gap-6">
            <PageHeader
                eyebrow="Train · RepBot"
                title="RepBot"
                description="Counts your reps from the camera, checks your form on every one, and scores the set. 30 exercises, all analysed on your device."
                actions={
                    <>
                        {voiceSupported() && (
                            <button type="button" onClick={() => setVoiceOn((v) => !v)} className="btn-secondary" aria-pressed={voiceOn}>
                                {voiceOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                                Voice {voiceOn ? "on" : "off"}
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

            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
                <div className="flex min-w-0 flex-col gap-4">
                    <PoseStage session={session} onDemo={() => startDemo()} hud={hud} setupHint={exercise.setup} />

                    <div className="panel flex flex-wrap items-center gap-3 p-3">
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
                        <label className="ml-auto flex items-center gap-2 text-sm text-slate-600">
                            <Target className="h-4 w-4 text-slate-400" />
                            Target
                            <select className="field h-9 w-20 py-0" value={target} onChange={(e) => setTarget(Number(e.target.value))}>
                                <option value={0}>None</option>
                                {[5, 8, 10, 12, 15, 20, 25, 30].map((n) => (
                                    <option key={n} value={n}>
                                        {n}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label className="flex items-center gap-2 text-sm text-slate-600">
                            Rest
                            <select className="field h-9 w-20 py-0" value={restSec} onChange={(e) => setRestSec(Number(e.target.value))}>
                                {REST_OPTIONS.map((n) => (
                                    <option key={n} value={n}>
                                        {n ? `${n}s` : "Off"}
                                    </option>
                                ))}
                            </select>
                        </label>
                    </div>

                    {restLeft > 0 && (
                        <div className="panel flex items-center gap-4 border-brand-100 bg-brand-50/60 p-4 animate-rise-in" role="status">
                            <div className="grid h-12 w-12 place-items-center rounded-xl bg-brand-600 text-lg font-semibold tabular-nums text-white">{restLeft}</div>
                            <div className="flex-1">
                                <p className="font-semibold text-slate-900">Rest</p>
                                <p className="text-sm text-slate-600">Breathe. Your next set starts when you move.</p>
                            </div>
                            <button type="button" className="btn-secondary" onClick={() => setRestLeft(0)}>
                                Skip
                            </button>
                        </div>
                    )}

                    {sets.length > 0 && (
                        <div className="flex flex-wrap gap-2" aria-label="Sets this session">
                            {sets.map((s, i) => (
                                <span key={i} className="chip bg-white text-slate-700 ring-1 ring-slate-200">
                                    Set {i + 1}: <b className="tabular-nums">{s.reps}</b> reps · {s.score ?? "–"}
                                </span>
                            ))}
                        </div>
                    )}

                    <FormReplay
                        summary={summary}
                        actions={
                            saved === "saved" ? (
                                <span className="chip bg-emerald-50 text-emerald-700">
                                    <Check className="h-3.5 w-3.5" /> Saved to your log
                                </span>
                            ) : saved === "guest" ? (
                                <Link to="/signup" className="btn-secondary">
                                    Sign up to save sets
                                </Link>
                            ) : saved === "error" ? (
                                <span className="chip bg-rose-50 text-rose-700">Could not save. Check your connection.</span>
                            ) : null
                        }
                    />
                </div>

                <ExercisePicker value={exerciseId} onChange={setExerciseId} />
            </div>
            <Footer />
        </div>
    );
};

function RepHud({ exercise, live, cue, target }) {
    const pct = Math.min(1, live.progress || 0);
    return (
        <div className="pointer-events-none absolute inset-0 z-10">
            <div className="absolute left-3 top-3 flex flex-col items-start gap-2 sm:left-4 sm:top-4">
                <span className="rounded-full bg-black/55 px-3 py-1 text-xs font-semibold text-white backdrop-blur">{exercise.name}</span>
                {!live.visible && <span className="rounded-full bg-amber-500/90 px-3 py-1 text-xs font-semibold text-white">Step into frame</span>}
                {live.visible && !live.inPosition && <span className="rounded-full bg-amber-500/90 px-3 py-1 text-xs font-semibold text-white">Get into the start position</span>}
            </div>

            {cue && (
                <div
                    key={cue.key}
                    className={cn(
                        "absolute left-1/2 top-12 max-w-[85%] -translate-x-1/2 rounded-xl px-4 py-2 text-center text-sm font-semibold text-white shadow-lg backdrop-blur animate-cue-in sm:top-4",
                        cue.kind === "form" ? "bg-rose-600/90" : cue.kind === "partial" ? "bg-amber-500/90" : "bg-slate-900/80",
                    )}
                    role="status"
                >
                    {cue.text}
                </div>
            )}

            <div className="absolute bottom-3 left-3 flex items-end gap-3 sm:bottom-4 sm:left-4">
                <div className="rounded-2xl bg-black/60 px-4 py-2.5 text-white backdrop-blur">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-300">Reps{target ? ` / ${target}` : ""}</p>
                    <p key={live.reps} className="text-5xl font-semibold tabular-nums leading-none animate-pop">
                        {live.reps}
                    </p>
                    {live.sides && (
                        <p className="mt-1 text-xs tabular-nums text-slate-300">
                            L {live.sides.left} · R {live.sides.right}
                        </p>
                    )}
                </div>
            </div>

            <div className="absolute bottom-4 right-4 top-14 flex w-3 flex-col justify-end overflow-hidden rounded-full bg-white/15" aria-hidden="true">
                <div className="absolute left-0 right-0 border-t-2 border-dashed border-emerald-300/80" style={{ bottom: `${(1 / 1.2) * 100}%` }} />
                <div
                    className={cn("w-full rounded-full transition-[height] duration-100", pct >= 1 ? "bg-emerald-400" : "bg-sky-400")}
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
        <aside className="panel flex max-h-[calc(100vh-140px)] flex-col overflow-hidden xl:sticky xl:top-0">
            <div className="border-b border-slate-100 p-4">
                <div className="flex items-center justify-between">
                    <p className="font-semibold">Exercises</p>
                    <span className="text-xs text-slate-500">{EXERCISES.length} tracked</span>
                </div>
                <label className="relative mt-3 block">
                    <span className="sr-only">Search exercises</span>
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input className="field h-10 pl-9" placeholder="Search by name or muscle" value={query} onChange={(e) => setQuery(e.target.value)} />
                </label>
                <div className="mt-3 flex flex-wrap gap-1.5">
                    {[{ id: "all", label: "All" }, ...CATEGORIES].map((c) => (
                        <button
                            key={c.id}
                            type="button"
                            onClick={() => setCategory(c.id)}
                            className={cn(
                                "rounded-full px-3 py-1 text-xs font-medium transition",
                                category === c.id ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200",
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
                                "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition",
                                e.id === value ? "bg-brand-50 ring-1 ring-brand-200" : "hover:bg-slate-50",
                            )}
                        >
                            <span className="flex gap-0.5" aria-label={LEVELS[e.level]}>
                                {[1, 2, 3].map((l) => (
                                    <span key={l} className={cn("h-3.5 w-1 rounded-full", l <= e.level ? "bg-brand-500" : "bg-slate-200")} />
                                ))}
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-medium text-slate-900">{e.name}</span>
                                <span className="block truncate text-xs text-slate-500">{e.muscles.slice(0, 3).join(", ")}</span>
                            </span>
                            <span className="text-[10px] font-medium uppercase tracking-wide text-slate-400">{e.category}</span>
                        </button>
                    </li>
                ))}
                {!list.length && <li className="p-4 text-sm text-slate-500">No exercises match.</li>}
            </ul>

            {selected && (
                <div className="border-t border-slate-100 bg-slate-50/70 p-4 text-sm">
                    <p className="flex items-center gap-1.5 font-semibold text-slate-900">
                        <Info className="h-4 w-4 text-brand-600" /> {selected.name}
                    </p>
                    <p className="mt-1 text-slate-600">{selected.setup}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                        <span className="chip bg-white text-slate-600 ring-1 ring-slate-200">{VIEW_LABEL[selected.view] || selected.view}</span>
                        <span className="chip bg-white text-slate-600 ring-1 ring-slate-200">{selected.equipment}</span>
                        <span className="chip bg-white text-slate-600 ring-1 ring-slate-200">Tracks: {selected.signalLabel}</span>
                    </div>
                    <ul className="mt-3 space-y-1 text-slate-700">
                        {selected.cues.map((c) => (
                            <li key={c} className="flex gap-2">
                                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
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
