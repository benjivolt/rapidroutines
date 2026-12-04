// BlazePose / MediaPipe Pose landmark indices (33-point topology).
export const LM = Object.freeze({
  nose: 0,
  leftEyeInner: 1,
  leftEye: 2,
  leftEyeOuter: 3,
  rightEyeInner: 4,
  rightEye: 5,
  rightEyeOuter: 6,
  leftEar: 7,
  rightEar: 8,
  mouthLeft: 9,
  mouthRight: 10,
  leftShoulder: 11,
  rightShoulder: 12,
  leftElbow: 13,
  rightElbow: 14,
  leftWrist: 15,
  rightWrist: 16,
  leftPinky: 17,
  rightPinky: 18,
  leftIndex: 19,
  rightIndex: 20,
  leftThumb: 21,
  rightThumb: 22,
  leftHip: 23,
  rightHip: 24,
  leftKnee: 25,
  rightKnee: 26,
  leftAnkle: 27,
  rightAnkle: 28,
  leftHeel: 29,
  rightHeel: 30,
  leftFootIndex: 31,
  rightFootIndex: 32,
});

export const LANDMARK_COUNT = 33;

// Joints that come in left/right pairs, keyed by the short name used in exercise definitions.
export const PAIRED = Object.freeze({
  shoulder: ['leftShoulder', 'rightShoulder'],
  elbow: ['leftElbow', 'rightElbow'],
  wrist: ['leftWrist', 'rightWrist'],
  hip: ['leftHip', 'rightHip'],
  knee: ['leftKnee', 'rightKnee'],
  ankle: ['leftAnkle', 'rightAnkle'],
  heel: ['leftHeel', 'rightHeel'],
  foot: ['leftFootIndex', 'rightFootIndex'],
  ear: ['leftEar', 'rightEar'],
});

// Bones drawn by the overlay renderer, grouped so faulty regions can be highlighted.
export const BONES = Object.freeze([
  ['leftShoulder', 'rightShoulder', 'torso'],
  ['leftShoulder', 'leftHip', 'torso'],
  ['rightShoulder', 'rightHip', 'torso'],
  ['leftHip', 'rightHip', 'torso'],
  ['leftShoulder', 'leftElbow', 'leftArm'],
  ['leftElbow', 'leftWrist', 'leftArm'],
  ['rightShoulder', 'rightElbow', 'rightArm'],
  ['rightElbow', 'rightWrist', 'rightArm'],
  ['leftHip', 'leftKnee', 'leftLeg'],
  ['leftKnee', 'leftAnkle', 'leftLeg'],
  ['leftAnkle', 'leftHeel', 'leftLeg'],
  ['leftHeel', 'leftFootIndex', 'leftLeg'],
  ['leftAnkle', 'leftFootIndex', 'leftLeg'],
  ['rightHip', 'rightKnee', 'rightLeg'],
  ['rightKnee', 'rightAnkle', 'rightLeg'],
  ['rightAnkle', 'rightHeel', 'rightLeg'],
  ['rightHeel', 'rightFootIndex', 'rightLeg'],
  ['rightAnkle', 'rightFootIndex', 'rightLeg'],
]);

export const SIDES = Object.freeze(['left', 'right']);
export const otherSide = (side) => (side === 'left' ? 'right' : 'left');
export const sideIndex = (side) => (side === 'left' ? 0 : 1);
