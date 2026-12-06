/*
 * The figure. A shaded body built from joints: tapered limbs, a torso that narrows at the
 * waist, a head, hands and feet, lit by one key light from the upper left with a cool rim
 * on the shadow side. Two looks:
 *   solid: a clay figure on the demo stage, with a contact shadow.
 *   ghost: a translucent body that sits over live video without hiding the person.
 *
 * Input is a "rig": named points in canvas pixels, { x, y, z, v }. z is depth (larger is
 * further from the camera) and only decides draw order and shade; v is visibility 0-1.
 * fromLandmarks() builds a rig from MediaPipe's 33 points; fromDiagram() from the
 * library's angle-built diagrams.
 */

const LIGHT = norm(-0.55, -0.83);

// Clay under a warm-neutral key light, with the brand blue as rim. Far limbs step darker.
const CLAY = {
    near: { hi: "#e4e7ea", mid: "#a3abb3", core: "#353a41", rim: "#4a7c9c" },
    far: { hi: "#9aa1a8", mid: "#646c75", core: "#212428", rim: "#2c4e64" },
    fault: { hi: "#ffd9d9", mid: "#e2777b", core: "#5c1f23", rim: "#ff8a8e" },
};
const GHOST = {
    ok: { fill: "74,159,212", edge: "rgba(122,190,232,0.95)" },
    fault: { fill: "229,72,77", edge: "rgba(255,138,142,0.95)" },
};

function norm(x, y) {
    const l = Math.hypot(x, y) || 1;
    return { x: x / l, y: y / l };
}
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: ((a.z ?? 0) + (b.z ?? 0)) / 2, v: Math.min(a.v ?? 1, b.v ?? 1) });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const along = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: (a.z ?? 0) + ((b.z ?? 0) - (a.z ?? 0)) * t, v: Math.min(a.v ?? 1, b.v ?? 1) });

/* ------------------------------------------------------------------ rigs */

const MP = {
    nose: 0, lEar: 7, rEar: 8,
    lShoulder: 11, rShoulder: 12, lElbow: 13, rElbow: 14, lWrist: 15, rWrist: 16,
    lIndex: 19, rIndex: 20, lHip: 23, rHip: 24, lKnee: 25, rKnee: 26,
    lAnkle: 27, rAnkle: 28, lHeel: 29, rHeel: 30, lToe: 31, rToe: 32,
};

/** A rig from MediaPipe landmarks (normalized 0-1) mapped into `rect`. */
export function fromLandmarks(landmarks, rect) {
    if (!landmarks?.length) return null;
    const rig = {};
    for (const [name, i] of Object.entries(MP)) {
        const p = landmarks[i];
        if (!p) continue;
        rig[name] = { x: rect.x + p.x * rect.w, y: rect.y + p.y * rect.h, z: (p.z ?? 0) * rect.w, v: p.visibility ?? 1 };
    }
    return rig;
}

/**
 * A rig from a library diagram frame (see features/library/poses.js). Side view: the near
 * limbs face the camera; front view: the figure faces us, `F` limbs on its left.
 */
export function fromDiagram(j, view) {
    const P = (p, z = 0) => (p ? { x: p[0], y: p[1], z, v: 1 } : null);
    if (view === "front") {
        return finishDiagram({
            lShoulder: P(j.sL), rShoulder: P(j.sR), lElbow: P(j.elbowF), rElbow: P(j.elbow),
            lWrist: P(j.wristF), rWrist: P(j.wrist), lHip: P(j.hL), rHip: P(j.hR),
            lKnee: P(j.kneeF), rKnee: P(j.knee), lAnkle: P(j.ankleF), rAnkle: P(j.ankle),
            lToe: P(j.toeF), rToe: P(j.toe), neck: P(j.neck), head: P(j.head),
        }, true);
    }
    // Side view: shoulders and hips share a point; the far side sits a little deeper.
    return finishDiagram({
        lShoulder: P(j.shoulder, 1), rShoulder: P(j.shoulder, -1), lElbow: P(j.elbowF, 1), rElbow: P(j.elbow, -1),
        lWrist: P(j.wristF, 1), rWrist: P(j.wrist, -1), lHip: P(j.hip, 1), rHip: P(j.hip, -1),
        lKnee: P(j.kneeF, 1), rKnee: P(j.knee, -1), lAnkle: P(j.ankleF, 1), rAnkle: P(j.ankle, -1),
        lToe: P(j.toeF, 1), rToe: P(j.toe, -1), neck: P(j.neck), head: P(j.head),
    }, false);
}

function finishDiagram(rig, front) {
    rig.front = front;
    // Diagrams have no heels or fingers: put the heel behind the ankle, the hand past the wrist.
    for (const s of ["l", "r"]) {
        const ankle = rig[`${s}Ankle`];
        const toe = rig[`${s}Toe`];
        if (ankle && toe) {
            const d = norm(toe.x - ankle.x, toe.y - ankle.y);
            const k = dist(ankle, toe) * 0.32;
            rig[`${s}Heel`] = { x: ankle.x - d.x * k, y: ankle.y - d.y * k + k * 0.35, z: ankle.z, v: 1 };
        }
        const elbow = rig[`${s}Elbow`];
        const wrist = rig[`${s}Wrist`];
        if (elbow && wrist) {
            const d = norm(wrist.x - elbow.x, wrist.y - elbow.y);
            const k = dist(elbow, wrist) * 0.36;
            rig[`${s}Index`] = { x: wrist.x + d.x * k, y: wrist.y + d.y * k, z: wrist.z, v: 1 };
        }
    }
    return rig;
}

/** One body unit: torso length, kept from collapsing when the trunk is foreshortened. */
function unitOf(r) {
    const S = mid(r.lShoulder, r.rShoulder);
    const H = mid(r.lHip, r.rHip);
    const torso = dist(S, H);
    const shoulders = dist(r.lShoulder, r.rShoulder);
    const leg = (side) => {
        const h = r[`${side}Hip`];
        const k = r[`${side}Knee`];
        const a = r[`${side}Ankle`];
        return h && k && a ? dist(h, k) + dist(k, a) : 0;
    };
    return Math.max(torso, shoulders * 1.3, Math.max(leg("l"), leg("r")) * 0.52, 1);
}

/* --------------------------------------------------------------- shading */

function hexToRgb(h) {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mixHex(a, b, t) {
    const A = hexToRgb(a);
    const B = hexToRgb(b);
    return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(",")})`;
}

/** A linear gradient across a form whose cross-section runs along `n`, lit from LIGHT. */
function clayGradient(ctx, c, n, r, tone) {
    // Point the gradient so its far end is the lit side.
    const s = n.x * LIGHT.x + n.y * LIGHT.y;
    const d = s >= 0 ? n : { x: -n.x, y: -n.y };
    const facing = Math.abs(s); // how squarely the form turns to the light
    const g = ctx.createLinearGradient(c.x - d.x * r, c.y - d.y * r, c.x + d.x * r, c.y + d.y * r);
    g.addColorStop(0, tone.rim);
    g.addColorStop(0.07, mixHex(tone.core, tone.rim, 0.35));
    g.addColorStop(0.2, tone.core);
    g.addColorStop(0.55, mixHex(tone.core, tone.mid, 0.85));
    g.addColorStop(0.8, mixHex(tone.mid, tone.hi, 0.55 + facing * 0.45));
    g.addColorStop(0.93, tone.hi);
    g.addColorStop(1, mixHex(tone.hi, tone.mid, 0.45));
    return g;
}

/** Path of a capsule that tapers from radius ra at a to rb at b. */
function capsulePath(ctx, a, b, ra, rb) {
    const len = dist(a, b);
    ctx.beginPath();
    if (len < 0.5) {
        ctx.arc(a.x, a.y, Math.max(ra, rb), 0, Math.PI * 2);
        return;
    }
    const th = Math.atan2(b.y - a.y, b.x - a.x);
    const al = Math.acos(Math.max(-1, Math.min(1, (ra - rb) / len)));
    ctx.arc(a.x, a.y, ra, th + al, th + Math.PI * 2 - al, false);
    ctx.arc(b.x, b.y, rb, th - al, th + al, false);
    ctx.closePath();
}

/** Smooth closed curve through points (Catmull-Rom as Béziers). */
function smoothPath(ctx, pts) {
    const n = pts.length;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 0; i < n; i += 1) {
        const p0 = pts[(i - 1 + n) % n];
        const p1 = pts[i];
        const p2 = pts[(i + 1) % n];
        const p3 = pts[(i + 2) % n];
        ctx.bezierCurveTo(p1.x + (p2.x - p0.x) / 6, p1.y + (p2.y - p0.y) / 6, p2.x - (p3.x - p1.x) / 6, p2.y - (p3.y - p1.y) / 6, p2.x, p2.y);
    }
    ctx.closePath();
}

/* ----------------------------------------------------------------- parts */

const GROUP = (side, part) => {
    if (part === "torso" || part === "head" || part === "neck") return "torso";
    return `${side === "l" ? "left" : "right"}${part === "arm" ? "Arm" : "Leg"}`;
};

/** Build every part as { depth, group, shape } so they can be sorted back to front. */
function partsOf(r, u) {
    const parts = [];
    const ok = (...ps) => ps.every((p) => p && (p.v ?? 1) >= 0.25);
    const vis = (...ps) => Math.min(...ps.map((p) => p.v ?? 1));
    const R = {
        upper: [0.135, 0.105], fore: [0.1, 0.07], thigh: [0.19, 0.125], shin: [0.13, 0.078],
        delt: 0.15, neck: 0.085, head: 0.21, hand: [0.065, 0.05], foot: [0.06, 0.045],
    };

    for (const s of ["l", "r"]) {
        const sh = r[`${s}Shoulder`];
        const el = r[`${s}Elbow`];
        const wr = r[`${s}Wrist`];
        const ix = r[`${s}Index`];
        const hp = r[`${s}Hip`];
        const kn = r[`${s}Knee`];
        const an = r[`${s}Ankle`];
        const he = r[`${s}Heel`];
        const to = r[`${s}Toe`];
        const arm = GROUP(s, "arm");
        const leg = GROUP(s, "leg");
        if (ok(sh, el)) parts.push({ kind: "cap", a: sh, b: el, ra: R.upper[0] * u, rb: R.upper[1] * u, group: arm, depth: (sh.z + el.z) / 2, v: vis(sh, el) });
        if (ok(el, wr)) parts.push({ kind: "cap", a: el, b: wr, ra: R.fore[0] * u, rb: R.fore[1] * u, group: arm, depth: (el.z + wr.z) / 2, v: vis(el, wr) });
        if (ok(wr)) {
            const tip = ok(ix) ? ix : el ? along(el, wr, 1.3) : wr;
            const end = along(wr, tip, 0.9);
            parts.push({ kind: "cap", a: wr, b: end, ra: R.hand[0] * u, rb: R.hand[1] * u, group: arm, depth: wr.z - 0.001, v: vis(wr) });
        }
        if (ok(sh)) parts.push({ kind: "ball", c: sh, r: R.delt * u, group: arm, depth: sh.z + 0.0005, v: vis(sh) });
        if (ok(hp, kn)) parts.push({ kind: "cap", a: hp, b: kn, ra: R.thigh[0] * u, rb: R.thigh[1] * u, group: leg, depth: (hp.z + kn.z) / 2, v: vis(hp, kn) });
        if (ok(kn, an)) parts.push({ kind: "cap", a: kn, b: an, ra: R.shin[0] * u, rb: R.shin[1] * u, group: leg, depth: (kn.z + an.z) / 2, v: vis(kn, an) });
        if (ok(an, to)) {
            const heel = ok(he) ? he : an;
            parts.push({ kind: "foot", heel, ankle: an, toe: to, ra: R.foot[0] * u, rb: R.foot[1] * u, group: leg, depth: an.z - 0.001, v: vis(an, to) });
        }
    }

    const S = mid(r.lShoulder, r.rShoulder);
    const H = mid(r.lHip, r.rHip);
    if (ok(r.lShoulder, r.rShoulder, r.lHip, r.rHip)) {
        parts.push({ kind: "torso", S, H, sw: dist(r.lShoulder, r.rShoulder) / 2, hw: dist(r.lHip, r.rHip) / 2, group: "torso", depth: (S.z + H.z) / 2 + 0.0002, v: 1 });

        // Head: from the ears when we have them, else along the neck line.
        let head;
        if (r.head) head = r.head;
        else if (ok(r.lEar, r.rEar)) head = mid(r.lEar, r.rEar);
        else if (ok(r.nose)) head = r.nose;
        if (head) {
            const up = norm(head.x - S.x, head.y - S.y);
            const hr = R.head * u;
            const neckLen = Math.max(dist(S, head) - hr * 0.9, 0.12 * u);
            const neckTop = { x: S.x + up.x * neckLen, y: S.y + up.y * neckLen, z: S.z };
            const c = { x: S.x + up.x * (neckLen + hr * 0.82), y: S.y + up.y * (neckLen + hr * 0.82), z: S.z };
            parts.push({ kind: "cap", a: S, b: neckTop, ra: R.neck * u * 1.25, rb: R.neck * u, group: "torso", depth: S.z + 0.0001, v: 1 });
            parts.push({ kind: "head", c, up, r: hr, group: "torso", depth: S.z - 0.0003, v: 1, nose: r.nose });
        }
    }
    return parts;
}

function torsoOutline(p, u, front) {
    const { S, H } = p;
    const axis = norm(S.x - H.x, S.y - H.y);
    const n = { x: -axis.y, y: axis.x };
    const T = dist(S, H);
    // Half-widths: from the joints when the trunk faces us, from chest depth when it doesn't.
    const ws = Math.max(p.sw + 0.13 * u, front ? 0.36 * u : 0.3 * u);
    const wh = Math.max(p.hw + 0.14 * u, front ? 0.29 * u : 0.27 * u);
    const at = (t, w) => ({ x: H.x + axis.x * T * t + n.x * w, y: H.y + axis.y * T * t + n.y * w });
    const side = (k) => [
        at(-0.2, wh * 0.62 * k),
        at(-0.02, wh * k),
        at(0.42, Math.min(ws, wh) * 0.86 * k),
        at(0.74, ws * 0.98 * k),
        at(0.98, ws * 0.86 * k),
        at(1.07, ws * 0.42 * k),
    ];
    const left = side(1);
    const right = side(-1).reverse();
    return { pts: [...left, ...right], center: at(0.5, 0), n, r: Math.max(ws, wh) };
}

/* ------------------------------------------------------------------ draw */

function fillPart(ctx, p, u, style, tone) {
    const paint = (shapePath, center, n, r) => {
        shapePath();
        if (style === "solid") {
            ctx.fillStyle = clayGradient(ctx, center, n, r, tone);
            ctx.fill();
        } else if (style === "fill") {
            ctx.fill();
        } else {
            ctx.stroke();
        }
    };
    if (p.kind === "cap") {
        const d = norm(p.b.x - p.a.x, p.b.y - p.a.y);
        const n = { x: -d.y, y: d.x };
        paint(() => capsulePath(ctx, p.a, p.b, p.ra, p.rb), mid(p.a, p.b), n, Math.max(p.ra, p.rb));
    } else if (p.kind === "foot") {
        const d = norm(p.toe.x - p.heel.x, p.toe.y - p.heel.y);
        const n = { x: -d.y, y: d.x };
        const heel = along(p.heel, p.toe, -0.08);
        paint(() => capsulePath(ctx, heel, p.toe, p.ra, p.rb), mid(heel, p.toe), n, p.ra);
        // The ankle joins the foot.
        paint(() => capsulePath(ctx, p.ankle, along(p.heel, p.toe, 0.35), p.ra * 1.05, p.ra), p.ankle, n, p.ra);
    } else if (p.kind === "ball") {
        paint(() => {
            ctx.beginPath();
            ctx.arc(p.c.x, p.c.y, p.r, 0, Math.PI * 2);
        }, p.c, { x: -LIGHT.y, y: LIGHT.x }, p.r);
        if (style === "solid") {
            // Round forms get a radial key too.
            const g = ctx.createRadialGradient(p.c.x + LIGHT.x * p.r * 0.45, p.c.y + LIGHT.y * p.r * 0.45, 0, p.c.x, p.c.y, p.r);
            g.addColorStop(0, "rgba(255,255,255,0.18)");
            g.addColorStop(1, "rgba(255,255,255,0)");
            ctx.fillStyle = g;
            ctx.fill();
        }
    } else if (p.kind === "torso") {
        const o = torsoOutline(p, u, p.front);
        paint(() => smoothPath(ctx, o.pts), o.center, o.n, o.r);
        if (style === "solid") {
            // Soft chest highlight so the trunk reads as a volume, not a slab.
            const c = { x: (o.center.x + p.S.x) / 2 + LIGHT.x * o.r * 0.25, y: (o.center.y + p.S.y) / 2 + LIGHT.y * o.r * 0.25 };
            const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, o.r * 1.1);
            g.addColorStop(0, "rgba(255,255,255,0.14)");
            g.addColorStop(1, "rgba(255,255,255,0)");
            ctx.fillStyle = g;
            ctx.fill();
        }
    } else if (p.kind === "head") {
        const ang = Math.atan2(p.up.y, p.up.x) + Math.PI / 2;
        const shape = () => {
            ctx.beginPath();
            ctx.ellipse(p.c.x, p.c.y, p.r * 0.86, p.r * 1.08, ang, 0, Math.PI * 2);
        };
        if (style === "solid") {
            shape();
            const g = ctx.createRadialGradient(p.c.x + LIGHT.x * p.r * 0.4, p.c.y + LIGHT.y * p.r * 0.45, p.r * 0.1, p.c.x, p.c.y, p.r * 1.15);
            g.addColorStop(0, tone.hi);
            g.addColorStop(0.45, tone.mid);
            g.addColorStop(0.85, tone.core);
            g.addColorStop(1, tone.rim);
            ctx.fillStyle = g;
            ctx.fill();
        } else {
            paint(shape, p.c, p.up, p.r);
        }
    }
}

function setGhost(ctx, bad, scale) {
    const c = bad ? GHOST.fault : GHOST.ok;
    ctx.fillStyle = `rgba(${c.fill},0.9)`;
    ctx.strokeStyle = c.edge;
    ctx.lineWidth = 1.5 * scale;
}

const layers = new WeakMap();
function layerFor(canvas) {
    let l = layers.get(canvas);
    if (!l) {
        l = document.createElement("canvas");
        layers.set(canvas, l);
    }
    if (l.width !== canvas.width || l.height !== canvas.height) {
        l.width = canvas.width;
        l.height = canvas.height;
    }
    return l;
}

/**
 * Draw a rig.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} rig from fromLandmarks / fromDiagram
 * @param {{ style?: "solid"|"ghost", faults?: string[], floorY?: number, alpha?: number, scale?: number }} opts
 */
export function drawBody(ctx, rig, { style = "solid", faults = [], floorY = null, alpha = 1, scale = 1 } = {}) {
    if (!rig?.lShoulder || !rig?.rShoulder || !rig?.lHip || !rig?.rHip) return;
    const bad = new Set(faults.flatMap((f) => (f === "hips" ? ["torso", "leftLeg", "rightLeg"] : [f])));
    const u = unitOf(rig);
    const parts = partsOf(rig, u);
    const front = rig.front ?? Math.abs(rig.lShoulder.x - rig.rShoulder.x) > u * 0.3;
    for (const p of parts) p.front = front;
    parts.sort((a, b) => b.depth - a.depth);
    const zs = parts.map((p) => p.depth);
    const zMid = (Math.min(...zs) + Math.max(...zs)) / 2;

    if (style === "solid") {
        if (floorY != null) drawContactShadow(ctx, rig, u, floorY);
        ctx.save();
        ctx.globalAlpha = alpha;
        for (const p of parts) {
            const far = !front && p.depth > zMid + 0.0005 && p.group !== "torso";
            const tone = bad.has(p.group) ? CLAY.fault : far ? CLAY.far : CLAY.near;
            fillPart(ctx, p, u, "solid", tone);
        }
        ctx.restore();
        return;
    }

    // Ghost: fill the body opaque into a layer and lay it over the video once, so overlapping
    // parts don't stack up darker; then draw each part's edge on top so the form still reads.
    const layer = layerFor(ctx.canvas);
    const lc = layer.getContext("2d");
    lc.clearRect(0, 0, layer.width, layer.height);
    for (const p of parts) {
        lc.globalAlpha = Math.min(1, 0.3 + (p.v ?? 1));
        setGhost(lc, bad.has(p.group), scale);
        fillPart(lc, p, u, "fill");
    }
    ctx.save();
    ctx.globalAlpha = 0.24 * alpha;
    ctx.drawImage(layer, 0, 0);
    ctx.lineJoin = "round";
    for (const p of parts) {
        ctx.globalAlpha = alpha * 0.8 * Math.min(1, 0.3 + (p.v ?? 1));
        setGhost(ctx, bad.has(p.group), scale);
        fillPart(ctx, p, u, "stroke");
    }
    ctx.restore();
    drawJoints(ctx, rig, bad, scale, alpha);
}

function drawJoints(ctx, rig, bad, scale, alpha) {
    const names = ["lShoulder", "rShoulder", "lElbow", "rElbow", "lWrist", "rWrist", "lHip", "rHip", "lKnee", "rKnee", "lAnkle", "rAnkle"];
    ctx.save();
    for (const n of names) {
        const p = rig[n];
        if (!p || (p.v ?? 1) < 0.3) continue;
        const group = GROUP(n[0], /Shoulder|Elbow|Wrist/.test(n) ? "arm" : "leg");
        ctx.globalAlpha = alpha * Math.min(1, 0.4 + (p.v ?? 1));
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = bad.has(group) ? "#e5484d" : "#4a9fd4";
        ctx.lineWidth = 1.5 * scale;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.6 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    }
    ctx.restore();
}

function drawContactShadow(ctx, rig, u, floorY) {
    const feet = ["lAnkle", "rAnkle", "lToe", "rToe", "lHeel", "rHeel"].map((k) => rig[k]).filter(Boolean);
    if (!feet.length) return;
    const xs = feet.map((p) => p.x);
    const low = Math.max(...feet.map((p) => p.y));
    // Fade the shadow as the body leaves the floor (jumps, hangs).
    const lift = Math.max(0, floorY - low);
    const k = Math.max(0, 1 - lift / (u * 0.9));
    if (k <= 0) return;
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const rx = (Math.max(...xs) - Math.min(...xs)) / 2 + u * 0.45;
    const ry = u * 0.09;
    ctx.save();
    ctx.translate(cx, floorY);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, `rgba(0,0,0,${0.62 * k})`);
    g.addColorStop(0.55, `rgba(0,0,0,${0.3 * k})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

/**
 * The demo stage: a dark room, a floor that falls away into it and a pool of light where
 * the figure stands. `cx`, `floorY` place the light; both default to the lower middle.
 */
export function drawStage(ctx, w, h, { cx = w / 2, floorY = h * 0.84, glow = 1 } = {}) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#0b0b0c");
    bg.addColorStop(1, "#121214");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Back wall light, high and wide.
    const wall = ctx.createRadialGradient(cx, floorY - h * 0.55, 0, cx, floorY - h * 0.55, Math.max(w, h) * 0.6);
    wall.addColorStop(0, `rgba(74,159,212,${0.07 * glow})`);
    wall.addColorStop(1, "rgba(74,159,212,0)");
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, w, h);

    // Floor plane.
    const floor = ctx.createLinearGradient(0, floorY, 0, h);
    floor.addColorStop(0, "#18181b");
    floor.addColorStop(1, "#0d0d0e");
    ctx.fillStyle = floor;
    ctx.fillRect(0, floorY, w, h - floorY);

    // Perspective lines running to a point far behind the figure.
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, floorY, w, h - floorY);
    ctx.clip();
    const vy = floorY - h * 0.9;
    ctx.strokeStyle = "rgba(237,237,237,0.045)";
    ctx.lineWidth = 1;
    for (let i = -10; i <= 10; i += 1) {
        ctx.beginPath();
        ctx.moveTo(cx, vy);
        ctx.lineTo(cx + i * w * 0.16, h);
        ctx.stroke();
    }
    for (let k = 1; k <= 5; k += 1) {
        const y = floorY + (h - floorY) * (k / 5) ** 1.6;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
    }
    ctx.restore();

    // The pool of light on the floor.
    const rx = w * 0.32;
    ctx.save();
    ctx.translate(cx, floorY + (h - floorY) * 0.15);
    ctx.scale(1, 0.18);
    const pool = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    pool.addColorStop(0, `rgba(226,236,244,${0.16 * glow})`);
    pool.addColorStop(0.5, `rgba(120,170,205,${0.07 * glow})`);
    pool.addColorStop(1, "rgba(74,159,212,0)");
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Horizon line, brightest under the light.
    const line = ctx.createLinearGradient(0, 0, w, 0);
    line.addColorStop(0, "rgba(237,237,237,0)");
    line.addColorStop(cx / w, "rgba(237,237,237,0.16)");
    line.addColorStop(1, "rgba(237,237,237,0)");
    ctx.fillStyle = line;
    ctx.fillRect(0, floorY, w, 1);
}

/**
 * A measured joint angle: an arc between two bones at a joint, with its value in degrees.
 * Used sparingly, on the one joint a move is judged by.
 */
export function drawAngle(ctx, at, a, b, { radius = 28, scale = 1, color = "#4a9fd4" } = {}) {
    if (!at || !a || !b) return;
    const t1 = Math.atan2(a.y - at.y, a.x - at.x);
    const t2 = Math.atan2(b.y - at.y, b.x - at.x);
    let d = t2 - t1;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    const deg = Math.round(Math.abs(d) * (180 / Math.PI));
    const r = radius * scale;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5 * scale;
    ctx.setLineDash([2 * scale, 3 * scale]);
    ctx.beginPath();
    ctx.arc(at.x, at.y, r, t1, t1 + d, d < 0);
    ctx.stroke();
    ctx.setLineDash([]);
    const tm = t1 + d / 2;
    const lx = at.x + Math.cos(tm) * (r + 14 * scale);
    const ly = at.y + Math.sin(tm) * (r + 14 * scale);
    ctx.font = `500 ${12 * scale}px "Geist Variable", ui-sans-serif, system-ui`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const label = `${deg}°`;
    const tw = ctx.measureText(label).width + 10 * scale;
    ctx.fillStyle = "rgba(10,10,11,0.82)";
    ctx.beginPath();
    ctx.roundRect(lx - tw / 2, ly - 9 * scale, tw, 18 * scale, 5 * scale);
    ctx.fill();
    ctx.fillStyle = "#ededed";
    ctx.fillText(label, lx, ly + 0.5 * scale);
    ctx.restore();
}
