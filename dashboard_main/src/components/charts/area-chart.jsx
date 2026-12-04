import { useId, useState } from "react";
import PropTypes from "prop-types";
import { Tip } from "./kit";
import { INK, SERIES, compact, niceTicks, smoothPath, useWidth } from "./scale";

const PAD = { top: 16, right: 16, bottom: 28, left: 40 };

/**
 * The dashboard's main chart: one smooth line in the accent with a soft fill,
 * a crosshair, and a tooltip that breaks the total into its parts.
 * points: [{ label, value, parts?: [{ label, value }] , current? }]
 */
export function AreaChart({ points, height = 300, unit = "", color = SERIES[0], ariaLabel }) {
    const [ref, width] = useWidth(720);
    const [hover, setHover] = useState(null);
    const gid = useId().replace(/:/g, "");
    const n = points.length;
    const { top, ticks } = niceTicks(Math.max(1, ...points.map((p) => p.value)), 4);
    const iw = width - PAD.left - PAD.right;
    const ih = height - PAD.top - PAD.bottom;
    const x = (i) => PAD.left + (n <= 1 ? iw / 2 : (i / (n - 1)) * iw);
    const y = (v) => PAD.top + ih - (v / top) * ih;
    const pts = points.map((p, i) => [x(i), y(p.value)]);
    const line = smoothPath(pts);
    const area = n > 1 ? `${line}L${x(n - 1).toFixed(1)},${y(0)}L${x(0).toFixed(1)},${y(0)}Z` : "";
    const every = width < 520 ? 3 : 2;

    const onMove = (e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const i = Math.round(((e.clientX - r.left - PAD.left) / iw) * (n - 1));
        setHover(Math.max(0, Math.min(n - 1, i)));
    };
    const h = hover != null ? points[hover] : null;

    return (
        <div ref={ref} className="relative">
            <svg width={width} height={height} className="block" role="img" aria-label={ariaLabel}>
                <defs>
                    <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={color} stopOpacity=".22" />
                        <stop offset="100%" stopColor={color} stopOpacity="0" />
                    </linearGradient>
                </defs>
                {ticks.map((t) => (
                    <g key={t}>
                        <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke={INK.grid} />
                        <text x={PAD.left - 10} y={y(t)} textAnchor="end" dominantBaseline="middle" className="fill-fg-3 font-mono text-[11px] tabular-nums">
                            {compact(t)}
                        </text>
                    </g>
                ))}
                {points.map((p, i) =>
                    i % every === (n - 1) % every ? (
                        <text key={p.label} x={x(i)} y={height - 8} textAnchor={i === n - 1 ? "end" : i === 0 ? "start" : "middle"} className="fill-fg-3 font-mono text-[11px]">
                            {p.current ? "This week" : p.label}
                        </text>
                    ) : null,
                )}
                {n > 1 && <path d={area} fill={`url(#${gid})`} className="animate-fade-in" />}
                {n > 1 && (
                    <path
                        d={line}
                        fill="none"
                        stroke={color}
                        strokeWidth="2"
                        strokeLinecap="round"
                        pathLength="1"
                        strokeDasharray="1"
                        style={{ animation: "rr-draw .9s cubic-bezier(0.22,1,0.36,1) both" }}
                    />
                )}
                {h && <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + ih} stroke={INK.muted} strokeDasharray="2 3" />}
                {n > 0 && (
                    <circle cx={x(hover ?? n - 1)} cy={y((h ?? points[n - 1]).value)} r="4.5" fill={color} stroke={INK.surface} strokeWidth="2" />
                )}
                <rect x={PAD.left} y={0} width={Math.max(0, iw)} height={height} fill="transparent" onMouseMove={onMove} onMouseLeave={() => setHover(null)} />
            </svg>
            {h && (
                <Tip x={x(hover)} y={y(h.value)} align={hover < n / 4 ? "left" : hover > (3 * n) / 4 ? "right" : "center"}>
                    <p className="text-fg-3">{h.current ? "This week" : `Week of ${h.label}`}</p>
                    <p className="mt-0.5 font-mono text-sm tabular-nums text-fg">
                        {h.value.toLocaleString()} <span className="text-fg-3">{unit}</span>
                    </p>
                    {h.parts?.some((p) => p.value) && (
                        <ul className="mt-1.5 space-y-0.5 border-t border-line pt-1.5">
                            {h.parts
                                .filter((p) => p.value)
                                .map((p) => (
                                    <li key={p.label} className="flex justify-between gap-4">
                                        <span className="text-fg-2">{p.label}</span>
                                        <span className="font-mono tabular-nums text-fg">{p.value.toLocaleString()}</span>
                                    </li>
                                ))}
                        </ul>
                    )}
                </Tip>
            )}
        </div>
    );
}

AreaChart.propTypes = {
    points: PropTypes.arrayOf(
        PropTypes.shape({ label: PropTypes.string, value: PropTypes.number, current: PropTypes.bool, parts: PropTypes.array }),
    ).isRequired,
    height: PropTypes.number,
    unit: PropTypes.string,
    color: PropTypes.string,
    ariaLabel: PropTypes.string,
};
