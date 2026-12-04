import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import PropTypes from "prop-types";
import { Camera, Check, ChevronRight, Lock, RotateCcw, Target, X } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { ProgressRing } from "@/components/ui/progress-ring";
import { SERIES } from "@/components/charts/scale";
import { useAuth } from "@/contexts/auth-context";
import { useRapidTree } from "@/contexts/rapidtree-context";
import { CATEGORIES, buildTree, toProgress } from "@/features/rapidtree/skills";
import { Footer } from "@/layouts/footer";
import { cn } from "@/utils/cn";

const LEVEL_TONE = {
    Beginner: "bg-emerald-50 text-emerald-700",
    "Beginner-Int": "bg-teal-50 text-teal-700",
    Intermediate: "bg-brand-50 text-brand-700",
    Advanced: "bg-violet-50 text-violet-700",
    Elite: "bg-rose-50 text-rose-700",
    "All Levels": "bg-slate-100 text-slate-600",
};

function Node({ skill, current, color }) {
    if (skill.isCompleted)
        return (
            <span className="relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full text-white shadow-sm" style={{ background: color }}>
                <Check className="h-4 w-4" strokeWidth={3} />
            </span>
        );
    if (skill.isLocked)
        return (
            <span className="relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-slate-200 bg-white text-slate-300">
                <Lock className="h-3.5 w-3.5" />
            </span>
        );
    return (
        <span className="relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 bg-white" style={{ borderColor: color }}>
            {current && <span className="absolute inset-0 animate-ping rounded-full opacity-30" style={{ background: color }} />}
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
        </span>
    );
}

Node.propTypes = { skill: PropTypes.object.isRequired, current: PropTypes.bool, color: PropTypes.string };

function Drawer({ skill, color, onClose, onComplete, onUndo, canUndo }) {
    useEffect(() => {
        const onKey = (e) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);
    return (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-labelledby="skill-title">
            <button type="button" className="absolute inset-0 bg-slate-900/30 backdrop-blur-[1px] animate-fade-in" onClick={onClose} aria-label="Close" />
            <aside className="relative flex h-full w-full max-w-md flex-col overflow-y-auto bg-white p-6 shadow-2xl" style={{ animation: "slide-in .28s cubic-bezier(.2,.7,.2,1) both" }}>
                <button type="button" onClick={onClose} className="btn-ghost absolute right-3 top-3" aria-label="Close">
                    <X className="h-5 w-5" />
                </button>
                <span className={cn("chip self-start", LEVEL_TONE[skill.level])}>{skill.level}</span>
                <h2 id="skill-title" className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">
                    {skill.title}
                </h2>
                <p className="mt-2 text-[15px] text-slate-600">{skill.desc}</p>

                <div className="mt-5 flex items-center gap-3 rounded-xl border border-slate-200 p-4">
                    <Target className="h-5 w-5 shrink-0" style={{ color }} />
                    <div>
                        <p className="text-xs font-medium text-slate-500">Goal to pass</p>
                        <p className="font-semibold text-slate-900">{skill.goal}</p>
                    </div>
                </div>

                <h3 className="mt-6 text-sm font-semibold text-slate-900">Key points</h3>
                <ul className="mt-2 space-y-2">
                    {skill.tips.map((t) => (
                        <li key={t} className="flex gap-2 text-sm text-slate-600">
                            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: color }} />
                            {t}
                        </li>
                    ))}
                </ul>

                <div className="mt-auto flex flex-col gap-2 pt-8">
                    {skill.verify && (
                        <Link to={skill.verify} className="btn-secondary">
                            <Camera className="h-4 w-4" /> Check it with {skill.verify.startsWith("/holdbot") ? "HoldBot" : skill.verify.startsWith("/mobility") ? "Mobility Scan" : "RepBot"}
                        </Link>
                    )}
                    {skill.isCompleted ? (
                        <button type="button" onClick={onUndo} disabled={!canUndo} className="btn-secondary text-slate-600 disabled:opacity-50" title={canUndo ? "" : "Undo the next skill first"}>
                            <RotateCcw className="h-4 w-4" /> Mark as not done
                        </button>
                    ) : (
                        <button type="button" onClick={onComplete} className="btn-primary">
                            <Check className="h-4 w-4" /> I hit the goal
                        </button>
                    )}
                </div>
            </aside>
        </div>
    );
}

Drawer.propTypes = {
    skill: PropTypes.object.isRequired,
    color: PropTypes.string,
    onClose: PropTypes.func.isRequired,
    onComplete: PropTypes.func.isRequired,
    onUndo: PropTypes.func.isRequired,
    canUndo: PropTypes.bool,
};

const RapidTreePage = () => {
    const { isAuthenticated } = useAuth();
    const { treeProgress, updateTreeProgress, resetTreeProgress, isLoading } = useRapidTree();
    const [params, setParams] = useSearchParams();
    const tree = useMemo(() => buildTree(treeProgress), [treeProgress]);
    const [notice, setNotice] = useState(null);

    const path = CATEGORIES.some((c) => c.id === params.get("path")) ? params.get("path") : "push";
    const openId = params.get("skill");
    const catIndex = CATEGORIES.findIndex((c) => c.id === path);
    const color = SERIES[catIndex];
    const list = tree[path];
    const currentId = list.find((s) => !s.isCompleted && !s.isLocked)?.id;
    const open = openId ? list.find((s) => s.id === openId && !s.isLocked) : null;

    const counts = CATEGORIES.map((c) => ({ ...c, done: tree[c.id].filter((s) => s.isCompleted).length, total: tree[c.id].length }));
    const done = counts.reduce((n, c) => n + c.done, 0);
    const total = counts.reduce((n, c) => n + c.total, 0);
    const nextUp = CATEGORIES.map((c, i) => ({ cat: c, color: SERIES[i], skill: tree[c.id].find((s) => !s.isCompleted && !s.isLocked) })).filter((x) => x.skill);

    const go = (next) => setParams(Object.fromEntries(Object.entries({ path, ...next }).filter(([, v]) => v)), { replace: true });

    const save = async (nextTree) => {
        const ok = await updateTreeProgress(toProgress(nextTree));
        if (!ok) setNotice("Could not save. Try again.");
    };

    const complete = (id) => {
        const next = { ...tree, [path]: tree[path].map((s) => (s.id === id ? { ...s, isCompleted: true } : s)) };
        save(buildTree(toProgress(next)));
        const nextSkill = buildTree(toProgress(next))[path].find((s) => !s.isCompleted && !s.isLocked);
        setNotice(nextSkill ? `Unlocked: ${nextSkill.title}` : "Path complete");
        setTimeout(() => setNotice(null), 3500);
        go({ skill: null });
    };

    const canUndo = (id) => {
        const i = list.findIndex((s) => s.id === id);
        return i === list.length - 1 || !list[i + 1].isCompleted;
    };

    const undo = (id) => {
        if (!canUndo(id)) return;
        save({ ...tree, [path]: tree[path].map((s) => (s.id === id ? { ...s, isCompleted: false } : s)) });
        go({ skill: null });
    };

    const resetAll = async () => {
        if (!window.confirm("Reset all RapidTree progress? This cannot be undone.")) return;
        if (!(await resetTreeProgress())) setNotice("Could not reset. Try again.");
    };

    // Group the path by level for section labels.
    const sections = [];
    list.forEach((s, i) => {
        if (sections.at(-1)?.level !== s.level) sections.push({ level: s.level, items: [] });
        sections.at(-1).items.push({ ...s, index: i });
    });

    return (
        <div className="flex flex-col gap-5">
            <PageHeader
                eyebrow="Plan & progress"
                title="RapidTree"
                description={`Six skill paths, ${total} steps. Hit each goal to unlock the next.${isAuthenticated ? "" : " Progress is saved in this browser."}`}
                actions={
                    <>
                        <div className="flex items-center gap-2.5">
                            <ProgressRing value={total ? done / total : 0} size={44} stroke={5} label={`${done} of ${total} skills done`}>
                                <span className="text-[11px] font-semibold tabular-nums">{Math.round((done / total) * 100)}%</span>
                            </ProgressRing>
                            <span className="text-sm text-slate-600">
                                <span className="font-semibold text-slate-900">{done}</span>/{total} done
                            </span>
                        </div>
                        {done > 0 && (
                            <button type="button" onClick={resetAll} className="btn-secondary text-slate-600">
                                <RotateCcw className="h-4 w-4" /> Reset
                            </button>
                        )}
                    </>
                }
            />

            {notice && (
                <div role="status" className="fixed bottom-4 right-4 z-50 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg animate-cue-in">
                    {notice}
                </div>
            )}

            {isLoading ? (
                <div className="skeleton h-64" />
            ) : (
                <>
                    <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6" aria-label="Paths">
                        {counts.map((c, i) => (
                            <button
                                key={c.id}
                                type="button"
                                onClick={() => go({ path: c.id, skill: null })}
                                aria-pressed={path === c.id}
                                className={cn("panel p-4 text-left transition hover:border-slate-300", path === c.id && "ring-2 ring-offset-1")}
                                style={path === c.id ? { "--tw-ring-color": SERIES[i] } : undefined}
                            >
                                <div className="flex items-baseline justify-between">
                                    <span className="font-semibold text-slate-900">{c.label}</span>
                                    <span className="text-xs tabular-nums text-slate-500">
                                        {c.done}/{c.total}
                                    </span>
                                </div>
                                <p className="mt-0.5 truncate text-xs text-slate-500">{c.focus}</p>
                                <div className="mt-3 h-1.5 rounded-full bg-slate-100">
                                    <div className="h-full rounded-full transition-all duration-500" style={{ width: `${(c.done / c.total) * 100}%`, background: SERIES[i] }} />
                                </div>
                            </button>
                        ))}
                    </section>

                    <div className="grid gap-5 lg:grid-cols-3">
                        <section className="panel p-5 lg:col-span-2" aria-labelledby="path-title">
                            <h2 id="path-title" className="mb-4 font-semibold">
                                {CATEGORIES[catIndex].label} path
                            </h2>
                            {sections.map((sec) => (
                                <div key={`${sec.level}-${sec.items[0].id}`} className="mb-2">
                                    <p className="eyebrow mb-1 ml-12">{sec.level}</p>
                                    <ol>
                                        {sec.items.map((s) => {
                                            const last = s.index === list.length - 1;
                                            return (
                                                <li key={s.id} className="relative">
                                                    {!last && (
                                                        <span
                                                            aria-hidden="true"
                                                            className="absolute left-[17px] top-9 h-[calc(100%-1.25rem)] w-0.5"
                                                            style={{ background: s.isCompleted ? color : "#e2e8f0" }}
                                                        />
                                                    )}
                                                    <button
                                                        type="button"
                                                        disabled={s.isLocked}
                                                        onClick={() => go({ skill: s.id })}
                                                        className={cn(
                                                            "group flex w-full items-center gap-3 rounded-xl py-1.5 pr-2 text-left transition",
                                                            s.isLocked ? "cursor-not-allowed" : "hover:bg-slate-50",
                                                        )}
                                                    >
                                                        <Node skill={s} current={s.id === currentId} color={color} />
                                                        <span className="min-w-0 flex-1">
                                                            <span className={cn("block truncate text-sm font-medium", s.isLocked ? "text-slate-400" : "text-slate-900")}>{s.title}</span>
                                                            <span className="block text-xs text-slate-500">{s.isLocked ? "Locked" : `Goal: ${s.goal}`}</span>
                                                        </span>
                                                        {s.verify && !s.isLocked && <Camera className="h-4 w-4 shrink-0 text-slate-300" aria-label="Camera check available" />}
                                                        {!s.isLocked && <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5" />}
                                                    </button>
                                                </li>
                                            );
                                        })}
                                    </ol>
                                </div>
                            ))}
                        </section>

                        <aside className="flex flex-col gap-5">
                            <section className="panel p-5">
                                <h2 className="mb-3 font-semibold">Up next</h2>
                                {nextUp.length ? (
                                    <ul className="space-y-1">
                                        {nextUp.map(({ cat, color: c, skill }) => (
                                            <li key={cat.id}>
                                                <button type="button" onClick={() => go({ path: cat.id, skill: skill.id })} className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-slate-50">
                                                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: c }} />
                                                    <span className="min-w-0 flex-1">
                                                        <span className="block truncate text-sm font-medium text-slate-900">{skill.title}</span>
                                                        <span className="block text-xs text-slate-500">
                                                            {cat.label} · {skill.goal}
                                                        </span>
                                                    </span>
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="text-sm text-slate-500">Every path is complete.</p>
                                )}
                            </section>
                            <section className="panel p-5 text-sm text-slate-600">
                                <h2 className="mb-2 font-semibold text-slate-900">How it works</h2>
                                <ul className="space-y-1.5">
                                    <li>Each step has a goal. Hit it with clean form before moving on.</li>
                                    <li>
                                        <Camera className="mr-1 inline h-3.5 w-3.5 text-slate-400" />
                                        means RepBot, HoldBot or Mobility Scan can check it.
                                    </li>
                                    <li>HoldBot unlocks hold skills automatically when you pass.</li>
                                </ul>
                            </section>
                        </aside>
                    </div>
                </>
            )}

            {open && (
                <Drawer
                    skill={open}
                    color={color}
                    onClose={() => go({ skill: null })}
                    onComplete={() => complete(open.id)}
                    onUndo={() => undo(open.id)}
                    canUndo={canUndo(open.id)}
                />
            )}

            <Footer />
        </div>
    );
};

export default RapidTreePage;
