import { useEffect, useRef, useState } from "react";

/**
 * Dark-surface chart colours. One accent leads; other series sit in neutral steps,
 * told apart by lightness and always named by a legend or direct label.
 */
export const SERIES = ["#4a9fd4", "#a1a1a6", "#5c5c62", "#e2a336", "#3a3a3e"];
/** One-hue sequential ramp for magnitude on dark (empty → most). */
export const RAMP = ["#222225", "#15324a", "#1b4c6e", "#256996", "#3a88bd", "#6db3e0"];
export const INK = { strong: "#ededed", body: "#a1a1a6", muted: "#5c5c62", grid: "rgba(237,237,237,0.07)", surface: "#19191b" };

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


/** Monotone cubic path (Fritsch–Carlson): smooth, never overshoots below zero. */
export function smoothPath(pts) {
    const n = pts.length;
    if (n < 2) return n ? `M${pts[0][0]},${pts[0][1]}` : "";
    const dx = [];
    const m = [];
    for (let i = 0; i < n - 1; i += 1) {
        dx.push(pts[i + 1][0] - pts[i][0]);
        m.push((pts[i + 1][1] - pts[i][1]) / (dx[i] || 1));
    }
    const t = [m[0]];
    for (let i = 1; i < n - 1; i += 1) t.push(m[i - 1] * m[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]));
    t.push(m[n - 2]);
    let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < n - 1; i += 1) {
        const h = dx[i] / 3;
        d += `C${(pts[i][0] + h).toFixed(1)},${(pts[i][1] + h * t[i]).toFixed(1)} ${(pts[i + 1][0] - h).toFixed(1)},${(pts[i + 1][1] - h * t[i + 1]).toFixed(1)} ${pts[i + 1][0].toFixed(1)},${pts[i + 1][1].toFixed(1)}`;
    }
    return d;
}
