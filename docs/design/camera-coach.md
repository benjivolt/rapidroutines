# Camera coach: design plan

RapidRoutines is a coach that watched your set. Everything in the app starts from what the webcam
measured, and nothing is offered that the camera cannot back up. A general chatbot cannot see your
reps; this coach can, and every sentence it says points at a rep number or a measured value.

The loop every tool follows:

```
Measure  ──▶  Explain  ──▶  Adjust  ──▶  Retest
(camera)      (what broke,    (next set,     (same tool,
              on which rep)   one focus)     compared to last time)
```

## Lenses

The plan was checked against five lenses. A feature stays only if it holds up under all of them.

| Lens | Question it asks | What it changed |
| --- | --- | --- |
| Measurement | Can a webcam know this reliably? | Coach claims are built only from measured signals, and each rep carries a camera-confidence value. Low-confidence reps are flagged, not scored down. |
| Motor learning | Does the feedback help someone learn, or just talk at them? | One cue at a time, only when an error is outside a tolerance band (bandwidth feedback), and fewer cues as form settles (faded feedback). Cues describe the movement's effect where possible (external focus). Summary feedback after the set. |
| Training load | Does it tell you when to stop and what to do next? | Per-rep speed and speed loss across the set, the rep where form broke, and a next-set target built from both. |
| Trust | Would you let it watch you train? | Video never leaves the device. The coach receives numbers only. The written debrief is computed on the device and works offline; the language model is optional and is told to use only the session data. |
| Product | Why use this and not a general chatbot? | The coach lives inside RepBot, HoldBot and Mobility Scan and answers questions about the set you just did. Planner, RapidTree and the stand-alone chat page are removed because they did not use the camera. |

## Research behind the choices

- Feedback that points attention at the movement's effect aids learning, and frequent feedback can
  create dependence, so reduced, faded and bandwidth schedules are used
  ([Wulf 2010](https://pmc.ncbi.nlm.nih.gov/articles/PMC3153799),
  [Shea and Wulf 1999](https://gwulf.faculty.unlv.edu/wp-content/uploads/2014/05/Shea-and-Wulf-HMS-1999.pdf),
  [Sadowski et al. 2013](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC3796837/),
  [guidance hypothesis review](https://pmc.ncbi.nlm.nih.gov/articles/PMC4893479)).
- Speed loss within a set tracks fatigue and the share of possible reps completed, but the relation
  is exercise specific and contested, so the app reports speed loss and uses it as one input, not
  as a precise reps-in-reserve number
  ([PMC12360324](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12360324/),
  [Jukic, VBT review](https://sprinz.aut.ac.nz/__data/assets/pdf_file/0008/722672/Velocity-based-training-the-good-the-bad-and-the-altervatives-Ivan-Jukic.pdf),
  [PeerJ 2025](https://peerj.com/articles/19797)).
- BlazePose has no anatomical constraints, so bone lengths drift between frames; depth (z) is the
  noisiest axis, and viewpoint is a main source of miscounts
  ([arXiv 2512.06783](https://arxiv.org/abs/2512.06783v1),
  [PoseRAC](https://ar5iv.labs.arxiv.org/html/2308.08632),
  [arXiv 2310.07221](https://arxiv.org/pdf/2310.07221)).
- Shipping camera form apps score reps with rules and add cues; the language-model layer is mostly
  absent or loosely described, and privacy is a common selling point
  ([FormCoach](https://arxiv.org/html/2508.07501v1),
  [Form Factor](https://apps.apple.com/app/id6759933985)).

## 1. Motion engine: accuracy and speed

New stage `PoseStabilizer`, run on every frame before the counters:

1. **Spike rejection.** A landmark that jumps further than a body-scaled limit in one frame and is
   not followed by its neighbours is held at its last good position.
2. **Gap filling.** A landmark that drops below the visibility threshold for a few frames keeps its
   last good position with decaying confidence, so short occlusions do not abandon a rep.
3. **Bone-length calibration (3D).** Bone lengths are learned with a running median while joints
   are clearly visible. When a bone's 3D length strays, its depth is solved again from the image
   length, which is the noisiest axis, while x and y stay as measured.
4. **Confidence-adaptive smoothing.** Each landmark gets a One Euro filter whose cutoff drops when
   visibility is low, so uncertain joints are smoothed more and clear joints stay responsive.

Counter changes:

- **Per-rep speed** from the filtered signal (degrees per second through the lifting phase) and
  **speed loss** across the set.
- **Rep shape consistency.** Each rep is resampled to a fixed length and compared with the set's
  best rep.
- **Camera confidence per rep** from landmark visibility and whether 3D was available.
- **View check.** Each exercise already declares its best view (side, front, diagonal). The
  engine estimates the actual view from shoulder and hip width against torso length and gives one
  setup tip when it is wrong.
- **Hold breaks.** HoldBot records which check failed, when, and for how long.

Benchmark: a new stress suite (heavy noise, landmark spikes, dropouts, shallow partials, 2D only,
fast and slow tempo). The current engine is measured first and the result is kept as the
baseline, so the gain is shown with numbers.

App efficiency: `requestVideoFrameCallback` instead of polling every animation frame, automatic
model quality (full model when the device keeps up, lite when it does not), and no work when the
tab is hidden.

## 2. The coach, inside the tools

`packages/motion/src/coach/` (pure functions, unit tested):

- **Live cue arbiter.** Takes the counter's fault events and decides what is said: the most
  important persistent fault, at most one cue every few seconds, a short "that's it" once the fault
  is fixed for two reps, then quiet.
- **Set debrief (RepBot).** Headline, up to three findings each tied to evidence (rep numbers and
  values), one focus for the next set, a next-set target (reps, tempo or an easier or harder
  variation from the exercise ladder) and the comparison with the last session of the same
  exercise.
- **Hold debrief (HoldBot).** Clean time before the first break, what broke it, and a practice
  prescription (for example 5 × 12 s), or the next progression once the target is met cleanly.
- **Scan debrief (Mobility Scan).** The limiting area, left-right gaps over 10 percent, two drills
  from the library with a dose, and the change since the last scan.
- **Ask about this set.** A short chat panel under each debrief. The server receives the session
  numbers and the debrief, never video, and the model is told to answer from that data, cite rep
  numbers and say when the data cannot answer. Suggested questions come from the findings.
- **Dashboard coach notes.** Trends across sessions computed on the device, such as "Squat depth up
  6 percent over 3 sessions" or "Push-up form now holds to rep 12".

## 3. Removed

- Planner and RapidTree (routes, features, dashboard widgets, HoldBot unlock logic, saved plan
  data). Old links redirect to the dashboard.
- The stand-alone Coach chat page. `/chatbot` redirects to RepBot.

## 4. Site

- The homepage tells the measure, explain, adjust, retest story with an animated set debrief.
- Tool tiles: RepBot, HoldBot, Mobility Scan, Library. The coach is shown inside them.
- Testimonials bring back the two tester videos, cropped, compressed, muted, played only when on
  screen, with posters so the page stays fast.
- FAQ, About, README and structured data updated to match.

## 5. Verification

Engine unit tests for every new stage, the stress benchmark against the baseline, backend tests for
the coach endpoint, lint and build, a browser pass of every tool in demo mode, and the GitHub
checks.
