import { useState } from "react";
import PropTypes from "prop-types";
import { LegendItem, Tip } from "./kit";
import { INK, SERIES, compact, niceTicks, useWidth } from "./scale";

const PAD = { top: 10, right: 8, bottom: 22, left: 32 };

/**
 * Stacked columns. columns: [{ key, label, values: { [seriesKey]: n }, current }]
 * series: [{ key, label }] in fixed colour order.
 */
export function StackedColumns({ columns, series, height = 200, unit = "points" }) {
    const [ref, width] = useWidth();
    const [hover, setHover] = useState(null);
    const totals = columns.map((c) => series.reduce((s, k) => s + (c.values[k.key] || 0), 0));
    const { top, ticks } = niceTicks(Math.max(1, ...totals));
    const iw = width - PAD.left - PAD.right;
    const ih = height - PAD.top - PAD.bottom;
    const slot = iw / columns.length;
    const bw = Math.min(28, slot * 0.62);
    const y = (v) => PAD.top + ih - (v / top) * ih;
    const colors = Object.fromEntries(series.map((s, i) => [s.key, SERIES[i]]));

    return (
        <div ref={ref} className="relative">
            <svg width={width} height={height} className="block" role="img" aria-label={columns.map((c, i) => `${c.label}: ${totals[i]} ${unit}`).join(", ")}>
                {ticks.map((t) => (
                    <g key={t}>
                        <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke={INK.grid} strokeDasharray={t ? "2 4" : ""} />
                        <text x={PAD.left - 6} y={y(t)} textAnchor="end" dominantBaseline="middle" className="fill-slate-500 text-[10px] tabular-nums">
                            {compact(t)}
                        </text>
                    </g>
                ))}
                {columns.map((c, i) => {
                    const cx = PAD.left + slot * i + slot / 2;
                    let acc = 0;
                    const parts = series.filter((s) => c.values[s.key] > 0);
                    return (
                        <g key={c.key} opacity={hover != null && hover !== i ? 0.55 : 1} className="transition-opacity">
                            {parts.map((s, j) => {
                                const v = c.values[s.key];
                                const y0 = y(acc);
                                acc += v;
                                const y1 = y(acc);
                                const h = Math.max(0, y0 - y1 - (j < parts.length - 1 ? 2 : 0));
                                const last = j === parts.length - 1;
                                const r = last ? Math.min(4, h) : 0;
                                const x0 = cx - bw / 2;
                                const d = `M${x0},${y0}V${y0 - h + r}${r ? `Q${x0},${y0 - h} ${x0 + r},${y0 - h}` : ""}H${x0 + bw - r}${r ? `Q${x0 + bw},${y0 - h} ${x0 + bw},${y0 - h + r}` : ""}V${y0}Z`;
                                return <path key={s.key} d={d} fill={colors[s.key]} />;
                            })}
                            <text x={cx} y={height - 6} textAnchor="middle" className={`text-[10px] ${c.current ? "fill-slate-900 font-semibold" : "fill-slate-500"}`}>
                                {(columns.length - 1 - i) % 3 === 0 ? c.label : ""}
                            </text>
                            <rect x={cx - slot / 2} y={PAD.top} width={slot} height={ih} fill="transparent" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} />
                        </g>
                    );
                })}
            </svg>
            {hover != null && (
                <Tip x={PAD.left + slot * hover + slot / 2} y={y(totals[hover])} align={hover < 2 ? "left" : hover > columns.length - 3 ? "right" : "center"}>
                    <p className="font-semibold">
                        Week of {columns[hover].label} · {totals[hover]} {unit}
                    </p>
                    {series.map((s) => (
                        <p key={s.key} className="flex items-center gap-1.5 text-slate-300">
                            <span className="h-2 w-2 rounded-sm" style={{ background: colors[s.key] }} />
                            {s.label}
                            <span className="ml-auto pl-3 tabular-nums text-white">{columns[hover].values[s.key] || 0}</span>
                        </p>
                    ))}
                </Tip>
            )}
            <ul className="mt-2 flex flex-wrap gap-x-3">
                {series.map((s) => (
                    <LegendItem key={s.key} color={colors[s.key]} label={s.label} />
                ))}
            </ul>
        </div>
    );
}

StackedColumns.propTypes = {
    columns: PropTypes.array.isRequired,
    series: PropTypes.arrayOf(PropTypes.shape({ key: PropTypes.string, label: PropTypes.string })).isRequired,
    height: PropTypes.number,
    unit: PropTypes.string,
};
