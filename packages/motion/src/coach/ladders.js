import { EXERCISE_BY_ID } from '../exercises.js';

/**
 * Movement families ordered from easier to harder. Every id is a RepBot exercise, so a coach
 * suggestion to switch variation can always be checked by the camera.
 */
const FAMILIES = [
  ['pushup', 'widePushup', 'diamondPushup'],
  ['pikePushup', 'dip'],
  ['invertedRow', 'pullUp'],
  ['squat', 'sumoSquat', 'jumpSquat', 'cossackSquat', 'pistolSquat'],
  ['lunge', 'bulgarianSplitSquat', 'pistolSquat'],
  ['gluteBridge', 'hipHinge'],
  ['sitUp', 'legRaise', 'vUp', 'hangingLegRaise'],
  ['jumpingJack', 'highKnees', 'mountainClimber', 'burpee'],
];

/** Easier versions that the camera does not check, for when there is no easier RepBot move. */
const OFF_CAMERA_EASIER = {
  pushup: 'incline push-ups with your hands on a bench',
  invertedRow: 'inverted rows with your feet closer to the bar',
  pullUp: 'slow negatives: jump to the top and lower for 3 seconds',
  dip: 'bench dips with your feet on the floor',
  squat: 'squats to a chair or box',
  pikePushup: 'pike push-ups with your feet on the floor and hips lower',
  sitUp: 'crunches',
  hangingLegRaise: 'hanging knee raises',
  pistolSquat: 'pistol squats to a box',
  bulgarianSplitSquat: 'split squats with the back foot on the floor',
};

/** Next easier and harder RepBot variation of an exercise, if any. */
export function variations(id) {
  for (const fam of FAMILIES) {
    const i = fam.indexOf(id);
    if (i === -1) continue;
    return {
      easier: i > 0 ? EXERCISE_BY_ID[fam[i - 1]] ?? null : null,
      harder: i < fam.length - 1 ? EXERCISE_BY_ID[fam[i + 1]] ?? null : null,
      offCamera: OFF_CAMERA_EASIER[id] ?? null,
    };
  }
  return { easier: null, harder: null, offCamera: OFF_CAMERA_EASIER[id] ?? null };
}

/**
 * Cues rewritten to point at the movement's effect rather than the body part, where that reads
 * naturally. Attention on the effect tends to help people learn a movement (Wulf, 2010).
 */
export const EXTERNAL_CUES = {
  hipsSag: 'Make one straight line from heels to head.',
  hipsPike: 'Lower your hips into one straight line.',
  kneesCave: 'Spread the floor apart with your feet.',
  chestDrop: 'Keep your eyes on the wall in front of you.',
  elbowSwing: 'Move the weight straight up and down.',
  kipping: 'Pull the bar to your chest without swinging.',
  squatting: 'Push your hips back toward the wall behind you.',
  leanForward: 'Drop your back knee straight down to the floor.',
  tooHigh: 'Stop when your hands reach shoulder height.',
  feetFar: 'Walk your heels in toward your hips.',
  bentKnees: 'Reach your toes long.',
  hipsDrop: 'Push the floor away and keep your hips high.',
};

export const cueFor = (ex, id) => EXTERNAL_CUES[id] ?? ex?.checks?.find((c) => c.id === id)?.cue ?? null;
export const faultLabel = (ex, id) => FAULT_LABELS[id] ?? ex?.checks?.find((c) => c.id === id)?.cue ?? id;

/** Short names for faults, used in sentences such as "hips sagged from rep 8". */
export const FAULT_LABELS = {
  hipsSag: 'hips sagged',
  hipsPike: 'hips piked up',
  handsNarrow: 'hands drifted narrow',
  handsWide: 'hands drifted apart',
  hipsDrop: 'hips dropped',
  leanTooFar: 'torso leaned too far',
  leanBack: 'you leaned back',
  elbowsDrop: 'elbows dropped',
  kipping: 'legs swung',
  elbowSwing: 'elbows swung',
  tooHigh: 'arms went above shoulder height',
  bentArms: 'arms bent',
  chestDrop: 'chest dropped',
  kneesCave: 'knees caved in',
  leanForward: 'torso tipped forward',
  feetFar: 'feet were too far out',
  kneesBend: 'knees bent',
  squatting: 'knees bent into a squat',
  bentKnees: 'knees bent',
};
