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
                <polygon key={ring} points={poly(items.map(() => ring))} fill="none" stroke="#e2e8f0" strokeWidth="1" />
            ))}
            {items.map((_, i) => {
                const [x, y] = pt(i, 100);
                return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="#e2e8f0" />;
            })}
            {previous && <polygon points={poly(previous)} fill="#94a3b8" fillOpacity=".12" stroke="#94a3b8" strokeDasharray="3 3" />}
            <polygon points={poly(items.map((i) => i.value))} fill="#1e7bb0" fillOpacity=".22" stroke="#1e628c" strokeWidth="2" style={{ transition: "all .4s" }} />
            {items.map((it, i) => {
                const [x, y] = pt(i, it.value);
                const [lx, ly] = pt(i, 128);
                return (
                    <g key={it.label}>
                        <circle cx={x} cy={y} r="3.5" fill="#1e628c" />
                        <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" className="fill-slate-600 text-[11px] font-medium">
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
