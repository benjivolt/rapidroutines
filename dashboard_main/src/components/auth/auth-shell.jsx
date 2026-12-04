import PropTypes from "prop-types";
import { Activity, ScanLine, ShieldCheck, Timer } from "lucide-react";
import logoLight from "@/assets/main_logo.png";

const POINTS = [
    { icon: Activity, text: "RepBot counts and scores 30 exercises" },
    { icon: Timer, text: "HoldBot times skill holds only while form holds" },
    { icon: ScanLine, text: "Mobility Scan maps your range of motion" },
    { icon: ShieldCheck, text: "Pose tracking runs on your device, video is never uploaded" },
];

/** Stick figure that loops through a squat: the visual motif of the product. */
function SquatFigure() {
    return (
        <svg viewBox="0 0 120 160" className="h-40 w-32" aria-hidden="true">
            <style>{`
                .rr-fig { animation: rr-squat 2.6s ease-in-out infinite; transform-origin: 60px 150px; }
                @keyframes rr-squat { 0%,100% { transform: scaleY(1); } 50% { transform: scaleY(.78); } }
                @media (prefers-reduced-motion: reduce) { .rr-fig { animation: none; } }
            `}</style>
            <g className="rr-fig" stroke="#6db3e0" strokeWidth="4" strokeLinecap="round" fill="none">
                <circle cx="60" cy="22" r="10" fill="#4a9fd4" stroke="none" />
                <path d="M60 34 L60 82 M60 46 L38 66 M60 46 L82 66 M60 82 L46 116 L50 150 M60 82 L74 116 L70 150" />
                {[
                    [60, 34], [60, 82], [38, 66], [82, 66], [46, 116], [74, 116], [50, 150], [70, 150],
                ].map(([x, y]) => (
                    <circle key={`${x}-${y}`} cx={x} cy={y} r="3.5" fill="#fff" stroke="none" />
                ))}
            </g>
        </svg>
    );
}

export function AuthShell({ title, subtitle, children, footer }) {
    return (
        <main className="grid min-h-screen bg-surface lg:grid-cols-[1fr_1.05fr]">
            <section className="relative hidden overflow-hidden bg-black p-10 text-white lg:flex lg:flex-col">
                <div aria-hidden="true" className="absolute -left-20 top-1/3 h-80 w-80 rounded-full bg-accent/30 blur-3xl" />
                <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,.07)_1px,transparent_0)] [background-size:22px_22px]" />
                <a href="https://rapidroutines.org/" className="relative w-fit rounded-xl bg-surface px-3 py-2">
                    <img src={logoLight} alt="RapidRoutines" className="h-7 w-auto" />
                </a>
                <div className="relative my-auto max-w-md">
                    <SquatFigure />
                    <h2 className="mt-6 text-3xl font-medium leading-tight tracking-tight">Train with a coach that watches every rep.</h2>
                    <ul className="mt-6 space-y-3">
                        {POINTS.map((p) => (
                            <li key={p.text} className="flex items-center gap-3 text-[15px] text-fg-2">
                                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/10">
                                    <p.icon className="h-4 w-4 text-accent-strong" />
                                </span>
                                {p.text}
                            </li>
                        ))}
                    </ul>
                </div>
                <p className="relative text-xs text-fg-3">Free and open source.</p>
            </section>

            <section className="flex items-center justify-center p-6 sm:p-10">
                <div className="w-full max-w-sm animate-rise-in">
                    <a href="https://rapidroutines.org/" className="mb-8 block lg:hidden">
                        <img src={logoLight} alt="RapidRoutines" className="h-9 w-auto" />
                    </a>
                    <h1 className="text-2xl font-medium tracking-tight text-fg">{title}</h1>
                    {subtitle && <p className="mt-1.5 text-[15px] text-fg-3">{subtitle}</p>}
                    <div className="mt-7">{children}</div>
                    {footer && <div className="mt-6 text-center text-sm text-fg-2">{footer}</div>}
                </div>
            </section>
        </main>
    );
}

AuthShell.propTypes = {
    title: PropTypes.string.isRequired,
    subtitle: PropTypes.node,
    children: PropTypes.node.isRequired,
    footer: PropTypes.node,
};

export function FormError({ children }) {
    if (!children) return null;
    return (
        <div role="alert" className="mb-4 rounded-xl border border-negative/40 bg-negative-soft px-3.5 py-2.5 text-sm text-negative animate-fade-in">
            {children}
        </div>
    );
}

FormError.propTypes = { children: PropTypes.node };

export function Field({ id, label, error, hint, right, ...input }) {
    return (
        <div>
            <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor={id} className="text-sm font-medium text-fg-2">
                    {label}
                </label>
                {hint}
            </div>
            <div className="relative">
                <input
                    id={id}
                    aria-invalid={error ? "true" : undefined}
                    aria-describedby={error ? `${id}-error` : undefined}
                    className={`field ${right ? "pr-11" : ""} ${error ? "border-negative/40 focus:border-negative/40 focus:ring-negative/30" : ""}`}
                    {...input}
                />
                {right}
            </div>
            {error && (
                <p id={`${id}-error`} className="mt-1.5 text-xs text-negative">
                    {error}
                </p>
            )}
        </div>
    );
}

Field.propTypes = {
    id: PropTypes.string.isRequired,
    label: PropTypes.string.isRequired,
    error: PropTypes.string,
    hint: PropTypes.node,
    right: PropTypes.node,
};
