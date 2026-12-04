# Adding an exercise

Exercises are data. You describe a movement in `packages/motion/src/exercises.js`, give it a demo pose, and the shared `RepCounter` does the rest.

## 1. Define it

```js
{
  id: 'archerPushup',
  name: 'Archer Push-Up',
  category: 'push',            // push | pull | legs | core | cardio
  level: 3,                    // 1 beginner … 3 advanced
  equipment: 'none',
  view: 'diagonal',            // best camera angle: side | front | diagonal
  sides: 'each',               // 'both' (default) or 'each' for one counter per side
  muscles: ['chest', 'triceps'],
  setup: 'Camera at a 45° angle in front of you, whole body in frame.',
  cues: ['Shift over one hand', 'Keep the other arm straight'],
  joints: ['shoulder', 'elbow', 'wrist'],  // must be visible for the signal to be trusted
  signal: (p, side) => p.elbow(side),      // one number per frame
  signalLabel: 'Elbow angle',
  rest: 155,                   // value at the start/end of a rep
  peak: 95,                    // value a rep must reach to count
  ideal: 75,                   // full range, used for the depth score
  position: { test: (p) => p.trunkIncline >= 50, cue: 'Get into a plank.' },
  partialCue: 'Lower further on the working arm.',
  require: [],                 // must be true at some point during the rep
  checks: [                    // form faults
    {
      id: 'hipsSag',
      region: 'hips',          // body region drawn red in the overlay
      phase: 'any',            // any | peak | top
      cue: 'Keep your hips up.',
      test: (p) => { const s = p.sag(); return s == null ? null : s < 0.18; },
    },
  ],
}
```

Rules of thumb:

- **Pick one clean signal.** Joint angles are best. When no angle changes much, use a distance in body units (`p.above()`, `p.spread()`, torso lengths, shoulder widths) so it works at any distance from the camera.
- `rest` and `peak` can go either way (angles that shrink or grow). Leave a clear gap between them, at least 30° for angles.
- **Tests return `true` (ok), `false` (fault) or `null` (can't tell).** Return `null` when landmarks are missing instead of guessing.
- Set `needs3D: true` on checks that only make sense with depth (for example hand width seen from the front).
- If a measurement would be useful elsewhere, add it to `Pose` in `pose.js` rather than inlining geometry.

## 2. Give it a demo

Add rest and peak poses to `REP_DEMOS` in `packages/motion/src/demos.js`. Poses are joint angles for the synthetic skeleton:

```js
archerPushup: {
  rest: params(prone(90), { both: { shoulderFlex: 75 } }),
  peakLeft: params(prone(90), { left: { shoulderFlex: 60, elbow: 70 }, right: { shoulderAbd: 80 } }),
  peakRight: params(prone(90), { right: { shoulderFlex: 60, elbow: 70 }, left: { shoulderAbd: 80 } }),
  faults: { hipsSag: { trunkFlex: -28, both: { hipFlex: -28 } } },
},
```

`faults` holds joint-angle overrides, one per check id, that put the skeleton into that fault.

The demo also powers the **Watch demo** button in RepBot, so it is worth making it look right.

## 3. Test and benchmark

```bash
npm run test:motion
npm run bench
```

The generic tests in `test/exercises.test.js` pick up every exercise automatically. They check counting from 3D world landmarks and from 2D image landmarks on a 16:9 frame, jitter, fast and slow tempos, half reps, standing still, the set summary, and each fault listed in `faults`. Add a focused test if your exercise has special logic.

The benchmark must stay at 100% exact counts with 0 false reps. Include its output in your pull request.

## 4. Try it for real

Run the dashboard (`npm run dev` and `npm run dev:ui`), open RepBot and pick your exercise. Check it with a real camera from the recommended angle and from a slightly wrong one. It should refuse to count, not miscount.
