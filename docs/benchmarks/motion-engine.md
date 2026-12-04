# Motion engine benchmark

40 randomized trials per exercise: 3–10 reps, 0.35–1.8 s per phase, landmark noise up to 0.7% of the frame,
40% 2D-only (half of those 16:9), 20% with the far side occluded (bilateral moves only; single-side moves need both sides
in view), 24 or 30 fps. Plus 20 s of noisy idle per exercise.

| Exercise | Exact count | Rep error | False reps (20 s idle) | µs / frame |
| --- | ---: | ---: | ---: | ---: |
| Push-Up | 100% | 0.0% | 0 | 10.5 |
| Wide Push-Up | 100% | 0.0% | 0 | 7.8 |
| Diamond Push-Up | 100% | 0.0% | 0 | 7.1 |
| Pike Push-Up | 100% | 0.0% | 0 | 6.3 |
| Dip | 100% | 0.0% | 0 | 6.6 |
| Shoulder Press | 100% | 0.0% | 0 | 6.4 |
| Overhead Tricep Extension | 100% | 0.0% | 0 | 6.2 |
| Pull-Up | 100% | 0.0% | 0 | 6.4 |
| Inverted Row | 100% | 0.0% | 0 | 7.8 |
| Bicep Curl | 100% | 0.0% | 0 | 6.2 |
| Lateral Raise | 100% | 0.0% | 0 | 6.6 |
| Squat | 100% | 0.0% | 0 | 6.7 |
| Sumo Squat | 100% | 0.0% | 0 | 6.5 |
| Jump Squat | 100% | 0.0% | 0 | 6.0 |
| Lunge | 100% | 0.0% | 0 | 6.3 |
| Bulgarian Split Squat | 100% | 0.0% | 0 | 5.5 |
| Pistol Squat | 100% | 0.0% | 0 | 7.1 |
| Cossack Squat | 100% | 0.0% | 0 | 7.0 |
| Glute Bridge | 100% | 0.0% | 0 | 6.1 |
| Calf Raise | 100% | 0.0% | 0 | 6.3 |
| Hip Hinge / Good Morning | 100% | 0.0% | 0 | 5.9 |
| Sit-Up | 100% | 0.0% | 0 | 7.0 |
| Lying Leg Raise | 100% | 0.0% | 0 | 6.9 |
| Hanging Leg Raise | 100% | 0.0% | 0 | 7.1 |
| V-Up | 100% | 0.0% | 0 | 7.0 |
| Russian Twist | 100% | 0.0% | 0 | 6.7 |
| Mountain Climber | 100% | 0.0% | 0 | 6.8 |
| Jumping Jack | 100% | 0.0% | 0 | 5.3 |
| Burpee | 100% | 0.0% | 0 | 4.8 |
| High Knees | 100% | 0.0% | 0 | 6.8 |
| **Average** | **100.0%** | **0.00%** | **0** | **6.7** |

| Hold | Timed of 10 s (good form) | Timed of 10 s (broken form) |
| --- | ---: | ---: |
| plank | 10.0 s | 0.0 s |
| sidePlank | 10.0 s | 0.0 s |
| hollowBody | 10.0 s | 0.0 s |
| lSit | 10.0 s | 0.0 s |
| wallSit | 10.0 s | 0.0 s |
| deadHang | 10.0 s | 0.0 s |
| handstand | 10.0 s | 0.0 s |
| frontLever | 10.0 s | 0.0 s |
| planche | 10.0 s | 0.0 s |

Node v26.13.0, 2026-12-04. At 30 fps a frame budget is 33,333 µs.
