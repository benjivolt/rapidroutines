import { CAMERA_MOVES } from "./camera-moves";
import pseudoPlanche from "@/assets/pseudo-planche-push-ups.webp";
import declinePushup from "@/assets/decline-push-ups.webp";
import pistolSquats from "@/assets/pistol-squats.webp";
import hollowBody from "@/assets/hollow-body-hold.webp";
import straddlePlanche from "@/assets/straddle-planche.webp";
import dragonFlag from "@/assets/dragon-flag.webp";
import cossackSquat from "@/assets/cossack-squat-hold.webp";
import deadHang from "@/assets/dead-hang.webp";
import lSit from "@/assets/l-sit.webp";
import chestStretch from "@/assets/chest-stretch.webp";
import straightArm from "@/assets/straight-arm-backwards-stretch.webp";
import supinated from "@/assets/supinated-push-ups.webp";
import benchDips from "@/assets/bench-dips.webp";
import frontLever from "@/assets/front-lever.webp";
import plancheLean from "@/assets/planche-lean.webp";
import frogPose from "@/assets/frog-pose.webp";
import russianTwist from "@/assets/russian-twists.webp";
import heelTouches from "@/assets/alternate-heel-touches.webp";
import sidePlank from "@/assets/side-plank.webp";
import obliqueRaises from "@/assets/side-oblique-raises.webp";
import scissors from "@/assets/scissors.webp";
import hipFlexor from "@/assets/hip-flexors.webp";
import downwardDog from "@/assets/downward-dog.webp";
import worldsGreatest from "@/assets/worlds-greatest-stretch.webp";
import butterfly from "@/assets/butterfly.webp";

export const CATEGORIES = [
    { id: "all", label: "All" },
    { id: "push", label: "Push" },
    { id: "pull", label: "Pull" },
    { id: "legs", label: "Legs" },
    { id: "core", label: "Core" },
    { id: "cardio", label: "Cardio" },
    { id: "holds", label: "Holds" },
    { id: "mobility", label: "Mobility" },
];

export const LEVEL_LABEL = ["", "Beginner", "Intermediate", "Advanced"];

// One line on what each camera move is for.
const SUMMARY = {
    pushup: "The base pressing pattern. Chest, triceps and a braced trunk",
    widePushup: "Hands wider than the shoulders to bias the chest",
    diamondPushup: "Hands together under the chest. Triceps first",
    pikePushup: "Hips high, head toward the floor. A bodyweight shoulder press",
    dip: "Straight-bar or bench dip to below parallel. Triceps and chest",
    shoulderPress: "Press overhead from shoulder height without leaning back",
    tricepExtension: "Elbows up, lower behind the head and extend",
    pullUp: "Dead hang to chin over the bar. Lats and upper back",
    invertedRow: "Body straight under a low bar or table, chest to the bar",
    bicepCurl: "Elbows pinned, curl without swinging",
    lateralRaise: "Raise straight arms to shoulder height. Side delts",
    squat: "Hips back and down until the thighs pass parallel",
    sumoSquat: "Wide stance, toes out. More inner thigh and glutes",
    jumpSquat: "Squat, then drive up into a jump and land soft",
    lunge: "Split stance, back knee toward the floor, front shin steady",
    bulgarianSplitSquat: "Rear foot on a bench. One leg does the work",
    gluteBridge: "Drive through the heels and lift the hips to a straight line",
    cossackSquat: "Shift into a deep side squat with the other leg straight",
    pistolSquat: "Full one-leg squat with the free leg held out front",
    hipHinge: "Push the hips back with a flat back. Hamstrings and glutes",
    calfRaise: "Rise onto the balls of the feet and lower slowly",
    sitUp: "Curl from lying to upright with the feet planted",
    legRaise: "Lying, raise straight legs to vertical without arching",
    hangingLegRaise: "Hang from the bar and lift straight legs to hip height",
    vUp: "Lift legs and torso together and reach for the feet",
    russianTwist: "Lean back, feet up, rotate side to side from the trunk",
    mountainClimber: "Drive the knees to the chest from a high plank",
    jumpingJack: "Jump the feet out as the arms go overhead",
    burpee: "Squat, kick back to a plank, return and jump",
    highKnees: "Run in place with the knees to hip height",
    plank: "Forearms down, one straight line from head to heels",
    sidePlank: "Stacked on one forearm with the hips lifted",
    hollowBody: "Lower back down, shoulders and legs off the floor",
    lSit: "Hands down, hips up, legs straight out in front",
    wallSit: "Back on the wall, knees and hips at 90 degrees",
    deadHang: "Straight arms from a bar. Grip and shoulder health",
    handstand: "Stacked over locked arms, body in one line",
    frontLever: "Body straight and level under the bar",
    planche: "Body level above straight arms, shoulders past the hands",
    overheadReach: "How far your arms reach overhead without arching",
    straightLegRaise: "How high a straight leg lifts while lying down",
    forwardFold: "How far you fold with straight legs",
    deepSquat: "How deep you sit with heels down",
    sideBend: "How far you bend to each side",
    ankleDorsiflexion: "How far the knee travels past the toes",
};

// Illustrated guides that are also camera moves: the guide adds its picture and dose.
const MERGE = {
    pistolSquat: { legacyId: 3, image: pistolSquats, dose: "3 × 5–8 per leg" },
    hollowBody: { legacyId: 4, image: hollowBody, dose: "3 × 30–60 s" },
    planche: { legacyId: 5, image: straddlePlanche, dose: "3–5 × 5–10 s", extra: ["Start with the tuck, then straddle"] },
    cossackSquat: { legacyId: 7, image: cossackSquat, dose: "2–3 × 8 per side", aka: ["Cossack Squat Hold"] },
    deadHang: { legacyId: 8, image: deadHang, dose: "3–4 × 30–60 s" },
    lSit: { legacyId: 9, image: lSit, dose: "3–5 × 10–30 s" },
    frontLever: { legacyId: 14, image: frontLever, dose: "3–5 × 5–10 s" },
    russianTwist: { legacyId: 17, image: russianTwist, dose: "3 × 10–15 per side" },
    sidePlank: { legacyId: 19, image: sidePlank, dose: "2–3 × 30–60 s per side" },
};

const repDose = (level) => (level >= 3 ? "3–5 × 3–6" : level === 2 ? "3–4 × 6–10" : "3 × 10–15");

const fromCamera = CAMERA_MOVES.map((m) => {
    const merged = MERGE[m.id] || {};
    return {
        id: m.id,
        legacyId: merged.legacyId,
        aka: merged.aka,
        name: m.name,
        category: m.category,
        level: m.level,
        muscles: m.muscles,
        equipment: m.equipment,
        summary: SUMMARY[m.id] || m.setup,
        setup: m.setup,
        cues: [...(m.cues || []), ...(merged.extra || [])],
        dose: merged.dose || (m.kind === "hold" ? `3 × ${m.target} s` : m.kind === "test" ? "1 test, both sides" : `${repDose(m.level)}${m.sides === "each" ? " per side" : ""}`),
        image: merged.image,
        kind: m.kind,
        tool: { to: m.to, label: m.kind === "hold" ? "Time with HoldBot" : m.kind === "test" ? "Measure in Mobility Scan" : "Count with RepBot" },
    };
});

// Guides without a camera move of their own, plus a few additions.
const GUIDES = [
    {
        id: "pseudoPlanchePushup",
        legacyId: 1,
        name: "Pseudo Planche Push-Up",
        category: "push",
        level: 2,
        muscles: ["front delts", "chest", "triceps"],
        summary: "Hands by the hips and lean forward. Builds planche pressing strength",
        dose: "3–4 × 8–12",
        image: pseudoPlanche,
        cues: ["Hands at waist level, fingers turned out", "Lean your weight forward over the hands", "Elbows close to the body", "Hold a hollow body throughout"],
        tool: { to: "/repbot?exercise=pushup", label: "Count with RepBot" },
    },
    {
        id: "declinePushup",
        legacyId: 2,
        name: "Decline Push-Up",
        category: "push",
        level: 1,
        muscles: ["upper chest", "front delts", "triceps"],
        equipment: "bench or chair",
        summary: "Feet raised to load the upper chest and shoulders",
        dose: "3–4 × 10–15",
        image: declinePushup,
        cues: ["Feet on a stable surface", "Body in one straight line", "Lower the chest to the floor", "Keep the core braced"],
        tool: { to: "/repbot?exercise=pushup", label: "Count with RepBot" },
    },
    {
        id: "supinatedPushup",
        legacyId: 12,
        name: "Supinated Push-Up",
        category: "push",
        level: 1,
        muscles: ["biceps", "chest", "wrists"],
        summary: "Palms turned back. Loads the biceps and conditions the wrists",
        dose: "3 × 8–12",
        image: supinated,
        cues: ["Warm up the wrists first", "Elbows close to the body", "Don't let the elbows flare", "Stop if the wrists complain"],
        tool: { to: "/repbot?exercise=pushup", label: "Count with RepBot" },
    },
    {
        id: "benchDips",
        legacyId: 13,
        name: "Bench Dips",
        category: "push",
        level: 1,
        muscles: ["triceps", "front delts"],
        equipment: "bench or chair",
        summary: "Hands on a bench behind you. A triceps builder for beginners",
        dose: "3 × 10–15",
        image: benchDips,
        cues: ["Use a stable bench or chair", "Elbows point straight back", "Lower until the arms reach 90°", "Keep the shoulders down"],
        tool: { to: "/repbot?exercise=dip", label: "Count with RepBot" },
    },
    {
        id: "plancheLean",
        legacyId: 15,
        name: "Planche Lean",
        category: "holds",
        level: 1,
        muscles: ["front delts", "core", "wrists"],
        summary: "Push-up position with the shoulders past the hands. Planche prep",
        dose: "3 × 20–40 s",
        image: plancheLean,
        cues: ["Lean forward from the ankles", "Arms locked straight", "Push the floor away", "Brace the core"],
    },
    {
        id: "dragonFlag",
        legacyId: 6,
        name: "Dragon Flag",
        category: "core",
        level: 3,
        muscles: ["abs", "lats", "hip flexors"],
        equipment: "bench",
        summary: "A rigid body lowered from the shoulders. Full-core strength",
        dose: "3 × 5–8",
        image: dragonFlag,
        cues: ["Grip the bench behind your head", "Keep the body straight from shoulders to toes", "Lower with control", "Don't let the lower back arch"],
    },
    {
        id: "heelTouches",
        legacyId: 18,
        name: "Alternate Heel Touches",
        category: "core",
        level: 1,
        muscles: ["obliques", "abs"],
        summary: "Shoulders up, reach side to side for each heel",
        dose: "3 × 12–20 per side",
        image: heelTouches,
        cues: ["Lower back pressed to the floor", "Shoulders just off the ground", "Move slowly", "Feel it in the sides"],
    },
    {
        id: "obliqueRaise",
        legacyId: 20,
        name: "Side Oblique Raise",
        aka: ["Side Oblique Raises"],
        category: "core",
        level: 1,
        muscles: ["obliques"],
        summary: "Lying on your side, lift the torso with the obliques",
        dose: "3 × 10–15 per side",
        image: obliqueRaises,
        cues: ["Legs stacked and anchored", "Hands lightly behind the head", "Lift from the side of the waist", "No swinging"],
    },
    {
        id: "scissors",
        legacyId: 21,
        name: "Scissors",
        category: "core",
        level: 1,
        muscles: ["lower abs", "hip flexors"],
        summary: "Straight legs crossing up and down. Lower abs",
        dose: "3 × 10–15 per side",
        image: scissors,
        cues: ["Lower back pressed down", "Legs straight", "Move with control", "Only go as low as you can keep the back flat"],
    },
    {
        id: "birdDog",
        name: "Bird Dog",
        category: "core",
        level: 1,
        muscles: ["lower back", "glutes", "core"],
        summary: "On all fours, reach the opposite arm and leg long",
        dose: "3 × 8 per side",
        cues: ["Hands under shoulders, knees under hips", "Reach long, not high", "Keep the hips level", "Pause at full reach"],
        isNew: true,
    },
    {
        id: "deadBug",
        name: "Dead Bug",
        category: "core",
        level: 1,
        muscles: ["abs", "deep core"],
        summary: "On your back, lower the opposite arm and leg without arching",
        dose: "3 × 8 per side",
        cues: ["Arms up, knees over hips", "Lower back stays on the floor", "Breathe out as you extend", "Slow is harder"],
        isNew: true,
    },
    {
        id: "superman",
        name: "Superman Hold",
        category: "holds",
        level: 1,
        muscles: ["lower back", "glutes", "upper back"],
        summary: "Face down, lift the arms, chest and legs and hold",
        dose: "3 × 20–30 s",
        cues: ["Look at the floor", "Lift from the upper back", "Squeeze the glutes", "Keep the neck long"],
        isNew: true,
    },
    {
        id: "bearPlank",
        name: "Bear Plank",
        category: "holds",
        level: 1,
        muscles: ["core", "shoulders", "quads"],
        summary: "On hands and toes with the knees an inch off the floor",
        dose: "3 × 20–40 s",
        cues: ["Knees under hips, hands under shoulders", "Lift the knees one inch", "Back flat", "Breathe steadily"],
        isNew: true,
    },
    {
        id: "inchworm",
        name: "Inchworm",
        category: "mobility",
        level: 1,
        muscles: ["hamstrings", "shoulders", "core"],
        summary: "Fold down, walk the hands out to a plank and back",
        dose: "2 × 6",
        cues: ["Keep the legs as straight as you can", "Walk the hands out slowly", "Hold the plank for a breath", "Walk back and stand tall"],
        isNew: true,
    },
    {
        id: "childsPose",
        name: "Child's Pose",
        category: "mobility",
        level: 1,
        muscles: ["lower back", "lats", "hips"],
        summary: "Sit back onto the heels with the arms reaching long",
        dose: "2 × 45–60 s",
        cues: ["Knees wide, big toes together", "Sink the hips back", "Reach the hands forward", "Breathe into the back"],
        isNew: true,
    },
    {
        id: "chestStretch",
        legacyId: 10,
        name: "One-Arm Chest Stretch",
        aka: ["One Arm Chest Stretch"],
        category: "mobility",
        level: 1,
        muscles: ["chest", "front delts"],
        summary: "One arm on a wall, turn away. Opens the chest and shoulders",
        dose: "2–3 × 30–60 s per side",
        image: chestStretch,
        cues: ["Arm at shoulder height on the wall", "Turn the body away", "Feel it across the chest", "Don't force it"],
    },
    {
        id: "straightArmStretch",
        legacyId: 11,
        name: "Straight-Arm Backward Stretch",
        aka: ["Straight Arm Backwards Stretch"],
        category: "mobility",
        level: 1,
        muscles: ["chest", "front delts", "biceps"],
        summary: "Clasp the hands behind you and lift. Opens the front of the shoulders",
        dose: "2–3 × 30–60 s",
        image: straightArm,
        cues: ["Arms straight", "Fingers laced behind the back", "Lift up and back", "Chest open, chin level"],
    },
    {
        id: "frogPose",
        legacyId: 16,
        name: "Frog Pose",
        category: "mobility",
        level: 1,
        muscles: ["adductors", "hips"],
        summary: "Knees wide, hips back. A deep groin and hip opener",
        dose: "2–3 × 30–60 s",
        image: frogPose,
        cues: ["Knees and ankles in line", "Don't force the depth", "Breathe into the stretch", "Pad the knees if needed"],
    },
    {
        id: "hipFlexorStretch",
        legacyId: 22,
        name: "Hip Flexor Stretch",
        category: "mobility",
        level: 1,
        muscles: ["hip flexors", "quads"],
        summary: "Half-kneeling, push the hips forward",
        dose: "2–3 × 30–60 s per side",
        image: hipFlexor,
        cues: ["Front knee at 90°", "Torso upright", "Squeeze the back glute", "Shift forward gently"],
    },
    {
        id: "downwardDog",
        legacyId: 23,
        name: "Downward Dog",
        category: "mobility",
        level: 1,
        muscles: ["hamstrings", "calves", "shoulders"],
        summary: "Hips high, heels down. Shoulders, hamstrings and calves",
        dose: "2–3 × 30–60 s",
        image: downwardDog,
        cues: ["Make an upside-down V", "Press the heels toward the floor", "Inner elbows face each other", "Lengthen the spine"],
    },
    {
        id: "worldsGreatestStretch",
        legacyId: 24,
        name: "World's Greatest Stretch",
        category: "mobility",
        level: 2,
        muscles: ["hips", "thoracic spine", "hamstrings"],
        summary: "Lunge, rotate and reach. Hips, spine and shoulders in one flow",
        dose: "2–3 × 5–8 per side",
        image: worldsGreatest,
        cues: ["Start in a long lunge", "Hand inside the front foot", "Rotate and reach to the ceiling", "Flow from rep to rep"],
    },
    {
        id: "butterfly",
        legacyId: 25,
        name: "Butterfly",
        category: "mobility",
        level: 1,
        muscles: ["adductors", "hips"],
        summary: "Soles together, knees down. Inner thighs and hips",
        dose: "2–3 × 30–60 s",
        image: butterfly,
        cues: ["Sit tall with the soles together", "Let the knees drop", "Press the knees lightly", "Lean forward to go deeper"],
    },
].map((g) => ({ equipment: "none", kind: "guide", tool: null, setup: null, ...g }));

/** Every exercise in the library. */
export const LIBRARY = [...fromCamera, ...GUIDES];

export const LIBRARY_BY_ID = Object.fromEntries(LIBRARY.map((e) => [e.id, e]));

const norm = (s = "") => s.toLowerCase().replace(/[^a-z]/g, "");

/** The exercise a name refers to, including names used by older pages. */
export const findExercise = (name) => {
    const n = norm(name);
    return LIBRARY.find((e) => norm(e.name) === n || (e.aka || []).some((a) => norm(a) === n));
};

/** Old saved exercises used numeric ids from the first library. */
export const byLegacyId = (n) => LIBRARY.find((e) => e.legacyId === n);

export const MUSCLES = [...new Set(LIBRARY.flatMap((e) => e.muscles))].sort();
