import PropTypes from "prop-types";
import { cn } from "@/utils/cn";

/** Pill-style single choice control. */
export function Segmented({ options, value, onChange, size = "md", className, label }) {
    return (
        <div role="radiogroup" aria-label={label} className={cn("inline-flex rounded-xl bg-slate-100 p-1", className)}>
            {options.map((o) => (
                <button
                    key={o.value}
                    type="button"
                    role="radio"
                    aria-checked={value === o.value}
                    onClick={() => onChange(o.value)}
                    className={cn(
                        "rounded-lg font-medium transition",
                        size === "sm" ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-sm",
                        value === o.value ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800",
                    )}
                >
                    {o.label}
                </button>
            ))}
        </div>
    );
}

Segmented.propTypes = {
    options: PropTypes.arrayOf(PropTypes.shape({ value: PropTypes.any, label: PropTypes.node })).isRequired,
    value: PropTypes.any,
    onChange: PropTypes.func.isRequired,
    size: PropTypes.oneOf(["sm", "md"]),
    className: PropTypes.string,
    label: PropTypes.string,
};
