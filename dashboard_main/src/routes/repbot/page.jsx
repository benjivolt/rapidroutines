import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Check, Flag, RotateCcw, Search, Target, Volume2, VolumeX, X } from "lucide-react";
import PropTypes from "prop-types";
import { CATEGORIES, EXERCISES, getExercise } from "@motion/exercises.js";
import { Pose } from "@motion/pose.js";
import { RepCounter } from "@motion/rep-counter.js";
import { animate } from "@motion/synthetic.js";
import { repKeyframes } from "@motion/demos.js";
import { LiveCoach } from "@motion/coach/live.js";
import { repDebrief, setRecord } from "@motion/coach/debrief.js";
import { repContext } from "@motion/coach/context.js";
import { cueFor } from "@motion/coach/ladders.js";
import { usePoseSession } from "@/features/motion/use-pose-session";
import { PoseStage } from "@/features/motion/pose-stage";
import { say, setVoice, voiceSupported } from "@/features/motion/voice";
import { repEntry, saveLastSession, loadLastSession } from "@/features/workouts/log";
import { FormReplay } from "@/components/form-replay";
import { PageHeader } from "@/components/ui/page-header";
import { CoachPanel } from "@/features/coach/coach-panel";
import { focusFault, repHistory } from "@/features/coach/history";
import { useExercises } from "@/contexts/exercise-context";
import { useAuth } from "@/contexts/auth-context";
import { cn } from "@/utils/cn";

const VIEW_LABEL = { side: "Side view", front: "Facing camera", diagonal: "45° angle" };
const LEVELS = ["", "Beginner", "Intermediate", "Advanced"];
const REST_OPTIONS = [0, 30, 60, 90, 120];
const TARGETS = [5, 8, 10, 12, 15, 20, 25, 30];

function restore() {
    const last = loadLastSession("repbot");
    if (!last?.summary) return { summary: null, debrief: null, context: null };
    const debrief = last.debrief ?? repDebrief(last.summary);
    return { summary: last.summary, debrief, context: last.context ?? repContext(last.summary, debrief) };
}

const actionLabel = (next) => {
    if (next.exercise) return `Switch to ${getExercise(next.exercise)?.name ?? "the easier version"}`;
    return next.reps ? `Set target to ${next.reps}` : null;
};

const initialLive = { reps: 0, sides: null, partials: 0, phase: "rest", progress: 0, visible: true, inPosition: true, faults: [] };

const RepBotPage = () => {
    const [params, setParams] = useSearchParams();
    const [exerciseId, setExerciseId] = useState(() => (getExercise(params.get("exercise")) ? params.get("exercise") : "squat"));
    const exercise = getExercise(exerciseId);
    const [live, setLive] = useState(initialLive);
    const [cue, setCue] = useState(null);
    const [last, setLast] = useState(restore);
    const { summary, debrief, context } = last;
    const [highlight, setHighlight] = useState({ id: null, reps: null });
    // A focus comes from a dashboard note (?focus=fault) or from the last debrief of this exercise.
    const [linked] = useState(() => {
        const id = params.get("focus");
        return id && exercise.checks?.some((c) => c.id === id) ? id : null;
    });
    const [focus, setFocus] = useState(() =>
        linked ? cueFor(exercise, linked) : last.summary?.exerciseType === exerciseId ? last.debrief?.focus?.text ?? null : null,
    );
    const [sets, setSets] = useState([]);
    const [target, setTarget] = useState(0);
    const [restSec, setRestSec] = useState(60);
    const [restLeft, setRestLeft] = useState(0);
    const [voiceOn, setVoiceOn] = useState(false);
    const [saved, setSaved] = useState(null);
    const counterRef = useRef(new RepCounter(exercise));
    const coachRef = useRef(new LiveCoach().prime(linked ?? (last.summary?.exerciseType === exerciseId ? focusFault(last.debrief) : null)));
    const shownExercise = useRef(exerciseId);
    const keepFocus = useRef(false);
    const stageRef = useRef(null);
    const cueTimer = useRef(null);
    const lastPush = useRef(0);
    const { exercises, addExercise } = useExercises();
    const { isAuthenticated } = useAuth();
    const logRef = useRef(exercises);
    logRef.current = exercises;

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
            // The debrief compares against earlier sets of this exercise, read before this one is saved.
            const history = repHistory(logRef.current, s.exerciseType);
            const d = repDebrief(s, history);
            const ctx = repContext(s, d, history);
            setLast({ summary: s, debrief: d, context: ctx });
            setHighlight({ id: null, reps: null });
            saveLastSession("repbot", { summary: s, debrief: d, context: ctx });
            setSets((prev) => [...prev, { reps: s.reps, score: s.score, name: s.name, heldTo: d.stats.find((x) => x.id === "held")?.value }]);
            // Carry the focus into the next set: shown on screen and cued first by the live coach.
            setFocus(d.focus?.text ?? null);
            coachRef.current.reset();
            coachRef.current.prime(focusFault(d));
            if (reason === "target") say(d.focus?.text ? `Set complete. Next set, ${d.focus.text}` : "Set complete. Nice work.", { interrupt: true });
            if (restSec) setRestLeft(restSec);
            if (s.reps > 0) {
                const rec = setRecord(s);
                const ok = await addExercise(repEntry(s, { depth: rec.depth, heldTo: rec.heldTo, speedLoss: rec.speedLoss }));
                setSaved(!ok ? "error" : isAuthenticated ? "saved" : "local");
            } else setSaved(null);
        },
        [addExercise, isAuthenticated, restSec],
    );

    const onFrame = useCallback(
        ({ image, world, aspect, t }) => {
            if (!image) return null;
            const r = counterRef.current.update(new Pose(image, world, { aspect }), t);
            for (const e of r.events) if (e.type === "rep") say(String(e.total), { interrupt: true });
            // The live coach decides which cue, if any, is worth saying: one focus at a time,
            // only once a fault repeats, fading as you fix it.
            const msg = r.events.length ? coachRef.current.update(r.events, t) : null;
            if (msg) {
                showCue(msg.text, msg.kind);
                say(msg.text);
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

    const session = usePoseSession({ onFrame });

    // Switching exercise starts a fresh counter.
    useEffect(() => {
        counterRef.current = new RepCounter(exercise);
        // Only a real switch resets the coach; the first run keeps the focus the page opened with.
        if (shownExercise.current !== exercise.id) {
            shownExercise.current = exercise.id;
            coachRef.current = new LiveCoach();
            if (keepFocus.current) {
                keepFocus.current = false;
                coachRef.current.prime(focusFault(debrief));
            } else setFocus(null);
        }
        setLive(initialLive);
        setSets([]);
        setParams((p) => {
            const next = new URLSearchParams(p);
            next.set("exercise", exercise.id);
            next.delete("focus");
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

    const applyNext = (next) => {
        if (next.exercise && next.exercise !== exerciseId) {
            keepFocus.current = true;
            setExerciseId(next.exercise);
        }
        if (next.reps) setTarget(next.reps);
        stageRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        showCue(next.exercise ? `${getExercise(next.exercise)?.name}: ${next.reps} reps` : `Target: ${next.reps} reps`, "info");
    };

    const startDemo = (id = exerciseId) => {
        counterRef.current.reset();
        session.startDemo(animate(repKeyframes(id, { reps: 8, down: 0.9, up: 0.8 }), { noise: 0.0015, seed: 4 }));
    };

    const hud = (
        <RepHud exercise={exercise} live={live} cue={cue} target={target} focus={focus} />
    );

    return (
        <div className="mx-auto flex max-w-[1440px] flex-col gap-5">
            <PageHeader
                title="RepBot"
                description="Counts every rep and marks the one where your form slipped"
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
                    </>
                }
            />

            <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
                <div ref={stageRef} className="flex min-w-0 scroll-mt-4 flex-col gap-4">
                    <PoseStage session={session} onDemo={() => startDemo()} hud={hud} setupHint={exercise.setup} figure={exercise.id} />

                    <div className="panel flex flex-wrap items-center gap-2 p-2">
                        <button type="button" onClick={() => finishSet("manual")} className="btn-primary" disabled={!live.reps && !live.partials}>
                            <Flag className="h-4 w-4" /> Finish set
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                counterRef.current.reset();
                                coachRef.current.reset();
                                coachRef.current.prime(summary?.exerciseType === exerciseId ? focusFault(debrief) : null);
                                setLive(initialLive);
                            }}
                            className="btn-secondary"
                        >
                            <RotateCcw className="h-4 w-4" /> Reset
                        </button>
                        <label className="ml-auto flex items-center gap-2 text-sm text-fg-3">
                            Target
                            <select className="field h-9 w-20 py-0 num" value={target} onChange={(e) => setTarget(Number(e.target.value))}>
                                <option value={0}>None</option>
                                {(TARGETS.includes(target) || !target ? TARGETS : [...TARGETS, target].sort((a, b) => a - b)).map((n) => (
                                    <option key={n} value={n}>
                                        {n}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label className="flex items-center gap-2 pr-1 text-sm text-fg-3">
                            Rest
                            <select className="field h-9 w-20 py-0 num" value={restSec} onChange={(e) => setRestSec(Number(e.target.value))}>
                                {REST_OPTIONS.map((n) => (
                                    <option key={n} value={n}>
                                        {n ? `${n} s` : "Off"}
                                    </option>
                                ))}
                            </select>
                        </label>
                    </div>

                    {focus && (
                        <div className="flex items-center gap-3 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm">
                            <Target className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.5} aria-hidden="true" />
                            <p className="min-w-0 flex-1 text-fg-2">
                                <span className="text-fg-3">Focus for this set · </span>
                                {focus}
                            </p>
                            <button
                                type="button"
                                className="btn-ghost h-7 w-7 p-0"
                                aria-label="Clear focus"
                                onClick={() => {
                                    setFocus(null);
                                    coachRef.current.prime(null);
                                }}
                            >
                                <X className="h-4 w-4" strokeWidth={1.5} />
                            </button>
                        </div>
                    )}

                    {restLeft > 0 && (
                        <div className="panel flex items-center gap-4 p-4 animate-rise-in" role="status">
                            <p className="w-16 numeral text-[40px] text-accent">{restLeft}</p>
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
                                    Set {i + 1} <span className="ml-1 num text-fg">{s.reps}</span> reps
                                    {s.score != null && <span className="ml-1 num text-fg-2">· {s.score}</span>}
                                    {s.heldTo && <span className="ml-1 text-fg-3">· form to {s.heldTo}</span>}
                                </li>
                            ))}
                        </ol>
                    )}

                    <CoachPanel
                        debrief={debrief}
                        tool="rep"
                        subject={summary ? `${summary.name} set` : undefined}
                        context={summary?.reps ? context : null}
                        onApply={applyNext}
                        actionLabel={actionLabel}
                        highlight={highlight.id}
                        onHighlight={(id, reps) => setHighlight({ id, reps })}
                        status={<SaveStatus saved={saved} />}
                    />
                    <FormReplay summary={summary} highlight={highlight.reps} />
                </div>

                <ExercisePicker value={exerciseId} onChange={setExerciseId} />
            </div>
        </div>
    );
};

function SaveStatus({ saved }) {
    if (saved === "saved")
        return (
            <span className="flex items-center gap-1.5 text-sm text-fg-3">
                <Check className="h-4 w-4 text-positive" strokeWidth={1.5} /> Saved
            </span>
        );
    if (saved === "local")
        return (
            <span className="flex items-center gap-3 text-sm text-fg-3">
                <span className="flex items-center gap-1.5">
                    <Check className="h-4 w-4 text-positive" strokeWidth={1.5} /> Saved on this device
                </span>
                <Link to="/signup" className="text-fg-2 underline-offset-4 hover:text-fg hover:underline">
                    Sign up to sync
                </Link>
            </span>
        );
    if (saved === "error") return <span className="text-sm text-negative">Not saved. Check your connection</span>;
    return null;
}

SaveStatus.propTypes = { saved: PropTypes.string };

function RepHud({ exercise, live, cue, target, focus }) {
    const pct = Math.min(1, live.progress || 0);
    return (
        <div className="pointer-events-none absolute inset-0 z-10">
            <div className="absolute left-3 top-3 flex flex-col items-start gap-2 sm:left-4 sm:top-4">
                <span className="rounded-md bg-black/55 px-2.5 py-1 text-xs text-white backdrop-blur">{exercise.name}</span>
                {!live.visible && <span className="rounded-md bg-caution px-2.5 py-1 text-xs text-black">Step into frame</span>}
                {live.visible && !live.inPosition && <span className="rounded-md bg-caution px-2.5 py-1 text-xs text-black">Get into the start position</span>}
            </div>

            {focus && (
                <div className="absolute right-8 top-3 hidden max-w-[40%] items-start gap-2 rounded-md bg-black/55 px-2.5 py-1.5 text-xs text-white backdrop-blur sm:right-10 sm:top-4 md:flex">
                    <Target className="mt-px h-3.5 w-3.5 shrink-0 text-accent" strokeWidth={1.5} aria-hidden="true" />
                    <span>
                        <span className="text-white/55">Focus </span>
                        {focus}
                    </span>
                </div>
            )}

            {cue && (
                <div
                    key={cue.key}
                    className={cn(
                        "absolute left-1/2 top-12 max-w-[85%] -translate-x-1/2 rounded-lg px-3 py-1.5 text-center text-sm text-white backdrop-blur animate-cue-in sm:top-4",
                        cue.kind === "form" ? "bg-negative/90" : cue.kind === "partial" ? "bg-[#7a5a1e]/90" : cue.kind === "praise" ? "bg-[#1f5a3f]/90" : "bg-black/70",
                    )}
                    role="status"
                >
                    {cue.text}
                </div>
            )}

            <div className="absolute bottom-3 left-3 flex items-center gap-4 rounded-2xl bg-black/55 py-3 pl-3 pr-5 text-white ring-1 ring-white/10 backdrop-blur-md sm:bottom-4 sm:left-4">
                <RepRing progress={Math.min(1, live.progress || 0)} full={pct >= 1}>
                    <span key={live.reps} className="numeral inline-block animate-roll-in text-[44px]">
                        {live.reps}
                    </span>
                </RepRing>
                <div>
                    <p className="text-xs text-white/60">{target ? `of ${target} reps` : "Reps"}</p>
                    <p className="mt-1 text-sm text-white">{pct >= 1 ? "Full range" : live.reps ? "Counting" : "Waiting for rep 1"}</p>
                    {live.sides && (
                        <p className="mt-1 num text-xs text-white/60">
                            Left {live.sides.left}, right {live.sides.right}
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

/** The rep count inside a ring that fills as the current rep reaches full range. */
function RepRing({ progress, full, children }) {
    const r = 34;
    const c = 2 * Math.PI * r;
    return (
        <div className="relative grid size-[84px] shrink-0 place-items-center">
            <svg viewBox="0 0 84 84" className="absolute inset-0 -rotate-90" aria-hidden="true">
                <circle cx="42" cy="42" r={r} fill="none" stroke="rgb(255 255 255 / 0.12)" strokeWidth="4" />
                <circle
                    cx="42"
                    cy="42"
                    r={r}
                    fill="none"
                    stroke={full ? "#4cc38a" : "#4a9fd4"}
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray={c}
                    strokeDashoffset={c * (1 - progress)}
                    className="transition-[stroke-dashoffset,stroke] duration-100"
                />
            </svg>
            <div className="relative overflow-hidden">{children}</div>
        </div>
    );
}

RepRing.propTypes = { progress: PropTypes.number.isRequired, full: PropTypes.bool, children: PropTypes.node };

RepHud.propTypes = {
    exercise: PropTypes.object.isRequired,
    live: PropTypes.object.isRequired,
    cue: PropTypes.object,
    target: PropTypes.number,
    focus: PropTypes.string,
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
                    <span className="num text-xs text-fg-3">{list.length}</span>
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
