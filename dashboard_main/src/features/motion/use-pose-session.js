import { useCallback, useEffect, useRef, useState } from "react";
import { getPoseLandmarker } from "./pose-landmarker";
import { containRect, drawDemoBackdrop, drawSkeleton, fitCanvas } from "./draw";

const CAMERA_ERRORS = {
    NotAllowedError: "Camera access was blocked. Allow the camera in your browser's site settings, then try again.",
    NotFoundError: "No camera was found. Connect a webcam, or upload a video instead.",
    NotReadableError: "Your camera is being used by another app. Close it and try again.",
    OverconstrainedError: "This camera does not support the requested settings. Try switching cameras.",
    SecurityError: "The camera needs a secure (https) connection.",
};

/**
 * Runs pose detection on a camera stream, an uploaded video, or synthetic demo frames, and
 * calls onFrame({ image, world, aspect, t }) for every new frame. onFrame may return
 * { faults: string[] } to colour body regions in the overlay.
 */
export function usePoseSession({ onFrame, quality = "fast" }) {
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const onFrameRef = useRef(onFrame);
    const rafRef = useRef(0);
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
        cancelAnimationFrame(rafRef.current);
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

    const runVideoLoop = useCallback((landmarker, useMediaTime) => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");
        let lastMediaTime = -1;
        let tOffset = 0;
        let lastT = 0;
        const loop = () => {
            rafRef.current = requestAnimationFrame(loop);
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
            const t = useMediaTime ? tOffset + video.currentTime * 1000 : now;
            lastT = t;
            fitCanvas(canvas);
            const aspect = video.videoWidth / video.videoHeight;
            const rect = containRect(canvas.width, canvas.height, aspect);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            const image = result.landmarks?.[0];
            const world = result.worldLandmarks?.[0];
            let overlay = null;
            if (image) {
                overlay = onFrameRef.current?.({ image, world, aspect, t }) || null;
                drawSkeleton(ctx, image, rect, { faults: overlay?.faults });
            } else {
                onFrameRef.current?.({ image: null, world: null, aspect, t });
            }
            tickFps();
        };
        loop();
    }, []);

    const prepare = async () => {
        stop();
        setError(null);
        setStatus("loading");
        const landmarker = await getPoseLandmarker(quality);
        setDelegate(landmarker.delegate);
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
                runVideoLoop(landmarker, false);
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
                runVideoLoop(landmarker, true);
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
            setMirrored(false);
            sourceRef.current = "demo";
            setSource("demo");
            setStatus("running");
            setDelegate(null);
            const loop = () => {
                rafRef.current = requestAnimationFrame(loop);
                const elapsed = performance.now() - start;
                const local = elapsed % span;
                let i = Math.min(frames.length - 1, Math.floor((local / span) * frames.length));
                const f = frames[i];
                fitCanvas(canvas);
                drawDemoBackdrop(ctx, canvas.width, canvas.height);
                const rect = containRect(canvas.width, canvas.height, 4 / 3);
                const overlay = onFrameRef.current?.({ image: f.image, world: f.world, aspect: 1, t: elapsed }) || null;
                drawSkeleton(ctx, f.image, rect, { faults: overlay?.faults });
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
        mirrored,
        setMirrored,
        startCamera,
        startFile,
        startDemo,
        switchCamera,
        stop,
    };
}
