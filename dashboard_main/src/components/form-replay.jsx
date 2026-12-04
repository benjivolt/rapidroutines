import PropTypes from "prop-types";
import { ProgressRing } from "@/components/ui/progress-ring";
import { Stat } from "@/components/ui/stat";
import { RepBars } from "@/components/charts/rep-bars";
import { SignalChart } from "@/components/charts/signal-chart";

const scoreColor = (s) => (s >= 80 ? "#4cc38a" : s >= 60 ? "#e2a336" : "#e5484d");
const verdict = (s) => (s >= 90 ? "Excellent set" : s >= 80 ? "Strong set" : s >= 65 ? "Solid set" : "Work on form next set");

/** Form Replay: the post-set report for a RepBot set. */
export function FormReplay({ summary, actions, highlight }) {
    if (!summary) return null;
    const isAngle = !/offset|lift/i.test(summary.signal?.label || "");
    const unit = isAngle ? "°" : "";
    const tempo = summary.tempo || {};
    const reps = summary.repDetails || [];

    return (
        <section className="panel overflow-hidden animate-rise-in" aria-labelledby="replay-title">
            <div className="flex flex-wrap items-center gap-6 border-b border-line p-5 sm:p-6">
                <ProgressRing value={(summary.score ?? 0) / 100} size={96} stroke={6} color={scoreColor(summary.score ?? 0)} label={`Set score ${summary.score ?? 0}`}>
                    <div className="text-center">
                        <p className="font-mono text-3xl tabular-nums leading-none">{summary.score ?? "–"}</p>
                        <p className="mt-1 text-[11px] text-fg-3">score</p>
                    </div>
                </ProgressRing>
                <div className="min-w-0 flex-1">
                    <p className="text-xs text-fg-3">Form Replay · rep by rep</p>
                    <h2 id="replay-title" className="mt-1 text-xl text-fg">
                        {summary.name}: {summary.reps} reps
                        {summary.partials ? <span className="text-fg-3"> · {summary.partials} partial</span> : null}
                    </h2>
                    <p className="mt-1 text-sm text-fg-2">
                        {summary.reps ? verdict(summary.score ?? 0) : "No full reps were counted in this set."}
                        {summary.durationSec ? `, ${Math.round(summary.durationSec)} s` : ""}
                    </p>
                </div>
                {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
            </div>

            {summary.reps > 0 && (
                <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-5">
                    <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:col-span-5 2xl:grid-cols-5">
                        <Stat label="Tempo" value={tempo.down != null ? `${Number(tempo.down).toFixed(1)}/${Number(tempo.up).toFixed(1)}` : "–"}
                            unit={tempo.down != null ? "s" : undefined} hint="Down / up" />
                        <Stat
                            label="Range"
                            value={summary.rom?.avg != null ? `${summary.rom.avg}${unit}` : "–"}
                            hint={summary.rom?.consistency != null ? `±${summary.rom.consistency}${unit} rep to rep` : null}
                        />
                        {summary.sides && (
                            <Stat
                                label="Symmetry"
                                value={summary.symmetry != null ? `${Math.round(summary.symmetry * 100)}%` : "–"}
                                hint={`L ${summary.sides.left} · R ${summary.sides.right}`}
                            />
                        )}
                        <Stat
                            label="Speed loss"
                            value={summary.speed?.loss != null ? `${Math.round(summary.speed.loss * 100)}%` : "–"}
                            hint={summary.speed?.loss != null ? "Early reps vs last two" : "Needs 4+ reps"}
                        />
                        <Stat
                            label="Consistency"
                            value={summary.consistency != null ? `${Math.round(summary.consistency * 100)}%` : "–"}
                            hint="Same path rep to rep"
                        />
                    </div>

                    <div className="lg:col-span-2">
                        <div className="mb-2 flex items-center justify-between">
                            <p className="flex items-center gap-1.5 text-sm text-fg">
                                Rep by rep
                            </p>
                            <p className="text-xs text-fg-3">Best {summary.bestScore}</p>
                        </div>
                        <RepBars reps={reps} highlight={highlight} />
                    </div>

                    <div className="lg:col-span-3">
                        <p className="mb-2 text-sm text-fg">
                            {summary.signal?.label || "Movement"} over the set
                        </p>
                        <div className="rounded-xl border border-line p-2">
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

                </div>
            )}
        </section>
    );
}

FormReplay.propTypes = {
    summary: PropTypes.object,
    actions: PropTypes.node,
    highlight: PropTypes.array,
};
