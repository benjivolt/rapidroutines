import { useEffect, useMemo, useRef } from "react";
import PropTypes from "prop-types";
import { POSES, bonesOf, frameAt, jointsOf, layout, prepare } from "@/features/library/poses";

const COLOR = { work: "#4a9fd4", rest: "#77777d", prop: "rgba(237,237,237,0.16)", joint: "#ededed" };
const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * An exercise drawn as the camera sees it: a hairline skeleton, with the working
 * segments in the accent. Animates while on screen; still for reduced motion.
 */
export function PoseFigure({ id, className, still = false, label }) {
    const move = POSES[id];
    const prep = useMemo(() => (move ? prepare(move) : null), [move]);
    const box = useMemo(() => (prep ? layout(prep) : null), [prep]);
    const svgRef = useRef(null);
    const lineRefs = useRef([]);
    const dotRefs = useRef([]);
    const headRef = useRef(null);

    const work = useMemo(() => new Set(move?.work || []), [move]);
    const animated = prep && prep.keys.length > 1 && !still;
    const period = move?.dur || (prep ? Math.max(2, prep.keys.length) * 1300 : 0);
    // A still figure shows the end point of the move.
    const initial = useMemo(() => (prep ? frameAt(prep, prep.keys.length === 2 ? 0.5 : 0) : null), [prep]);

    useEffect(() => {
        if (!animated) return undefined;
        const svg = svgRef.current;
        if (!svg || reduced()) return undefined;
        let raf = 0;
        let visible = false;
        const start = performance.now() - Math.random() * period;
        const draw = (now) => {
            const j = frameAt(prep, ((now - start) % period) / period);
            bonesOf(j, prep.view).forEach((b, i) => {
                const el = lineRefs.current[i];
                if (!el) return;
                el.setAttribute("x1", b[1][0].toFixed(1));
                el.setAttribute("y1", b[1][1].toFixed(1));
                el.setAttribute("x2", b[2][0].toFixed(1));
                el.setAttribute("y2", b[2][1].toFixed(1));
            });
            jointsOf(j, prep.view).forEach((p, i) => {
                const el = dotRefs.current[i];
                if (!el) return;
                el.setAttribute("cx", p[0].toFixed(1));
                el.setAttribute("cy", p[1].toFixed(1));
            });
            headRef.current?.setAttribute("cx", j.head[0].toFixed(1));
            headRef.current?.setAttribute("cy", j.head[1].toFixed(1));
            if (visible) raf = requestAnimationFrame(draw);
        };
        const io = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            cancelAnimationFrame(raf);
            if (visible) raf = requestAnimationFrame(draw);
        });
        io.observe(svg);
        return () => {
            io.disconnect();
            cancelAnimationFrame(raf);
        };
    }, [animated, prep, period]);

    if (!prep || !initial) return null;
    // Every figure is drawn at the same scale on a 224 × 168 stage, standing on the
    // same floor line, so the grid reads as one set. Oversized moves scale down to fit.
    const spanX = box.maxX - box.minX;
    const spanY = box.maxY - box.minY;
    const k = Math.max(1, (spanX + 36) / 224, (spanY + 52) / 168);
    const w = 224 * k;
    const h = 168 * k;
    const x = (box.minX + box.maxX) / 2 - w / 2;
    const y = box.floor != null ? box.floor + 18 * k - h : (box.minY + box.maxY) / 2 - h / 2;
    const bones = bonesOf(initial, prep.view);
    const joints = jointsOf(initial, prep.view);

    return (
        <svg ref={svgRef} viewBox={`${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`} className={className} role="img" aria-label={label} preserveAspectRatio="xMidYMid meet">
            {box.floor != null && <line x1={x} x2={x + w} y1={box.floor} y2={box.floor} stroke={COLOR.prop} strokeWidth={k} />}
            {box.props.map((p, i) =>
                p.type === "rect" ? (
                    <rect key={i} x={p.x} y={p.y} width={p.w} height={p.h} rx="2" fill="rgba(237,237,237,0.04)" stroke={COLOR.prop} strokeWidth="1" />
                ) : (
                    <line key={i} x1={p.x1} y1={p.y1} x2={p.x2} y2={p.y2} stroke={COLOR.prop} strokeWidth="2" strokeLinecap="round" />
                ),
            )}
            <g strokeLinecap="round" fill="none">
                {bones.map((b, i) => (
                    <line
                        key={i}
                        ref={(el) => (lineRefs.current[i] = el)}
                        x1={b[1][0]}
                        y1={b[1][1]}
                        x2={b[2][0]}
                        y2={b[2][1]}
                        stroke={work.has(b[0]) ? COLOR.work : COLOR.rest}
                        strokeOpacity={b[3] ? 0.4 : 1}
                        strokeWidth={(b[0] === "torso" ? 2.4 : 2) * k}
                    />
                ))}
                <circle ref={headRef} cx={initial.head[0]} cy={initial.head[1]} r="7.5" stroke={COLOR.rest} strokeWidth={2 * k} />
            </g>
            <g fill={COLOR.joint}>
                {joints.map((p, i) => (
                    <circle key={i} ref={(el) => (dotRefs.current[i] = el)} cx={p[0]} cy={p[1]} r={2.4 * k} />
                ))}
            </g>
        </svg>
    );
}

PoseFigure.propTypes = { id: PropTypes.string.isRequired, className: PropTypes.string, still: PropTypes.bool, label: PropTypes.string };
