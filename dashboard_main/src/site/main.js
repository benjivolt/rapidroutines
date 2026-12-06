/**
 * Entry for the public site's 3D moments. It stays tiny: three.js and the stage load only
 * once the page has painted, and only where a stage is on the page.
 */

const idle = (fn) => (window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 1200 }) : setTimeout(fn, 200));

async function boot() {
    const hero = document.querySelector('[data-stage="hero"]');
    const scan = document.querySelector('[data-stage="scan"]');
    if (!hero && !scan) return;
    const { createStage, canUseWebGL } = await import("./stage3d.js");
    if (!canUseWebGL()) {
        document.documentElement.classList.add("no-webgl");
        return;
    }
    if (hero) mountHero(hero, createStage);
    if (scan) mountScan(scan, createStage);
}

function mountHero(root, createStage) {
    const canvas = root.querySelector("canvas");
    const reps = root.querySelector("[data-hud-reps]");
    const bar = root.querySelector("[data-hud-progress]");
    const angleEl = root.querySelector("[data-hud-angle]");
    const tag = root.querySelector("[data-angle-tag]");
    const chips = [...root.querySelectorAll("[data-move]")];
    const xray = root.querySelector("[data-xray]");
    const jointLabel = root.querySelector("[data-hud-joint]");
    let shown = -1;

    const stage = createStage(canvas, {
        move: "squat",
        interactive: true,
        frameMoves: true,
        shift: 0.2,
        lift: 0.03,
        narrowShift: 0.16,
        onState(s) {
            if (s.reps !== shown && reps) {
                shown = s.reps;
                reps.textContent = String(s.reps);
                reps.classList.remove("tick");
                void reps.offsetWidth;
                reps.classList.add("tick");
            }
            if (bar && s.progress != null) bar.style.transform = `scaleX(${Math.max(0, Math.min(1, s.progress))})`;
            if (angleEl && s.angle != null) angleEl.textContent = `${s.angle}°`;
        },
        onFrame(f) {
            if (!tag) return;
            tag.style.opacity = String(f.show);
            tag.style.transform = `translate(${Math.round(f.x + 14)}px, ${Math.round(f.y - 12)}px)`;
            if (f.angle != null) tag.textContent = `${f.angle}°`;
        },
    });
    stage.setView({ angle: 1 });
    stage.ready.then(() => root.classList.add("live"));

    for (const chip of chips) {
        chip.addEventListener("click", () => {
            for (const c of chips) c.setAttribute("aria-pressed", String(c === chip));
            if (jointLabel && chip.dataset.joint) jointLabel.textContent = chip.dataset.joint;
            shown = -1;
            stage.setMove(chip.dataset.move);
        });
    }
    if (xray) {
        xray.addEventListener("click", () => {
            const on = xray.getAttribute("aria-pressed") !== "true";
            xray.setAttribute("aria-pressed", String(on));
            stage.setView({ xray: on ? 1 : 0 });
        });
    }
}

/**
 * "What the camera sees": one sticky stage, four steps. Each step sets the camera and the
 * overlays; the stage eases between them.
 */
const SCAN_VIEWS = [
    { xray: 0, angle: 0, az: 0.7, el: 0.18, dist: 5.4, target: [0, 0.84, 0] },
    { xray: 1, angle: 0, az: 0.18, el: 0.1, dist: 4.9, target: [0, 0.86, 0] },
    { xray: 0.55, angle: 1, az: 1.1, el: 0.06, dist: 5.2, target: [0.05, 0.78, 0] },
    { xray: 0, angle: 0, az: -0.4, el: 0.26, dist: 6.2, target: [0, 0.9, 0] },
];
// On a phone the trace panel covers the lower part of the stage, so step 3 pulls back and keeps the knee above it.
const NARROW_VIEWS = { 2: { xray: 0.55, angle: 1, az: 1.1, el: 0.1, dist: 7, target: [0.05, 0.35, 0] } };
const scanView = (i, canvas) => (canvas.clientWidth < 600 && NARROW_VIEWS[i]) || SCAN_VIEWS[i];

function mountScan(root, createStage) {
    const canvas = root.querySelector("canvas");
    const steps = [...root.querySelectorAll("[data-step]")];
    const tag = root.querySelector("[data-angle-tag]");
    const trace = root.querySelector("[data-trace]");
    const reps = root.querySelector("[data-scan-reps]");
    const caption = root.querySelector(".scan-caption");
    const history = [];
    let active = -1;

    const ctx = trace?.getContext("2d");
    const drawTrace = () => {
        if (!ctx) return;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const w = trace.clientWidth;
        const h = trace.clientHeight;
        if (trace.width !== Math.round(w * dpr)) {
            trace.width = Math.round(w * dpr);
            trace.height = Math.round(h * dpr);
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        // Guides at the standing and the counted depth.
        const y = (deg) => 6 + ((180 - deg) / 120) * (h - 12);
        ctx.strokeStyle = "rgba(237,237,237,0.08)";
        ctx.setLineDash([2, 4]);
        for (const g of [160, 100]) {
            ctx.beginPath();
            ctx.moveTo(0, Math.round(y(g)) + 0.5);
            ctx.lineTo(w, Math.round(y(g)) + 0.5);
            ctx.stroke();
        }
        ctx.setLineDash([]);
        if (history.length < 2) return;
        ctx.strokeStyle = "#4a9fd4";
        ctx.lineWidth = 2;
        ctx.lineJoin = "round";
        ctx.beginPath();
        history.forEach((a, i) => {
            const x = (i / (MAX - 1)) * w;
            if (i) ctx.lineTo(x, y(a));
            else ctx.moveTo(x, y(a));
        });
        ctx.stroke();
    };
    const MAX = 150;

    let stage = null;
    const mount = () =>
        createStage(canvas, {
            move: "squat",
            onState(s) {
                if (reps) reps.textContent = String(s.reps ?? 0);
            },
            onFrame(f) {
                if (tag) {
                    tag.style.opacity = String(f.show);
                    tag.style.transform = `translate(${Math.round(f.x + 16)}px, ${Math.round(f.y - 12)}px)`;
                    if (f.angle != null) tag.textContent = `${f.angle}°`;
                }
                if (f.angle != null) {
                    history.push(f.angle);
                    if (history.length > MAX) history.shift();
                    if (active === 2) drawTrace();
                }
            },
        });

    const setStep = (i) => {
        if (i === active) return;
        active = i;
        root.dataset.active = String(i);
        steps.forEach((s, k) => s.classList.toggle("on", k === i));
        stage?.setView(scanView(i, canvas));
        // Phones show the active step's words under the pinned stage.
        if (caption && caption.offsetParent) {
            const src = steps[i];
            caption.querySelector(".step-n").textContent = String(i + 1);
            caption.querySelector("h3").textContent = src.querySelector("h3").textContent;
            caption.querySelector("p").textContent = src.querySelector("p").textContent;
            if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
                caption.animate(
                    [
                        { opacity: 0, transform: "translateY(8px)" },
                        { opacity: 1, transform: "none" },
                    ],
                    { duration: 360, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
                );
            }
        }
    };
    setStep(0);

    // The stage is built only when the section is about a screen away, so the page loads with one.
    const near = new IntersectionObserver(
        ([e]) => {
            if (!e.isIntersecting || stage) return;
            near.disconnect();
            stage = mount();
            stage.setView(scanView(Math.max(0, active), canvas));
            stage.jump();
        },
        { rootMargin: "100% 0px" },
    );
    near.observe(root);

    const io = new IntersectionObserver(
        (entries) => {
            for (const e of entries) if (e.isIntersecting) setStep(steps.indexOf(e.target));
        },
        { rootMargin: "-45% 0px -45% 0px" },
    );
    steps.forEach((s) => io.observe(s));
}

if (document.readyState === "complete") idle(boot);
else window.addEventListener("load", () => idle(boot), { once: true });
