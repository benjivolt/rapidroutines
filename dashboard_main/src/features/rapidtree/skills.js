// RapidTree skill paths. Progress is saved as { [category]: [{ id, isCompleted, isLocked }] }.
// goal: the standard to hit before marking a skill done. verify: a camera tool that can check it.

export const CATEGORIES = [
    { id: "push", label: "Push", focus: "Chest, shoulders, triceps" },
    { id: "pull", label: "Pull", focus: "Back, biceps, grip" },
    { id: "legs", label: "Legs", focus: "Quads, glutes, hamstrings" },
    { id: "core", label: "Core", focus: "Abs and compression" },
    { id: "mobility", label: "Mobility", focus: "Joints and flexibility" },
    { id: "skills", label: "Skills", focus: "Balance and static strength" },
];

export const SKILLS = {
    push: [
        {"id":"inclinePushUp","title":"Incline Push-Ups","level":"Beginner","goal":"3 × 15","desc":"Easier push-up with hands elevated, reducing body weight resistance.","tips":["Find stable elevated surface","Keep body straight","Lower chest to edge"],"verify":"/repbot?exercise=pushup"},
        {"id":"kneelingPushUp","title":"Kneeling Push-Ups","level":"Beginner","goal":"3 × 15","desc":"Push-up performed from knees to reduce resistance for beginners.","tips":["Maintain straight line from knees to head","Keep core engaged","Full range of motion"],"verify":"/repbot?exercise=pushup"},
        {"id":"pushUp","title":"Regular Push-Ups","level":"Beginner","goal":"3 × 12","desc":"The standard push-up works the chest, shoulders, triceps, and core.","tips":["Keep body in a straight line","Lower until chest nearly touches ground","Keep elbows at about 45°"],"verify":"/repbot?exercise=pushup"},
        {"id":"widePushUp","title":"Wide Push-Ups","level":"Beginner-Int","goal":"3 × 12","desc":"Push-ups with hands wider than shoulders to focus on chest muscles.","tips":["Hands wider than shoulders","Keep elbows tracking over wrists","Engage chest muscles"],"verify":"/repbot?exercise=widePushup"},
        {"id":"declinePushUp","title":"Decline Push-Ups","level":"Beginner-Int","goal":"3 × 10","desc":"Push-ups with feet elevated to target upper chest and shoulders.","tips":["Elevate feet on stable surface","Keep core tight","Control the movement"],"verify":"/repbot?exercise=pushup"},
        {"id":"diamondPushUp","title":"Diamond Push-Ups","level":"Intermediate","goal":"3 × 10","desc":"Hands form a diamond shape to focus on triceps development.","tips":["Form diamond with hands","Keep elbows close to body","Focus on triceps"],"verify":"/repbot?exercise=diamondPushup"},
        {"id":"pseudoPlanche","title":"Pseudo Planche Push-Ups","level":"Intermediate","goal":"3 × 8","desc":"Hands positioned near hips with forward lean to build planche strength.","tips":["Fingers point to feet","Lean forward","Keep shoulders depressed"]},
        {"id":"pikePushUp","title":"Pike Push-Ups","level":"Intermediate","goal":"3 × 10","desc":"Body forms an inverted V to shift focus to shoulders.","tips":["Form an inverted V","Keep head between arms","Focus on shoulders"],"verify":"/repbot?exercise=pikePushup"},
        {"id":"wallHsPushUp","title":"Wall Handstand Push-Ups","level":"Advanced","goal":"3 × 5","desc":"Handstand push-ups using wall support for stability.","tips":["Maintain alignment","Control the descent","Push through full range"]},
        {"id":"archPushUp","title":"Archer Push-Ups","level":"Advanced","goal":"3 × 6 / side","desc":"One arm moves outward during push-up for uneven resistance.","tips":["Extend one arm out","Keep core stable","Alternate sides"]},
        {"id":"ringPushUp","title":"Ring Push-Ups","level":"Advanced","goal":"3 × 10","desc":"Push-ups on gymnastic rings for increased stabilization.","tips":["Stabilize the rings","Keep wrists straight","Control the movement"]},
        {"id":"handstandPushUp","title":"Handstand Push-Ups","level":"Advanced","goal":"3 × 3","desc":"Vertical push-ups in handstand position for shoulder strength.","tips":["Maintain vertical alignment","Lower with control","Press strongly"]},
        {"id":"oneArmPushup","title":"One-Arm Push-Ups","level":"Elite","goal":"3 × 3 / side","desc":"Advanced push-up using only one arm for extreme strength.","tips":["Widen feet for balance","Turn body slightly","Control the movement"]},
        {"id":"planchePushUp","title":"Planche Push-Ups","level":"Elite","goal":"1 × 3","desc":"Push-ups performed in the horizontal planche position.","tips":["Maintain body position","Protract shoulders","Press with control"]},
        {"id":"maltese","title":"Maltese Push-Ups","level":"Elite","goal":"1 × 1","desc":"Extremely advanced hold with arms wide and body parallel to ground.","tips":["Build prerequisite strength","Use assistance if needed","Focus on shoulder depression"]},
    ],
    pull: [
        {"id":"scapulaPull","title":"Scapula Pulls","level":"Beginner","goal":"3 × 12","desc":"Fundamental hanging exercise focusing on shoulder blade control.","tips":["Engage shoulder blades","Pull down and together","Hold briefly at bottom"]},
        {"id":"activeHang","title":"Active Hangs","level":"Beginner","goal":"45 s","desc":"Hanging with engaged shoulders to build grip and shoulder stability.","tips":["Shoulders away from ears","Create full-body tension","Practice controlled breathing"],"verify":"/holdbot?hold=deadHang"},
        {"id":"negPullUp","title":"Negative Pull-Ups","level":"Beginner","goal":"3 × 5, 5 s down","desc":"Lowering from the top of a pull-up to build initial strength.","tips":["Start at top position","Lower slowly (3-5 seconds)","Control the descent"]},
        {"id":"australianPull","title":"Australian Pull-Ups","level":"Beginner-Int","goal":"3 × 12","desc":"Horizontal pulling with body at an angle under a bar.","tips":["Keep body straight","Pull chest to bar","Lower with control"],"verify":"/repbot?exercise=invertedRow"},
        {"id":"chinUp","title":"Chin-Ups","level":"Intermediate","goal":"3 × 8","desc":"Vertical pull with palms facing you, emphasizing biceps.","tips":["Palms face toward you","Pull to chin over bar","Engage biceps and back"],"verify":"/repbot?exercise=pullUp"},
        {"id":"pullUp","title":"Pull-Ups","level":"Intermediate","goal":"3 × 8","desc":"Vertical pull with palms away, focusing on back and lats.","tips":["Palms face away","Pull chest to bar","Avoid swinging"],"verify":"/repbot?exercise=pullUp"},
        {"id":"widePullUp","title":"Wide-Grip Pull-Ups","level":"Intermediate","goal":"3 × 6","desc":"Pull-ups with wide grip to target outer lats.","tips":["Wide grip","Focus on lats","Pull with controlled movement"],"verify":"/repbot?exercise=pullUp"},
        {"id":"lSitPullUp","title":"L-Sit Pull-Ups","level":"Advanced","goal":"3 × 5","desc":"Pull-ups while holding legs extended horizontally.","tips":["Keep legs at 90°","Maintain position throughout","Pull with power"]},
        {"id":"archPullUp","title":"Archer Pull-Ups","level":"Advanced","goal":"3 × 4 / side","desc":"One arm moves outward during the pull for varied resistance.","tips":["Extend one arm at top","Keep tension","Control movement speed"]},
        {"id":"typeWriter","title":"Typewriter Pull-Ups","level":"Advanced","goal":"3 × 3 / side","desc":"Horizontal sliding movement at the top of a pull-up.","tips":["Pull up then slide across","Maintain height","Keep shoulders engaged"]},
        {"id":"clappingPull","title":"Clapping Pull-Ups","level":"Advanced","goal":"3 × 3","desc":"Explosive pull-ups with a momentary release to clap.","tips":["Pull explosively","Clap quickly","Catch safely"]},
        {"id":"muscleUp","title":"Muscle-Ups","level":"Advanced","goal":"3 × 3","desc":"Pull-up transitioning over the bar into a dip.","tips":["Use false grip","Pull explosively","Transition smoothly"]},
        {"id":"oneArmPull","title":"One-Arm Pull-Ups","level":"Elite","goal":"1 × 1 / side","desc":"Pull-up performed with only one arm.","tips":["Minimal assistance","Keep body stable","Build with negatives first"]},
        {"id":"frontLeverPull","title":"Front Lever Pull-Ups","level":"Elite","goal":"3 × 3","desc":"Pulling while maintaining a horizontal body position.","tips":["Maintain body position","Pull from lever to bar","Control the movement"]},
        {"id":"oneArmMuscleUp","title":"One-Arm Muscle-Up","level":"Elite","goal":"1 × 1","desc":"Single-arm transition from below to above the bar.","tips":["Master one-arm pull first","Use false grip","Practice transition separately"]},
    ],
    legs: [
        {"id":"assistSquat","title":"Assisted Squats","level":"Beginner","goal":"3 × 15","desc":"Supported squats to learn proper form and build initial strength.","tips":["Use support only for balance","Weight in heels","Keep back neutral"],"verify":"/repbot?exercise=squat"},
        {"id":"squat","title":"Air Squats","level":"Beginner","goal":"3 × 20","desc":"Basic squatting movement targeting quads, hamstrings, and glutes.","tips":["Feet shoulder-width","Knees track over toes","Hips below parallel"],"verify":"/repbot?exercise=squat"},
        {"id":"lunge","title":"Forward Lunges","level":"Beginner","goal":"3 × 12 / side","desc":"Step forward into a split stance, targeting legs individually.","tips":["Step forward with control","Front knee over ankle","Drive through heel"],"verify":"/repbot?exercise=lunge"},
        {"id":"sideLunge","title":"Side Lunges","level":"Beginner","goal":"3 × 10 / side","desc":"Lateral movement targeting inner and outer thighs.","tips":["Step wide to side","Keep toes forward","Sit back and down"],"verify":"/repbot?exercise=cossackSquat"},
        {"id":"calfRaise","title":"Calf Raises","level":"Beginner","goal":"3 × 20","desc":"Rising onto toes to strengthen calf muscles.","tips":["Rise fully onto balls of feet","Lower heels below level","Keep legs straight"],"verify":"/repbot?exercise=calfRaise"},
        {"id":"bulgarianSquat","title":"Bulgarian Split Squats","level":"Intermediate","goal":"3 × 10 / side","desc":"Single-leg squat with rear foot elevated for increased difficulty.","tips":["Elevate rear foot","Keep front foot flat","Upright torso"],"verify":"/repbot?exercise=bulgarianSplitSquat"},
        {"id":"jumpSquat","title":"Jump Squats","level":"Intermediate","goal":"3 × 12","desc":"Explosive squats with a jump at the top for power development.","tips":["Land softly","Bend knees to absorb","Explode upward"],"verify":"/repbot?exercise=jumpSquat"},
        {"id":"deepSquat","title":"Deep Squats","level":"Intermediate","goal":"60 s at the bottom","desc":"Full-range squats going below parallel for mobility and strength.","tips":["Keep heels down","Maintain neutral spine","Go below parallel"],"verify":"/mobility"},
        {"id":"walljumpSquat","title":"Cossack Squats","level":"Intermediate","goal":"3 × 8 / side","desc":"Side-to-side squats working hip mobility and leg strength.","tips":["Wide stance","Shift weight side to side","Keep chest up"],"verify":"/repbot?exercise=cossackSquat"},
        {"id":"singleLegCalfRaise","title":"Single-Leg Calf Raises","level":"Intermediate","goal":"3 × 15 / side","desc":"Calf raises on one leg for increased resistance.","tips":["Light support for balance","Full range of motion","Control the movement"],"verify":"/repbot?exercise=calfRaise"},
        {"id":"singleLegBridge","title":"Single-Leg Bridges","level":"Intermediate","goal":"3 × 12 / side","desc":"Hip raise using one leg to target glutes and hamstrings.","tips":["Shoulders on ground","Extend non-working leg","Squeeze glutes at top"],"verify":"/repbot?exercise=gluteBridge"},
        {"id":"shrimpsquat","title":"Shrimp Squats","level":"Advanced","goal":"3 × 5 / side","desc":"Single-leg squat with non-working leg held behind.","tips":["Hold rear foot","Control the descent","Keep chest up"]},
        {"id":"pistolSquat","title":"Pistol Squats","level":"Advanced","goal":"3 × 5 / side","desc":"One-legged squat with other leg extended forward.","tips":["Arms forward for balance","Keep heel down","Control the movement"],"verify":"/repbot?exercise=pistolSquat"},
        {"id":"naturalLegExt","title":"Natural Leg Extensions","level":"Advanced","goal":"3 × 5","desc":"Kneeling exercise focusing on quadriceps strength.","tips":["Kneel on soft surface","Maintain straight body","Use hands if needed"]},
        {"id":"deepPistolSquat","title":"Deep Pistol Squats","level":"Elite","goal":"3 × 5 / side","desc":"Full-range pistol squat with extra depth and control.","tips":["Full range of motion","Keep heel planted","Rise without momentum"],"verify":"/repbot?exercise=pistolSquat"},
    ],
    core: [
        {"id":"deadBug","title":"Dead Bug","level":"Beginner","goal":"3 × 10 / side","desc":"Core stability exercise with opposite arm and leg movements.","tips":["Press lower back to floor","Extend opposite limbs","Breathe normally"]},
        {"id":"plank","title":"Plank","level":"Beginner","goal":"60 s","desc":"Holding a push-up position on forearms to build core endurance.","tips":["Straight line head to heels","Shoulders over elbows","Engage core fully"],"verify":"/holdbot?hold=plank"},
        {"id":"kneeRaise","title":"Knee Raises","level":"Beginner","goal":"3 × 12","desc":"Lifting knees toward chest while hanging or supported.","tips":["Avoid swinging","Lift knees to chest","Lower with control"],"verify":"/repbot?exercise=hangingLegRaise"},
        {"id":"mountainClimber","title":"Mountain Climbers","level":"Beginner","goal":"3 × 30","desc":"Dynamic plank with alternating knee drives to chest.","tips":["Keep hips level","Drive knees to chest","Maintain plank position"],"verify":"/repbot?exercise=mountainClimber"},
        {"id":"sidePlank","title":"Side Plank","level":"Beginner-Int","goal":"45 s / side","desc":"Lateral core exercise balancing on one forearm and foot edge.","tips":["Stack feet or stagger","Keep body straight","Lift free arm for challenge"],"verify":"/holdbot?hold=sidePlank"},
        {"id":"legRaise","title":"Hanging Leg Raises","level":"Beginner-Int","goal":"3 × 10","desc":"Lifting straight legs while hanging to target lower abs.","tips":["Keep legs straight","Avoid swinging","Control the lowering"],"verify":"/repbot?exercise=hangingLegRaise"},
        {"id":"windshieldWiper","title":"Windshield Wipers","level":"Intermediate","goal":"3 × 8 / side","desc":"Rotating legs side to side while lying on back.","tips":["Keep shoulders down","Control the movement","Engage obliques"]},
        {"id":"hollowHold","title":"Hollow Body Hold","level":"Intermediate","goal":"45 s","desc":"Holding body in a curved dish position for core compression.","tips":["Lower back to floor","Adjust limb height for difficulty","Keep breathing"],"verify":"/holdbot?hold=hollowBody"},
        {"id":"lsit","title":"L-Sit","level":"Advanced","goal":"20 s","desc":"Holding body supported with legs extended forward horizontally.","tips":["Push shoulders down","Keep legs straight","Breathe despite compression"],"verify":"/holdbot?hold=lSit"},
        {"id":"abWheel","title":"Ab Wheel Rollout","level":"Advanced","goal":"3 × 8","desc":"Rolling device used for intense core stability training.","tips":["Start on knees","Slight arch in lower back","Roll out only as far as controllable"]},
        {"id":"dragonFlag","title":"Dragon Flag","level":"Advanced","goal":"3 × 5","desc":"Advanced core exercise keeping body rigid while pivoting from shoulders.","tips":["Support upper body","Keep body rigid","Lower with control"]},
        {"id":"vSit","title":"V-Sit","level":"Advanced","goal":"10 s","desc":"Advanced L-sit with legs raised higher in a V shape.","tips":["Press hands down","Lean back slightly","Lift legs higher than L-sit"]},
        {"id":"backLever","title":"Back Lever","level":"Elite","goal":"10 s","desc":"Horizontal hold facing down, suspended from a bar.","tips":["Start with tuck position","Keep arms straight","Maintain body tension"]},
        {"id":"frontLever","title":"Front Lever","level":"Elite","goal":"10 s","desc":"Horizontal hold facing up, suspended from a bar.","tips":["Build with tuck first","Straight arms","Engaged lats"],"verify":"/holdbot?hold=frontLever"},
        {"id":"manna","title":"Manna","level":"Elite","goal":"3 s","desc":"Elite gymnastic hold with legs extended forward beyond hands.","tips":["Master L-sit first","Lean forward","Press strongly with straight arms"]},
    ],
    mobility: [
        {"id":"neckRotation","title":"Neck Rotations","level":"All Levels","goal":"2 min daily","desc":"Gentle circular movements to release neck tension.","tips":["Move slowly","Avoid pain","Breathe deeply"]},
        {"id":"wristMob","title":"Wrist Mobility","level":"All Levels","goal":"2 min daily","desc":"Wrist movements in all directions for hand support preparation.","tips":["Move in all directions","Apply gentle pressure","Do before hand balancing"]},
        {"id":"shoulderMob","title":"Shoulder Mobility","level":"All Levels","goal":"3 min daily","desc":"Movements to improve shoulder joint range of motion.","tips":["Include all movement planes","Start small, increase range","Regular practice"],"verify":"/mobility"},
        {"id":"thoracicRotation","title":"Thoracic Rotations","level":"All Levels","goal":"2 × 10 / side","desc":"Rotational movements targeting the middle back.","tips":["Keep hips stable","Rotate from middle back","Use arm positions to enhance"]},
        {"id":"catCow","title":"Cat-Cow Stretch","level":"All Levels","goal":"2 × 10","desc":"Alternating between arching and rounding the spine.","tips":["Follow your breath","Move segment by segment","Keep wrists aligned"]},
        {"id":"hipMob","title":"Hip Mobility","level":"All Levels","goal":"5 min daily","desc":"Movements to improve hip joint mobility in all directions.","tips":["Move in all directions","Find tight spots","Consistent practice"],"verify":"/mobility"},
        {"id":"butterflyStretch","title":"Butterfly Stretch","level":"All Levels","goal":"2 × 60 s","desc":"Seated stretch for inner thighs and hips.","tips":["Sit tall","Gentle knee pressure","Lean forward for intensity"]},
        {"id":"spinalFlex","title":"Spinal Flexibility","level":"All Levels","goal":"5 min daily","desc":"Various movements to improve spinal mobility.","tips":["Move with breath","Include all directions","Keep movements controlled"],"verify":"/mobility"},
        {"id":"ankleMob","title":"Ankle Mobility","level":"All Levels","goal":"2 × 10 / side","desc":"Ankle movements to improve squatting and balance.","tips":["Focus on dorsiflexion","Include rotations","Weight-bearing when ready"],"verify":"/mobility"},
        {"id":"germanHang","title":"German Hang","level":"Intermediate","goal":"3 × 20 s","desc":"Shoulder extension stretch used for advanced gymnastics preparation.","tips":["Support with feet","Open chest","Build time gradually"]},
        {"id":"chestStretch","title":"Deep Chest Stretch","level":"Intermediate","goal":"2 × 45 s","desc":"Stretches to open the chest and counteract pushing tightness.","tips":["Use doorway or wall","Keep shoulders down","Try different angles"]},
        {"id":"pancake","title":"Pancake Stretch","level":"Advanced","goal":"Chest near the floor","desc":"Wide-legged forward fold for hip and hamstring flexibility.","tips":["Sit with wide legs","Knees up","Fold from hips"],"verify":"/mobility"},
        {"id":"frontSplit","title":"Front Split","level":"Advanced","goal":"Hips near the floor","desc":"Forward and backward leg split for hamstring and hip flexor flexibility.","tips":["Square hips","Lower slowly","Back knee pointing down"]},
        {"id":"middleSplit","title":"Middle Split","level":"Advanced","goal":"Hips near the floor","desc":"Lateral leg split for adductor and hip flexibility.","tips":["Toes up or slightly out","Support with hands","Keep pelvis neutral"]},
        {"id":"bridgeStretch","title":"Full Bridge","level":"Advanced","goal":"3 × 15 s","desc":"Back bend with hands and feet on floor for spine and shoulder mobility.","tips":["Push through arms","Feet hip-width","Work toward straight arms"]},
    ],
    skills: [
        {"id":"ctw","title":"Crow to Wall","level":"Beginner","goal":"30 s","desc":"Crow pose with feet touching wall for support while learning.","tips":["Hands shoulder-width","Knees on arms","Toes touch wall"]},
        {"id":"frogstand","title":"Frog Stand","level":"Beginner-Int","goal":"30 s","desc":"Basic hand balance with knees resting on elbows.","tips":["Bent elbows","Knees on upper arms","Look at floor ahead"]},
        {"id":"crow","title":"Crow Pose","level":"Beginner-Int","goal":"30 s","desc":"Arm balance with knees resting on backs of arms.","tips":["Spread fingers wide","Look slightly forward","Engage core"]},
        {"id":"lsit","title":"L-Sit","level":"Intermediate","goal":"20 s","desc":"Holding body supported with legs extended forward horizontally.","tips":["Push shoulders down","Keep legs straight","Breathe despite compression"],"verify":"/holdbot?hold=lSit"},
        {"id":"wallHandstand","title":"Wall Handstand","level":"Intermediate","goal":"60 s","desc":"Inverted position using wall for support.","tips":["Straight arms","Find balance point","Work on endurance"],"verify":"/holdbot?hold=handstand"},
        {"id":"handstand","title":"Free Handstand","level":"Advanced","goal":"30 s","desc":"Free-standing vertical balance on hands.","tips":["Stack joints vertically","Engaged body","Small finger adjustments"],"verify":"/holdbot?hold=handstand"},
        {"id":"tuckedPlanche","title":"Tuck Planche","level":"Advanced","goal":"15 s","desc":"Horizontal body hold with knees tucked to chest.","tips":["Lock elbows","Tight tuck","Strong shoulder protraction"],"verify":"/holdbot?hold=planche"},
        {"id":"advTuckPlanche","title":"Advanced Tuck Planche","level":"Advanced","goal":"10 s","desc":"Tuck planche with legs extended slightly forward.","tips":["Extend knees slightly","Maintain shoulder position","Hips at hand level"],"verify":"/holdbot?hold=planche"},
        {"id":"straddle","title":"Straddle Planche","level":"Advanced","goal":"5 s","desc":"Planche variation with legs spread wide.","tips":["Lean forward","Wide legs","Protract shoulders"],"verify":"/holdbot?hold=planche"},
        {"id":"humanFlag","title":"Human Flag","level":"Advanced","goal":"5 s","desc":"Lateral body hold on a vertical pole.","tips":["Staggered grip","Push-pull opposition","Start with tuck"]},
        {"id":"backLever","title":"Back Lever","level":"Elite","goal":"10 s","desc":"Horizontal hold facing down, suspended from a bar.","tips":["Start with tuck position","Keep arms straight","Maintain body tension"]},
        {"id":"frontLever","title":"Front Lever","level":"Elite","goal":"10 s","desc":"Horizontal hold facing up, suspended from a bar.","tips":["Build with tuck first","Straight arms","Engaged lats"],"verify":"/holdbot?hold=frontLever"},
        {"id":"planche","title":"Full Planche","level":"Elite","goal":"3 s","desc":"Horizontal body hold supported only by straight arms.","tips":["Progress systematically","Strong protraction","Hollow body position"],"verify":"/holdbot?hold=planche"},
        {"id":"icarusCross","title":"Icarus Cross","level":"Elite","goal":"1 s","desc":"Advanced gymnastic position combining cross and planche elements.","tips":["Master prerequisites","Specific conditioning","Assisted practice"]},
        {"id":"victorianCross","title":"Victorian Cross","level":"Elite","goal":"1 s","desc":"Extremely advanced hold with arms behind body in cross position.","tips":["Extreme pressing strength","Specific training","Band assistance"]},
    ],
};

/**
 * Merge saved progress into the skill list. A skill is unlocked when it is first in its
 * path or the one before it is done; completed skills stay completed.
 */
export function buildTree(progress = {}) {
    const tree = {};
    for (const { id } of CATEGORIES) {
        const done = new Set((Array.isArray(progress[id]) ? progress[id] : []).filter((p) => p?.isCompleted).map((p) => p.id));
        tree[id] = SKILLS[id].map((s, i, list) => ({
            ...s,
            isCompleted: done.has(s.id),
            isLocked: i > 0 && !done.has(s.id) && !done.has(list[i - 1].id),
        }));
    }
    return tree;
}

/** The saved shape: only ids and flags. */
export function toProgress(tree) {
    return Object.fromEntries(Object.entries(tree).map(([cat, list]) => [cat, list.map(({ id, isCompleted, isLocked }) => ({ id, isCompleted, isLocked }))]));
}

/** Per-category counts and the next skill to work on. */
export function treeSummary(progress) {
    const tree = buildTree(progress);
    const cats = CATEGORIES.map((c) => {
        const list = tree[c.id];
        const done = list.filter((s) => s.isCompleted).length;
        return { ...c, done, total: list.length, next: list.find((s) => !s.isCompleted && !s.isLocked) || null };
    });
    const done = cats.reduce((n, c) => n + c.done, 0);
    const total = cats.reduce((n, c) => n + c.total, 0);
    return { cats, done, total, pct: Math.round((done / total) * 100) };
}
