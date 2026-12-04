import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import PropTypes from "prop-types";
import { Activity, Timer, Trash2 } from "lucide-react";
import { useExercises } from "@/contexts/exercise-context";
import { exerciseName } from "@/features/workouts/log";
import { cn } from "@/utils/cn";

const formatWhen = (iso) =>
    new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

const scoreTone = (s) => (s >= 80 ? "bg-emerald-50 text-emerald-700" : s >= 60 ? "bg-amber-50 text-amber-700" : "bg-rose-50 text-rose-700");

/** Recent RepBot and HoldBot sessions, newest first. */
export const ExerciseLog = ({ maxItems = 6 }) => {
    const { exercises, deleteExercisesByIds, deleteAllExercises, isLoading } = useExercises();
    const [expanded, setExpanded] = useState(false);
    const [error, setError] = useState(null);

    const sorted = useMemo(() => [...exercises].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)), [exercises]);
    const shown = expanded ? sorted : sorted.slice(0, maxItems);

    const remove = async (entry) => {
        if (!window.confirm(`Delete this ${exerciseName(entry.exerciseType)} session?`)) return;
        setError((await deleteExercisesByIds([entry.id])) ? null : "Could not delete that session. Try again.");
    };

    const removeAll = async () => {
        if (!window.confirm("Delete every saved session? This cannot be undone.")) return;
        setError((await deleteAllExercises()) ? null : "Could not clear your log. Try again.");
    };

    return (
        <section className="panel flex h-full flex-col p-5" aria-labelledby="log-title">
            <div className="mb-3 flex items-center justify-between gap-2">
                <h2 id="log-title" className="font-semibold">Recent sessions</h2>
                {sorted.length > 0 && (
                    <button type="button" onClick={removeAll} className="text-xs font-medium text-slate-400 hover:text-rose-600">
                        Clear all
                    </button>
                )}
            </div>
            {error && <p className="mb-2 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert">{error}</p>}

            {isLoading ? (
                <div className="space-y-2">
                    {[0, 1, 2].map((i) => (
                        <div key={i} className="skeleton h-14" />
                    ))}
                </div>
            ) : sorted.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center rounded-xl bg-slate-50 px-6 py-10 text-center">
                    <p className="font-medium text-slate-800">No sessions yet</p>
                    <p className="mt-1 max-w-xs text-sm text-slate-500">Finish a set in RepBot or a hold in HoldBot and it will show up here with its form score.</p>
                    <Link to="/repbot" className="btn-primary mt-4">
                        <Activity className="h-4 w-4" /> Start a set
                    </Link>
                </div>
            ) : (
                <>
                    <ul className="divide-y divide-slate-100">
                        {shown.map((e) => {
                            const hold = e.mode === "hold";
                            const Icon = hold ? Timer : Activity;
                            return (
                                <li key={e.id} className="group flex items-center gap-3 py-2.5">
                                    <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-xl", hold ? "bg-violet-50 text-violet-600" : "bg-brand-50 text-brand-700")}>
                                        <Icon className="h-4 w-4" />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-medium text-slate-900">{exerciseName(e.exerciseType)}</p>
                                        <p className="text-xs text-slate-500">{formatWhen(e.timestamp)}</p>
                                    </div>
                                    <p className="text-right text-sm font-semibold tabular-nums text-slate-900">
                                        {hold ? `${Math.round(e.seconds || 0)}s` : `${e.count ?? 0}`}
                                        <span className="block text-[11px] font-normal text-slate-500">{hold ? "held" : "reps"}</span>
                                    </p>
                                    {Number.isFinite(e.score) ? (
                                        <span className={cn("chip w-11 justify-center tabular-nums", scoreTone(e.score))} title="Form score">
                                            {e.score}
                                        </span>
                                    ) : (
                                        <span className="w-11" />
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => remove(e)}
                                        className="rounded-lg p-1.5 text-slate-300 opacity-100 transition hover:bg-rose-50 hover:text-rose-600 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
                                        aria-label={`Delete ${exerciseName(e.exerciseType)} session`}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                    {sorted.length > maxItems && (
                        <button type="button" onClick={() => setExpanded(!expanded)} className="mt-2 text-sm font-medium text-brand-700 hover:underline">
                            {expanded ? "Show fewer" : `Show all ${sorted.length}`}
                        </button>
                    )}
                </>
            )}
        </section>
    );
};

ExerciseLog.propTypes = {
    maxItems: PropTypes.number,
};
