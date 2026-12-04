import PropTypes from "prop-types";

/** Floating tooltip positioned inside a `relative` parent. */
export function Tip({ x, y, children, align = "center" }) {
    const shift = align === "left" ? "0%" : align === "right" ? "-100%" : "-50%";
    return (
        <div
            role="status"
            className="pointer-events-none absolute z-10 min-w-[9rem] rounded-lg border border-line-strong bg-raised px-3 py-2 text-xs text-fg shadow-[0_8px_24px_rgba(0,0,0,0.45)] animate-fade-in"
            style={{ left: x, top: y, transform: `translate(${shift}, calc(-100% - 10px))` }}
        >
            {children}
        </div>
    );
}

Tip.propTypes = { x: PropTypes.number.isRequired, y: PropTypes.number.isRequired, children: PropTypes.node, align: PropTypes.string };

/** Legend swatch + label + optional value (text stays in text ink). */
export function LegendItem({ color, label, value, active, onEnter, onLeave }) {
    return (
        <li
            className={`flex items-center gap-2 rounded-md px-1.5 py-1 text-xs transition ${active === false ? "opacity-40" : ""}`}
            onMouseEnter={onEnter}
            onMouseLeave={onLeave}
        >
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: color }} aria-hidden="true" />
            <span className="flex-1 truncate text-fg-2">{label}</span>
            {value != null && <span className="font-mono tabular-nums text-fg">{value}</span>}
        </li>
    );
}

LegendItem.propTypes = {
    color: PropTypes.string.isRequired,
    label: PropTypes.string.isRequired,
    value: PropTypes.node,
    active: PropTypes.bool,
    onEnter: PropTypes.func,
    onLeave: PropTypes.func,
};

export function EmptyChart({ children, className = "h-40" }) {
    return <div className={`grid place-items-center rounded-xl border border-dashed border-line px-4 text-center text-sm text-fg-3 ${className}`}>{children}</div>;
}

EmptyChart.propTypes = { children: PropTypes.node, className: PropTypes.string };
