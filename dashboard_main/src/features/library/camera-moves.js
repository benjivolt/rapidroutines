import { EXERCISES } from "@motion/exercises.js";
import { HOLDS } from "@motion/holds.js";
import { MOBILITY_TESTS } from "@motion/mobility.js";

const HOLD_MUSCLES = {
    plank: ["core", "shoulders"],
    sidePlank: ["obliques", "core"],
    hollowBody: ["abs", "hip flexors"],
    lSit: ["abs", "hip flexors", "triceps"],
    wallSit: ["quads", "glutes"],
    deadHang: ["grip", "lats"],
    handstand: ["shoulders", "balance"],
    frontLever: ["lats", "core"],
    planche: ["front delts", "core"],
};
const TEST_MUSCLES = {
    overheadReach: ["shoulders", "lats"],
    straightLegRaise: ["hamstrings"],
    forwardFold: ["hamstrings", "lower back"],
    deepSquat: ["hips", "ankles"],
    sideBend: ["obliques"],
    ankleDorsiflexion: ["calves"],
};

/** Every move the camera tools can count, time or measure, in one shape. */
export const CAMERA_MOVES = [
    ...EXERCISES.map((e) => ({
        id: e.id,
        kind: "rep",
        name: e.name,
        category: e.category,
        level: e.level,
        muscles: e.muscles,
        equipment: e.equipment,
        view: e.view,
        setup: e.setup,
        cues: e.cues,
        sides: e.sides,
        to: `/repbot?exercise=${e.id}`,
        tool: "RepBot",
    })),
    ...HOLDS.map((h) => ({
        id: h.id,
        kind: "hold",
        name: h.name,
        category: "holds",
        level: h.level,
        muscles: HOLD_MUSCLES[h.id] || [],
        equipment: h.id === "deadHang" || h.id === "frontLever" ? "pull-up bar" : h.id === "lSit" ? "parallettes or floor" : "none",
        view: h.view,
        setup: h.setup,
        cues: h.criteria.map((c) => c.label),
        target: h.target,
        to: `/holdbot?hold=${h.id}`,
        tool: "HoldBot",
    })),
    ...MOBILITY_TESTS.map((t) => ({
        id: t.id,
        kind: "test",
        name: t.name,
        category: "mobility",
        level: 1,
        muscles: TEST_MUSCLES[t.id] || [t.area.toLowerCase()],
        equipment: "none",
        view: t.view,
        setup: t.instructions,
        cues: t.stretches.map((s) => `Improve it with: ${s}`),
        sides: t.sides,
        to: "/mobility",
        tool: "Mobility Scan",
    })),
];

export const CAMERA_CATEGORIES = [
    { id: "all", label: "All" },
    { id: "push", label: "Push" },
    { id: "pull", label: "Pull" },
    { id: "legs", label: "Legs" },
    { id: "core", label: "Core" },
    { id: "cardio", label: "Cardio" },
    { id: "holds", label: "Holds" },
    { id: "mobility", label: "Mobility" },
];

export const MUSCLES = [...new Set(CAMERA_MOVES.flatMap((m) => m.muscles))].sort();
