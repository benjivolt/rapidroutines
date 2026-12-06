import { drawAngle, drawBody, drawStage, fromLandmarks } from "./body";

/** Largest rect with the source aspect ratio that fits inside the canvas (object-fit: contain). */
export function containRect(cw, ch, aspect) {
    if (!aspect || !Number.isFinite(aspect)) return { x: 0, y: 0, w: cw, h: ch };
    let w = cw;
    let h = cw / aspect;
    if (h > ch) {
        h = ch;
        w = ch * aspect;
    }
    return { x: (cw - w) / 2, y: (ch - h) / 2, w, h };
}

/** Resize the canvas backing store to its CSS size times devicePixelRatio. */
export function fitCanvas(canvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * dpr);
    const h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
    }
    return dpr;
}

/**
 * The live overlay: a translucent body over the video. Regions with an active fault turn
 * red; parts fade with landmark visibility so uncertain points look uncertain.
 */
export function drawSkeleton(ctx, landmarks, rect, { faults = [], dim = false } = {}) {
    if (!landmarks?.length) return;
    drawBody(ctx, fromLandmarks(landmarks, rect), { style: "ghost", faults, alpha: dim ? 0.5 : 1, scale: Math.max(1, rect.w / 640) });
}

// Nose, ears, shoulders to feet: the points the figure is built from.
const BODY = [0, 7, 8, ...Array.from({ length: 22 }, (_, i) => i + 11)];

/** Bounding box of a whole demo clip, so the stage can frame the athlete and keep the floor still. */
export function frameBox(frames) {
    const box = { x0: 1, y0: 1, x1: 0, y1: 0 };
    for (const f of frames) {
        for (const i of BODY) {
            const p = f.image?.[i];
            if (!p) continue;
            box.x0 = Math.min(box.x0, p.x);
            box.x1 = Math.max(box.x1, p.x);
            box.y0 = Math.min(box.y0, p.y);
            box.y1 = Math.max(box.y1, p.y);
        }
    }
    return box;
}

/**
 * One demo frame: the lit stage and the solid figure, scaled so the clip's whole range of
 * motion fills `fill` of the stage height and the feet stay on the floor line.
 */
export function drawDemoFrame(ctx, landmarks, box, { faults = [], fill = 0.7, floor = 0.84, width = 0.8, angle = null } = {}) {
    const W = ctx.canvas.width;
    const H = ctx.canvas.height;
    const floorY = H * floor;
    const s = Math.min((W * width) / Math.max(1e-3, box.x1 - box.x0), (H * fill) / Math.max(1e-3, box.y1 - box.y0));
    const rect = { w: s, h: s, x: W / 2 - s * ((box.x0 + box.x1) / 2), y: floorY - s * box.y1 };
    drawStage(ctx, W, H, { floorY });
    const rig = fromLandmarks(landmarks, rect);
    drawBody(ctx, rig, { style: "solid", faults, floorY });
    if (angle && rig) drawAngle(ctx, rig[angle[1]], rig[angle[0]], rig[angle[2]], { scale: Math.max(1, W / 800), radius: 30 });
    return rect;
}
