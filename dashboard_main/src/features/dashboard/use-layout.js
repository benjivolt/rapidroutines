import { useCallback, useEffect, useMemo, useState } from "react";

/** Widths a widget can take on the 6-column grid. */
export const SIZES = [
    { id: "s", label: "⅓", name: "A third" },
    { id: "m", label: "½", name: "Half" },
    { id: "l", label: "⅔", name: "Two thirds" },
    { id: "xl", label: "Full", name: "Full width" },
];

/** Tailwind classes per size, written out so the build keeps them. */
export const SPAN = {
    s: "col-span-6 md:col-span-3 xl:col-span-2",
    m: "col-span-6 xl:col-span-3",
    l: "col-span-6 xl:col-span-4",
    xl: "col-span-6",
};

const key = (userId) => `rr:dashboard-layout:${userId || "local"}`;

/** Bring a saved layout in line with the current widget list: new widgets join at the end. */
function reconcile(saved, defaults) {
    const known = new Map(defaults.map((d) => [d.id, d]));
    const out = [];
    for (const item of Array.isArray(saved) ? saved : []) {
        const def = known.get(item?.id);
        if (!def) continue;
        const size = def.sizes.includes(item.size) ? item.size : def.size;
        out.push({ id: def.id, size, hidden: !!item.hidden });
        known.delete(def.id);
    }
    for (const def of known.values()) out.push({ id: def.id, size: def.size, hidden: false });
    return out;
}

/**
 * The dashboard's widget order, widths and visibility, saved per account in this browser.
 * `defaults` lists every widget: { id, size, sizes }.
 */
export function useDashboardLayout(userId, defaults) {
    const storageKey = key(userId);
    const fresh = useMemo(() => defaults.map((d) => ({ id: d.id, size: d.size, hidden: false })), [defaults]);
    const [items, setItems] = useState(() => {
        try {
            return reconcile(JSON.parse(localStorage.getItem(storageKey) || "null"), defaults);
        } catch {
            return fresh;
        }
    });

    // Switching accounts loads that account's layout.
    useEffect(() => {
        try {
            setItems(reconcile(JSON.parse(localStorage.getItem(storageKey) || "null"), defaults));
        } catch {
            setItems(fresh);
        }
    }, [storageKey, defaults, fresh]);

    const save = useCallback(
        (next) => {
            setItems(next);
            try {
                localStorage.setItem(storageKey, JSON.stringify(next));
            } catch {
                // Storage full or blocked: the layout still applies for this visit.
            }
        },
        [storageKey],
    );

    const move = useCallback(
        (id, toIndex) => {
            const from = items.findIndex((i) => i.id === id);
            if (from < 0) return;
            const next = items.slice();
            const [it] = next.splice(from, 1);
            next.splice(Math.max(0, Math.min(next.length, toIndex)), 0, it);
            save(next);
        },
        [items, save],
    );
    const update = useCallback((id, patch) => save(items.map((i) => (i.id === id ? { ...i, ...patch } : i))), [items, save]);
    const reset = useCallback(() => {
        try {
            localStorage.removeItem(storageKey);
        } catch {
            // ignore
        }
        setItems(fresh);
    }, [storageKey, fresh]);
    const isDefault = useMemo(() => JSON.stringify(items) === JSON.stringify(fresh), [items, fresh]);

    return { items, move, update, reset, isDefault };
}
