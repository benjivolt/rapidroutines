import { useState } from "react";
import PropTypes from "prop-types";
import { SERIES } from "./scale";

/** Ranked horizontal bars for one measure. items: [{ id, name, value, sub }]. */
export function HBars({ items, unit = "", color = SERIES[0], lead = false, format = (v) => v.toLocaleString() }) {
    const [hover, setHover] = useState(null);
    const max = Math.max(1, ...items.map((i) => i.value));
    return (
        <ul className="space-y-3">
            {items.map((it, i) => (
                <li key={it.id} onMouseEnter={() => setHover(it.id)} onMouseLeave={() => setHover(null)} className="group">
                    <div className="mb-1 flex items-baseline justify-between gap-3 text-xs">
                        <span className="truncate text-fg-2">{it.name}</span>
                        <span className="shrink-0 tabular-nums text-fg-3">
                            {hover === it.id && it.sub ? <span className="mr-2 text-fg-3">{it.sub}</span> : null}
                            <span className="font-mono text-fg">{format(it.value)}</span> {unit}
                        </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-raised">
                        <div
                            className="h-full rounded-full transition-[filter] duration-150 group-hover:brightness-125"
                            style={{ width: `${Math.max(2, (it.value / max) * 100)}%`, background: lead && i > 0 ? "#5c5c62" : color, animation: `grow-x .6s ${Math.min(i, 6) * 0.05}s cubic-bezier(0.22,1,0.36,1) both` }}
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
    lead: PropTypes.bool,
    format: PropTypes.func,
};
