import { useMemo, useState } from "react";
import PropTypes from "prop-types";
import { Tip } from "./kit";
import { RAMP } from "./scale";

const CELL = 13;
const GAP = 3;
const LEFT = 26;
const TOP = 16;
const DAYS = ["Mon", "", "Wed", "", "Fri", "", ""];

/** Calendar heatmap: columns are weeks, rows are days, one blue ramp for volume. */
export function Heatmap({ weeks, unit = "points" }) {
    const [hover, setHover] = useState(null);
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
        <div className="relative">
            <div className="overflow-x-auto">
                <svg width={width} height={height} className="block" role="img" aria-label={`Training heatmap for the last ${weeks.length} weeks`}>
                    {months.map((m) => (
                        <text key={m.i} x={LEFT + m.i * (CELL + GAP)} y={10} className="fill-slate-500 text-[10px]">
                            {m.label}
                        </text>
                    ))}
                    {DAYS.map((d, i) =>
                        d ? (
                            <text key={d} x={0} y={TOP + i * (CELL + GAP) + CELL - 3} className="fill-slate-500 text-[10px]">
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
                                    rx={3}
                                    fill={RAMP[step(d.value)]}
                                    stroke={hover?.d.key === d.key ? "#0f172a" : "none"}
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
                    <p className="font-semibold">{hover.d.value ? `${hover.d.value} ${unit}` : "Rest day"}</p>
                    <p className="text-slate-300">{hover.d.date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</p>
                </Tip>
            )}
            <div className="mt-2 flex items-center justify-end gap-1 text-[10px] text-slate-500">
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
