import { useState } from "react";
import PropTypes from "prop-types";
import { SERIES } from "./scale";

/** Ranked horizontal bars for one measure. items: [{ id, name, value, sub }]. */
export function HBars({ items, unit = "", color = SERIES[0], format = (v) => v.toLocaleString() }) {
    const [hover, setHover] = useState(null);
    const max = Math.max(1, ...items.map((i) => i.value));
    return (
        <ul className="space-y-2.5">
            {items.map((it, i) => (
                <li key={it.id} onMouseEnter={() => setHover(it.id)} onMouseLeave={() => setHover(null)} className="group">
                    <div className="mb-1 flex items-baseline justify-between gap-3 text-xs">
                        <span className="truncate font-medium text-slate-700">{it.name}</span>
                        <span className="shrink-0 tabular-nums text-slate-500">
                            {hover === it.id && it.sub ? <span className="mr-2 text-slate-400">{it.sub}</span> : null}
                            <span className="font-semibold text-slate-900">{format(it.value)}</span> {unit}
                        </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100">
                        <div
                            className="h-full rounded-full transition-[filter] group-hover:brightness-110"
                            style={{ width: `${Math.max(2, (it.value / max) * 100)}%`, background: color, animation: `grow-x .6s ${i * 0.05}s cubic-bezier(.2,.7,.2,1) both` }}
                        />
                    </div>
                </li>
            ))}
        </ul>
    );
}

HBars.propTypes = {
    items: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string, name: PropTypes.string, value: PropTypes.number, sub: PropTypes.string })).isRequired,
    unit: PropTypes.string,
    color: PropTypes.string,
    format: PropTypes.func,
};
