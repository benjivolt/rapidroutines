import { useRef } from "react";
import PropTypes from "prop-types";
import { Camera, CameraOff, FlipHorizontal2, Loader2, PlayCircle, RefreshCw, SwitchCamera, Upload } from "lucide-react";
import { cn } from "@/utils/cn";

/**
 * Camera stage shared by RepBot, HoldBot and Mobility Scan. Shows the video with the skeleton
 * overlay, start options when idle, and a small toolbar while running. `hud` renders on top.
 */
export function PoseStage({ session, onDemo, hud, setupHint, className }) {
    const fileRef = useRef(null);
    const { videoRef, canvasRef, status, error, source, fps, delegate, model, mirrored, setMirrored } = session;
    const running = status === "running";

    return (
        <div className={cn("relative overflow-hidden rounded-2xl bg-black ring-1 ring-line-strong", className)}>
            <div className="relative aspect-[4/3] w-full sm:aspect-video">
                <video
                    ref={videoRef}
                    playsInline
                    muted
                    className={cn(
                        "absolute inset-0 h-full w-full object-contain transition-opacity duration-500",
                        source === "camera" || source === "file" ? "opacity-100" : "opacity-0",
                        mirrored && "-scale-x-100",
                    )}
                />
                <canvas
                    ref={canvasRef}
                    className={cn("absolute inset-0 h-full w-full", mirrored && "-scale-x-100")}
                    aria-hidden="true"
                />

                {running && hud}

                {status === "idle" && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 bg-[#0c0c0d] p-6 text-center animate-fade-in">
                        <StageFigure />
                        <div className="max-w-md">
                            <p className="text-base text-fg">{setupHint || "Step back until your whole body is in frame"}</p>
                        </div>
                        <div className="flex flex-wrap items-center justify-center gap-2">
                            <button type="button" onClick={() => session.startCamera()} className="btn-primary">
                                <Camera className="h-4 w-4" /> Start camera
                            </button>
                            <button type="button" onClick={() => fileRef.current?.click()} className="btn-glass">
                                <Upload className="h-4 w-4" /> Upload video
                            </button>
                            {onDemo && (
                                <button type="button" onClick={onDemo} className="btn-glass">
                                    <PlayCircle className="h-4 w-4" /> Demo
                                </button>
                            )}
                        </div>
                        <input
                            ref={fileRef}
                            type="file"
                            accept="video/*"
                            className="hidden"
                            onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) session.startFile(f);
                                e.target.value = "";
                            }}
                        />
                    </div>
                )}

                {status === "loading" && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/85 text-fg-2">
                        <Loader2 className="h-6 w-6 animate-spin text-fg-3" />
                        <p className="text-sm">Loading pose model</p>
                    </div>
                )}

                {status === "error" && (
                    <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/90 p-6 text-center">
                        <CameraOff className="h-8 w-8 text-negative" />
                        <p className="max-w-md text-sm text-fg-2">{error}</p>
                        <div className="flex gap-2">
                            <button type="button" onClick={() => session.startCamera()} className="btn-primary">
                                <RefreshCw className="h-4 w-4" /> Try again
                            </button>
                            {onDemo && (
                                <button type="button" onClick={onDemo} className="btn-glass">
                                    <PlayCircle className="h-4 w-4" /> Watch demo
                                </button>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {running && (
                <div className="absolute right-3 top-3 z-20 flex items-center gap-1.5">
                    <span className="rounded-md bg-black/55 px-2 py-1 font-mono text-[11px] tabular-nums text-white/80 backdrop-blur">
                        {source === "demo" ? "Demo" : `${fps} fps${model ? ` · ${model === "accurate" ? "full model" : "lite model"}` : ""}${delegate ? ` · ${delegate}` : ""}`}
                    </span>
                    {source !== "demo" && (
                        <button type="button" onClick={() => setMirrored((m) => !m)} className="stage-btn" aria-label="Mirror video" title="Mirror">
                            <FlipHorizontal2 className="h-4 w-4" />
                        </button>
                    )}
                    {source === "camera" && (
                        <button type="button" onClick={session.switchCamera} className="stage-btn" aria-label="Switch camera" title="Switch camera">
                            <SwitchCamera className="h-4 w-4" />
                        </button>
                    )}
                    <button type="button" onClick={session.stop} className="stage-btn" aria-label="Stop" title="Stop">
                        <CameraOff className="h-4 w-4" />
                    </button>
                </div>
            )}
        </div>
    );
}

/** Idle-state figure: the hairline skeleton the camera will draw over you. */
function StageFigure() {
    const J = { h: [60, 14], n: [60, 30], ls: [44, 34], rs: [76, 34], le: [36, 56], re: [84, 56], lw: [34, 76], rw: [86, 76], lh: [50, 76], rh: [70, 76], lk: [48, 104], rk: [72, 104], la: [46, 130], ra: [74, 130] };
    const B = [["ls", "rs"], ["ls", "le"], ["le", "lw"], ["rs", "re"], ["re", "rw"], ["ls", "lh"], ["rs", "rh"], ["lh", "rh"], ["lh", "lk"], ["lk", "la"], ["rh", "rk"], ["rk", "ra"], ["n", "h"]];
    return (
        <svg viewBox="0 0 120 140" className="h-28 w-24" aria-hidden="true">
            {B.map(([a, b]) => (
                <line key={a + b} x1={J[a][0]} y1={J[a][1]} x2={J[b][0]} y2={J[b][1]} stroke="#4a9fd4" strokeWidth="1.5" strokeLinecap="round" opacity=".8" />
            ))}
            {Object.entries(J).map(([k, [x, y]]) => (
                <circle key={k} cx={x} cy={y} r={k === "h" ? 5 : 2.2} fill={k === "h" ? "none" : "#ededed"} stroke={k === "h" ? "#4a9fd4" : "none"} strokeWidth="1.5" />
            ))}
        </svg>
    );
}

PoseStage.propTypes = {
    session: PropTypes.object.isRequired,
    onDemo: PropTypes.func,
    hud: PropTypes.node,
    setupHint: PropTypes.string,
    className: PropTypes.string,
};
