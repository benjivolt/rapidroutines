import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import PropTypes from "prop-types";
import { ArrowUpRight, Bookmark, BookmarkCheck, Camera, Search, X } from "lucide-react";
import { PoseFigure } from "@/components/pose-figure";
import { CATEGORIES, LEVEL_LABEL, LIBRARY, findExercise } from "@/features/library/catalog";
import { useSavedExercises } from "@/contexts/saved-exercises-context";
import { useAuth } from "@/contexts/auth-context";
import { cn } from "@/utils/cn";

const CATEGORY_LABEL = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.label]));
const TRACKED = LIBRARY.filter((e) => e.tool).length;

function Sheet({ onClose, labelledBy, children }) {
    useEffect(() => {
        const onKey = (e) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            window.removeEventListener("keydown", onKey);
            document.body.style.overflow = prev;
        };
    }, [onClose]);
    return (
        <div className="fixed inset-0 z-[200] flex animate-fade-in items-end justify-center bg-black/60 sm:items-center sm:p-6" onClick={onClose}>
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby={labelledBy}
                className="max-h-[92vh] w-full max-w-3xl animate-rise-in overflow-y-auto rounded-t-2xl border border-line-strong bg-surface shadow-[0_24px_64px_rgba(0,0,0,0.6)] sm:rounded-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                {children}
            </div>
        </div>
    );
}

Sheet.propTypes = { onClose: PropTypes.func.isRequired, labelledBy: PropTypes.string, children: PropTypes.node };

function Detail({ ex, onClose, onOpen, saved, onSave }) {
    const related = LIBRARY.filter((e) => e.id !== ex.id && e.category === ex.category && Math.abs(e.level - ex.level) <= 1).slice(0, 4);
    return (
        <Sheet onClose={onClose} labelledBy="exercise-title">
            <div className={cn("grid gap-px border-b border-line bg-line", ex.image && "sm:grid-cols-2")}>
                <div className="relative bg-sunken">
                    <PoseFigure id={ex.id} className="aspect-[4/3] w-full" label={`${ex.name} demonstration`} />
                    <button type="button" onClick={onClose} className="btn-ghost absolute right-3 top-3 size-9 bg-surface/80 sm:hidden" aria-label="Close">
                        <X size={16} strokeWidth={1.5} />
                    </button>
                </div>
                {ex.image && (
                    <div className="hidden bg-[#ececec] sm:block">
                        <img src={ex.image} alt={`${ex.name}, muscles worked`} className="aspect-[4/3] w-full object-contain mix-blend-multiply" loading="lazy" />
                    </div>
                )}
            </div>
            <div className="p-6">
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <p className="text-xs text-fg-3">
                            {CATEGORY_LABEL[ex.category]} · {LEVEL_LABEL[ex.level]}
                            {ex.equipment && ex.equipment !== "none" ? ` · ${ex.equipment}` : ""}
                        </p>
                        <h2 id="exercise-title" className="mt-1.5 text-2xl font-medium text-fg">
                            {ex.name}
                        </h2>
                    </div>
                    <button type="button" onClick={onClose} className="btn-ghost -mr-2 -mt-1 hidden size-9 sm:flex" aria-label="Close" autoFocus>
                        <X size={16} strokeWidth={1.5} />
                    </button>
                </div>
                <p className="mt-3 max-w-[60ch] text-[15px] leading-relaxed text-fg-2">{ex.summary}</p>

                <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line text-sm">
                    <div className="bg-raised/40 px-4 py-3">
                        <dt className="text-xs text-fg-3">Dose</dt>
                        <dd className="mt-1 font-mono tabular-nums text-fg">{ex.dose}</dd>
                    </div>
                    <div className="bg-raised/40 px-4 py-3">
                        <dt className="text-xs text-fg-3">Works</dt>
                        <dd className="mt-1 text-fg">{ex.muscles.join(", ")}</dd>
                    </div>
                </dl>

                {ex.setup && (
                    <>
                        <h3 className="mt-6 text-sm text-fg">Camera setup</h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-fg-2">{ex.setup}</p>
                    </>
                )}
                {ex.cues.length > 0 && (
                    <>
                        <h3 className="mt-6 text-sm text-fg">{ex.kind === "hold" ? "The clock runs while" : ex.kind === "test" ? "Measured" : "Cues"}</h3>
                        <ul className="mt-2 space-y-1.5">
                            {ex.cues.map((c) => (
                                <li key={c} className="flex gap-3 text-sm leading-relaxed text-fg-2">
                                    <span className="mt-2 size-1 shrink-0 rounded-full bg-fg-3" aria-hidden="true" />
                                    {c}
                                </li>
                            ))}
                        </ul>
                    </>
                )}
                {related.length > 0 && (
                    <>
                        <h3 className="mt-6 text-sm text-fg">Similar</h3>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                            {related.map((r) => (
                                <button key={r.id} type="button" onClick={() => onOpen(r)} className="h-8 rounded-md border border-line px-3 text-sm text-fg-2 transition-colors hover:border-line-strong hover:text-fg">
                                    {r.name}
                                </button>
                            ))}
                        </div>
                    </>
                )}

                <div className="mt-8 flex flex-wrap gap-2 border-t border-line pt-5">
                    {ex.tool && (
                        <Link to={ex.tool.to} className="btn-primary">
                            <Camera size={16} strokeWidth={1.5} /> {ex.tool.label}
                        </Link>
                    )}
                    <button type="button" onClick={onSave} className="btn-secondary" aria-pressed={saved}>
                        {saved ? <BookmarkCheck size={16} strokeWidth={1.5} className="text-accent" /> : <Bookmark size={16} strokeWidth={1.5} />}
                        {saved ? "Saved" : "Save"}
                    </button>
                </div>
            </div>
        </Sheet>
    );
}

Detail.propTypes = { ex: PropTypes.object.isRequired, onClose: PropTypes.func.isRequired, onOpen: PropTypes.func.isRequired, saved: PropTypes.bool, onSave: PropTypes.func.isRequired };

const LibraryPage = () => {
    const [params, setParams] = useSearchParams();
    const [query, setQuery] = useState("");
    const [category, setCategory] = useState("all");
    const [level, setLevel] = useState(0);
    const [cameraOnly, setCameraOnly] = useState(() => params.get("view") === "camera");
    const [savedOnly, setSavedOnly] = useState(false);
    const [open, setOpen] = useState(null);
    const [notice, setNotice] = useState(null);
    const { isAuthenticated } = useAuth();
    const { addSavedExercise, removeSavedExercise, isSaved } = useSavedExercises();

    // Links from Mobility Scan and the coach open an exercise by name.
    useEffect(() => {
        const q = params.get("q");
        if (!q) return;
        const hit = findExercise(q);
        if (hit) setOpen(hit);
        else setQuery(q);
    }, [params]);

    const saved = (e) => isSaved(e.id) || (e.legacyId != null && isSaved(e.legacyId));
    const q = query.toLowerCase().trim();
    const list = useMemo(
        () =>
            LIBRARY.filter(
                (e) =>
                    (category === "all" || e.category === category) &&
                    (!level || e.level === level) &&
                    (!cameraOnly || e.tool) &&
                    (!savedOnly || saved(e)) &&
                    (!q || e.name.toLowerCase().includes(q) || e.muscles.some((m) => m.includes(q)) || e.summary.toLowerCase().includes(q)),
            ).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name)),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [category, level, cameraOnly, savedOnly, q, isSaved],
    );

    const close = () => {
        setOpen(null);
        if (params.get("q")) {
            const next = new URLSearchParams(params);
            next.delete("q");
            setParams(next, { replace: true });
        }
    };

    const toggleSave = (ex) => {
        if (!isAuthenticated) {
            setNotice("Sign in to save exercises");
            setTimeout(() => setNotice(null), 3000);
            return;
        }
        if (saved(ex)) {
            removeSavedExercise(ex.id);
            if (ex.legacyId != null) removeSavedExercise(ex.legacyId);
        } else addSavedExercise({ id: ex.id, title: ex.name, category: ex.category, difficulty: ex.level, description: ex.summary });
    };

    const filtered = category !== "all" || level || cameraOnly || savedOnly || q;

    return (
        <div className="mx-auto flex max-w-[1440px] flex-col gap-5">
            <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
                <div>
                    <h1 className="title">Library</h1>
                    <p className="mt-1 text-sm text-fg-3">
                        {LIBRARY.length} exercises, {TRACKED} checked by camera
                    </p>
                </div>
                <label className="relative block w-full sm:w-72">
                    <span className="sr-only">Search exercises</span>
                    <Search size={16} strokeWidth={1.5} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-3" />
                    <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" className="field pl-9" />
                </label>
            </header>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-line pb-4">
                <div role="tablist" aria-label="Category" className="flex flex-wrap gap-1">
                    {CATEGORIES.map((c) => (
                        <button
                            key={c.id}
                            type="button"
                            role="tab"
                            aria-selected={category === c.id}
                            onClick={() => setCategory(c.id)}
                            className={cn("h-8 rounded-md px-3 text-sm transition-colors", category === c.id ? "bg-fg text-canvas" : "text-fg-2 hover:bg-raised hover:text-fg")}
                        >
                            {c.label}
                        </button>
                    ))}
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
                    <select value={level} onChange={(e) => setLevel(Number(e.target.value))} className="field h-8 w-auto py-0 pr-8 text-sm" aria-label="Level">
                        <option value={0}>Any level</option>
                        {[1, 2, 3].map((l) => (
                            <option key={l} value={l}>
                                {LEVEL_LABEL[l]}
                            </option>
                        ))}
                    </select>
                    <button
                        type="button"
                        aria-pressed={cameraOnly}
                        onClick={() => setCameraOnly((v) => !v)}
                        className={cn("flex h-8 items-center gap-1.5 rounded-md border px-3 text-sm transition-colors", cameraOnly ? "border-transparent bg-fg text-canvas" : "border-line text-fg-2 hover:text-fg")}
                    >
                        <Camera size={14} strokeWidth={1.5} /> Camera
                    </button>
                    {isAuthenticated && (
                        <button
                            type="button"
                            aria-pressed={savedOnly}
                            onClick={() => setSavedOnly((v) => !v)}
                            className={cn("flex h-8 items-center gap-1.5 rounded-md border px-3 text-sm transition-colors", savedOnly ? "border-transparent bg-fg text-canvas" : "border-line text-fg-2 hover:text-fg")}
                        >
                            <Bookmark size={14} strokeWidth={1.5} /> Saved
                        </button>
                    )}
                </div>
            </div>

            {notice && (
                <p role="status" className="text-sm text-fg-2">
                    {notice}.{" "}
                    <Link to="/login" className="text-fg underline underline-offset-4">
                        Sign in
                    </Link>
                </p>
            )}

            {list.length ? (
                <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                    {list.map((ex) => (
                        <li key={ex.id}>
                            <button
                                type="button"
                                onClick={() => setOpen(ex)}
                                className="group block w-full overflow-hidden rounded-xl border border-line bg-surface text-left transition-colors hover:border-line-strong"
                            >
                                <span className="relative block bg-sunken">
                                    <PoseFigure id={ex.id} className="aspect-[4/3] w-full" label={`${ex.name} figure`} />
                                    {ex.isNew && <span className="absolute left-2.5 top-2.5 rounded bg-raised px-1.5 py-0.5 text-[11px] text-fg-2">New</span>}
                                </span>
                                <span className="block border-t border-line px-3.5 py-3">
                                    <span className="block truncate text-sm text-fg">{ex.name}</span>
                                    <span className="mt-0.5 flex items-center justify-between gap-2 text-xs text-fg-3">
                                        <span className="truncate">
                                            {CATEGORY_LABEL[ex.category]} · {LEVEL_LABEL[ex.level]}
                                        </span>
                                        {ex.tool && <Camera size={13} strokeWidth={1.5} className="shrink-0" aria-label="Checked by camera" />}
                                    </span>
                                </span>
                            </button>
                        </li>
                    ))}
                </ul>
            ) : (
                <div className="panel flex flex-col items-center gap-3 py-16 text-center">
                    <p className="text-sm text-fg-2">No exercises match</p>
                    {filtered && (
                        <button
                            type="button"
                            className="btn-secondary h-8"
                            onClick={() => {
                                setCategory("all");
                                setLevel(0);
                                setCameraOnly(false);
                                setSavedOnly(false);
                                setQuery("");
                            }}
                        >
                            Clear filters
                        </button>
                    )}
                </div>
            )}

            <p className="flex items-center gap-1.5 text-xs text-fg-3">
                Blue segments are the muscles doing the work. Camera-tracked moves can be coached live in{" "}
                <Link to="/repbot" className="inline-flex items-center gap-0.5 text-fg-2 hover:text-fg">
                    RepBot <ArrowUpRight size={12} strokeWidth={1.5} />
                </Link>
            </p>

            {open && <Detail ex={open} onClose={close} onOpen={setOpen} saved={saved(open)} onSave={() => toggleSave(open)} />}
        </div>
    );
};

export default LibraryPage;
