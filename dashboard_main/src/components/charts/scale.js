import { useEffect, useRef, useState } from "react";

/** Categorical colours, assigned in this order and never cycled (validated for CVD separation). */
export const SERIES = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"];
/** One-hue sequential ramp for magnitude (light → dark). */
export const RAMP = ["#eef2f7", "#cce3fd", "#9dc8f7", "#6aabf1", "#2370cd", "#0e3d7e"];
export const INK = { strong: "#0f172a", body: "#475569", muted: "#94a3b8", grid: "#e2e8f0", surface: "#ffffff" };

/** Width of an element, kept current with ResizeObserver. */
export function useWidth(initial = 600) {
    const ref = useRef(null);
    const [width, setWidth] = useState(initial);
    useEffect(() => {
        const el = ref.current;
        if (!el) return undefined;
        const ro = new ResizeObserver(([entry]) => setWidth(Math.max(120, Math.round(entry.contentRect.width))));
        ro.observe(el);
        return () => ro.disconnect();
    }, []);
    return [ref, width];
}

/** "Nice" upper bound and tick list for a 0-based axis. */
export function niceTicks(max, count = 4) {
    if (max <= 0) return { top: count, ticks: Array.from({ length: count + 1 }, (_, i) => i) };
    const raw = max / count;
    const mag = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw);
    const top = step * Math.ceil(max / step);
    const ticks = [];
    for (let v = 0; v <= top + 1e-9; v += step) ticks.push(Math.round(v * 100) / 100);
    return { top, ticks };
}

export const compact = (n) => (n >= 10000 ? `${Math.round(n / 1000)}k` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : `${Math.round(n)}`);

