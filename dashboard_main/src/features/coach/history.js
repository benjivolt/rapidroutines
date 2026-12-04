// Turns the saved training log into the per-exercise history the coach compares against.
// Entries come from the exercise context (account or this browser), oldest first.

const time = (e) => Date.parse(e?.timestamp);

/** Earlier RepBot sets of one exercise, in the shape repDebrief() expects. */
export function repHistory(entries, exerciseId) {
    return (Array.isArray(entries) ? entries : [])
        .filter((e) => e.source === "repbot" && e.exerciseType === exerciseId && Number.isFinite(time(e)))
        .map((e) => ({
            t: time(e),
            reps: e.count ?? null,
            score: e.score ?? null,
            depth: e.depth ?? null,
            heldTo: e.heldTo ?? null,
            speedLoss: e.speedLoss ?? null,
            faults: e.faults ?? [],
        }))
        .sort((a, b) => a.t - b.t);
}

/** Earlier HoldBot holds of one skill, in the shape holdDebrief() expects. */
export function holdHistory(entries, holdId) {
    return (Array.isArray(entries) ? entries : [])
        .filter((e) => (e.source === "holdbot" || e.mode === "hold") && e.exerciseType === holdId && Number.isFinite(time(e)))
        .map((e) => ({ t: time(e), seconds: Number(e.seconds) || 0, bestStreak: e.bestStreak ?? null }))
        .sort((a, b) => a.t - b.t);
}

/** The fault the last debrief asked you to work on, so the live coach can watch for it first. */
export function focusFault(debrief) {
    return debrief?.findings?.find((f) => f.kind === "fix" && f.fault)?.fault ?? null;
}
