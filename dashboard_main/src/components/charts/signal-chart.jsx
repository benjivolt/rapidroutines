import PropTypes from "prop-types";

const W = 640;
const H = 180;
const PAD = { l: 34, r: 10, t: 10, b: 22 };

/** Joint angle over the set, with the rest/peak thresholds and a marker per counted rep. */
export function SignalChart({ timeline, rest, peak, ideal, reps = [], unit = "°" }) {
    if (!timeline?.length) return <p className="text-sm text-fg-3">No movement recorded.</p>;
    const vals = timeline.map((p) => p.v).filter((v) => v != null);
    const lo = Math.min(...vals, rest, peak, ideal ?? peak);
    const hi = Math.max(...vals, rest, peak, ideal ?? peak);
    const span = hi - lo || 1;
    const t0 = timeline[0].t;
    const t1 = timeline.at(-1).t || 1;
    const x = (t) => PAD.l + ((t - t0) / Math.max(t1 - t0, 1)) * (W - PAD.l - PAD.r);
    const y = (v) => PAD.t + (1 - (v - lo) / span) * (H - PAD.t - PAD.b);
    const d = timeline
        .filter((p) => p.v != null)
        .map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`)
        .join("");
    const area = `${d}L${x(timeline.at(-1).t).toFixed(1)},${H - PAD.b}L${x(t0).toFixed(1)},${H - PAD.b}Z`;
    const fmt = (v) => (Math.abs(span) < 3 ? v.toFixed(2) : Math.round(v));
    const seconds = Math.round((t1 - t0) / 1000);

    return (
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Movement trace over ${seconds} seconds with ${reps.length} reps`}>
            <defs>
                <linearGradient id="sigfill" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#4a9fd4" stopOpacity=".18" />
                    <stop offset="100%" stopColor="#4a9fd4" stopOpacity="0" />
                </linearGradient>
            </defs>
            {[
                [rest, "Rest", "#5c5c62"],
                [peak, "Target", "#4cc38a"],
            ].map(([v, label, color]) => (
                <g key={label}>
                    <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} stroke={color} strokeDasharray="4 4" strokeWidth="1" />
                    <text x={PAD.l - 6} y={y(v) + 3} textAnchor="end" className="fill-fg-3 text-[10px]">
                        {fmt(v)}
                        {unit}
                    </text>
                </g>
            ))}
            <path d={area} fill="url(#sigfill)" />
            <path d={d} fill="none" stroke="#4a9fd4" strokeWidth="1.5" strokeLinejoin="round" />
            {reps.map((r) => (
                <g key={`${r.n}-${r.t}-${r.side}`}>
                    <circle cx={x(r.t)} cy={y(r.extreme)} r="4" fill={r.score >= 80 ? "#4cc38a" : r.score >= 60 ? "#e2a336" : "#e5484d"} stroke="#19191b" strokeWidth="1.5">
                        <title>{`Rep ${r.n}${r.side ? ` (${r.side})` : ""}: score ${r.score}`}</title>
                    </circle>
                </g>
            ))}
            <text x={W - PAD.r} y={H - 6} textAnchor="end" className="fill-fg-3 text-[10px]">
                {seconds}s
            </text>
            <text x={PAD.l} y={H - 6} className="fill-fg-3 text-[10px]">
                0s
            </text>
        </svg>
    );
}

SignalChart.propTypes = {
    timeline: PropTypes.array,
    rest: PropTypes.number,
    peak: PropTypes.number,
    ideal: PropTypes.number,
    reps: PropTypes.array,
    unit: PropTypes.string,
};
