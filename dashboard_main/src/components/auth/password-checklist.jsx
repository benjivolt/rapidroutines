import PropTypes from "prop-types";
import { Check } from "lucide-react";
import { checkPassword } from "@/features/auth/password";
import { cn } from "@/utils/cn";

export function PasswordChecklist({ password }) {
    return (
        <ul
            className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs"
            aria-label="Password requirements"
        >
            {checkPassword(password).map((r) => (
                <li
                    key={r.id}
                    className={cn("flex items-center gap-1.5 transition-colors", r.ok ? "text-positive" : "text-fg-3")}
                >
                    <span className={cn("grid h-3.5 w-3.5 place-items-center rounded-full", r.ok ? "bg-positive-soft" : "bg-raised")}>
                        {r.ok && (
                            <Check
                                className="h-2.5 w-2.5"
                                strokeWidth={3}
                            />
                        )}
                    </span>
                    {r.label}
                    <span className="sr-only">{r.ok ? "(met)" : "(not met)"}</span>
                </li>
            ))}
        </ul>
    );
}

PasswordChecklist.propTypes = { password: PropTypes.string.isRequired };
