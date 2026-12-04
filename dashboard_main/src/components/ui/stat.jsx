import PropTypes from "prop-types";
import { cn } from "@/utils/cn";

/** A number with its label: no icon, no colour. `icon` and `tone` are accepted and ignored. */
// eslint-disable-next-line no-unused-vars
export function Stat({ label, value, unit, hint, icon, tone, className }) {
    return (
        <div className={cn("min-w-0 rounded-xl border border-line bg-surface p-4", className)}>
            <div className="min-w-0">
                <p className="text-xs text-fg-3">{label}</p>
                <p className="mt-1.5 truncate font-mono text-xl leading-none tabular-nums text-fg">
                    {value ?? "–"}
                    {unit && value != null && <span className="ml-1 font-sans text-sm text-fg-3">{unit}</span>}
                </p>
                {hint && <p className="mt-1.5 truncate text-xs text-fg-3">{hint}</p>}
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
