import { BONES, LM } from "@motion/landmarks.js";

const BRAND = "#5aaee3";
const FAULT = "#ef5b60";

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

const REGION_OF = (region) => {
    if (region === "hips") return ["torso", "leftLeg", "rightLeg"];
    return [region];
};

/**
 * Draw the skeleton. Bones in a region with an active fault turn red; joints scale with
 * landmark visibility so uncertain points look uncertain.
 */
export function drawSkeleton(ctx, landmarks, rect, { faults = [], showFace = false, dim = false } = {}) {
    if (!landmarks?.length) return;
    const bad = new Set(faults.flatMap(REGION_OF));
    const P = (i) => landmarks[i];
    const X = (p) => rect.x + p.x * rect.w;
    const Y = (p) => rect.y + p.y * rect.h;
    const scale = Math.max(1, rect.w / 640);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    for (const [a, b, group] of BONES) {
        const p = P(LM[a]);
        const q = P(LM[b]);
        if (!p || !q) continue;
        const vis = Math.min(p.visibility ?? 1, q.visibility ?? 1);
        if (vis < 0.3) continue;
        ctx.globalAlpha = (dim ? 0.45 : 1) * Math.min(1, 0.35 + vis);
        // A thin dark under-stroke keeps the line readable on bright video without a glow.
        ctx.strokeStyle = "rgba(0,0,0,.45)";
        ctx.lineWidth = (bad.has(group) ? 6 : 5) * scale;
        ctx.beginPath();
        ctx.moveTo(X(p), Y(p));
        ctx.lineTo(X(q), Y(q));
        ctx.stroke();
        ctx.strokeStyle = bad.has(group) ? FAULT : BRAND;
        ctx.lineWidth = (bad.has(group) ? 3.5 : 2.5) * scale;
        ctx.stroke();
    }
    const joints = showFace ? landmarks.map((_, i) => i) : [0, ...Array.from({ length: 22 }, (_, i) => i + 11)];
    for (const i of joints) {
        const p = P(i);
        if (!p || (p.visibility ?? 1) < 0.3) continue;
        ctx.globalAlpha = dim ? 0.5 : 1;
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "rgba(0,0,0,.5)";
        ctx.lineWidth = 1.5 * scale;
        ctx.beginPath();
        ctx.arc(X(p), Y(p), (i === 0 ? 3.5 : 3) * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    }
    ctx.globalAlpha = 1;
}

/** Background for demo mode: a subtle floor grid so the synthetic athlete is grounded. */
export function drawDemoBackdrop(ctx, w, h) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#0c0c0d");
    g.addColorStop(1, "#151516");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(237,237,237,.045)";
    ctx.lineWidth = 1;
    const step = Math.max(24, Math.round(w / 24));
    for (let x = 0; x < w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
    }
    for (let y = 0; y < h; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
    }
}
