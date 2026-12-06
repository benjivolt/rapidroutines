import { useEffect, useMemo, useRef } from "react";
import PropTypes from "prop-types";
import { POSES, frameAt, layout, prepare } from "@/features/library/poses";
import { drawBody, drawStage, fromDiagram } from "@/features/motion/body";
import { fitCanvas } from "@/features/motion/draw";
import { cn } from "@/utils/cn";

const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Equipment in the diagram: bars read as metal, benches and walls as matte blocks. */
function drawProps(ctx, props, map, s) {
    for (const p of props) {
        if (p.type === "rect") {
            const a = map([p.x, p.y]);
            const g = ctx.createLinearGradient(0, a[1], 0, a[1] + p.h * s);
            g.addColorStop(0, "#3a3d42");
            g.addColorStop(0.08, "#2a2c30");
            g.addColorStop(1, "#1c1d20");
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.roundRect(a[0], a[1], p.w * s, p.h * s, 3 * s);
            ctx.fill();
        } else {
            const a = map([p.x1, p.y1]);
            const b = map([p.x2, p.y2]);
            const vertical = Math.abs(a[0] - b[0]) < 1;
            ctx.lineCap = "round";
            ctx.strokeStyle = vertical ? "#2b2d31" : "#8d949b";
            ctx.lineWidth = (vertical ? 2.2 : 2.6) * s;
            ctx.beginPath();
            ctx.moveTo(a[0], a[1]);
            ctx.lineTo(b[0], b[1]);
            ctx.stroke();
            if (!vertical) {
                // A thin highlight on top of the bar.
                ctx.strokeStyle = "rgba(255,255,255,0.35)";
                ctx.lineWidth = 0.8 * s;
                ctx.beginPath();
                ctx.moveTo(a[0], a[1] - 0.6 * s);
                ctx.lineTo(b[0], b[1] - 0.6 * s);
                ctx.stroke();
            }
        }
    }
}

/**
 * An exercise performed by the figure on a small lit stage. Animates while on screen; for
 * reduced motion, or `still`, it holds the hardest point of the move.
 */
export function PoseFigure({ id, className, still = false, label, zoom = 1, floorAt = null }) {
    const move = POSES[id];
    const prep = useMemo(() => (move ? prepare(move) : null), [move]);
    const box = useMemo(() => (prep ? layout(prep) : null), [prep]);
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || !prep || !box) return undefined;
        const ctx = canvas.getContext("2d");
        const animated = prep.keys.length > 1 && !still && !reduced();
        const period = move.dur || Math.max(2, prep.keys.length) * 1300;
        const hold = prep.keys.length === 2 ? 0.5 : 0;

        const paint = (p) => {
            fitCanvas(canvas);
            const W = canvas.width;
            const H = canvas.height;
            // Same scale for every figure, standing on the same floor, so the grid reads as a set.
            const spanX = box.maxX - box.minX + 36;
            const spanY = box.maxY - box.minY + 52;
            const k = Math.max(1, spanX / 224, spanY / 168);
            const s = Math.min(W / (224 * k), H / (168 * k)) * zoom;
            const floorY = box.floor != null ? (floorAt != null ? H * floorAt : H - 22 * k * s) : null;
            const cx = (box.minX + box.maxX) / 2;
            const oy = box.floor != null ? box.floor : (box.minY + box.maxY) / 2;
            const ty = box.floor != null ? floorY : floorAt != null ? H * floorAt * 0.6 : H / 2;
            const map = (q) => [W / 2 + (q[0] - cx) * s, ty + (q[1] - oy) * s];
            const j = frameAt(prep, p);
            const mapped = Object.fromEntries(Object.entries(j).map(([name, q]) => [name, map(q)]));
            drawStage(ctx, W, H, { floorY: floorY ?? H * 0.92, glow: 0.8 });
            drawProps(ctx, box.props, map, s);
            drawBody(ctx, fromDiagram(mapped, prep.view), { style: "solid", floorY });
        };

        if (!animated) {
            paint(hold);
            const ro = new ResizeObserver(() => paint(hold));
            ro.observe(canvas);
            return () => ro.disconnect();
        }

        let raf = 0;
        let visible = false;
        const start = performance.now() - Math.random() * period;
        const tick = (now) => {
            paint(((now - start) % period) / period);
            if (visible) raf = requestAnimationFrame(tick);
        };
        const io = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            cancelAnimationFrame(raf);
            if (visible) raf = requestAnimationFrame(tick);
        });
        io.observe(canvas);
        return () => {
            io.disconnect();
            cancelAnimationFrame(raf);
        };
    }, [prep, box, move, still, zoom, floorAt]);

    if (!prep) return null;
    return <canvas ref={canvasRef} className={cn("block", className)} role="img" aria-label={label} />;
}

PoseFigure.propTypes = {
    id: PropTypes.string.isRequired,
    className: PropTypes.string,
    still: PropTypes.bool,
    label: PropTypes.string,
    zoom: PropTypes.number,
    floorAt: PropTypes.number,
};
