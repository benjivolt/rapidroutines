import PropTypes from "prop-types";
import { cn } from "@/utils/cn";

export function Stat({ label, value, unit, hint, icon: Icon, tone = "slate", className }) {
    const tones = {
        slate: "bg-slate-100 text-slate-600",
        brand: "bg-brand-50 text-brand-700",
        emerald: "bg-emerald-50 text-emerald-700",
        amber: "bg-amber-50 text-amber-700",
        rose: "bg-rose-50 text-rose-700",
    };
    return (
        <div className={cn("panel flex items-start gap-3 p-4", className)}>
            {Icon && (
                <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-xl", tones[tone])}>
                    <Icon className="h-[18px] w-[18px]" />
                </span>
            )}
            <div className="min-w-0">
                <p className="eyebrow">{label}</p>
                <p className="mt-0.5 text-2xl font-semibold tabular-nums tracking-tight text-slate-900">
                    {value ?? "–"}
                    {unit && value != null && <span className="ml-1 text-sm font-medium text-slate-500">{unit}</span>}
                </p>
                {hint && <p className="mt-0.5 truncate text-xs text-slate-500">{hint}</p>}
            </div>
        </div>
    );
}

Stat.propTypes = {
    label: PropTypes.string.isRequired,
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    unit: PropTypes.string,
    hint: PropTypes.node,
    icon: PropTypes.elementType,
    tone: PropTypes.string,
    className: PropTypes.string,
};
