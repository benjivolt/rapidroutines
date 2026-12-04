import { lazy, Suspense } from "react";
import PropTypes from "prop-types";
import mark from "@/assets/mark.png";

// The live preview pulls in the motion engine, so it loads after the form, in its own chunk.
const AuthPreview = lazy(() => import("./auth-preview").then((m) => ({ default: m.AuthPreview })));

const POINTS = [
    ["RepBot", "30 exercises, counted and scored rep by rep"],
    ["HoldBot", "Skill holds timed only while your form holds"],
    ["Mobility Scan", "Range of motion, left side against right"],
];

function Brand({ className }) {
    return (
        <a
            href="https://rapidroutines.org/"
            aria-label="RapidRoutines home"
            className={`flex w-fit items-center gap-2.5 rounded-md ${className ?? ""}`}
        >
            <img
                src={mark}
                alt=""
                width={24}
                height={24}
                className="h-6 w-6"
            />
            <span className="text-base font-medium tracking-[-0.01em] text-fg">RapidRoutines</span>
        </a>
    );
}

Brand.propTypes = { className: PropTypes.string };

export function AuthShell({ title, subtitle, children, footer }) {
    return (
        <main className="grid min-h-screen bg-canvas lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
            <section className="hidden border-r border-line bg-sunken px-10 py-8 lg:flex lg:flex-col xl:px-14">
                <Brand />
                <div className="mx-auto my-auto w-full max-w-[440px] py-8">
                    <h2 className="text-[28px] font-medium leading-tight tracking-[-0.02em] text-fg">A coach that has seen your set</h2>
                    <p className="mt-2 text-[15px] leading-relaxed text-fg-3">
                        Your camera counts the reps, finds the one where form broke and sets your next target.
                    </p>
                    <div className="mt-6">
                        <Suspense fallback={<div className="aspect-[16/10] rounded-2xl border border-line bg-surface" />}>
                            <AuthPreview />
                        </Suspense>
                    </div>
                    <dl className="mt-6 space-y-2.5">
                        {POINTS.map(([name, text]) => (
                            <div
                                key={name}
                                className="flex gap-4 text-sm"
                            >
                                <dt className="w-28 shrink-0 text-fg">{name}</dt>
                                <dd className="text-fg-3">{text}</dd>
                            </div>
                        ))}
                    </dl>
                </div>
                <p className="text-xs text-fg-3">Pose tracking runs on your device. Video is never uploaded.</p>
            </section>

            <section className="flex items-center justify-center bg-canvas p-6 sm:p-10">
                <div className="w-full max-w-sm animate-rise-in">
                    <Brand className="mb-10 lg:hidden" />
                    <h1 className="text-2xl font-medium tracking-[-0.02em] text-fg">{title}</h1>
                    {subtitle && <p className="mt-1.5 text-[15px] leading-relaxed text-fg-3">{subtitle}</p>}
                    <div className="mt-8">{children}</div>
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
        <div
            role="alert"
            className="mb-4 animate-fade-in rounded-xl border border-negative/40 bg-negative-soft px-3.5 py-2.5 text-sm text-negative"
        >
            {children}
        </div>
    );
}

FormError.propTypes = { children: PropTypes.node };

export function Field({ id, label, error, hint, right, ...input }) {
    return (
        <div>
            <div className="mb-1.5 flex items-center justify-between">
                <label
                    htmlFor={id}
                    className="text-sm font-medium text-fg-2"
                >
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
                <p
                    id={`${id}-error`}
                    className="mt-1.5 text-xs text-negative"
                >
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
