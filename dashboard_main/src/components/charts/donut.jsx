import { useState } from "react";
import PropTypes from "prop-types";
import { LegendItem } from "./kit";
import { INK, SERIES, compact } from "./scale";

const arc = (cx, cy, r, a0, a1) => {
    const p = (a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    const [x0, y0] = p(a0);
    const [x1, y1] = p(a1);
    return `M${x0},${y0}A${r},${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1},${y1}`;
};

/** Donut with legend. items: [{ key, label, value }] in fixed colour order. */
export function Donut({ items, size = 168, thickness = 20, centerLabel = "total" }) {
    const [active, setActive] = useState(null);
    const total = items.reduce((s, i) => s + i.value, 0);
    const r = size / 2 - thickness / 2 - 2;
    const c = size / 2;
    let a = -Math.PI / 2;
    const segs = items.map((it, i) => {
        const span = total ? (it.value / total) * Math.PI * 2 : 0;
        const seg = { ...it, color: SERIES[i], a0: a, a1: a + span };
        a += span;
        return seg;
    });
    const shown = active != null ? segs.find((s) => s.key === active) : null;
    const pct = (v) => (total ? Math.round((v / total) * 100) : 0);

    return (
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-4">
            <svg width={size} height={size} className="shrink-0" role="img" aria-label={segs.map((s) => `${s.label} ${pct(s.value)}%`).join(", ")}>
                <circle cx={c} cy={c} r={r} fill="none" stroke={INK.grid} strokeWidth={thickness} />
                {segs.map((s) =>
                    s.a1 - s.a0 > 0.001 ? (
                        <path
                            key={s.key}
                            d={s.a1 - s.a0 >= Math.PI * 2 - 1e-6 ? arc(c, c, r, s.a0, s.a1 - 1e-4) : arc(c, c, r, s.a0, s.a1)}
                            fill="none"
                            stroke={s.color}
                            strokeWidth={active === s.key ? thickness + 4 : thickness}
                            opacity={active && active !== s.key ? 0.35 : 1}
                            className="cursor-pointer transition-all duration-200"
                            onMouseEnter={() => setActive(s.key)}
                            onMouseLeave={() => setActive(null)}
                        />
                    ) : null,
                )}
                {/* 2px surface gaps between segments */}
                {segs.length > 1 &&
                    segs.map((s) =>
                        s.a1 - s.a0 > 0.001 && total !== s.value ? (
                            <line
                                key={`g-${s.key}`}
                                x1={c + (r - thickness / 2 - 3) * Math.cos(s.a0)}
                                y1={c + (r - thickness / 2 - 3) * Math.sin(s.a0)}
                                x2={c + (r + thickness / 2 + 3) * Math.cos(s.a0)}
                                y2={c + (r + thickness / 2 + 3) * Math.sin(s.a0)}
                                stroke={INK.surface}
                                strokeWidth="2"
                                pointerEvents="none"
                            />
                        ) : null,
                    )}
                <text x={c} y={c - 4} textAnchor="middle" className="fill-slate-900 text-xl font-semibold tabular-nums">
                    {shown ? `${pct(shown.value)}%` : compact(total)}
                </text>
                <text x={c} y={c + 14} textAnchor="middle" className="fill-slate-500 text-[11px]">
                    {shown ? shown.label : centerLabel}
                </text>
            </svg>
            <ul className="grid min-w-[9.5rem] flex-1 grid-cols-1 gap-x-3">
                {segs.map((s) => (
                    <LegendItem
                        key={s.key}
                        color={s.color}
                        label={s.label}
                        value={`${pct(s.value)}%`}
                        active={active ? active === s.key : undefined}
                        onEnter={() => setActive(s.key)}
                        onLeave={() => setActive(null)}
                    />
                ))}
            </ul>
        </div>
    );
}

Donut.propTypes = {
    items: PropTypes.arrayOf(PropTypes.shape({ key: PropTypes.string, label: PropTypes.string, value: PropTypes.number })).isRequired,
    size: PropTypes.number,
    thickness: PropTypes.number,
    centerLabel: PropTypes.string,
};
