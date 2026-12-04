# @rapidroutines/motion

Camera-based **rep counting, form scoring, skill-hold judging and mobility measurement** on top of [MediaPipe Pose](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker) landmarks. Pure JavaScript, no dependencies. Runs in browsers and Node. MIT licensed.

It powers RepBot, HoldBot and Mobility Scan on [rapidroutines.org](https://rapidroutines.org).

- **30 exercises** across push, pull, legs, core and cardio, each with its own joint-angle signal, start-position gate, rep requirements and form checks
- **9 skill holds** (plank to planche) with per-criterion feedback and progression levels
- **6 mobility tests** with ratings, scores and left/right asymmetry
- Per-rep scoring and a set summary: tempo, range of motion, symmetry, fatigue, faults, timeline
- A synthetic skeleton for tests, demos and benchmarks: [100% exact counts on the benchmark](../../docs/benchmarks/motion-engine.md), about 7 µs per frame

## Usage

```js
import { PoseLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import { Pose, RepCounter, getExercise } from '@rapidroutines/motion';

const vision = await FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm');
const landmarker = await PoseLandmarker.createFromOptions(vision, {
  baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task' },
  runningMode: 'VIDEO',
});

const counter = new RepCounter(getExercise('squat'));

function onFrame(video, t) {
  const r = landmarker.detectForVideo(video, t);
  if (!r.landmarks[0]) return;
  const pose = new Pose(r.landmarks[0], r.worldLandmarks[0], { aspect: video.videoWidth / video.videoHeight });
  const state = counter.update(pose, t);
  // state.reps, state.phase, state.progress (0..1), state.faults, state.events (rep / partial / cue)
}

// When the set ends:
const report = counter.summary();
// { reps, score, tempo: { down, up }, rom, symmetry, fatigue, faults, repDetails, timeline, ... }
```

Holds and mobility follow the same pattern:

```js
import { HoldJudge, HOLD_BY_ID, MobilityTracker, MOBILITY_BY_ID } from '@rapidroutines/motion';

const judge = new HoldJudge(HOLD_BY_ID.lSit);
judge.update(pose, t); // { inForm, seconds, criteria: [{ id, label, ok, value }], level, events }

const test = new MobilityTracker(MOBILITY_BY_ID.deepSquat);
test.update(pose, t);  // { live, best }
test.result();         // { value, rating, score, asymmetry }
```

## Coordinate conventions

- Angles are in degrees. Elbow and knee: 180 = straight. Hip (shoulder-hip-knee): 180 = standing tall. Shoulder (hip-shoulder-elbow): 0 = arm by the side, 180 = overhead.
- `trunkIncline`: 0 = upright, 90 = horizontal.
- Distances are in torso lengths or shoulder widths, so they do not depend on distance from the camera.
- Pass `aspect` (frame width / height) whenever you use image landmarks so angles are not skewed on widescreen video.
- When world landmarks are available, 3D angles use them. Otherwise the engine falls back to aspect-corrected 2D, and checks marked `needs3D` are skipped.

## Development

```bash
npm test         # 270+ tests on synthetic movements
npm run bench    # accuracy and speed benchmark
```

See [Adding an exercise](../../docs/ADDING_AN_EXERCISE.md) and [Architecture](../../docs/ARCHITECTURE.md).

Synthetic benchmarks are not real-world accuracy. Camera angle, lighting and clothing matter. Real-world reports and labelled clips are very welcome.
