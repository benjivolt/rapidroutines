/*
 * Animated exercise diagrams drawn as a hairline skeleton, the same figure the camera
 * tools draw over video. Each move is a few key poses written as joint angles; a frame
 * is computed by blending the angles, building the body from the hips outwards, pinning
 * one contact point (a foot, a hand on the floor or a bar) and, where both hands or feet
 * stay planted, solving the free limb so it stays planted too.
 *
 * Angles are in degrees and absolute: 0 points down, 90 forward (right), 180 up, -90 back.
 * Pose keys: t torso (hip to shoulder), h head, a / b near / far arm [upper, forearm],
 * l / m near / far leg [thigh, shin], ft / fm feet, x / y extra offset (jumps).
 * In the front view b and m mirror a and l.
 */

const LEN = { torso: 48, neck: 5, head: 8, upper: 28, fore: 26, thigh: 40, shin: 38, foot: 11, shoulderW: 13, hipW: 8 };
const RAD = Math.PI / 180;
const at = (p, deg, len) => [p[0] + Math.sin(deg * RAD) * len, p[1] + Math.cos(deg * RAD) * len];
const angleOf = (dx, dy) => Math.atan2(dx, dy) / RAD;

// Building blocks for the key poses.
const STAND = { t: 180, a: [4, 8], l: [0, 0] };
const PLANK_HIGH = { t: 113, a: [0, 0], l: [-67, -67], ft: 30 };
const PLANK_LOW = { t: 102, a: [0, 0], l: [-78, -78], ft: 40 };
const LIE = { t: -90, h: -90, a: [88, 90], l: [88, 88], ft: 180 };
const KNEES_UP = { l: [140, 30], ft: 90 };

/** Every diagram, keyed by exercise id. */
export const POSES = {
    // Push
    pushup: { anchor: "toe", pin: { a: -1, b: -1 }, work: ["upper", "fore"], keys: [PLANK_HIGH, PLANK_LOW] },
    pikePushup: {
        anchor: "toe",
        pin: { a: -1, b: -1 },
        work: ["upper", "fore"],
        keys: [
            { t: 40, h: 34, a: [42, 42], l: [-30, -30], ft: 60 },
            { t: 28, h: 18, a: [42, 42], l: [-14, -14], ft: 70 },
        ],
    },
    dip: {
        anchor: "wrist",
        bar: "parallel",
        work: ["upper", "fore"],
        keys: [
            { t: 172, a: [0, 0], l: [12, -55] },
            { t: 160, a: [-62, 18], l: [20, -50] },
        ],
    },
    shoulderPress: {
        view: "front",
        anchor: "floor",
        work: ["upper"],
        keys: [
            { t: 180, a: [92, 178], l: [4, 2] },
            { t: 180, a: [162, 176], l: [4, 2] },
        ],
    },
    tricepExtension: {
        anchor: "ankle",
        work: ["fore"],
        keys: [
            { ...STAND, a: [178, -20] },
            { ...STAND, a: [178, -178] },
        ],
    },
    // Pull
    pullUp: {
        anchor: "wrist",
        bar: "high",
        floor: false,
        work: ["upper", "torso"],
        keys: [
            { t: 180, a: [178, 178], l: [6, -8] },
            { t: 175, a: [28, 172], l: [10, -20] },
        ],
    },
    invertedRow: {
        anchor: "ankle",
        pin: { a: -1, b: -1 },
        bar: "low",
        work: ["upper", "torso"],
        keys: [
            { t: -100, h: -100, a: [178, 178], l: [80, 80], ft: 180 },
            { t: -112, h: -112, a: [178, 178], l: [68, 68], ft: 170 },
        ],
    },
    bicepCurl: {
        anchor: "ankle",
        work: ["upper"],
        keys: [
            { ...STAND, a: [2, 4] },
            { ...STAND, a: [-6, 150] },
        ],
    },
    lateralRaise: {
        view: "front",
        anchor: "floor",
        work: ["upper"],
        keys: [
            { t: 180, a: [8, 6], l: [4, 2] },
            { t: 180, a: [88, 92], l: [4, 2] },
        ],
    },
    // Legs
    squat: {
        anchor: "ankle",
        work: ["thigh"],
        keys: [
            { ...STAND, a: [30, 60] },
            { t: 142, a: [92, 92], l: [82, -28] },
        ],
    },
    sumoSquat: {
        view: "front",
        anchor: "floor",
        work: ["thigh"],
        keys: [
            { t: 180, a: [22, -150], l: [16, 12] },
            { t: 180, a: [22, -150], l: [72, -4] },
        ],
    },
    jumpSquat: {
        anchor: "ankle",
        work: ["thigh", "shin"],
        keys: [
            { t: 142, a: [-30, -10], l: [82, -28] },
            { t: 180, a: [170, 175], l: [0, 0], ft: 30, y: -22 },
        ],
    },
    lunge: {
        anchor: "ankle",
        pin: { m: 1 },
        work: ["thigh"],
        keys: [
            { t: 180, a: [4, 8], l: [28, -6], m: [-24, -38], fm: 10 },
            { t: 178, a: [4, 8], l: [86, -4], m: [-2, -86], fm: 20 },
        ],
    },
    bulgarianSplitSquat: {
        anchor: "ankle",
        pin: { m: 1 },
        bench: "farToe",
        work: ["thigh"],
        keys: [
            { t: 176, a: [4, 8], l: [26, -4], m: [-30, -70], fm: -60 },
            { t: 168, a: [4, 8], l: [84, -10], m: [-6, -92], fm: -60 },
        ],
    },
    gluteBridge: {
        anchor: "ankle",
        work: ["thigh"],
        keys: [
            { ...LIE, ...KNEES_UP },
            { t: -55, h: -70, a: [70, 85], l: [100, 10], ft: 90 },
        ],
    },
    cossackSquat: {
        view: "front",
        anchor: "ankle",
        pin: { m: -1 },
        work: ["thigh"],
        keys: [
            { t: 180, a: [12, 20], l: [24, 24], m: [24, 24] },
            { t: 168, a: [70, 90], l: [74, -18], m: [60, 60] },
        ],
    },
    pistolSquat: {
        anchor: "ankle",
        work: ["thigh"],
        keys: [
            { t: 180, a: [90, 90], l: [0, 0], m: [30, 30] },
            { t: 132, a: [92, 92], l: [86, -36], m: [92, 92], fm: 180 },
        ],
    },
    hipHinge: {
        anchor: "ankle",
        work: ["thigh"],
        keys: [
            { ...STAND, a: [0, 0] },
            { t: 98, h: 94, a: [0, 0], l: [14, -6] },
        ],
    },
    calfRaise: {
        anchor: "toe",
        work: ["shin"],
        keys: [
            { ...STAND, ft: 90 },
            { ...STAND, ft: 30 },
        ],
    },
    // Core
    sitUp: {
        anchor: "hip",
        work: ["torso"],
        keys: [
            { ...LIE, ...KNEES_UP, a: [150, 150] },
            { t: 168, a: [110, 110], ...KNEES_UP },
        ],
    },
    legRaise: {
        anchor: "hip",
        work: ["thigh", "torso"],
        keys: [
            { ...LIE },
            { ...LIE, l: [178, 178], ft: 270 },
        ],
    },
    hangingLegRaise: {
        anchor: "wrist",
        bar: "high",
        floor: false,
        work: ["thigh", "torso"],
        keys: [
            { t: 180, a: [178, 178], l: [4, 4], ft: 40 },
            { t: 186, a: [178, 178], l: [90, 90], ft: 150 },
        ],
    },
    vUp: {
        anchor: "hip",
        work: ["thigh", "torso"],
        keys: [
            { ...LIE, a: [270, 270] },
            { t: -138, h: -125, a: [150, 150], l: [135, 135], ft: 225 },
        ],
    },
    russianTwist: {
        anchor: "hip",
        work: ["torso"],
        keys: [
            { t: -150, h: -160, a: [40, 70], b: [60, 90], l: [120, 40], ft: 120 },
            { t: -150, h: -160, a: [100, 120], b: [-10, 20], l: [120, 40], ft: 120 },
        ],
    },
    mountainClimber: {
        anchor: "wrist",
        work: ["thigh", "torso"],
        keys: [
            { ...PLANK_HIGH, m: [-67, -67], fm: 30 },
            { ...PLANK_HIGH, l: [38, -58], ft: 40, m: [-67, -67], fm: 30 },
        ],
    },
    // Cardio
    jumpingJack: {
        view: "front",
        anchor: "floor",
        work: ["upper", "thigh"],
        keys: [
            { t: 180, a: [10, 6], l: [3, 2] },
            { t: 180, a: [158, 170], l: [22, 20] },
        ],
    },
    burpee: {
        anchor: "floor",
        work: ["thigh", "upper"],
        dur: 4200,
        keys: [
            { ...STAND, a: [4, 8] },
            { t: 120, a: [10, 8], l: [100, -40] },
            { ...PLANK_HIGH, x: -40 },
            { t: 120, a: [10, 8], l: [100, -40] },
            { t: 180, a: [175, 178], l: [0, 0], ft: 30, y: -18 },
        ],
    },
    highKnees: {
        anchor: "floor",
        work: ["thigh"],
        dur: 1400,
        keys: [
            { t: 176, a: [-40, 50], b: [40, 110], l: [88, -10], m: [0, 0] },
            { t: 176, a: [40, 110], b: [-40, 50], l: [0, 0], m: [88, -10] },
        ],
    },
    // Holds
    plank: { anchor: "toe", work: ["torso"], keys: [{ t: 102, a: [0, 90], l: [-78, -78], ft: 40 }] },
    sidePlank: { anchor: "toe", work: ["torso"], keys: [{ t: 104, a: [0, 90], b: [180, 180], l: [-76, -76], ft: 70 }] },
    hollowBody: { anchor: "hip", work: ["torso", "thigh"], keys: [{ t: -102, h: -105, a: [-100, -100], l: [100, 100], ft: 190 }] },
    lSit: { anchor: "wrist", work: ["torso", "thigh", "upper"], keys: [{ t: 182, a: [2, 2], l: [90, 90], ft: 120 }] },
    wallSit: { anchor: "ankle", wall: { at: "hip", dx: -6 }, work: ["thigh"], keys: [{ t: 180, a: [4, 8], l: [90, 0] }] },
    deadHang: { anchor: "wrist", bar: "high", floor: false, work: ["upper", "fore"], keys: [{ t: 180, a: [178, 178], l: [4, -6] }] },
    handstand: { anchor: "wrist", work: ["upper", "torso"], keys: [{ t: 0, h: 0, a: [2, 2], l: [180, 180], ft: 175 }] },
    frontLever: { anchor: "wrist", bar: "high", floor: false, work: ["upper", "torso"], keys: [{ t: 92, h: 92, a: [178, 178], l: [-88, -88], ft: -95 }] },
    planche: { anchor: "wrist", work: ["upper", "torso"], keys: [{ t: 90, h: 92, a: [-28, -28], l: [-90, -90], ft: -100 }] },
    // Mobility tests
    overheadReach: { anchor: "ankle", work: ["upper"], keys: [{ ...STAND, a: [2, 2] }, { ...STAND, a: [176, 178] }] },
    straightLegRaise: { anchor: "hip", work: ["thigh"], keys: [{ ...LIE, m: [88, 88] }, { ...LIE, m: [88, 88], l: [168, 168], ft: 258 }] },
    forwardFold: { anchor: "ankle", work: ["thigh", "torso"], keys: [{ ...STAND }, { t: 22, h: 12, a: [4, 4], l: [-4, 0] }] },
    deepSquat: { anchor: "ankle", work: ["thigh", "shin"], keys: [{ ...STAND, a: [30, 60] }, { t: 150, a: [96, 96], l: [100, -36] }] },
    sideBend: {
        view: "front",
        anchor: "floor",
        work: ["torso"],
        keys: [
            { t: 180, a: [6, 4], b: [6, 4], l: [6, 4] },
            { t: 156, a: [10, 4], b: [196, 206], l: [6, 4] },
        ],
    },
    ankleDorsiflexion: {
        anchor: "ankle",
        wall: { at: "toe", dx: 14 },
        work: ["shin"],
        keys: [
            { t: 178, a: [20, 60], l: [88, 0], m: [-2, -92], fm: -20 },
            { t: 172, a: [30, 70], l: [70, -34], m: [-24, -100], fm: -20 },
        ],
    },
    // Guides
    pseudoPlanchePushup: {
        anchor: "toe",
        pin: { a: -1, b: -1 },
        work: ["upper", "fore"],
        keys: [
            { ...PLANK_HIGH, t: 112, a: [-22, -22] },
            { ...PLANK_LOW, t: 100, a: [-22, -22] },
        ],
    },
    declinePushup: {
        anchor: "wrist",
        pin: { a: -1, b: -1 },
        bench: "toe",
        work: ["upper", "fore"],
        keys: [
            { t: 82, h: 80, a: [0, 0], l: [-98, -98], ft: -10 },
            { t: 70, h: 70, a: [0, 0], l: [-110, -110], ft: -20 },
        ],
    },
    benchDips: {
        anchor: "wrist",
        bench: "wrist",
        pin: { l: 1, m: 1 },
        work: ["upper", "fore"],
        keys: [
            { t: 176, a: [-8, -8], l: [82, 82], ft: 175 },
            { t: 172, a: [-70, 16], l: [72, 86], ft: 175 },
        ],
    },
    plancheLean: {
        anchor: "wrist",
        work: ["upper"],
        keys: [
            { ...PLANK_HIGH, a: [-2, -2] },
            { ...PLANK_HIGH, t: 108, l: [-72, -72], a: [-30, -30] },
        ],
    },
    dragonFlag: {
        anchor: "shoulder",
        bench: "shoulder",
        work: ["torso", "thigh"],
        keys: [
            { t: -60, h: -90, a: [-130, -40], l: [120, 120], ft: 210 },
            { t: -80, h: -90, a: [-130, -40], l: [100, 100], ft: 190 },
        ],
    },
    chestStretch: { anchor: "ankle", wall: { at: "wrist", dx: -3 }, work: ["upper"], keys: [{ ...STAND, b: [4, 8], a: [-92, -94] }, { t: 182, b: [4, 8], a: [-96, -98], l: [0, 0] }] },
    straightArmStretch: { anchor: "ankle", work: ["upper"], keys: [{ ...STAND, a: [-20, -20] }, { t: 168, a: [-62, -64], l: [0, 0] }] },
    frogPose: {
        anchor: "knee",
        work: ["thigh"],
        keys: [
            { t: 100, h: 96, a: [0, 90], l: [4, -90], ft: -90 },
            { t: 96, h: 94, a: [6, 92], l: [-12, -94], ft: -90 },
        ],
    },
    heelTouches: {
        anchor: "hip",
        work: ["torso"],
        keys: [
            { t: -100, h: -104, a: [86, 88], b: [80, 82], ...KNEES_UP },
            { t: -100, h: -104, a: [80, 82], b: [86, 88], ...KNEES_UP },
        ],
    },
    obliqueRaise: {
        anchor: "ankle",
        work: ["torso"],
        keys: [
            { t: -90, h: -90, a: [180, 270], l: [90, 90], ft: 180 },
            { t: -122, h: -122, a: [148, 238], l: [90, 90], ft: 180 },
        ],
    },
    scissors: {
        anchor: "hip",
        work: ["thigh", "torso"],
        dur: 1800,
        keys: [
            { ...LIE, l: [110, 110], m: [140, 140], ft: 200, fm: 230 },
            { ...LIE, l: [140, 140], m: [110, 110], ft: 230, fm: 200 },
        ],
    },
    hipFlexorStretch: {
        anchor: "ankle",
        work: ["thigh"],
        keys: [
            { t: 180, a: [4, 8], b: [178, 178], l: [86, 0], m: [-30, -92], fm: -92 },
            { t: 186, a: [4, 8], b: [182, 186], l: [70, -16], m: [-46, -100], fm: -100 },
        ],
    },
    downwardDog: {
        anchor: "ankle",
        pin: { a: 1, b: 1 },
        work: ["thigh", "upper"],
        keys: [
            { t: 44, h: 36, a: [44, 44], l: [-30, -30], ft: 90 },
            { t: 50, h: 40, a: [44, 44], l: [-24, -24], ft: 90 },
        ],
    },
    worldsGreatestStretch: {
        anchor: "ankle",
        work: ["thigh", "upper"],
        keys: [
            { t: 110, h: 104, a: [0, 0], b: [0, 4], l: [82, -6], m: [-60, -64], fm: 0 },
            { t: 116, h: 120, a: [0, 0], b: [178, 182], l: [82, -6], m: [-60, -64], fm: 0 },
        ],
    },
    butterfly: {
        view: "front",
        anchor: "hip",
        work: ["thigh"],
        keys: [
            { t: 180, a: [12, -20], l: [70, -60] },
            { t: 180, a: [14, -24], l: [82, -66] },
        ],
    },
    birdDog: {
        anchor: "knee",
        work: ["torso", "thigh"],
        keys: [
            { t: 90, h: 92, a: [0, 0], b: [0, 0], l: [0, -90], m: [0, -90], ft: -90, fm: -90 },
            { t: 90, h: 92, a: [0, 0], b: [92, 92], l: [0, -90], m: [-90, -90], ft: -90, fm: -150 },
        ],
    },
    deadBug: {
        anchor: "hip",
        work: ["torso"],
        keys: [
            { ...LIE, a: [180, 180], l: [180, 90], ft: 180 },
            { ...LIE, a: [180, 180], b: [270, 270], l: [180, 90], m: [92, 92], ft: 180, fm: 180 },
        ],
    },
    superman: { anchor: "hip", work: ["torso", "thigh"], keys: [{ t: 96, h: 100, a: [96, 98], l: [-86, -86], ft: -170 }, { t: 104, h: 108, a: [104, 108], l: [-78, -76], ft: -160 }] },
    inchworm: {
        anchor: "ankle",
        pin: { a: 1, b: 1 },
        work: ["upper", "torso"],
        dur: 3600,
        keys: [
            { t: 18, h: 10, a: [4, 4], l: [0, 0], ft: 90 },
            { t: 70, h: 72, a: [4, 4], l: [-50, -50], ft: 60 },
            { t: 18, h: 10, a: [4, 4], l: [0, 0], ft: 90 },
        ],
    },
    childsPose: { anchor: "knee", work: ["torso", "upper"], keys: [{ t: 80, h: 108, a: [92, 90], l: [72, -90], ft: -95 }, { t: 84, h: 112, a: [94, 92], l: [72, -90], ft: -95 }] },
    bearPlank: {
        anchor: "wrist",
        work: ["torso", "thigh"],
        keys: [
            { t: 92, h: 96, a: [0, 0], l: [2, -90], ft: -40 },
            { t: 94, h: 98, a: [0, 0], l: [10, -92], ft: -30 },
        ],
    },
};

// Aliases: moves that share a figure with another.
POSES.widePushup = POSES.pushup;
POSES.diamondPushup = POSES.pushup;
POSES.supinatedPushup = POSES.pushup;

const lerp = (a, b, e) => {
    if (Array.isArray(a)) return a.map((v, i) => lerp(v, b[i], e));
    if (a && typeof a === "object") return Object.fromEntries(Object.keys(a).map((k) => [k, lerp(a[k], b[k], e)]));
    return a + (b - a) * e;
};

/** Fill in the keys a pose leaves out, so every key can be blended with every other. */
function complete(k, view) {
    const a = k.a || [4, 8];
    const l = k.l || [0, 0];
    const full = {
        t: k.t ?? 180,
        h: k.h ?? k.t ?? 180,
        a,
        b: k.b || a,
        l,
        m: k.m || l,
        ft: k.ft ?? l[1] + 90,
        x: k.x || 0,
        y: k.y || 0,
    };
    full.fm = k.fm ?? (k.m ? k.m[1] + 90 : full.ft);
    if (view === "front") {
        full.ft = 90;
        full.fm = 90;
    }
    return full;
}

/** Joint positions for one pose, hips at the origin. */
function build(k, view) {
    const hip = [0, 0];
    const shoulder = at(hip, k.t, LEN.torso);
    const front = view === "front";
    const side = at([0, 0], k.t - 90, 1);
    const off = (p, s, w) => (front ? [p[0] + side[0] * w * s, p[1] + side[1] * w * s] : p);
    const mirror = (deg) => (front ? -deg : deg);
    const limb = (root, ang, l1, l2, s) => {
        const mid = at(root, s < 0 ? mirror(ang[0]) : ang[0], l1);
        return [mid, at(mid, s < 0 ? mirror(ang[1]) : ang[1], l2)];
    };
    const sR = off(shoulder, 1, LEN.shoulderW);
    const sL = off(shoulder, -1, LEN.shoulderW);
    const hR = off(hip, 1, LEN.hipW);
    const hL = off(hip, -1, LEN.hipW);
    const [elbow, wrist] = limb(sR, k.a, LEN.upper, LEN.fore, 1);
    const [elbowF, wristF] = limb(sL, k.b, LEN.upper, LEN.fore, -1);
    const [knee, ankle] = limb(hR, k.l, LEN.thigh, LEN.shin, 1);
    const [kneeF, ankleF] = limb(hL, k.m, LEN.thigh, LEN.shin, -1);
    return {
        hip,
        shoulder,
        sR,
        sL,
        hR,
        hL,
        head: at(shoulder, k.h, LEN.neck + LEN.head),
        neck: at(shoulder, k.h, LEN.neck),
        elbow,
        wrist,
        elbowF,
        wristF,
        knee,
        ankle,
        kneeF,
        ankleF,
        toe: at(ankle, k.ft, front ? 5 : LEN.foot),
        toeF: at(ankleF, front ? -k.fm : k.fm, front ? 5 : LEN.foot),
    };
}

const ANCHOR = { toe: "toe", ankle: "ankle", wrist: "wrist", hip: "hip", shoulder: "shoulder", knee: "knee", farToe: "toeF" };

function shift(j, dx, dy) {
    const out = {};
    for (const [k, p] of Object.entries(j)) out[k] = [p[0] + dx, p[1] + dy];
    return out;
}

/** Two-bone solve: the middle joint for a limb whose end must reach `target`. */
function reach(root, target, l1, l2, bend) {
    const dx = target[0] - root[0];
    const dy = target[1] - root[1];
    const d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01);
    const cos = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d || 1)));
    const mid = at(root, angleOf(dx, dy) + bend * (Math.acos(cos) / RAD), l1);
    return [mid, at(mid, angleOf(target[0] - mid[0], target[1] - mid[1]), l2)];
}

const PIN = {
    a: ["sR", "elbow", "wrist", LEN.upper, LEN.fore],
    b: ["sL", "elbowF", "wristF", LEN.upper, LEN.fore],
    l: ["hR", "knee", "ankle", LEN.thigh, LEN.shin],
    m: ["hL", "kneeF", "ankleF", LEN.thigh, LEN.shin],
};

/** Prepared move: keys completed and the planted points measured once. */
export function prepare(move) {
    const view = move.view || "side";
    const keys = move.keys.map((k) => complete(k, view));
    const first = build(keys[0], view);
    const anchorKey = ANCHOR[move.anchor] || "hip";
    const pins = {};
    if (move.pin) {
        const base = placed(first, move, anchorKey, keys[0]);
        for (const limb of Object.keys(move.pin)) pins[limb] = base[PIN[limb][2]];
    }
    return { move, view, keys, anchorKey, pins };
}

function placed(j, move, anchorKey, k) {
    if (move.anchor === "floor") {
        const low = Math.max(j.ankle[1], j.ankleF[1], j.toe[1], j.toeF[1]);
        return shift(j, k.x, -low + k.y);
    }
    const p = j[anchorKey];
    return shift(j, -p[0] + k.x, -p[1] + k.y);
}

const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

/** Joint positions at phase p (0 to 1) of the loop. */
export function frameAt(prep, p) {
    const { keys, move, view, anchorKey, pins } = prep;
    let k = keys[0];
    if (keys.length > 1) {
        const seq = keys.length === 2 ? [0, 1] : keys.map((_, i) => i);
        const n = seq.length;
        const pos = (p % 1) * n;
        const i = Math.floor(pos);
        // Hold each pose briefly at the ends of its move.
        const local = Math.min(1, Math.max(0, (pos - i - 0.12) / 0.76));
        k = lerp(keys[seq[i]], keys[seq[(i + 1) % n]], ease(local));
    }
    const j = placed(build(k, view), move, anchorKey, k);
    for (const [limb, target] of Object.entries(pins)) {
        const [root, mid, end, l1, l2] = PIN[limb];
        const [m, e] = reach(j[root], target, l1, l2, move.pin[limb]);
        j[mid] = m;
        j[end] = e;
        if (limb === "l") j.toe = at(e, k.ft, LEN.foot);
        if (limb === "m") j.toeF = at(e, k.fm, LEN.foot);
    }
    return j;
}

/** The lines to draw for a frame: [key, from, to, far]. Order and length never change for a move. */
export function bonesOf(j, view) {
    if (view === "front") {
        return [
            ["torso", j.hip, j.shoulder, false],
            ["torso", j.sL, j.sR, false],
            ["torso", j.hL, j.hR, false],
            ["neck", j.shoulder, j.neck, false],
            ["upper", j.sL, j.elbowF, false],
            ["fore", j.elbowF, j.wristF, false],
            ["upper", j.sR, j.elbow, false],
            ["fore", j.elbow, j.wrist, false],
            ["thigh", j.hL, j.kneeF, false],
            ["shin", j.kneeF, j.ankleF, false],
            ["foot", j.ankleF, j.toeF, false],
            ["thigh", j.hR, j.knee, false],
            ["shin", j.knee, j.ankle, false],
            ["foot", j.ankle, j.toe, false],
        ];
    }
    return [
        ["upper", j.shoulder, j.elbowF, true],
        ["fore", j.elbowF, j.wristF, true],
        ["thigh", j.hip, j.kneeF, true],
        ["shin", j.kneeF, j.ankleF, true],
        ["foot", j.ankleF, j.toeF, true],
        ["torso", j.hip, j.shoulder, false],
        ["neck", j.shoulder, j.neck, false],
        ["thigh", j.hip, j.knee, false],
        ["shin", j.knee, j.ankle, false],
        ["foot", j.ankle, j.toe, false],
        ["upper", j.shoulder, j.elbow, false],
        ["fore", j.elbow, j.wrist, false],
    ];
}

/** Joints drawn as dots. */
export const jointsOf = (j, view) =>
    view === "front"
        ? [j.sL, j.sR, j.elbow, j.elbowF, j.wrist, j.wristF, j.hL, j.hR, j.knee, j.kneeF, j.ankle, j.ankleF]
        : [j.shoulder, j.elbow, j.wrist, j.hip, j.knee, j.ankle];

/** Bounds of the whole loop, the floor line and props, for the viewBox. */
export function layout(prep, samples = 24) {
    const { move, view } = prep;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let floor = -Infinity;
    const first = frameAt(prep, 0);
    for (let s = 0; s < samples; s += 1) {
        const j = frameAt(prep, s / samples);
        for (const [k, p] of Object.entries(j)) {
            minX = Math.min(minX, p[0]);
            maxX = Math.max(maxX, p[0]);
            minY = Math.min(minY, p[1] - (k === "head" ? LEN.head : 0));
            maxY = Math.max(maxY, p[1]);
        }
        floor = Math.max(floor, ...bonesOf(j, view).flatMap((b) => [b[1][1], b[2][1]]));
    }
    const props = [];
    if (move.bar) {
        const w = first.wrist;
        if (move.bar === "parallel") props.push({ type: "line", x1: w[0] - 22, y1: w[1] + 2, x2: w[0] + 22, y2: w[1] + 2 });
        else props.push({ type: "line", x1: w[0] - 26, y1: w[1] - 1, x2: w[0] + 26, y2: w[1] - 1 });
        if (move.bar !== "high") props.push({ type: "line", x1: w[0] + (move.bar === "low" ? -20 : 18), y1: w[1] + 2, x2: w[0] + (move.bar === "low" ? -20 : 18), y2: floor });
        minY = Math.min(minY, w[1] - 6);
    }
    if (move.bench) {
        const p = first[move.bench === "farToe" ? "toeF" : move.bench];
        props.push({ type: "rect", x: p[0] - 16, y: p[1] + 2, w: 32, h: Math.max(4, floor - p[1] - 2) });
    }
    if (move.wall) {
        const x = first[move.wall.at][0] + move.wall.dx;
        props.push({ type: "line", x1: x, y1: floor, x2: x, y2: floor - 130 });
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, floor - 130);
    }
    const hasFloor = move.floor !== false;
    if (hasFloor) maxY = Math.max(maxY, floor);
    return { minX, minY, maxX, maxY, floor: hasFloor ? floor + 1.5 : null, props };
}
