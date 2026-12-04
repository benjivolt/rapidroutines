# How RapidRoutines compares

A snapshot taken in December 2026 from public app-store listings and GitHub. We have not tested the commercial apps, so their features below are as advertised.

## Commercial camera coaches

Most are iOS or Android apps. They usually cover a short list of movements, with push-ups, squats, sit-ups and lunges the most common, and lock features behind a subscription.

| Kind of app | Typical coverage | Model |
| --- | --- | --- |
| Push-up or single-move counters (e.g. PushX, Pushup AI) | 1–3 moves, depth or form scoring | Freemium |
| General AI home-workout coaches (e.g. Strive AI, Form Coach, VisionFit) | Common bodyweight moves, voice feedback, PRs | Subscription |
| Calisthenics communities (e.g. Calis League) | Recorded sessions, leaderboards, paid human review | Freemium plus paid reviews |
| Physio-style trackers (e.g. Skeletal PT) | Large exercise lists, on-device processing | App purchase or subscription |

## Open source

| Project type | Typical scope |
| --- | --- |
| Python and OpenCV scripts | 1–5 exercises, desktop only, angle thresholds |
| Small JavaScript libraries (e.g. rep-counter) | About 9 exercises, counting only |
| Research code | One movement or a classifier, not a product |

## Where RapidRoutines stands out

- **In the browser, no install:** works on any laptop or phone with a camera.
- **Breadth across rep, hold and mobility tracking:** 30 counted exercises with form checks, 9 judged skill holds with progression levels, and 6 mobility tests. We did not find another free tool that does all three.
- **Calisthenics-first:** HoldBot judges front levers, planche, L-sits and handstands.
- **A coach grounded in measurement:** the debrief after each set points at specific reps and numbers; most apps either give generic tips or wrap a general chatbot.
- **Explained scores:** Form Replay shows why a set scored what it did (tempo, range, symmetry, fatigue, named faults).
- **Private and open:** on-device inference, an MIT-licensed engine, and a published, reproducible benchmark.

## Gaps to close

- Native mobile apps and offline (PWA) support.
- Real-world validation data. The current benchmark is synthetic, so labelled webcam clips are the next step.
- Programs and plans built on top of the trackers (progressive routines, reminders).
- Social features: friends, challenges, shareable Form Replay cards.

Sources: App Store listings for Form Coach, Strive AI, Calis League, VisionFit, Skeletal PT, PushX and Pushup AI; GitHub projects including TylerVenner/AutoRep, ctsc/FormCheck, airscholar/AI-Workout-Manager and cybertroniankelvin/rep-counter.
