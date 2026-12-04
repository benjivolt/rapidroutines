import { useMemo, useState } from "react";
import PropTypes from "prop-types";
import { Tip } from "./kit";
import { RAMP, useWidth } from "./scale";

const GAP = 3;
const LEFT = 32;
const TOP = 20;
const DAYS = ["Mon", "", "Wed", "", "Fri", "", ""];

/** Calendar heatmap: columns are weeks, rows are days, one blue ramp for volume. */
export function Heatmap({ weeks, unit = "points" }) {
    const [hover, setHover] = useState(null);
    const [boxRef, boxWidth] = useWidth(600);
    const CELL = Math.max(11, Math.min(24, Math.floor((boxWidth - LEFT) / weeks.length) - GAP));
    const values = weeks.flat().filter((d) => d.value > 0).map((d) => d.value).sort((a, b) => a - b);
    const cuts = useMemo(() => {
        if (!values.length) return [1, 2, 3, 4];
        const q = (p) => values[Math.min(values.length - 1, Math.floor(p * values.length))];
        return [q(0.25), q(0.5), q(0.75), Infinity];
    }, [values]);
    const step = (v) => (v <= 0 ? 0 : 1 + cuts.findIndex((c) => v <= c));

    const width = LEFT + weeks.length * (CELL + GAP);
    const height = TOP + 7 * (CELL + GAP);
    const months = [];
    weeks.forEach((col, i) => {
        const first = col[0].date;
        if (i === 0 || first.getDate() <= 7) months.push({ i, label: first.toLocaleDateString(undefined, { month: "short" }) });
    });

    return (
        <div className="relative" ref={boxRef}>
            <div className="overflow-x-auto">
                <svg width={width} height={height} className="block" role="img" aria-label={`Training heatmap for the last ${weeks.length} weeks`}>
                    {months.map((m) => (
                        <text key={m.i} x={LEFT + m.i * (CELL + GAP)} y={10} className="fill-fg-3 font-mono text-[11px]">
                            {m.label}
                        </text>
                    ))}
                    {DAYS.map((d, i) =>
                        d ? (
                            <text key={d} x={0} y={TOP + i * (CELL + GAP) + CELL / 2 + 4} className="fill-fg-3 font-mono text-[11px]">
                                {d}
                            </text>
                        ) : null,
                    )}
                    {weeks.map((col, w) =>
                        col.map((d, r) =>
                            d.future ? null : (
                                <rect
                                    key={d.key}
                                    x={LEFT + w * (CELL + GAP)}
                                    y={TOP + r * (CELL + GAP)}
                                    width={CELL}
                                    height={CELL}
                                    rx={Math.round(CELL / 5)}
                                    fill={RAMP[step(d.value)]}
                                    stroke={hover?.d.key === d.key ? "#ededed" : "none"}
                                    strokeWidth={1.5}
                                    onMouseEnter={() => setHover({ d, x: LEFT + w * (CELL + GAP) + CELL / 2, y: TOP + r * (CELL + GAP) })}
                                    onMouseLeave={() => setHover(null)}
                                />
                            ),
                        ),
                    )}
                </svg>
            </div>
            {hover && (
                <Tip x={hover.x} y={hover.y}>
                    <p className="font-medium">{hover.d.value ? `${hover.d.value} ${unit}` : "Rest day"}</p>
                    <p className="text-fg-2">{hover.d.date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</p>
                </Tip>
            )}
            <div className="mt-3 flex items-center justify-end gap-1 text-[11px] text-fg-3">
                Less
                {RAMP.slice(0, 5).map((c) => (
                    <span key={c} className="h-2.5 w-2.5 rounded-[3px]" style={{ background: c }} />
                ))}
                More
            </div>
        </div>
    );
}

Heatmap.propTypes = { weeks: PropTypes.array.isRequired, unit: PropTypes.string };
