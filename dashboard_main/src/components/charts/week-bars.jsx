import PropTypes from "prop-types";

/** Compact bar chart, e.g. reps per day for the last 7 or 14 days. */
export function WeekBars({ days, unit = "reps" }) {
    const max = Math.max(1, ...days.map((d) => d.value));
    return (
        <div className="flex h-36 items-end gap-2" role="img" aria-label={days.map((d) => `${d.label}: ${d.value} ${unit}`).join(", ")}>
            {days.map((d, i) => (
                <div key={d.key || d.label} className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                    <span className="text-[10px] font-medium tabular-nums text-slate-500 opacity-0 transition group-hover:opacity-100">{d.value}</span>
                    <div
                        className={`w-full rounded-md ${d.today ? "bg-brand-600" : d.value ? "bg-brand-300" : "bg-slate-200"}`}
                        style={{ height: `${Math.max(4, (d.value / max) * 100)}%`, animation: `rise-in .45s ${i * 0.03}s both` }}
                    />
                    <span className={`text-[11px] ${d.today ? "font-semibold text-slate-900" : "text-slate-500"}`}>{d.label}</span>
                </div>
            ))}
        </div>
    );
}

WeekBars.propTypes = {
    days: PropTypes.arrayOf(PropTypes.shape({ label: PropTypes.string, value: PropTypes.number, today: PropTypes.bool })).isRequired,
    unit: PropTypes.string,
};
