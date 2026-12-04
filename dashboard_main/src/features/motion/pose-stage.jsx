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
    const { videoRef, canvasRef, status, error, source, fps, delegate, mirrored, setMirrored } = session;
    const running = status === "running";

    return (
        <div className={cn("relative overflow-hidden rounded-2xl bg-slate-950 ring-1 ring-slate-900/10", className)}>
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
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-[radial-gradient(ellipse_at_top,_#16324a,_#0b1220_70%)] p-6 text-center animate-fade-in">
                        <div className="grid h-14 w-14 place-items-center rounded-2xl bg-white/10 text-sky-300 ring-1 ring-white/15">
                            <Camera className="h-7 w-7" />
                        </div>
                        <div className="max-w-md">
                            <p className="text-lg font-semibold text-white">Your camera, your coach</p>
                            <p className="mt-1 text-sm text-slate-300">
                                {setupHint || "Step back until your whole body is in frame."} Video never leaves your device; all analysis runs in your browser.
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center justify-center gap-2">
                            <button type="button" onClick={() => session.startCamera()} className="btn-primary">
                                <Camera className="h-4 w-4" /> Start camera
                            </button>
                            <button type="button" onClick={() => fileRef.current?.click()} className="btn-glass">
                                <Upload className="h-4 w-4" /> Analyze a video
                            </button>
                            {onDemo && (
                                <button type="button" onClick={onDemo} className="btn-glass">
                                    <PlayCircle className="h-4 w-4" /> Watch demo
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
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/85 text-slate-200">
                        <Loader2 className="h-8 w-8 animate-spin text-sky-300" />
                        <p className="text-sm">Loading the pose model. The first load takes a few seconds.</p>
                    </div>
                )}

                {status === "error" && (
                    <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-slate-950/90 p-6 text-center">
                        <CameraOff className="h-8 w-8 text-rose-300" />
                        <p className="max-w-md text-sm text-slate-200">{error}</p>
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
                    <span className="rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium tabular-nums text-slate-200 backdrop-blur">
                        {source === "demo" ? "Demo" : `${fps} fps${delegate ? ` · ${delegate}` : ""}`}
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

PoseStage.propTypes = {
    session: PropTypes.object.isRequired,
    onDemo: PropTypes.func,
    hud: PropTypes.node,
    setupHint: PropTypes.string,
    className: PropTypes.string,
};
