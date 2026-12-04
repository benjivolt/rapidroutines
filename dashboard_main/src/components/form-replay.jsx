import PropTypes from "prop-types";
import { Activity, AlertTriangle, Gauge, Repeat2, Scale, Timer, TrendingDown } from "lucide-react";
import { ProgressRing } from "@/components/ui/progress-ring";
import { Stat } from "@/components/ui/stat";
import { RepBars } from "@/components/charts/rep-bars";
import { SignalChart } from "@/components/charts/signal-chart";

const scoreColor = (s) => (s >= 80 ? "#10b981" : s >= 60 ? "#f59e0b" : "#f43f5e");
const verdict = (s) => (s >= 90 ? "Excellent set" : s >= 80 ? "Strong set" : s >= 65 ? "Solid, with room to tighten up" : "Focus on form next set");

/** Form Replay: the post-set report for a RepBot set. */
export function FormReplay({ summary, actions }) {
    if (!summary) return null;
    const isAngle = !/offset|lift/i.test(summary.signal?.label || "");
    const unit = isAngle ? "°" : "";
    const tempo = summary.tempo || {};
    const reps = summary.repDetails || [];

    return (
        <section className="panel overflow-hidden animate-rise-in" aria-labelledby="replay-title">
            <div className="flex flex-wrap items-center gap-6 border-b border-slate-100 bg-gradient-to-br from-slate-50 to-white p-5 sm:p-6">
                <ProgressRing value={(summary.score ?? 0) / 100} size={108} stroke={9} color={scoreColor(summary.score ?? 0)} label={`Set score ${summary.score ?? 0}`}>
                    <div className="text-center">
                        <p className="text-3xl font-semibold tabular-nums leading-none">{summary.score ?? "–"}</p>
                        <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">score</p>
                    </div>
                </ProgressRing>
                <div className="min-w-0 flex-1">
                    <p className="eyebrow text-brand-600">Form Replay</p>
                    <h2 id="replay-title" className="mt-1 text-xl font-semibold tracking-tight">
                        {summary.name}: {summary.reps} reps
                        {summary.partials ? <span className="text-slate-400"> · {summary.partials} partial</span> : null}
                    </h2>
                    <p className="mt-1 text-sm text-slate-600">
                        {summary.reps ? verdict(summary.score ?? 0) : "No full reps were counted in this set."}
                        {summary.durationSec ? ` · ${Math.round(summary.durationSec)}s total` : ""}
                    </p>
                </div>
                {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
            </div>

            {summary.reps > 0 && (
                <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-5">
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-5">
                        <Stat icon={Timer} tone="brand" label="Tempo" value={tempo.down != null ? `${tempo.down} / ${tempo.up}` : "–"}
                            unit={tempo.down != null ? "s" : undefined} hint="Lowering / lifting" />
                        <Stat
                            icon={Gauge}
                            tone="emerald"
                            label="Range"
                            value={summary.rom?.avg != null ? `${summary.rom.avg}${unit}` : "–"}
                            hint={summary.rom?.consistency != null ? `±${summary.rom.consistency}${unit} rep to rep` : null}
                        />
                        <Stat
                            icon={Scale}
                            tone="amber"
                            label="Symmetry"
                            value={summary.symmetry != null ? `${Math.round(summary.symmetry * 100)}%` : "–"}
                            hint={summary.sides ? `L ${summary.sides.left} · R ${summary.sides.right}` : "Both sides together"}
                        />
                        <Stat
                            icon={TrendingDown}
                            tone={summary.fatigue > 8 ? "rose" : "slate"}
                            label="Fatigue"
                            value={summary.fatigue != null ? `${summary.fatigue > 0 ? "−" : "+"}${Math.abs(summary.fatigue)}` : "–"}
                            hint={summary.fatigue != null ? "Score change, first vs last third" : "Needs 6+ reps"}
                        />
                    </div>

                    <div className="lg:col-span-2">
                        <div className="mb-2 flex items-center justify-between">
                            <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                                <Repeat2 className="h-4 w-4 text-slate-400" /> Rep by rep
                            </p>
                            <p className="text-xs text-slate-500">Best {summary.bestScore}</p>
                        </div>
                        <RepBars reps={reps} />
                    </div>

                    <div className="lg:col-span-3">
                        <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                            <Activity className="h-4 w-4 text-slate-400" /> {summary.signal?.label || "Movement"} over the set
                        </p>
                        <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-2">
                            <SignalChart
                                timeline={summary.timeline}
                                rest={summary.signal?.rest}
                                peak={summary.signal?.peak}
                                ideal={summary.signal?.ideal}
                                reps={reps}
                                unit={unit}
                            />
                        </div>
                    </div>

                    {summary.faults?.length > 0 && (
                        <div className="lg:col-span-5">
                            <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                                <AlertTriangle className="h-4 w-4 text-amber-500" /> What to fix
                            </p>
                            <ul className="grid gap-2 sm:grid-cols-2">
                                {summary.faults.map((f) => (
                                    <li key={f.id} className="flex items-start gap-3 rounded-xl border border-amber-100 bg-amber-50/60 px-3 py-2.5 text-sm">
                                        <span className="mt-0.5 rounded-md bg-amber-100 px-1.5 text-xs font-semibold tabular-nums text-amber-800">
                                            {f.count}×
                                        </span>
                                        <span className="text-slate-700">{f.cue}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}

FormReplay.propTypes = {
    summary: PropTypes.object,
    actions: PropTypes.node,
};
