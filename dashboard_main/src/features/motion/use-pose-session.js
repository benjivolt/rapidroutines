import { useCallback, useEffect, useRef, useState } from "react";
import { PoseStabilizer } from "@motion/stabilizer.js";
import { getPoseLandmarker } from "./pose-landmarker";
import { containRect, drawDemoBackdrop, drawSkeleton, fitCanvas } from "./draw";

const CAMERA_ERRORS = {
    NotAllowedError: "Camera access was blocked. Allow the camera in your browser's site settings, then try again.",
    NotFoundError: "No camera was found. Connect a webcam, or upload a video instead.",
    NotReadableError: "Your camera is being used by another app. Close it and try again.",
    OverconstrainedError: "This camera does not support the requested settings. Try switching cameras.",
    SecurityError: "The camera needs a secure (https) connection.",
};

// Auto quality: start on the full model where the device can likely afford it, and drop to the
// lite model if detection takes longer than a frame budget (median over a short window).
const SLOW_MS = 38;
const WINDOW = 45;
const median = (xs) => {
    const s = [...xs].sort((a, b) => a - b);
    return s[s.length >> 1];
};
const startQuality = () => {
    const cores = navigator.hardwareConcurrency || 4;
    const memory = navigator.deviceMemory || 8;
    const touch = window.matchMedia?.("(pointer: coarse)")?.matches;
    return cores >= 6 && memory >= 4 && !touch ? "accurate" : "fast";
};

/**
 * Runs pose detection on a camera stream, an uploaded video, or synthetic demo frames, and
 * calls onFrame({ image, world, aspect, t }) for every new frame. Landmarks are cleaned by
 * PoseStabilizer first (spike rejection, gap hold, bone lengths, smoothing), so the overlay and
 * the counters see the same steady skeleton. onFrame may return { faults: string[] } to colour
 * body regions in the overlay.
 *
 * quality: "auto" (default) picks the model from the device and measured speed; "fast" or
 * "accurate" pins it.
 */
export function usePoseSession({ onFrame, quality = "auto" }) {
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const onFrameRef = useRef(onFrame);
    const cancelRef = useRef(() => {});
    const stabRef = useRef(new PoseStabilizer());
    const streamRef = useRef(null);
    const urlRef = useRef(null);
    const sourceRef = useRef("none");
    const fpsRef = useRef({ n: 0, t0: 0 });
    const [status, setStatus] = useState("idle");
    const [error, setError] = useState(null);
    const [source, setSource] = useState("none");
    const [fps, setFps] = useState(0);
    const [delegate, setDelegate] = useState(null);
    const [mirrored, setMirrored] = useState(true);
    const [facing, setFacing] = useState("user");
    const [model, setModel] = useState(null);

    onFrameRef.current = onFrame;

    const tickFps = () => {
        const f = fpsRef.current;
        const now = performance.now();
        f.n += 1;
        if (now - f.t0 >= 1000) {
            setFps(Math.round((f.n * 1000) / (now - f.t0)));
            f.n = 0;
            f.t0 = now;
        }
    };

    const stop = useCallback(() => {
        cancelRef.current();
        cancelRef.current = () => {};
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        if (urlRef.current) URL.revokeObjectURL(urlRef.current);
        urlRef.current = null;
        const v = videoRef.current;
        if (v) {
            v.pause();
            v.removeAttribute("src");
            v.srcObject = null;
        }
        sourceRef.current = "none";
        setSource("none");
        setStatus("idle");
        setFps(0);
        const c = canvasRef.current;
        c?.getContext("2d")?.clearRect(0, 0, c.width, c.height);
    }, []);

    useEffect(() => stop, [stop]);

    const runVideoLoop = useCallback((initial, useMediaTime, pinned) => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");
        const stab = stabRef.current;
        stab.reset();
        let landmarker = initial;
        let lastMediaTime = -1;
        let tOffset = 0;
        let lastT = 0;
        let stopped = false;
        let switching = false;
        const times = [];
        let warm = 0;
        // requestVideoFrameCallback fires once per decoded frame, so no frame is detected twice
        // and none waits for the next paint; requestAnimationFrame is the fallback.
        const rvfc = typeof video.requestVideoFrameCallback === "function";
        let handle = 0;
        const schedule = () => {
            handle = rvfc ? video.requestVideoFrameCallback(loop) : requestAnimationFrame(loop);
        };
        cancelRef.current = () => {
            stopped = true;
            if (rvfc) video.cancelVideoFrameCallback?.(handle);
            else cancelAnimationFrame(handle);
        };
        const maybeDowngrade = (ms) => {
            if (pinned || switching || landmarker.quality !== "accurate") return;
            if ((warm += 1) < 15) return; // the first frames include GPU warm-up
            times.push(ms);
            if (times.length < WINDOW) return;
            if (median(times) > SLOW_MS) {
                switching = true;
                getPoseLandmarker("fast")
                    .then((lm) => {
                        if (stopped) return;
                        lm.quality = "fast";
                        landmarker = lm;
                        setDelegate(lm.delegate);
                        setModel("fast");
                    })
                    .catch(() => {})
                    .finally(() => {
                        switching = false;
                    });
            }
            times.length = 0;
        };
        function loop() {
            if (stopped) return;
            schedule();
            if (video.readyState < 2 || video.currentTime === lastMediaTime) return;
            if (useMediaTime && video.currentTime < lastMediaTime) tOffset = lastT + 100; // looped or seeked back
            lastMediaTime = video.currentTime;
            const now = performance.now();
            let result;
            try {
                result = landmarker.detectForVideo(video, now);
            } catch {
                return;
            }
            maybeDowngrade(performance.now() - now);
            const t = useMediaTime ? tOffset + video.currentTime * 1000 : now;
            lastT = t;
            fitCanvas(canvas);
            const aspect = video.videoWidth / video.videoHeight;
            const rect = containRect(canvas.width, canvas.height, aspect);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            const raw = result.landmarks?.[0];
            if (raw) {
                const { image, world } = stab.process(raw, result.worldLandmarks?.[0], t, aspect);
                const overlay = onFrameRef.current?.({ image, world, aspect, t }) || null;
                drawSkeleton(ctx, image, rect, { faults: overlay?.faults });
            } else {
                stab.reset();
                onFrameRef.current?.({ image: null, world: null, aspect, t });
            }
            tickFps();
        }
        schedule();
    }, []);

    const prepare = async () => {
        stop();
        setError(null);
        setStatus("loading");
        const want = quality === "auto" ? startQuality() : quality;
        const landmarker = await getPoseLandmarker(want);
        landmarker.quality = want;
        setDelegate(landmarker.delegate);
        setModel(want);
        return landmarker;
    };

    const startCamera = useCallback(
        async (wantFacing = facing) => {
            try {
                if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error("unsupported"), { name: "NotSupported" });
                const landmarkerPromise = prepare();
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: wantFacing, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } },
                    audio: false,
                });
                const landmarker = await landmarkerPromise;
                streamRef.current = stream;
                const video = videoRef.current;
                video.srcObject = stream;
                video.muted = true;
                await video.play();
                setFacing(wantFacing);
                setMirrored(wantFacing === "user");
                sourceRef.current = "camera";
                setSource("camera");
                setStatus("running");
                runVideoLoop(landmarker, false, quality !== "auto");
            } catch (err) {
                stop();
                setStatus("error");
                setError(
                    CAMERA_ERRORS[err?.name] ||
                        (err?.name === "NotSupported"
                            ? "This browser cannot use the camera. Try Chrome, Edge, Safari or Firefox."
                            : "Could not start the camera or load the pose model. Check your connection and try again."),
                );
            }
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [facing, quality, runVideoLoop, stop],
    );

    const startFile = useCallback(
        async (file) => {
            try {
                const landmarker = await prepare();
                const video = videoRef.current;
                urlRef.current = URL.createObjectURL(file);
                video.srcObject = null;
                video.src = urlRef.current;
                video.muted = true;
                video.loop = false;
                await video.play();
                setMirrored(false);
                sourceRef.current = "file";
                setSource("file");
                setStatus("running");
                runVideoLoop(landmarker, true, quality !== "auto");
            } catch {
                stop();
                setStatus("error");
                setError("Could not play that video. Try an MP4 or WebM file.");
            }
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [quality, runVideoLoop, stop],
    );

    /** Play synthetic frames ({ t, image, world }) in real time, looping. No camera needed. */
    const startDemo = useCallback(
        (frames) => {
            stop();
            setError(null);
            if (!frames?.length) return;
            const canvas = canvasRef.current;
            const ctx = canvas.getContext("2d");
            const span = frames.at(-1).t + 33;
            const start = performance.now();
            const stab = stabRef.current;
            stab.reset();
            let handle = 0;
            let lastIndex = -1;
            let lastLoop = 0;
            setMirrored(false);
            sourceRef.current = "demo";
            setSource("demo");
            setStatus("running");
            setDelegate(null);
            setModel(null);
            cancelRef.current = () => cancelAnimationFrame(handle);
            const loop = () => {
                handle = requestAnimationFrame(loop);
                const elapsed = performance.now() - start;
                const lap = Math.floor(elapsed / span);
                const i = Math.min(frames.length - 1, Math.floor(((elapsed % span) / span) * frames.length));
                if (lap !== lastLoop) {
                    lastLoop = lap;
                    lastIndex = -1;
                    stab.reset(); // demo looped
                }
                // Feed every frame since the last paint, so a slow or throttled tab sees the same
                // motion as a fast one; only the newest frame is drawn.
                let overlay = null;
                let shown = null;
                for (let k = Math.max(lastIndex + 1, i - 90); k <= i; k += 1) {
                    const f = frames[k];
                    const tt = lap * span + f.t;
                    const { image, world } = stab.process(f.image, f.world, tt, 1);
                    overlay = onFrameRef.current?.({ image, world, aspect: 1, t: tt }) || null;
                    shown = image;
                }
                lastIndex = Math.max(lastIndex, i);
                if (!shown) return;
                fitCanvas(canvas);
                drawDemoBackdrop(ctx, canvas.width, canvas.height);
                drawSkeleton(ctx, shown, containRect(canvas.width, canvas.height, 4 / 3), { faults: overlay?.faults });
                tickFps();
            };
            loop();
        },
        [stop],
    );

    const switchCamera = useCallback(() => startCamera(facing === "user" ? "environment" : "user"), [facing, startCamera]);

    return {
        videoRef,
        canvasRef,
        status,
        error,
        source,
        fps,
        delegate,
        model,
        mirrored,
        setMirrored,
        startCamera,
        startFile,
        startDemo,
        switchCamera,
        stop,
    };
}
