// Lazily loads MediaPipe Pose Landmarker. The library (about 130 KB) is code-split and only
// fetched when a camera tool is opened; the WASM runtime and model come from pinned CDN URLs.

export const MEDIAPIPE_VERSION = "1.2.3"; // keep in step with package.json
const WASM_BASE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`;
const MODELS = {
    fast: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
    accurate: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task",
};

const cache = new Map();
let filesetPromise = null;

async function loadFileset() {
    if (!filesetPromise) {
        filesetPromise = import("@mediapipe/tasks-vision").then(async (vision) => ({
            vision,
            fileset: await vision.FilesetResolver.forVisionTasks(WASM_BASE),
        }));
        filesetPromise.catch(() => {
            filesetPromise = null;
        });
    }
    return filesetPromise;
}

/**
 * Returns a ready PoseLandmarker for the given quality ("fast" | "accurate"). Tries the GPU
 * delegate first and falls back to CPU, which some integrated GPUs and browsers need.
 */
export function getPoseLandmarker(quality = "fast") {
    if (!cache.has(quality)) {
        const p = (async () => {
            const { vision, fileset } = await loadFileset();
            const base = {
                runningMode: "VIDEO",
                numPoses: 1,
                minPoseDetectionConfidence: 0.5,
                minPosePresenceConfidence: 0.5,
                minTrackingConfidence: 0.5,
            };
            for (const delegate of ["GPU", "CPU"]) {
                try {
                    const lm = await vision.PoseLandmarker.createFromOptions(fileset, {
                        ...base,
                        baseOptions: { modelAssetPath: MODELS[quality] || MODELS.fast, delegate },
                    });
                    lm.delegate = delegate;
                    return lm;
                } catch (err) {
                    if (delegate === "CPU") throw err;
                }
            }
            throw new Error("Pose model failed to load");
        })();
        p.catch(() => cache.delete(quality));
        cache.set(quality, p);
    }
    return cache.get(quality);
}
