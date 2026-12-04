# Contributing to RapidRoutines AI

Thanks for helping. Good first contributions:

- **Accuracy reports.** Tell us which exercise miscounted, your camera angle and distance, and what happened. A short screen recording with the skeleton overlay is ideal (blur your face if you like).
- **New exercises or holds.** Follow [docs/ADDING_AN_EXERCISE.md](docs/ADDING_AN_EXERCISE.md). Every new movement needs a demo pose and must pass the test suite and benchmark.
- **Better form checks.** Sharper cues, fewer false alarms.
- **UI, accessibility and translations** for the dashboard.

## Setup

```bash
npm --prefix dashboard_main ci
npm --prefix dashboard_main/backend ci
npm run dev        # API + site on :5000, in-memory database
npm run dev:ui     # dashboard with hot reload on :5173/dashboard/
```

The camera tools have a **Watch demo** button that drives the real engine with a synthetic skeleton, so you can work on the UI without standing in front of a webcam.

## Before you open a pull request

```bash
npm test           # motion engine + API
npm run lint       # dashboard
npm --prefix dashboard_main run build
npm run bench      # if you touched packages/motion
```

- Keep pull requests focused on one change.
- For engine changes, include the benchmark table diff in the PR description. A change that lowers exact-count accuracy or adds false reps needs a strong reason.
- Write UI copy in plain language: short sentences, no hype.
- Don't commit `.env` files, keys or personal data.

## Code style

- JavaScript modules, 2-space indentation in `packages/motion` and the backend, 4 spaces in the dashboard (match the file you're editing).
- `packages/motion` must stay dependency-free and runnable in both Node and browsers.
- Prefer small pure functions; put measurements on `Pose` so every exercise can reuse them.

## Reporting security issues

Please don't open public issues for vulnerabilities. See [SECURITY.md](SECURITY.md).

By contributing you agree that your contributions are licensed under the [MIT License](LICENSE).
