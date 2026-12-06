/**
 * The 3D stage for the public site: a sculpted figure on a lit floor, moved by the motion
 * engine's synthetic skeleton and counted live by the same RepCounter the app uses.
 *
 * Coordinates: the engine's world landmarks are metres centred on the hips with y down and
 * z toward the camera negative. Flipping y and z (a 180° turn about x) gives three.js axes.
 */
import {
    ACESFilmicToneMapping,
    BufferAttribute,
    BufferGeometry,
    CanvasTexture,
    CircleGeometry,
    Color,
    DirectionalLight,
    DynamicDrawUsage,
    Fog,
    Group,
    HemisphereLight,
    InstancedMesh,
    LatheGeometry,
    Line,
    LineBasicMaterial,
    LineSegments,
    Matrix4,
    Mesh,
    MeshBasicMaterial,
    MeshPhysicalMaterial,
    MeshStandardMaterial,
    PCFShadowMap,
    PCFSoftShadowMap,
    PerspectiveCamera,
    PlaneGeometry,
    PMREMGenerator,
    Quaternion,
    RingGeometry,
    Scene,
    SphereGeometry,
    SRGBColorSpace,
    Vector2,
    Vector3,
    WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { animate } from "@motion/synthetic.js";
import { repKeyframes } from "@motion/demos.js";
import { RepCounter } from "@motion/rep-counter.js";
import { Pose } from "@motion/pose.js";
import { getExercise } from "@motion/exercises.js";

const BG = 0x141415;

/**
 * Phones, tablets and small laptops get a lighter stage: a lower resolution cap, a smaller
 * shadow map with plain filtering and a smaller environment map. The figure looks the same.
 */
const LOW_POWER =
    typeof window !== "undefined" &&
    (window.matchMedia?.("(pointer: coarse)").matches || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4);
const ACCENT = 0x4a9fd4;

/**
 * The moves the stage can perform. `turn` rotates the figure so the camera sees it in three
 * quarters; `joint` is the angle the counter reads, drawn when angles are on.
 */
export const MOVES = {
    squat: {
        label: "Squat",
        turn: -2.05,
        joint: [24, 26, 28],
        keys: () =>
            repKeyframes("squat", { reps: 6, down: 0.95, up: 0.85, rest: 0.55 }).map((k) => {
                // Arms reach forward at the bottom, as people do to balance.
                const arm = k.pose.left.knee > 50 ? 78 : 4;
                return { ...k, pose: { ...k.pose, left: { ...k.pose.left, shoulderFlex: arm, elbow: 8 }, right: { ...k.pose.right, shoulderFlex: arm, elbow: 8 } } };
            }),
    },
    pushup: { label: "Push-up", turn: -2.35, frame: { dist: 6.6, target: [0.1, 0.42, 0] }, joint: [12, 14, 16], keys: () => repKeyframes("pushup", { reps: 6, down: 0.8, up: 0.7, rest: 0.45 }) },
    lunge: { label: "Lunge", turn: -2.15, frame: { dist: 5.9, target: [0, 0.8, 0] }, joint: [23, 25, 27], keys: () => repKeyframes("lunge", { reps: 6, down: 0.9, up: 0.8, rest: 0.5 }) },
    shoulderPress: {
        label: "Shoulder press",
        turn: -0.22,
        frame: { dist: 5.9, target: [0, 0.98, 0] },
        joint: [12, 14, 16],
        keys: () => repKeyframes("shoulderPress", { reps: 6, down: 0.85, up: 0.75, rest: 0.45 }),
    },
};

/* ---------- geometry ---------- */

/** A lathe with its seam welded, so the surface shades smoothly all the way round. */
function lathe(points, segments) {
    let g = new LatheGeometry(points, segments);
    g.deleteAttribute("uv");
    g.deleteAttribute("normal");
    g = mergeVertices(g, 1e-5);
    return g;
}

const smooth = (x) => x * x * (3 - 2 * x);

/**
 * A limb as a lathe: rounded at both ends, tapering from r0 to r1 with a muscle belly of
 * `belly` metres peaking at `at` along its length. The base sits at y = 0, the tip at y = len.
 */
function limbGeometry(len, r0, r1, belly = 0, at = 0.35) {
    const pts = [];
    const cap = 7;
    for (let i = 0; i <= cap; i += 1) {
        const a = -Math.PI / 2 + (i / cap) * (Math.PI / 2);
        pts.push(new Vector2(Math.max(0.0005, r0 * Math.cos(a)), r0 * Math.sin(a)));
    }
    const body = 16;
    for (let i = 1; i < body; i += 1) {
        const t = i / body;
        const s = t < at ? smooth(t / at) : smooth((1 - t) / (1 - at));
        pts.push(new Vector2(r0 + (r1 - r0) * t + belly * s, t * len));
    }
    for (let i = 0; i <= cap; i += 1) {
        const a = (i / cap) * (Math.PI / 2);
        pts.push(new Vector2(Math.max(0.0005, r1 * Math.cos(a)), len + r1 * Math.sin(a)));
    }
    const g = lathe(pts, 28);
    g.computeVertexNormals();
    return g;
}

/** The trunk from the hip line (y = 0) to the shoulder line (y = 0.5), as half-widths. */
function torsoGeometry() {
    const profile = [
        [0.0, -0.115],
        [0.07, -0.108],
        [0.122, -0.082],
        [0.15, -0.035],
        [0.158, 0.02],
        [0.15, 0.08],
        [0.132, 0.16],
        [0.13, 0.21],
        [0.142, 0.28],
        [0.158, 0.35],
        [0.17, 0.41],
        [0.172, 0.455],
        [0.162, 0.49],
        [0.13, 0.528],
        [0.085, 0.556],
        [0.04, 0.566],
        [0.0, 0.568],
    ].map(([r, y]) => new Vector2(Math.max(0.0005, r), y));
    const g = lathe(profile, 36);
    // Flatten front to back, and push the chest a little forward of the spine.
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i += 1) {
        const y = pos.getY(i);
        let z = pos.getZ(i) * 0.6;
        const chest = Math.max(0, 1 - Math.abs(y - 0.38) / 0.16);
        if (z > 0) z *= 1 + 0.22 * chest;
        const glute = Math.max(0, 1 - Math.abs(y + 0.01) / 0.1);
        if (z < 0) z *= 1 + 0.18 * glute;
        pos.setZ(i, z);
    }
    g.computeVertexNormals();
    return g;
}

/** Limbs: landmark from, landmark to, radius at each end, belly and where it peaks. */
const LIMBS = [
    [11, 13, 0.056, 0.041, 0.012, 0.3],
    [12, 14, 0.056, 0.041, 0.012, 0.3],
    [13, 15, 0.041, 0.03, 0.009, 0.25],
    [14, 16, 0.041, 0.03, 0.009, 0.25],
    [15, 19, 0.03, 0.022, 0.004, 0.5],
    [16, 20, 0.03, 0.022, 0.004, 0.5],
    [23, 25, 0.082, 0.052, 0.016, 0.3],
    [24, 26, 0.082, 0.052, 0.016, 0.3],
    [25, 27, 0.05, 0.033, 0.017, 0.28],
    [26, 28, 0.05, 0.033, 0.017, 0.28],
    [29, 31, 0.034, 0.026, 0.004, 0.4],
    [30, 32, 0.034, 0.026, 0.004, 0.4],
];

const BONE_PAIRS = [
    [11, 12], [11, 23], [12, 24], [23, 24],
    [11, 13], [13, 15], [12, 14], [14, 16],
    [15, 19], [16, 20],
    [23, 25], [25, 27], [24, 26], [26, 28],
    [27, 29], [29, 31], [27, 31], [28, 30], [30, 32], [28, 32],
    [0, 7], [0, 8],
];

/* ---------- textures ---------- */

function radialTexture(stops, size = 256) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    for (const [at, color] of stops) g.addColorStop(at, color);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    return t;
}

/* ---------- frames ---------- */

const v = new Vector3();

/** Landmarks of one frame in scene space, standing on y = 0. */
function toScene(world, out) {
    let low = -Infinity;
    for (const q of world) low = Math.max(low, q.y);
    // The lowest landmark is the middle of a foot or hand, so lift by that part's thickness.
    for (let i = 0; i < 33; i += 1) out[i].set(world[i].x, low - world[i].y + 0.027, -world[i].z);
    return out;
}

function buildMove(id) {
    const move = MOVES[id] ?? MOVES.squat;
    const frames = animate(move.keys(), { fps: 30, noise: 0, seed: 5 });
    const span = frames[frames.length - 1].t + 1000 / 30;
    return { id, move, frames, span, exercise: getExercise(id) };
}

/* ---------- the stage ---------- */

/**
 * Mount a stage on a canvas.
 * @param {HTMLCanvasElement} canvas
 * @param {object} o
 * @param {string} [o.move] starting exercise id from MOVES
 * @param {boolean} [o.interactive] drag to turn the figure
 * @param {number} [o.shift] fraction of the width to move the figure right, on wide screens
 * @param {number} [o.lift] fraction of the height to move the figure down, on narrow screens
 * @param {number} [o.narrowShift] fraction of the width to move the figure right, on narrow screens
 * @param {(state: object) => void} [o.onState] rep count, progress and the measured angle
 * @param {(state: object) => void} [o.onFrame] screen position of the measured joint, per frame
 */
export function createStage(canvas, o = {}) {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "default" });
    renderer.setClearColor(BG, 0);
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = LOW_POWER ? PCFShadowMap : PCFSoftShadowMap;

    const scene = new Scene();
    scene.fog = new Fog(BG, 6.5, 13);
    const pmrem = new PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04, 0.1, 100, { size: LOW_POWER ? 128 : 256 }).texture;
    pmrem.dispose();
    scene.environment = envTex;
    scene.environmentIntensity = 0.22;

    const camera = new PerspectiveCamera(26, 1, 0.1, 40);

    /* Lights: one warm key lamp high on the left, a cool accent rim behind, a little fill. */
    scene.add(new HemisphereLight(0x9aa8b6, 0x0c0c0d, 0.45));
    const key = new DirectionalLight(0xfff1e2, 2.6);
    key.position.set(-2.4, 4.6, 3.2);
    key.castShadow = true;
    key.shadow.mapSize.set(LOW_POWER ? 1024 : 2048, LOW_POWER ? 1024 : 2048);
    key.shadow.camera.left = -1.6;
    key.shadow.camera.right = 1.6;
    key.shadow.camera.top = 2.2;
    key.shadow.camera.bottom = -1.2;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 12;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    key.shadow.radius = 5;
    scene.add(key);
    const rim = new DirectionalLight(ACCENT, 3.2);
    rim.position.set(2.8, 2.6, -3.4);
    scene.add(rim);
    const rim2 = new DirectionalLight(0xbcd6ea, 0.9);
    rim2.position.set(-3, 1.4, -2.6);
    scene.add(rim2);
    const fill = new DirectionalLight(0xdfe6ee, 0.35);
    fill.position.set(3, 1.2, 3);
    scene.add(fill);

    /* Floor: matte, takes the shadow, lit by a pool under the lamp, with capture-volume marks. */
    const floor = new Mesh(new PlaneGeometry(30, 30), new MeshStandardMaterial({ color: 0x18181a, roughness: 0.92, metalness: 0 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    const pool = new Mesh(
        new CircleGeometry(2.6, 64),
        new MeshBasicMaterial({
            map: radialTexture([
                [0, "rgba(255,246,236,0.16)"],
                [0.45, "rgba(255,246,236,0.06)"],
                [1, "rgba(255,246,236,0)"],
            ]),
            transparent: true,
            depthWrite: false,
        }),
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.002;
    // Floor decals draw before the body, which is transparent in the see-through view.
    pool.renderOrder = -3;
    scene.add(pool);
    const ring = new Mesh(
        new RingGeometry(1.18, 1.186, 128),
        new MeshBasicMaterial({ color: 0xededed, transparent: true, opacity: 0.09, depthWrite: false }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.003;
    ring.renderOrder = -3;
    scene.add(ring);
    const ticks = [];
    for (let i = 0; i < 4; i += 1) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const p0 = [Math.cos(a) * 1.1, 0.004, Math.sin(a) * 1.1];
        const p1 = [Math.cos(a) * 1.28, 0.004, Math.sin(a) * 1.28];
        ticks.push(...p0, ...p1);
    }
    const tickGeo = new BufferGeometry();
    tickGeo.setAttribute("position", new BufferAttribute(new Float32Array(ticks), 3));
    const tickLines = new LineSegments(tickGeo, new LineBasicMaterial({ color: 0xededed, transparent: true, opacity: 0.22 }));
    tickLines.renderOrder = -3;
    scene.add(tickLines);

    /* The figure. */
    const figure = new Group();
    scene.add(figure);
    const skin = new MeshPhysicalMaterial({
        color: 0xc3c8ce,
        roughness: 0.5,
        metalness: 0,
        clearcoat: 0.3,
        clearcoatRoughness: 0.55,
        sheen: 0.5,
        sheenRoughness: 0.7,
        sheenColor: new Color(0x9fb8cc),
        transparent: true,
        opacity: 1,
    });
    // In the see-through view a depth-only copy of the body draws first, so the faint skin
    // shows only its front surface instead of every overlapping part.
    const depthOnly = new MeshBasicMaterial({ colorWrite: false, transparent: true });
    const parts = [];
    const addPart = (geo) => {
        const m = new Mesh(geo, skin);
        m.castShadow = true;
        m.receiveShadow = true;
        const pre = new Mesh(geo, depthOnly);
        pre.renderOrder = -2;
        pre.visible = false;
        m.add(pre);
        figure.add(m);
        parts.push(m);
        return m;
    };
    const limbs = LIMBS.map(([a, b, r0, r1, belly, at]) => ({ a, b, mesh: addPart(limbGeometry(1, r0, r1, belly, at)), r0, r1, belly, at, len: 1 }));
    const torso = addPart(torsoGeometry());
    const neck = addPart(limbGeometry(1, 0.058, 0.05, 0, 0.5));
    // Deltoids: the cap of each shoulder, wider than the arm below it.
    const delts = [11, 12].map((i) => {
        const m = addPart(new SphereGeometry(0.064, 28, 20));
        m.scale.set(1, 0.92, 0.88);
        return { i, m };
    });
    const headGeo = new SphereGeometry(0.106, 48, 32);
    {
        // An egg: fuller at the crown and the back of the skull, narrower toward the chin.
        const pos = headGeo.attributes.position;
        for (let i = 0; i < pos.count; i += 1) {
            const x = pos.getX(i);
            const y = pos.getY(i);
            const z = pos.getZ(i);
            const low = Math.max(0, -y / 0.1);
            pos.setXYZ(i, x * (0.8 - 0.14 * low), y * 1.08, z * (0.94 - 0.06 * low) + 0.022 * low * low);
        }
        headGeo.computeVertexNormals();
    }
    const head = addPart(headGeo);

    /* Tracked points and bones, shown in "what the camera sees". */
    const dotGeo = new SphereGeometry(0.017, 12, 8);
    const dotMat = new MeshBasicMaterial({ color: 0xf4f6f8, transparent: true, opacity: 0, depthTest: false });
    const dots = new InstancedMesh(dotGeo, dotMat, 33);
    dots.instanceMatrix.setUsage(DynamicDrawUsage);
    dots.renderOrder = 3;
    figure.add(dots);
    const boneGeo = new BufferGeometry();
    const bonePos = new Float32Array(BONE_PAIRS.length * 6);
    boneGeo.setAttribute("position", new BufferAttribute(bonePos, 3).setUsage(DynamicDrawUsage));
    const boneMat = new LineBasicMaterial({ color: 0xbfd9ec, transparent: true, opacity: 0, depthTest: false });
    const bones = new LineSegments(boneGeo, boneMat);
    bones.renderOrder = 2;
    bones.frustumCulled = false;
    figure.add(bones);

    /* The measured angle: an arc at the joint. */
    const ARC_N = 40;
    const arcGeo = new BufferGeometry();
    const arcPos = new Float32Array(ARC_N * 3);
    arcGeo.setAttribute("position", new BufferAttribute(arcPos, 3).setUsage(DynamicDrawUsage));
    const arcMat = new LineBasicMaterial({ color: ACCENT, transparent: true, opacity: 0, depthTest: false });
    const arc = new Line(arcGeo, arcMat);
    arc.renderOrder = 4;
    arc.frustumCulled = false;
    figure.add(arc);
    const jointDot = new Mesh(new SphereGeometry(0.026, 16, 12), new MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0, depthTest: false }));
    jointDot.renderOrder = 5;
    figure.add(jointDot);

    /* ---------- state ---------- */

    const P = Array.from({ length: 33 }, () => new Vector3());
    const up = new Vector3(0, 1, 0);
    const q = new Quaternion();
    const m4 = new Matrix4();
    const tmpA = new Vector3();
    const tmpB = new Vector3();
    const tmpC = new Vector3();

    let data = buildMove(o.move ?? "squat");
    let counter = new RepCounter(data.exercise);
    let lap = -1;
    let lastIndex = -1;
    let clock = 0;
    let lastNow = null;
    let turn = data.move.turn;
    let turnTarget = turn;

    const view = {
        xray: 0,
        angle: 0,
        az: 0.52,
        el: 0.2,
        dist: 5.6,
        target: new Vector3(0, 0.82, 0),
        shift: o.shift ?? 0,
    };
    const goal = { ...view, target: view.target.clone() };
    let drag = 0;
    let dragVel = 0;

    function fitLimbs() {
        // Bone lengths are fixed in the synthetic skeleton, so each limb is sized once per move.
        toScene(data.frames[0].world, P);
        for (const l of limbs) {
            const len = P[l.a].distanceTo(P[l.b]);
            if (Math.abs(len - l.len) > 1e-4) {
                l.mesh.geometry.dispose();
                l.mesh.geometry = limbGeometry(len, l.r0, l.r1, l.belly, l.at);
                l.mesh.children[0].geometry = l.mesh.geometry;
                l.len = len;
            }
        }
    }
    fitLimbs();

    function placeLimb(mesh, a, b) {
        tmpA.subVectors(b, a).normalize();
        q.setFromUnitVectors(up, tmpA);
        mesh.position.copy(a);
        mesh.quaternion.copy(q);
    }

    function pose(world) {
        toScene(world, P);
        for (const l of limbs) placeLimb(l.mesh, P[l.a], P[l.b]);

        // Trunk frame: up from hips to shoulders, left across the shoulders, forward from both.
        const hipMid = tmpA.addVectors(P[23], P[24]).multiplyScalar(0.5);
        const shMid = tmpB.addVectors(P[11], P[12]).multiplyScalar(0.5);
        const U = new Vector3().subVectors(shMid, hipMid);
        const trunkLen = U.length();
        U.normalize();
        const L = new Vector3().subVectors(P[11], P[12]);
        L.sub(tmpC.copy(U).multiplyScalar(L.dot(U))).normalize();
        const F = new Vector3().crossVectors(L, U).normalize();
        m4.makeBasis(L, U, F);
        torso.position.copy(hipMid);
        torso.quaternion.setFromRotationMatrix(m4);
        torso.scale.set(1, trunkLen / 0.5, 1);

        const neckBase = tmpC.copy(shMid).addScaledVector(U, -0.02);
        const earMid = new Vector3().addVectors(P[7], P[8]).multiplyScalar(0.5);
        const headC = earMid.clone().addScaledVector(U, 0.035).addScaledVector(F, 0.01);
        placeLimb(neck, neckBase, earMid.clone().addScaledVector(U, -0.02));
        neck.scale.set(1, 1, 1);
        const nl = neckBase.distanceTo(earMid) - 0.02;
        neck.scale.y = Math.max(0.05, nl);
        for (const d of delts) {
            d.m.position.copy(P[d.i]).addScaledVector(U, -0.012);
            d.m.quaternion.copy(torso.quaternion);
        }
        head.position.copy(headC);
        // People keep their eyes up when the trunk leans, so the head tips back toward level.
        const hu = new Vector3().copy(U).lerp(up, U.y > 0.2 ? 0.55 : 0).normalize();
        const hf = new Vector3().crossVectors(L, hu).normalize();
        head.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(L, hu, hf));

        for (let i = 0; i < 33; i += 1) {
            m4.makeTranslation(P[i].x, P[i].y, P[i].z);
            dots.setMatrixAt(i, m4);
        }
        dots.instanceMatrix.needsUpdate = true;
        BONE_PAIRS.forEach(([a, b], k) => {
            bonePos.set([P[a].x, P[a].y, P[a].z, P[b].x, P[b].y, P[b].z], k * 6);
        });
        boneGeo.attributes.position.needsUpdate = true;

        // The measured angle, drawn as an arc in the plane of the three joints.
        const [ia, ib, ic] = data.move.joint;
        const A = P[ia];
        const B = P[ib];
        const C = P[ic];
        const da = new Vector3().subVectors(A, B).normalize();
        const dc = new Vector3().subVectors(C, B).normalize();
        const ang = Math.acos(Math.min(1, Math.max(-1, da.dot(dc))));
        const axis = new Vector3().crossVectors(da, dc);
        if (axis.lengthSq() < 1e-8) axis.set(0, 0, 1);
        axis.normalize();
        const r = 0.13;
        for (let i = 0; i < ARC_N; i += 1) {
            const t = (i / (ARC_N - 1)) * ang;
            const d = da.clone().applyAxisAngle(axis, t);
            arcPos.set([B.x + d.x * r, B.y + d.y * r, B.z + d.z * r], i * 3);
        }
        arcGeo.attributes.position.needsUpdate = true;
        jointDot.position.copy(B);
        return Math.round((ang * 180) / Math.PI);
    }

    /* ---------- sizing ---------- */

    let W = 0;
    let H = 0;
    let dprCap = LOW_POWER ? 1.5 : 2;
    let slow = 0;
    let fast = 0;
    /** Drop resolution, then soft shadows, when frames run long; never raise it back mid-visit. */
    function adapt(ms) {
        if (ms > 34) slow += 1;
        else if (ms < 20) fast += 1;
        if (slow + fast < 45) return;
        if (slow > 30 && dprCap > 1) {
            dprCap = Math.max(1, dprCap - 0.5);
            W = 0;
        } else if (slow > 30 && key.shadow.mapSize.x > 1024) {
            key.shadow.mapSize.set(1024, 1024);
            key.shadow.map?.dispose();
            key.shadow.map = null;
        }
        slow = 0;
        fast = 0;
    }
    function resize() {
        const rect = canvas.getBoundingClientRect();
        const w = Math.max(1, Math.round(rect.width));
        const h = Math.max(1, Math.round(rect.height));
        if (w === W && h === H) return;
        W = w;
        H = h;
        renderer.setPixelRatio(Math.min(dprCap, window.devicePixelRatio || 1));
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
    }

    function placeCamera() {
        const t = view.target;
        const az = view.az;
        camera.position.set(t.x + Math.sin(az) * Math.cos(view.el) * view.dist, t.y + Math.sin(view.el) * view.dist, t.z + Math.cos(az) * Math.cos(view.el) * view.dist);
        camera.lookAt(t);
        // Move the image sideways without changing perspective, so text can sit beside the figure.
        const s = W >= 900 ? view.shift : (o.narrowShift ?? 0);
        const lift = W < 900 ? (o.lift ?? 0) : 0;
        if (s || lift) camera.setViewOffset(W, H, -W * s, -H * lift, W, H);
        else camera.clearViewOffset();
    }

    /* ---------- interaction ---------- */

    let pointer = null;
    const onDown = (e) => {
        if (!o.interactive) return;
        pointer = { x: e.clientX, id: e.pointerId };
        canvas.setPointerCapture?.(e.pointerId);
        canvas.classList.add("dragging");
    };
    const onMove = (e) => {
        if (!pointer || e.pointerId !== pointer.id) return;
        const dx = e.clientX - pointer.x;
        pointer.x = e.clientX;
        dragVel = (dx / Math.max(320, W)) * 4;
        drag += dragVel;
    };
    const onUp = () => {
        pointer = null;
        canvas.classList.remove("dragging");
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);

    /* ---------- loop ---------- */

    let raf = 0;
    let visible = false;
    let held = false;
    let lastAngle = null;

    function step(dt) {
        clock += dt;
        const elapsed = clock;
        const thisLap = Math.floor(elapsed / data.span);
        const i = Math.min(data.frames.length - 1, Math.floor(((elapsed % data.span) / data.span) * data.frames.length));
        if (thisLap !== lap) {
            lap = thisLap;
            lastIndex = -1;
            counter = new RepCounter(data.exercise);
        }
        // Feed every frame since the last paint so the count never depends on the frame rate.
        let r = null;
        if (i < lastIndex) lastIndex = -1;
        for (let k = lastIndex + 1; k <= i; k += 1) {
            const f = data.frames[k];
            r = counter.update(new Pose(f.image, f.world, { aspect: 1 }), lap * data.span + f.t);
        }
        lastIndex = i;
        const angle = pose(data.frames[i].world);
        if (r && o.onState) o.onState({ reps: r.reps, progress: r.progress ?? 0, angle, move: data.id, label: data.move.label });
        else if (o.onState && angle !== lastAngle) o.onState({ reps: counter.reps.length, angle, move: data.id, label: data.move.label });
        lastAngle = angle;
    }

    function frame(now) {
        // High refresh screens draw every other frame: the motion is 30 fps data, so 60 is plenty.
        if (lastNow != null && now - lastNow < 10) {
            raf = requestAnimationFrame(frame);
            return;
        }
        const raw = lastNow == null ? 16 : now - lastNow;
        // Keep real time on slow devices, but don't leap after a stall or a background tab.
        const dt = Math.min(250, raw);
        lastNow = now;
        adapt(raw);
        resize();
        if (!reduced && !held) step(dt);

        // Ease the view toward its goal.
        const k = 1 - Math.pow(0.0025, dt / 1000);
        for (const key of ["xray", "angle", "az", "el", "dist", "shift"]) view[key] += (goal[key] - view[key]) * k;
        view.target.lerp(goal.target, k);
        if (!pointer) {
            drag *= Math.pow(0.08, dt / 1000);
            if (Math.abs(drag) < 1e-4) drag = 0;
        }
        turn += (turnTarget + drag - turn) * Math.min(1, k * 1.4);
        figure.rotation.y = turn;

        skin.opacity = 1 - 0.8 * view.xray;
        skin.transparent = view.xray > 0.002;
        for (const p of parts) p.children[0].visible = skin.transparent;
        dotMat.opacity = view.xray;
        boneMat.opacity = view.xray * 0.7;
        arcMat.opacity = view.angle;
        jointDot.material.opacity = view.angle;
        for (const p of parts) p.castShadow = view.xray < 0.7;

        placeCamera();
        renderer.render(scene, camera);

        if (o.onFrame) {
            jointDot.getWorldPosition(v).project(camera);
            o.onFrame({ x: ((v.x + 1) / 2) * W, y: ((1 - v.y) / 2) * H, angle: lastAngle, show: view.angle });
        }
        if (visible) raf = requestAnimationFrame(frame);
    }

    // Compile shaders off the main thread where the browser can, before the first frame.
    let ready = false;
    const whenReady = Promise.resolve(renderer.compileAsync ? renderer.compileAsync(scene, camera) : null)
        .catch(() => {})
        .then(() => {
            ready = true;
            resize();
            placeCamera();
            renderer.render(scene, camera);
            if (visible) start();
        });

    function start() {
        if (raf || !ready) return;
        lastNow = null;
        raf = requestAnimationFrame(frame);
    }
    function stop() {
        cancelAnimationFrame(raf);
        raf = 0;
    }

    const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting && !document.hidden;
        if (visible) start();
        else stop();
    });
    io.observe(canvas);
    const onVis = () => {
        visible = !document.hidden && canvas.getBoundingClientRect().bottom > 0;
        if (visible) start();
        else stop();
    };
    document.addEventListener("visibilitychange", onVis);
    const ro = new ResizeObserver(() => {
        if (!raf && ready) {
            resize();
            placeCamera();
            renderer.render(scene, camera);
        }
    });
    ro.observe(canvas);

    if (reduced) {
        // One frame near the bottom of a rep, nothing moving.
        const f = data.frames[Math.floor(data.frames.length * 0.16)];
        lastAngle = pose(f.world);
    } else pose(data.frames[0].world);

    return {
        /** Resolves once shaders are compiled and the first frame is drawn. */
        ready: whenReady,
        setMove(id) {
            if (!MOVES[id] || id === data.id) return;
            data = buildMove(id);
            fitLimbs();
            counter = new RepCounter(data.exercise);
            clock = 0;
            lap = -1;
            lastIndex = -1;
            turnTarget = data.move.turn;
            if (o.frameMoves) {
                const f = data.move.frame ?? { dist: 5.6, target: [0, 0.82, 0] };
                goal.dist = f.dist;
                goal.target.set(...f.target);
            }
            if (reduced) {
                lastAngle = pose(data.frames[Math.floor(data.frames.length * 0.16)].world);
                start();
            }
            o.onState?.({ reps: 0, progress: 0, angle: lastAngle, move: id, label: data.move.label });
        },
        /** Move the camera and the overlays. Any key left out keeps its value. */
        setView(next) {
            for (const [k2, val] of Object.entries(next)) {
                if (k2 === "target") goal.target.set(...val);
                else if (k2 in goal) goal[k2] = val;
            }
            if (reduced) start();
        },
        jump() {
            Object.assign(view, { ...goal, target: view.target.copy(goal.target) });
        },
        get move() {
            return data.id;
        },
        /** Jump the move to a time in ms, settle the view and draw once. For stills and tests. */
        seek(ms, hold = false) {
            held = hold;
            clock = Math.max(0, ms - 16);
            lap = -1;
            lastIndex = -1;
            step(16);
            Object.assign(view, { ...goal, target: view.target.copy(goal.target) });
            turn = turnTarget;
            figure.rotation.y = turn;
            resize();
            placeCamera();
            renderer.render(scene, camera);
        },
        dispose() {
            stop();
            io.disconnect();
            ro.disconnect();
            document.removeEventListener("visibilitychange", onVis);
            canvas.removeEventListener("pointerdown", onDown);
            canvas.removeEventListener("pointermove", onMove);
            canvas.removeEventListener("pointerup", onUp);
            canvas.removeEventListener("pointercancel", onUp);
            scene.traverse((obj) => {
                obj.geometry?.dispose?.();
                const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
                mats.forEach((mat) => {
                    mat.map?.dispose?.();
                    mat.dispose?.();
                });
            });
            envTex.dispose();
            renderer.dispose();
        },
    };
}

/** True when this browser can draw the stage. */
export function canUseWebGL() {
    try {
        const c = document.createElement("canvas");
        return !!(window.WebGL2RenderingContext && c.getContext("webgl2"));
    } catch {
        return false;
    }
}
