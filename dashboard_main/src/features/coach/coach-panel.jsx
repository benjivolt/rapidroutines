import { useEffect, useMemo, useRef, useState } from "react";
import PropTypes from "prop-types";
import { ArrowRight, ArrowUp, CornerDownLeft, Loader2 } from "lucide-react";
import { suggestedQuestions } from "@motion/coach/context.js";
import { askCoach } from "./ask";
import { Markdown } from "./message";
import { cn } from "@/utils/cn";

const DOT = { good: "bg-positive", fix: "bg-caution", info: "bg-fg-3" };
const TOOL_NOUN = { rep: "set", hold: "hold", scan: "scan" };

const since = (t) => {
    if (!t) return "last time";
    const days = Math.floor((Date.now() - t) / 864e5);
    if (days <= 0) return "earlier today";
    if (days === 1) return "yesterday";
    if (days < 7) return new Date(t).toLocaleDateString(undefined, { weekday: "long" });
    return new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

/**
 * The coach's debrief for one measured session, built into each camera tool: what the camera saw,
 * the reps behind each finding, one focus, a next-set target you can apply in one click and the
 * change since last time. Questions go to a model that only sees this session's numbers.
 */
export function CoachPanel({ debrief, tool, subject, context, onApply, actionLabel, highlight, onHighlight, status, nextExtra }) {
    if (!debrief) return null;
    const noun = TOOL_NOUN[tool] ?? "session";
    const fixes = debrief.findings.filter((f) => f.kind !== "good");
    const goods = debrief.findings.filter((f) => f.kind === "good");
    const label = onApply && debrief.next ? actionLabel?.(debrief.next) : null;

    return (
        <section className="panel overflow-hidden animate-rise-in" aria-labelledby="coach-title">
            <header className="flex flex-wrap items-start gap-x-6 gap-y-3 border-b border-line p-5 sm:p-6">
                <div className="min-w-0 flex-1">
                    <p className="text-xs text-fg-3">Coach · {subject ?? `this ${noun}`}</p>
                    <h2 id="coach-title" className="mt-1 text-xl text-fg">
                        {debrief.headline}
                    </h2>
                </div>
                {status}
                {debrief.stats?.length > 0 && (
                    <dl className="flex w-full flex-wrap gap-x-8 gap-y-2">
                        {debrief.stats.map((s) => (
                            <div key={s.id}>
                                <dt className="text-xs text-fg-3">{s.label}</dt>
                                <dd className="mt-0.5 font-mono text-lg tabular-nums text-fg">{s.value ?? "–"}</dd>
                            </div>
                        ))}
                    </dl>
                )}
            </header>

            <div className="grid gap-px bg-line lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]">
                <div className="bg-surface p-5 sm:p-6">
                    <p className="text-sm text-fg">What the camera saw</p>
                    {debrief.findings.length ? (
                        <ul className="mt-3 space-y-1">
                            {[...fixes, ...goods].map((f) => (
                                <Finding key={f.id} finding={f} active={highlight === f.id} onHighlight={onHighlight} />
                            ))}
                        </ul>
                    ) : (
                        <p className="mt-3 text-sm text-fg-3">Nothing stood out in this {noun}.</p>
                    )}
                </div>

                <div className="flex flex-col gap-5 bg-surface p-5 sm:p-6">
                    {debrief.next && (
                        <div>
                            <p className="text-sm text-fg">Next {noun}</p>
                            <p className="mt-2 text-sm leading-relaxed text-fg-2">{debrief.next.text}</p>
                            {nextExtra}
                            {label && (
                                <button type="button" className="btn-primary mt-3" onClick={() => onApply(debrief.next, debrief)}>
                                    {label} <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                                </button>
                            )}
                        </div>
                    )}
                    {debrief.focus?.text && (
                        <div className="border-l-2 border-accent pl-3">
                            <p className="text-xs text-fg-3">One thing to think about</p>
                            <p className="mt-1 text-[15px] leading-snug text-fg">{debrief.focus.text}</p>
                        </div>
                    )}
                    {debrief.compare?.parts?.length > 0 && <Compare compare={debrief.compare} />}
                </div>
            </div>

            {context && <Ask key={context} tool={tool} context={context} debrief={debrief} />}
        </section>
    );
}

CoachPanel.propTypes = {
    debrief: PropTypes.object,
    tool: PropTypes.oneOf(["rep", "hold", "scan"]).isRequired,
    subject: PropTypes.string,
    context: PropTypes.string,
    onApply: PropTypes.func,
    actionLabel: PropTypes.func,
    highlight: PropTypes.string,
    onHighlight: PropTypes.func,
    status: PropTypes.node,
    nextExtra: PropTypes.node,
};

function Finding({ finding: f, active, onHighlight }) {
    const linked = onHighlight && f.reps?.length > 0;
    const Tag = linked ? "button" : "div";
    return (
        <li>
            <Tag
                {...(linked
                    ? {
                          type: "button",
                          onClick: () => onHighlight(active ? null : f.id, active ? null : f.reps),
                          "aria-pressed": active,
                      }
                    : {})}
                className={cn(
                    "-mx-2 flex w-[calc(100%+16px)] gap-3 rounded-lg px-2 py-2 text-left",
                    linked && "transition-colors hover:bg-raised",
                    active && "bg-raised",
                )}
            >
                <span className={cn("mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full", DOT[f.kind] ?? DOT.info)} aria-hidden="true" />
                <span className="min-w-0 flex-1">
                    <span className="block text-sm text-fg">{f.title}</span>
                    {f.detail && <span className="mt-0.5 block text-sm leading-relaxed text-fg-3">{f.detail}</span>}
                    {linked && (
                        <span className="mt-1.5 flex flex-wrap gap-1" aria-label={`Reps ${f.reps.join(", ")}`}>
                            {f.reps.slice(0, 12).map((n) => (
                                <span
                                    key={n}
                                    className={cn(
                                        "rounded border px-1.5 font-mono text-[11px] tabular-nums",
                                        active ? "border-accent/50 text-fg" : "border-line text-fg-3",
                                    )}
                                >
                                    {n}
                                </span>
                            ))}
                        </span>
                    )}
                </span>
            </Tag>
        </li>
    );
}

Finding.propTypes = { finding: PropTypes.object.isRequired, active: PropTypes.bool, onHighlight: PropTypes.func };

function Compare({ compare }) {
    return (
        <div>
            <p className="text-sm text-fg">Since {since(compare.when)}</p>
            <ul className="mt-2 divide-y divide-line">
                {compare.parts.map((p) => {
                    const d = Math.round((Number(p.now) - Number(p.before)) * 10) / 10;
                    return (
                        <li key={p.label} className="flex items-baseline justify-between gap-3 py-1.5 text-sm">
                            <span className="min-w-0 truncate text-fg-3">{p.label}</span>
                            <span className="font-mono tabular-nums text-fg-2">
                                {p.before}
                                {p.unit} <span className="text-fg-3">→</span> <span className="text-fg">{p.now}{p.unit}</span>
                                <span className={cn("ml-2 inline-block w-12 text-right", d > 0 ? "text-positive" : d < 0 ? "text-negative" : "text-fg-3")}>
                                    {d > 0 ? `+${d}` : d === 0 ? "same" : `−${Math.abs(d)}`}
                                </span>
                            </span>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

Compare.propTypes = { compare: PropTypes.object.isRequired };

/** "Ask about this set": short, grounded Q&A over the measured numbers. */
function Ask({ tool, context, debrief }) {
    const [turns, setTurns] = useState([]);
    const [draft, setDraft] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);
    const listRef = useRef(null);
    const questions = useMemo(() => suggestedQuestions(debrief, tool), [debrief, tool]);
    const asked = new Set(turns.filter((t) => t.role === "user").map((t) => t.content));

    useEffect(() => {
        listRef.current?.lastElementChild?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }, [turns, busy]);

    const send = async (text) => {
        const question = text.trim().slice(0, 500);
        if (!question || busy) return;
        setDraft("");
        setError(null);
        setBusy(true);
        const prior = turns;
        setTurns([...prior, { role: "user", content: question }]);
        try {
            const reply = await askCoach({ tool, context, question, turns: prior });
            setTurns((t) => [...t, { role: "assistant", content: reply }]);
        } catch (err) {
            setError(err.message);
            setTurns(prior);
            setDraft(question);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="border-t border-line p-5 sm:p-6">
            <p className="text-sm text-fg">Ask about this {TOOL_NOUN[tool]}</p>
            <p className="mt-0.5 text-xs text-fg-3">Answers come from the numbers above, not from general advice</p>

            {turns.length > 0 && (
                <ol ref={listRef} className="mt-4 max-h-80 space-y-3 overflow-y-auto pr-1" aria-live="polite">
                    {turns.map((t, i) => (
                        <li key={i} className={cn("text-sm", t.role === "user" ? "text-fg" : "rounded-xl border border-line bg-raised px-3.5 py-3 text-fg-2")}>
                            {t.role === "user" ? <p className="font-medium">{t.content}</p> : <Markdown text={t.content} />}
                        </li>
                    ))}
                    {busy && (
                        <li className="flex items-center gap-2 text-sm text-fg-3">
                            <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} /> Reading your numbers
                        </li>
                    )}
                </ol>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
                {questions
                    .filter((q) => !asked.has(q))
                    .map((q) => (
                        <button
                            key={q}
                            type="button"
                            disabled={busy}
                            onClick={() => send(q)}
                            className="h-8 rounded-lg border border-line bg-raised px-3 text-left text-sm text-fg-2 transition-colors hover:border-line-strong hover:text-fg disabled:opacity-40"
                        >
                            {q}
                        </button>
                    ))}
            </div>

            <form
                className="relative mt-3"
                onSubmit={(e) => {
                    e.preventDefault();
                    send(draft);
                }}
            >
                <label className="sr-only" htmlFor={`ask-${tool}`}>
                    Your question
                </label>
                <input
                    id={`ask-${tool}`}
                    className="field h-10 pr-11"
                    placeholder={`Ask about this ${TOOL_NOUN[tool]}`}
                    maxLength={500}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    disabled={busy}
                />
                <button
                    type="submit"
                    className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md bg-fg text-canvas disabled:opacity-40"
                    disabled={busy || !draft.trim()}
                    aria-label="Ask"
                >
                    {draft.trim() ? <ArrowUp className="h-4 w-4" strokeWidth={1.75} /> : <CornerDownLeft className="h-3.5 w-3.5" strokeWidth={1.75} />}
                </button>
            </form>
            {error && (
                <p className="mt-2 text-sm text-negative" role="alert">
                    {error}
                </p>
            )}
        </div>
    );
}

Ask.propTypes = { tool: PropTypes.string.isRequired, context: PropTypes.string.isRequired, debrief: PropTypes.object };
