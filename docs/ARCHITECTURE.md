# Architecture

```
 browser                                                         server (Render)
┌──────────────────────────────────────────────────────────┐    ┌───────────────────────────┐
│ dashboard (React)                                        │    │ Express                   │
│                                                          │    │  /            marketing   │
│  camera / video / demo ──► MediaPipe Pose Landmarker     │    │  /dashboard   SPA build   │
│                            (WASM, GPU or CPU)            │    │  /api/auth    JWT auth    │
│                                │ 33 landmarks + world 3D │    │  /api/user-data  saves    │
│                                ▼                         │    │  /api/chatbot  Gemini     │
│                     packages/motion                      │    │  /api/contact  SMTP       │
│          Pose ─► RepCounter / HoldJudge / MobilityTracker│    └────────────┬──────────────┘
│                                │ counts, cues, summary   │                 │
│                                ▼                         │            MongoDB Atlas
│       HUD + voice cues + Form Replay ──► save summary ───┼──► /api/user-data
└──────────────────────────────────────────────────────────┘
```

No video or landmarks leave the browser. Only the small summary of a finished set, hold or scan is saved, and only when you are signed in.

## The motion engine (`packages/motion`)

A dependency-free ES module package, used by the dashboard through the `@motion` Vite alias and testable in plain Node.

| Module | Role |
| --- | --- |
| `landmarks.js` | MediaPipe's 33 landmark indices, left/right pairs, skeleton bones grouped into body regions. |
| `geometry.js` | Angles, inclinations, distances, point-to-line tests. |
| `filters.js` | One Euro filter and rolling median for smoothing noisy signals. |
| `pose.js` | `Pose` wraps one frame. It corrects for frame aspect ratio, prefers metric world landmarks for 3D angles, gates on landmark visibility, and exposes body-level measures (`elbow`, `knee`, `hip`, `bodyLine`, `trunkIncline`, `sag()`, `above()`, `spread()`…) in scale-free units. |
| `exercises.js` | The 30 RepBot exercises as data (see below). |
| `rep-counter.js` | Generic state machine that turns any exercise definition into counted, scored reps. |
| `holds.js` | HoldBot holds and `HoldJudge`. |
| `mobility.js` | Mobility tests and `MobilityTracker`. |
| `synthetic.js`, `demos.js` | A forward-kinematics skeleton that renders landmarks from joint angles, plus demo poses for every exercise, hold and test. Used by tests, the benchmark and the in-app demo mode. |

### How a rep is counted

Each exercise reduces the pose to **one signal per frame**: usually a joint angle (elbow angle for a push-up), sometimes a normalized distance (heel lift for a calf raise, hand offset for a Russian twist). The counter:

1. Smooths the signal and normalizes it to progress `u = (signal − rest) / (peak − rest)`.
2. Checks the **start position** (for example "body horizontal" for push-ups) while at rest, so walking around or other movements are not counted.
3. Starts a rep when `u` rises past 0.2 and treats it as complete if it reached the peak threshold (`u ≥ 1`) before returning below 0.2. A rep that turned back early is a **partial**.
4. Requires any `require` conditions to have been met during the rep (chin over bar, both feet off the floor).
5. Runs `checks` in the right phase (anytime, at the bottom, or at the top) and reports faults as cues.
6. Scores the rep: 45% depth (relative to `ideal`), 40% form, 15% tempo.

Exercises with `sides: 'each'` run one state machine per limb. Bilateral moves that happen together (both arms curling) merge within `pairWindowMs`.

At the end of a set `summary()` produces the Form Replay data: per-rep scores, tempo, range of motion and its consistency, symmetry, fatigue (score drop from the first to the last third), fault counts and a downsampled timeline of the signal.

### Holds and mobility

`HoldJudge` evaluates a list of criteria (`measure` must sit in `range`) every frame. Time only accrues while all criteria pass, with a 350 ms grace window for jitter and an automatic stop after 2.5 s out of form. Holds with progressions report a level (tuck, advanced tuck, full).

`MobilityTracker` measures one angle per side, filters it (median of 5 then One Euro) and keeps the best value held for several stable frames, so a single noisy spike cannot inflate the result. Ratings use broad reference bands and are meant for tracking your own progress.

## Dashboard (`dashboard_main/src`)

- `features/motion/` handles the camera, video upload and demo session (`usePoseSession`), MediaPipe loading with GPU→CPU fallback (`pose-landmarker.js`), skeleton drawing with fault highlighting, and speech cues.
- `routes/repbot`, `routes/holdbot` and `routes/mobility` are the three camera tools, lazy-loaded so the rest of the dashboard stays light.
- `features/workouts/log.js` shapes saved entries and computes dashboard stats (streak, weekly volume, personal bests).
- `contexts/` holds auth, exercise log, saved exercises, RapidTree and theme.

## Server (`dashboard_main/backend`)

An Express app that serves the marketing pages, the dashboard build and the JSON API. Saved user data is stored per type (`exerciseLog`, `mobilityScans`, `rapidTreeProgress`, …) with a 256 KB cap each. The old `/repbot` page now redirects to `/dashboard/repbot`.

## Testing

- `packages/motion/test`: synthetic movements for every exercise (3D and 2D input, jitter, tempo, partials, idle, faults, requirements, left/right counting), every hold (good and broken form) and every mobility test.
- `packages/motion/bench`: randomized trials per exercise, written to `docs/benchmarks/motion-engine.md`.
- `dashboard_main/backend/test`: API, auth, rate limits, static serving and security behavior against an in-memory MongoDB.
