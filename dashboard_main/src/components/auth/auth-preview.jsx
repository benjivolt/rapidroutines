import { useEffect, useRef, useState } from "react";
import { getExercise } from "@motion/exercises.js";
import { Pose } from "@motion/pose.js";
import { RepCounter } from "@motion/rep-counter.js";
import { animate } from "@motion/synthetic.js";
import { repKeyframes } from "@motion/demos.js";
import { drawDemoBackdrop, drawSkeleton, fitCanvas } from "@/features/motion/draw";
import { cn } from "@/utils/cn";

// A finished set the coach has already read: form held to rep 9, then the knees caved.
const LAST_SET = [88, 91, 90, 92, 89, 90, 87, 86, 84, 71, 66, 62];
const HELD_TO = 9;
// Nose plus shoulders to feet: the joints drawSkeleton paints.
const BODY = [0, ...Array.from({ length: 22 }, (_, i) => i + 11)];

/**
 * The sign-in visual: the motion engine's own squat demo, counted live by the real RepCounter,
 * above the debrief the coach wrote for the last set. Nothing here is a mock-up.
 */
export function AuthPreview() {
    const canvasRef = useRef(null);
    const [reps, setReps] = useState(0);
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return undefined;
        const ctx = canvas.getContext("2d");
        const exercise = getExercise("squat");
        // The squat demo turned 40° toward the camera, arms reaching forward at the bottom as people do.
        const keyframes = repKeyframes("squat", { reps: 6, down: 0.9, up: 0.8, rest: 0.6 }).map((k) => {
            const arm = k.pose.left.knee > 50 ? 80 : 0;
            return {
                ...k,
                pose: { ...k.pose, yaw: k.pose.yaw - 40, left: { ...k.pose.left, shoulderFlex: arm }, right: { ...k.pose.right, shoulderFlex: arm } },
            };
        });
        const frames = animate(keyframes, { noise: 0.001, seed: 3 });
        const span = frames[frames.length - 1].t + 33;
        // Frame the athlete, not the whole camera view: fit the bounding box of every frame.
        const box = { x0: 1, y0: 1, x1: 0, y1: 0 };
        for (const f of frames) {
            for (const i of BODY) {
                const p = f.image[i];
                if (!p) continue;
                box.x0 = Math.min(box.x0, p.x);
                box.x1 = Math.max(box.x1, p.x);
                box.y0 = Math.min(box.y0, p.y);
                box.y1 = Math.max(box.y1, p.y);
            }
        }
        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let counter = new RepCounter(exercise);
        let last = -1;
        let lap = -1;
        let raf = 0;
        let start = null;

        const paint = (frame) => {
            fitCanvas(canvas);
            drawDemoBackdrop(ctx, canvas.width, canvas.height);
            const W = canvas.width;
            const H = canvas.height;
            const top = H * 0.2;
            const bottom = H * 0.12;
            const scale = Math.min((W * 0.8) / (box.x1 - box.x0), (H - top - bottom) / (box.y1 - box.y0));
            const rect = { w: scale, h: scale, x: W / 2 - scale * ((box.x0 + box.x1) / 2), y: H - bottom - scale * box.y1 };
            drawSkeleton(ctx, frame.image, rect);
        };

        if (still) {
            // One frame near the bottom of a rep, no loop.
            paint(frames[Math.floor(frames.length * 0.12)]);
            return undefined;
        }

        const tick = (now) => {
            // rAF timestamps can predate the effect, so the clock starts on the first frame.
            start ??= now;
            const elapsed = Math.max(0, now - start);
            const thisLap = Math.floor(elapsed / span);
            const i = Math.min(frames.length - 1, Math.floor(((elapsed % span) / span) * frames.length));
            if (thisLap !== lap) {
                lap = thisLap;
                last = -1;
                counter = new RepCounter(exercise);
            }
            // Feed every frame since the last paint so the count never depends on the frame rate.
            let r = null;
            for (let k = last + 1; k <= i; k += 1) {
                const f = frames[k];
                r = counter.update(new Pose(f.image, f.world, { aspect: 1 }), lap * span + f.t);
            }
            last = i;
            if (r) {
                setReps(r.reps);
                setProgress(r.progress ?? 0);
            }
            paint(frames[i]);
            raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, []);

    return (
        <figure className="overflow-hidden rounded-2xl border border-line bg-surface">
            <div className="relative aspect-[16/10]">
                <canvas
                    ref={canvasRef}
                    className="absolute inset-0 h-full w-full"
                    aria-hidden="true"
                />
                <div className="absolute left-3 top-3 flex items-center gap-2 rounded-md bg-canvas/80 px-2 py-1 text-xs text-fg-2">
                    <span
                        className="h-1.5 w-1.5 rounded-full bg-positive"
                        aria-hidden="true"
                    />
                    RepBot · Squat
                </div>
                <div className="absolute right-3 top-3 rounded-lg bg-canvas/80 px-3 py-1.5 text-right">
                    <p className="text-[11px] text-fg-3">Reps</p>
                    <p
                        className="font-mono text-2xl tabular-nums leading-none text-fg"
                        aria-live="off"
                    >
                        {reps}
                    </p>
                </div>
                <div
                    className="absolute inset-x-3 bottom-3 h-1 overflow-hidden rounded-full bg-white/10"
                    aria-hidden="true"
                >
                    <div
                        className="h-full rounded-full bg-accent transition-[width] duration-100"
                        style={{ width: `${Math.round(progress * 100)}%` }}
                    />
                </div>
            </div>
            <figcaption className="border-t border-line p-4">
                <div className="flex items-baseline justify-between gap-3">
                    <p className="text-xs text-fg-3">Coach · last set</p>
                    <p className="font-mono text-xs tabular-nums text-fg-3">12 reps</p>
                </div>
                <p className="mt-1 text-[15px] text-fg">
                    Form held to rep {HELD_TO} of {LAST_SET.length}
                </p>
                <p className="text-sm text-fg-3">Knees caved from rep {HELD_TO + 1}</p>
                <div
                    className="mt-3 flex h-8 items-end gap-1"
                    aria-hidden="true"
                >
                    {LAST_SET.map((s, i) => (
                        <span
                            key={i}
                            className={cn("flex-1 rounded-t-[3px]", i < HELD_TO ? "bg-accent/70" : "bg-caution/80")}
                            style={{ height: `${Math.round(((s - 50) / 45) * 100)}%` }}
                        />
                    ))}
                </div>
                <p className="mt-3 border-l-2 border-accent pl-2.5 text-sm text-fg-2">Next set: 10 reps. Spread the floor apart with your feet.</p>
            </figcaption>
        </figure>
    );
}
