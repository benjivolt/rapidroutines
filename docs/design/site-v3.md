# Site redesign v3: plan

## Direction

- **Product.** A free camera coach in the browser that counts reps, times holds and shows the rep where form broke.
- **Character.** Exact, physical, calm under load.
- **World.** A training room at night, lit by one lamp. Also a motion-capture stage, where a body is a set of tracked points and angles.
- **Moments.**
  1. In the hero, a 3D athlete stands on a lit stage and does real reps. The motion engine moves the body, and the same `RepCounter` the app uses counts the reps live. Visitors can drag to turn the figure and switch exercises.
  2. A scroll scene shows what the camera sees. The same body turns into 33 points, then the knee angle, then the rep signal, then the coach's debrief.
- **Signature.** The 33 tracked points: small cool-white dots, with the accent color on the joint being measured. They appear in the hero ("Show tracked points"), in the scroll scene, and nowhere else.

## Tokens

| Role | Value |
| --- | --- |
| Canvas | `#141415` |
| Surface | `#19191b` |
| Sunken | `#0f0f10` |
| Raised | `#212123` |
| Text | `#ededed`, `#a1a1a6`, `#85858b` |
| Accent | `#4a9fd4` (the measured joint, the primary action, the one number that matters) |
| Good / fault | `#4cc38a` / `#e5484d` (only for meaning) |

**Type**

- **Archivo Variable** for headlines and numerals. Headlines use widths around 74–84% and weight 600 with tight tracking. Numerals are tabular.
- **Geist** for everything else.
- No monospace labels on the public site.

## Layout

```
Hero (full-bleed WebGL stage, text on the calm left side)
| nav ------------------------------------------------------- |
| Count reps and see          |        (3D athlete, lit)      |
| the rep where your          |                               |
| form broke                  |                    7 / 10     |
| lede                        |                 depth 96%     |
| [Start a set]  How it works | [Squat][Push-up][Lunge][Press]|

What the camera sees (sticky stage, four steps scroll past)
| 1 A body in a frame          | [stage, same athlete]         |
| 2 33 points, every frame     | body fades to points          |
| 3 Angles become reps         | knee angle arc + rep trace    |
| 4 The coach reads the set    | debrief card over the stage   |

Then: tools (one wide tile and smaller ones), privacy flow, numbers,
people who tried it, questions, closing call to action.
```

- Text is left-aligned throughout. Only the closing call to action is centered.
- About, FAQ, Testimonials and Contact share the new header, footer and type. Their page heads use the condensed display face and there is no 3D on those pages, so the hero stays the one loud moment.

## Dashboard

- **Signed out.** The dashboard shows a sample athlete's six weeks, so every chart is visible on the first visit. A quiet bar says it is sample data and links to sign in. If the browser already holds sets, a switch flips between "Sample" and "This browser".
- **Signed in.** Real data. An "Edit layout" mode lets you drag widgets to reorder them, set each to a third, two thirds or full width, and hide or restore any of them. The layout saves per account in this browser and has a reset.

## Principles

- Spend the boldness on the 3D stage. The chrome around it stays quiet.
- Everything in motion is measured by the real engine, not keyframed for show.
- WebGL loads only after the page paints and only on screens where it is visible. It pauses off screen, caps the pixel ratio at 2, and falls back to a still image for reduced motion or when WebGL is missing.

## Review against generic defaults

- Dark plus one blue accent is the existing brand, so it stays.
- The trap here was a big condensed headline over a dark fitness photo, the default sports look. The measuring layer (points, angle arcs, live counts) sets this apart from that look, so the plan leads with it rather than with the type.
- Numbered steps appear only in "What the camera sees", because that content really is a sequence.
