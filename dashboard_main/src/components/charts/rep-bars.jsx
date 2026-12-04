import PropTypes from "prop-types";

const color = (s) => (s >= 80 ? "bg-emerald-500" : s >= 60 ? "bg-amber-400" : "bg-rose-500");

/** One bar per rep, height = rep score. */
export function RepBars({ reps }) {
    if (!reps?.length) return null;
    return (
        <div className="flex h-28 items-end gap-1.5" role="img" aria-label={`Scores per rep: ${reps.map((r) => r.score).join(", ")}`}>
            {reps.map((r, i) => (
                <div key={i} className="group relative flex h-full flex-1 flex-col justify-end">
                    <div
                        className={`${color(r.score)} w-full rounded-t-md opacity-90 transition-all group-hover:opacity-100`}
                        style={{ height: `${Math.max(6, r.score)}%`, animation: `rise-in .4s ${i * 0.03}s both` }}
                    />
                    <span className="mt-1 text-center text-[10px] tabular-nums text-slate-400">{r.side ? `${r.side[0].toUpperCase()}${r.n}` : r.n}</span>
                    <div className="pointer-events-none absolute -top-9 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-[11px] text-white group-hover:block">
                        {r.score} · {r.down}s down · {r.up}s up
                    </div>
                </div>
            ))}
        </div>
    );
}

RepBars.propTypes = { reps: PropTypes.array };
