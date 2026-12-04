# Motion engine stress benchmark

24 trials per exercise. Each trial has 3 to 9 full reps with shallow attempts mixed in that must not count,
heavy landmark jitter, 4x depth noise on world landmarks, joint spikes on 3% of frames and limb dropouts on 2% of
frames. "Raw" is the counter fed MediaPipe-style landmarks directly; "Stabilized" runs them through PoseStabilizer
first. Depth error compares each rep's deepest point with the same rep rendered without corruption. A false fault
is a rep flagged for a fault that the clean render did not raise.

| Exercise | Exact count raw | Exact count stabilized | Rep error raw | Rep error stabilized | Depth error raw | Depth error stabilized | False faults raw | False faults stabilized | µs / frame |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Push-Up | 38% | 96% | 25.5% | 0.7% | 8.27 | 2.61 | 0% | 0% | 29.2 |
| Wide Push-Up | 75% | 100% | 6.3% | 0.0% | 9.35 | 3.19 | 0% | 0% | 20.5 |
| Diamond Push-Up | 46% | 100% | 23.7% | 0.0% | 8.67 | 3.62 | 0% | 1% | 21.6 |
| Pike Push-Up | 63% | 96% | 9.0% | 0.7% | 8.60 | 2.83 | 0% | 0% | 18.2 |
| Dip | 67% | 100% | 8.8% | 0.0% | 9.67 | 3.00 | 0% | 0% | 20.3 |
| Shoulder Press | 58% | 96% | 21.6% | 0.7% | 7.60 | 5.56 | 0% | 0% | 19.3 |
| Overhead Tricep Extension | 75% | 100% | 8.3% | 0.0% | 8.51 | 4.70 | 18% | 1% | 19.7 |
| Pull-Up | 75% | 100% | 6.5% | 0.0% | 9.60 | 2.84 | 7% | 0% | 22.7 |
| Inverted Row | 67% | 100% | 8.5% | 0.0% | 9.61 | 2.43 | 0% | 0% | 23.6 |
| Bicep Curl | 88% | 100% | 2.0% | 0.0% | 15.26 | 8.44 | 2% | 0% | 22.2 |
| Lateral Raise | 100% | 100% | 0.0% | 0.0% | 4.61 | 2.26 | 40% | 2% | 20.6 |
| Squat | 67% | 100% | 12.2% | 0.0% | 5.58 | 2.00 | 2% | 0% | 20.9 |
| Sumo Squat | 83% | 100% | 2.7% | 0.0% | 9.03 | 2.61 | 0% | 0% | 24.7 |
| Jump Squat | 75% | 100% | 9.5% | 0.0% | 5.33 | 1.75 | 0% | 0% | 23.2 |
| Lunge | 67% | 100% | 10.7% | 0.0% | 14.84 | 4.26 | 0% | 0% | 18.2 |
| Bulgarian Split Squat | 83% | 100% | 2.9% | 0.0% | 9.56 | 3.22 | 0% | 0% | 34.6 |
| Pistol Squat | 92% | 100% | 1.4% | 0.0% | 5.28 | 8.97 | 0% | 0% | 21.9 |
| Cossack Squat | 79% | 100% | 4.8% | 0.0% | 10.26 | 2.68 | 0% | 0% | 19.7 |
| Glute Bridge | 38% | 100% | 17.6% | 0.0% | 2.99 | 2.12 | 0% | 0% | 24.8 |
| Calf Raise | 88% | 100% | 2.0% | 0.0% | 0.04 | 0.02 | 56% | 7% | 19.4 |
| Hip Hinge / Good Morning | 83% | 100% | 3.1% | 0.0% | 6.52 | 1.93 | 12% | 0% | 20.2 |
| Sit-Up | 100% | 100% | 0.0% | 0.0% | 4.36 | 1.73 | 0% | 0% | 16.7 |
| Lying Leg Raise | 79% | 96% | 3.7% | 0.6% | 5.41 | 1.69 | 30% | 1% | 20.3 |
| Hanging Leg Raise | 75% | 100% | 6.2% | 0.0% | 5.16 | 1.53 | 19% | 0% | 18.3 |
| V-Up | 100% | 100% | 0.0% | 0.0% | 3.05 | 1.53 | 24% | 0% | 22.5 |
| Russian Twist | 92% | 96% | 1.2% | 0.6% | 0.22 | 0.11 | 0% | 0% | 21.4 |
| Mountain Climber | 92% | 100% | 2.1% | 0.0% | 8.97 | 2.70 | 0% | 0% | 17.9 |
| Jumping Jack | 100% | 100% | 0.0% | 0.0% | 12.63 | 6.26 | 0% | 0% | 19.5 |
| Burpee | 100% | 100% | 0.0% | 0.0% | 1.61 | 1.05 | 0% | 0% | 20.4 |
| High Knees | 67% | 92% | 13.5% | 1.4% | 7.13 | 2.40 | 0% | 0% | 22.0 |
| **Average** | **76.9%** | **99.0%** | **7.13%** | **0.15%** | **7.26** | **3.00** | **7.0%** | **0.4%** | **21.5** |

Node v26.13.0, 2026-12-04. µs / frame includes the stabilizer.
