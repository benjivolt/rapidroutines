import PropTypes from "prop-types";

/** Radar chart for 0–100 scores. `previous` draws a faint comparison polygon. */
export function Radar({ items, previous, size = 300 }) {
    const n = items.length;
    const cx = size / 2;
    const cy = size / 2;
    const R = size / 2 - 46;
    const pt = (i, v) => {
        const a = (Math.PI * 2 * i) / n - Math.PI / 2;
        return [cx + Math.cos(a) * R * (v / 100), cy + Math.sin(a) * R * (v / 100)];
    };
    const poly = (vals) => vals.map((v, i) => pt(i, v).map((k) => k.toFixed(1)).join(",")).join(" ");
    return (
        <svg viewBox={`0 0 ${size} ${size}`} className="mx-auto h-auto w-full max-w-sm" role="img" aria-label={items.map((i) => `${i.label} ${i.value}`).join(", ")}>
            {[25, 50, 75, 100].map((ring) => (
                <polygon key={ring} points={poly(items.map(() => ring))} fill="none" stroke="rgba(237,237,237,0.08)" strokeWidth="1" />
            ))}
            {items.map((_, i) => {
                const [x, y] = pt(i, 100);
                return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="rgba(237,237,237,0.08)" />;
            })}
            {previous && <polygon points={poly(previous)} fill="none" stroke="#85858b" strokeDasharray="3 3" />}
            <polygon points={poly(items.map((i) => i.value))} fill="#4a9fd4" fillOpacity=".16" stroke="#4a9fd4" strokeWidth="1.5" strokeLinejoin="round" />
            {items.map((it, i) => {
                const [x, y] = pt(i, it.value);
                const [lx, ly] = pt(i, 128);
                return (
                    <g key={it.label}>
                        <circle cx={x} cy={y} r="3" fill="#4a9fd4" stroke="#19191b" strokeWidth="1.5" />
                        <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" className="fill-fg-3 text-[11px]">
                            {it.label}
                        </text>
                    </g>
                );
            })}
        </svg>
    );
}

Radar.propTypes = {
    items: PropTypes.arrayOf(PropTypes.shape({ label: PropTypes.string, value: PropTypes.number })).isRequired,
    previous: PropTypes.arrayOf(PropTypes.number),
    size: PropTypes.number,
};
