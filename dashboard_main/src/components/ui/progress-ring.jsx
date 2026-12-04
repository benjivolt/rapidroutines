import PropTypes from "prop-types";

/** Circular progress (0..1) with optional centre content. */
export function ProgressRing({ value, size = 120, stroke = 10, color = "#4a9fd4", track = "rgba(237,237,237,0.08)", children, label }) {
    const r = (size - stroke) / 2;
    const c = 2 * Math.PI * r;
    const v = Math.max(0, Math.min(1, value || 0));
    return (
        <div className="relative inline-grid place-items-center" style={{ width: size, height: size }} role="img" aria-label={label}>
            <svg width={size} height={size} className="-rotate-90">
                <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={r}
                    fill="none"
                    stroke={color}
                    strokeWidth={stroke}
                    strokeLinecap="round"
                    strokeDasharray={c}
                    strokeDashoffset={c * (1 - v)}
                    style={{ transition: "stroke-dashoffset .25s ease-out, stroke .3s" }}
                />
            </svg>
            <div className="absolute inset-0 grid place-items-center">{children}</div>
        </div>
    );
}

ProgressRing.propTypes = {
    value: PropTypes.number,
    size: PropTypes.number,
    stroke: PropTypes.number,
    color: PropTypes.string,
    track: PropTypes.string,
    children: PropTypes.node,
    label: PropTypes.string,
};
