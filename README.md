# RapidRoutines AI

**A free, open-source camera coach that runs in your browser.** Point your webcam at yourself and RapidRoutines counts your reps, times your skill holds and measures your mobility. After every set the coach shows the rep where your form broke, sets your next target and compares it with last time. Pose tracking runs on your device, so your video is never uploaded.

Live at **[rapidroutines.org](https://rapidroutines.org)** · [Dashboard](https://rapidroutines.org/dashboard/) · [Motion engine](packages/motion) · [Benchmarks](docs/benchmarks/motion-engine.md) · MIT licensed

| Tool | What it does |
| --- | --- |
| **RepBot** | Counts reps on **30 exercises** (push, pull, legs, core, cardio). Each exercise has its own joint-angle algorithm, start-position check, rep requirements and form checks. Handles left and right sides separately and scores every rep for depth, form, tempo and speed. |
| **HoldBot** | A judge for skill holds: plank, side plank, hollow body, L-sit, wall sit, dead hang, handstand, front lever and planche. The clock only runs while every form check passes, and it records each break, its cause and how steady you were. |
| **Mobility Scan** | Six guided range-of-motion tests (overhead reach, straight-leg raise, forward fold, deep squat, side bend, ankle dorsiflexion). Produces a mobility profile, flags left/right gaps and compares against your last scan. |
| **The coach** | Built into all three camera tools. Live cues follow motor-learning research (one fault at a time, only once it repeats, fading as you fix it). After each set it finds the rep where form broke, tells fatigue apart from a habit, measures speed loss, sets the next target and one focus, and compares with your last session. You can ask about the set; only its numbers go to the model. |
| **Form Replay** | The rep-by-rep report under each RepBot debrief: score, tempo, range, speed loss, consistency, left/right symmetry and the movement signal over time. |
| **Dashboard** | Coach notes on what changed across sessions, your next set, streak, weekly volume, a consistency heatmap, training split, form-score trend, top exercises and a mobility radar. |
| **Library** | 67 exercises, each with an animated diagram, setup, cues, a starting dose and the muscles it trains. 49 can be checked by camera in RepBot or HoldBot. |

Everything works without an account: results and the coach's comparisons stay in your browser. Sign in to keep them across devices.

## Why it is different

Most camera rep counters are paid mobile apps that cover push-ups, squats and sit-ups. Open-source counters tend to be Python scripts or small libraries with a handful of exercises. RapidRoutines combines:

- **Breadth:** 30 counted exercises, 9 judged holds and 6 mobility tests in one place.
- **Form, not just counts:** each rep is scored, faults are named, and the coach finds the rep where the set broke down.
- **Robust tracking:** a landmark stabilizer rejects misread joints, bridges short dropouts and keeps bone lengths steady. See [the stress benchmark](docs/benchmarks/motion-stress.md).
- **Privacy:** the browser runs MediaPipe Pose and the motion engine locally. No frames are sent anywhere.
- **Openness:** the motion engine is a dependency-free JavaScript package with tests and a reproducible benchmark.

See [docs/COMPARISON.md](docs/COMPARISON.md) for the landscape we looked at.

## How accurate is it?

The motion engine is tested against a synthetic skeleton with known ground truth: noise, 2D-only input, 16:9 frames, occlusion, varied tempo and frame rate. On the current [benchmark](docs/benchmarks/motion-engine.md) every exercise counts exactly across 40 randomized trials each, with no false reps during 20 seconds of idle movement, at about 7 µs per frame.

Real webcams are harder than synthetic data. Camera angle, lighting, baggy clothes and partial framing all reduce accuracy. Every exercise shows its recommended camera setup, and the engine refuses to count when key joints are not visible rather than guess. If you find a movement it gets wrong, please [open an issue](https://github.com/benjivolt/rapidroutines/issues/new/choose) with the exercise and camera angle.

## Quick start

You need Node 20.19 or later.

```bash
npm --prefix dashboard_main ci
npm --prefix dashboard_main/backend ci
npm --prefix dashboard_main run build
npm run dev          # API + site on http://localhost:5000 with an in-memory database
```

`npm run dev` needs no `.env`: it starts an in-memory MongoDB and a throwaway signing key, and data resets when it stops. For the dashboard with hot reload, run `npm run dev:ui` in a second terminal and open http://localhost:5173/dashboard/ (it proxies `/api` to port 5000).

To run against a real database, copy `dashboard_main/backend/.env.example` to `.env` in the repository root, fill it in, and run `npm start`. The coach's "ask about this set" needs `GEMINI_API_KEY`; account email needs `RESEND_API_KEY`; the contact form needs `ZOHO_SMTP_*`.

## Tests and checks

```bash
npm test             # motion engine (270+ tests) and API tests (in-memory MongoDB, no keys needed)
npm run lint         # dashboard ESLint
npm run bench        # regenerate docs/benchmarks/motion-engine.md
```

CI runs all of these on every pull request.

## Project layout

```
packages/motion/        motion engine: PoseStabilizer, Pose features, RepCounter, HoldJudge,
                        MobilityTracker, the coach (live cues, debriefs, trends), 30 exercise
                        definitions, synthetic skeleton, tests and benchmarks (MIT, no deps)
dashboard_main/src/     dashboard (React 18, Vite, Tailwind)
  features/motion/        camera/video/demo session, MediaPipe loader, skeleton drawing, voice
  features/coach/         coach panel, "ask about this set" client, history helpers
  routes/repbot|holdbot|mobility/   the camera tools
dashboard_main/backend/ Express API and site server, tests in test/
*.html css/ js/ images/ marketing pages (static export of the original WordPress site)
docs/                   architecture, how to add an exercise, benchmarks, comparison
```

Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for how the pieces fit together and [docs/ADDING_AN_EXERCISE.md](docs/ADDING_AN_EXERCISE.md) to add a movement.

## Deployment

rapidroutines.org runs on Render: build with `npm run build`, start with `npm start`, health check `GET /api`. Set `MONGO_URI`, `JWT_SECRET`, `GEMINI_API_KEY` and `RESEND_API_KEY` in Render, plus `ZOHO_SMTP_USER` and `ZOHO_SMTP_PASS` for the contact form. `render.yaml` describes the same service for a fresh setup.

Every push to `main` deploys itself once CI passes: [deploy.yml](.github/workflows/deploy.yml) calls the service's Render deploy hook, kept in the `RENDER_DEPLOY_HOOK` repository secret. Run the Deploy workflow by hand to redeploy without a push.

## Security

- JWT sessions expire after 7 days, and a per-user token version revokes old tokens on sign-out, password reset or email change. Passwords are hashed with bcrypt and must be 8–128 characters with upper and lower case, a number and a symbol.
- Rate limits apply per IP overall and on sign-in, sign-up, password reset, contact, coach and saved-data routes.
- Helmet sets a strict Content Security Policy (MediaPipe's WASM and models are the only third-party connections the camera tools make). Camera access is allowed only on the site's own pages.
- Request bodies are capped at 300 KB and saved data at 256 KB per type. Private paths and dotfiles return 404.

Report vulnerabilities privately as described in [SECURITY.md](SECURITY.md).

## Contributing

Contributions are welcome, especially new exercises, better form checks and real-world accuracy reports. Start with [CONTRIBUTING.md](CONTRIBUTING.md). Everyone taking part agrees to the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

[MIT](LICENSE). Built by [Ben G](https://github.com/benjivolt) and the RapidRoutines team, with contributions from Jaip1019.
