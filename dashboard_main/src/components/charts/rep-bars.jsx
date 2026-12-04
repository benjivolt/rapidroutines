import PropTypes from "prop-types";

const color = (s) => (s >= 80 ? "bg-positive" : s >= 60 ? "bg-caution" : "bg-negative");

/** One bar per rep, height = rep score. `highlight` (rep numbers) dims every other rep. */
export function RepBars({ reps, highlight }) {
    const lit = highlight?.length ? new Set(highlight) : null;
    if (!reps?.length) return null;
    return (
        <div className="flex h-28 items-end gap-1.5" role="img" aria-label={`Scores per rep: ${reps.map((r) => r.score).join(", ")}`}>
            {reps.map((r, i) => (
                <div key={i} className={`group relative flex h-full flex-1 flex-col justify-end transition-opacity duration-200 ${lit && !lit.has(r.n) ? "opacity-25" : ""}`}>
                    <div
                        className={`${color(r.score)} w-full rounded-t-[4px] opacity-80 transition-opacity group-hover:opacity-100`}
                        style={{ height: `${Math.max(6, r.score)}%`, animation: `rise-in .4s ${Math.min(i, 10) * 0.03}s cubic-bezier(0.22,1,0.36,1) both` }}
                    />
                    <span className="mt-1 text-center font-mono text-[10px] tabular-nums text-fg-3">{r.side ? `${r.side[0].toUpperCase()}${r.n}` : r.n}</span>
                    <div className="pointer-events-none absolute -top-9 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-md border border-line-strong bg-raised px-2 py-1 font-mono text-[11px] text-fg group-hover:block">
                        {r.score} · {r.down}s down · {r.up}s up{r.speed != null ? ` · ${r.speed}/s` : ""}
                    </div>
                </div>
            ))}
        </div>
    );
}

RepBars.propTypes = { reps: PropTypes.array, highlight: PropTypes.array };
