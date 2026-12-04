import { useId, useState } from "react";
import PropTypes from "prop-types";
import { Tip } from "./kit";
import { INK, SERIES, niceTicks, useWidth } from "./scale";

const PAD = { top: 12, right: 12, bottom: 22, left: 30 };

/**
 * Single-series line with soft area, crosshair and tooltip.
 * points: [{ value, label, sub }] in order. `domain` fixes the y range (e.g. [0, 100]).
 */
export function LineChart({ points, height = 200, domain, color = SERIES[0], format = (v) => v, average = true }) {
    const [ref, width] = useWidth();
    const [hover, setHover] = useState(null);
    const gid = useId().replace(/:/g, "");
    const n = points.length;
    const max = domain ? domain[1] : niceTicks(Math.max(1, ...points.map((p) => p.value))).top;
    const min = domain ? domain[0] : 0;
    const ticks = domain ? [min, min + (max - min) / 4, min + (max - min) / 2, min + (3 * (max - min)) / 4, max] : niceTicks(max).ticks;
    const iw = width - PAD.left - PAD.right;
    const ih = height - PAD.top - PAD.bottom;
    const x = (i) => PAD.left + (n <= 1 ? iw / 2 : (i / (n - 1)) * iw);
    const y = (v) => PAD.top + ih - ((v - min) / (max - min || 1)) * ih;
    const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join("");
    const area = n ? `${line}L${x(n - 1).toFixed(1)},${y(min)}L${x(0).toFixed(1)},${y(min)}Z` : "";
    const mean = n ? points.reduce((s, p) => s + p.value, 0) / n : 0;

    const onMove = (e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const px = e.clientX - r.left;
        const i = n <= 1 ? 0 : Math.round(((px - PAD.left) / iw) * (n - 1));
        setHover(Math.max(0, Math.min(n - 1, i)));
    };

    const h = hover != null ? points[hover] : null;
    return (
        <div ref={ref} className="relative">
            <svg width={width} height={height} className="block" role="img" aria-label={`Trend of ${n} values, average ${Math.round(mean)}`}>
                <defs>
                    <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={color} stopOpacity=".18" />
                        <stop offset="100%" stopColor={color} stopOpacity="0" />
                    </linearGradient>
                </defs>
                {ticks.map((t) => (
                    <g key={t}>
                        <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke={INK.grid} strokeDasharray={t === min ? "" : "2 4"} />
                        <text x={PAD.left - 6} y={y(t)} textAnchor="end" dominantBaseline="middle" className="fill-slate-500 text-[10px] tabular-nums">
                            {format(Math.round(t))}
                        </text>
                    </g>
                ))}
                {average && n > 1 && (
                    <g>
                        <line x1={PAD.left} x2={width - PAD.right} y1={y(mean)} y2={y(mean)} stroke={INK.muted} strokeDasharray="4 3" />
                        <text x={PAD.left + 4} y={y(mean) + (y(mean) - PAD.top < 14 ? 12 : -4)} stroke={INK.surface} strokeWidth="3" paintOrder="stroke" className="fill-slate-500 text-[10px]">
                            avg {format(Math.round(mean))}
                        </text>
                    </g>
                )}
                {n > 0 && <path d={area} fill={`url(#${gid})`} />}
                {n > 0 && <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />}
                {n > 0 && <circle cx={x(n - 1)} cy={y(points[n - 1].value)} r="4" fill={color} stroke={INK.surface} strokeWidth="2" />}
                {h && (
                    <g>
                        <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + ih} stroke={INK.muted} />
                        <circle cx={x(hover)} cy={y(h.value)} r="5" fill={color} stroke={INK.surface} strokeWidth="2" />
                    </g>
                )}
                {points.length > 1 && (
                    <>
                        <text x={PAD.left} y={height - 6} className="fill-slate-500 text-[10px]">
                            {points[0].label}
                        </text>
                        <text x={width - PAD.right} y={height - 6} textAnchor="end" className="fill-slate-500 text-[10px]">
                            {points[n - 1].label}
                        </text>
                    </>
                )}
                <rect x={PAD.left} y={0} width={iw} height={height} fill="transparent" onMouseMove={onMove} onMouseLeave={() => setHover(null)} />
            </svg>
            {h && (
                <Tip x={x(hover)} y={y(h.value)} align={hover < n / 4 ? "left" : hover > (3 * n) / 4 ? "right" : "center"}>
                    <p className="font-semibold tabular-nums">{format(h.value)}</p>
                    {h.sub && <p className="text-slate-300">{h.sub}</p>}
                    <p className="text-slate-400">{h.label}</p>
                </Tip>
            )}
        </div>
    );
}

LineChart.propTypes = {
    points: PropTypes.arrayOf(PropTypes.shape({ value: PropTypes.number, label: PropTypes.string, sub: PropTypes.string })).isRequired,
    height: PropTypes.number,
    domain: PropTypes.arrayOf(PropTypes.number),
    color: PropTypes.string,
    format: PropTypes.func,
    average: PropTypes.bool,
};
