import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Footer } from "@/layouts/footer";
import { cn } from "@/utils/cn";
import { Activity, BookmarkCheck, BookmarkPlus, Search, Timer, X } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { useSavedExercises } from "@/contexts/saved-exercises-context";
import { useAuth } from "@/contexts/auth-context";
import PropTypes from "prop-types";
import pushUpsImage from "@/assets/pseudo-planche-push-ups.webp";
import declinepushUpsImage from "@/assets/decline-push-ups.webp";
import pistolSquatsImage from "@/assets/pistol-squats.webp";
import hollowbodyHoldImage from "@/assets/hollow-body-hold.webp";
import straddlePlancheImage from "@/assets/straddle-planche.webp";
import dragonFlagImage from "@/assets/dragon-flag.webp";
import cossackSquatHoldImage from "@/assets/cossack-squat-hold.webp";
import deadHangImage from "@/assets/dead-hang.webp";
import lsitImage from "@/assets/l-sit.webp";
import chestsStretchImage from "@/assets/chest-stretch.webp";
import straightarmBackwardsStretchImage from "@/assets/straight-arm-backwards-stretch.webp";
import supinatedPushUpsImage from "@/assets/supinated-push-ups.webp";
import benchDipsImage from "@/assets/bench-dips.webp";
import frontLeverImage from "@/assets/front-lever.webp";
import plancheLeanImage from "@/assets/planche-lean.webp";
import frogPoseImage from "@/assets/frog-pose.webp";
import russianTwistImage from "@/assets/russian-twists.webp";
import alternateHeelTouchesImage from "@/assets/alternate-heel-touches.webp";
import sidePlankImage from "@/assets/side-plank.webp";
import sideObliqueRaisesImage from "@/assets/side-oblique-raises.webp";
import scissorsImage from "@/assets/scissors.webp";
import hipFlexorStretchImage from "@/assets/hip-flexors.webp";
import downwardDogImage from "@/assets/downward-dog.webp";
import worldsGreatestStretchImage from "@/assets/worlds-greatest-stretch.webp";
import butterflyImage from "@/assets/butterfly.webp";

const exercises = [
  {
    id: 1,
    title: "Pseudo Planche Push-up",
    category: "calisthenics",
    description: "A compound exercise that works the chest, shoulders, triceps, and core muscles.",
    difficulty: 2,
    image: pushUpsImage,
    sets: "3-4",
    reps: "8-12",
    tips: ["Position hands at waist level", "Lean body weight forward", "Keep elbows close to body", "Maintain hollow body position"],
  },
  {
    id: 2,
    title: "Decline Push-up",
    category: "calisthenics",
    description: "An upper body exercise that targets the chest and triceps.",
    difficulty: 1,
    image: declinepushUpsImage,
    sets: "3-4",
    reps: "10-15",
    tips: ["Elevate feet on stable surface", "Keep body in straight line", "Lower chest to floor", "Keep core engaged"],
  },
  {
    id: 3,
    title: "Pistol Squats",
    category: "calisthenics",
    description: "A lower body exercise focusing on the quadriceps, hamstrings, and glutes.",
    difficulty: 2,
    image: pistolSquatsImage,
    sets: "3",
    reps: "5-8 per leg",
    tips: ["Start with support if needed", "Keep heel on ground", "Extend arms for balance", "Focus on controlled movement"],
  },
  {
    id: 4,
    title: "Hollow Body Hold",
    category: "core",
    description: "A core exercise that targets the mid and low abdominals.",
    difficulty: 1,
    image: hollowbodyHoldImage,
    sets: "3",
    reps: "30-60 seconds",
    tips: ["Press lower back to floor", "Engage core throughout", "Extend arms overhead for more challenge", "Keep breathing steady"],
  },
  {
    id: 5,
    title: "Straddle Planche",
    category: "calisthenics",
    description: "An isometric planche progression that requires tremendous strength.",
    difficulty: 3,
    image: straddlePlancheImage,
    sets: "3-5",
    reps: "5-10 seconds",
    tips: ["Start with tuck planche first", "Open legs wide for balance", "Push shoulders forward", "Engage all muscles"],
  },
  {
    id: 6,
    title: "Dragon Flag",
    category: "core",
    description: "A core exercise that targets the rectus abdominis, obliques, and transverse abdominis.",
    difficulty: 3,
    image: dragonFlagImage,
    sets: "3",
    reps: "5-8",
    tips: ["Keep body straight", "Support upper body position", "Lower with control", "Don't allow back to arch"],
  },
  {
    id: 7,
    title: "Cossack Squat Hold",
    category: "mobility",
    description: "A deep lateral squat shifting weight from one leg to the other.",
    difficulty: 1,
    image: cossackSquatHoldImage,
    sets: "2-3",
    reps: "30-60 seconds per side",
    tips: ["Keep chest up", "Extend one leg fully", "Sink into active hip", "Progress movement depth over time"],
  },
  {
    id: 8,
    title: "Dead Hangs",
    category: "mobility",
    description: "A grip-strength exercise where you hang from a bar with arms fully extended.",
    difficulty: 1,
    image: deadHangImage,
    sets: "3-4",
    reps: "30-60 seconds",
    tips: ["Fully relax shoulders", "Engage core slightly", "Breathe deeply", "Progress to active hangs"],
  },
  {
    id: 9,
    title: "L sit",
    category: "calisthenics",
    description: "A core-intensive hold where you support yourself on parallel bars or the floor with legs extended straight in front.",
    difficulty: 2,
    image: lsitImage,
    sets: "3-5",
    reps: "10-30 seconds",
    tips: ["Push shoulders down", "Point toes", "Keep legs straight", "Start on raised surface if needed"],
  },
  {
    id: 10,
    title: "One Arm Chest Stretch",
    category: "mobility",
    description: "A stretch where one arm is extended against a wall or surface to open up the chest and shoulders.",
    difficulty: 1,
    image: chestsStretchImage,
    sets: "2-3",
    reps: "30-60 seconds per side",
    tips: ["Place arm at 90 degrees", "Rotate torso away from arm", "Feel stretch across chest", "Don't force the stretch"],
  },
  {
    id: 11,
    title: "Straight Arm Backwards Stretch",
    category: "mobility",
    description: "A stretch where you extend your arms straight back to open the chest and shoulders.",
    difficulty: 1,
    image: straightarmBackwardsStretchImage,
    sets: "2-3",
    reps: "30-60 seconds",
    tips: ["Keep arms straight", "Interlace fingers behind back", "Lift arms up and back", "Keep chest open"],
  },
  {
    id: 12,
    title: "Supinated Push Ups",
    category: "calisthenics",
    description: "A push-up variation where your hands are turned palms-up, engaging the biceps and wrists more.",
    difficulty: 1,
    image: supinatedPushUpsImage,
    sets: "3",
    reps: "8-12",
    tips: ["Start with wrist prep", "Keep elbows close to body", "Don't flare elbows", "Protect wrists"],
  },
  {
    id: 13,
    title: "Bench Dips",
    category: "calisthenics",
    description: "A triceps-focused exercise where you lower and raise your body using a bench for support.",
    difficulty: 1,
    image: benchDipsImage,
    sets: "3",
    reps: "10-15",
    tips: ["Use stable surface", "Keep elbows pointing back", "Lower until arms are at 90°", "Keep shoulders down"],
  },
  {
    id: 14,
    title: "Front Lever",
    category: "calisthenics",
    description: "A full-body strength hold where you hang from a bar and keep your body straight and horizontal.",
    difficulty: 3,
    image: frontLeverImage,
    sets: "3-5",
    reps: "5-10 seconds",
    tips: ["Start with tuck position", "Engage lats and core", "Keep arms straight", "Progress gradually"],
  },
  {
    id: 15,
    title: "Planche Lean",
    category: "calisthenics",
    description: "A strength exercise where you lean forward in a push-up position, shifting weight onto your hands to build planche strength.",
    difficulty: 1,
    image: plancheLeanImage,
    sets: "3",
    reps: "30-60 seconds",
    tips: ["Lean forward from ankles", "Keep arms straight", "Protract shoulder blades", "Engage core fully"],
  },
  {
    id: 16,
    title: "Frog Pose",
    category: "calisthenics",
    description: "A deep hip-opening stretch where you rest on your hands or forearms with knees wide apart.",
    difficulty: 1,
    image: frogPoseImage,
    sets: "2-3",
    reps: "30-60 seconds",
    tips: ["Keep knees and ankles aligned", "Don't force the position", "Breathe into the stretch", "Modify with pillows if needed"],
  },
  {
    id: 17,
    title: "Russian Twist",
    category: "core",
    description: "A rotational exercise that targets the obliques and abdominal muscles by twisting the torso from side to side.",
    difficulty: 1,
    image: russianTwistImage,
    sets: "3",
    reps: "10-15 per side",
    tips: ["Sit with knees bent", "Lean back slightly", "Keep back straight", "Rotate from core, not arms"],
  },
  {
    id: 18,
    title: "Alternate Heel Touches",
    category: "core",
    description: "A core exercise where you lie on your back, bend your knees, and reach side to side to tap your heels, engaging the obliques with each repetition.",
    difficulty: 1,
    image: alternateHeelTouchesImage,
    sets: "3",
    reps: "12-20 per side",
    tips: ["Keep lower back pressed to floor", "Lift shoulders slightly off ground", "Move slowly and controlled", "Focus on oblique engagement"],
  },
  {
    id: 19,
    title: "Side Plank",
    category: "core",
    description: "A core-strengthening exercise that targets the obliques, shoulders, and hips by holding the body in a straight line on one side using the forearm or hand for support.",
    difficulty: 1,
    image: sidePlankImage,
    sets: "2-3",
    reps: "30-60 seconds per side",
    tips: ["Stack feet or stagger them", "Lift hips high", "Maintain straight line", "Keep free arm extended or on hip"],
  },
  {
    id: 20,
    title: "Side Oblique Raises",
    category: "core",
    description: "A core exercise that strengthens the obliques by lifting the torso sideways.",
    difficulty: 1,
    image: sideObliqueRaisesImage,
    sets: "3",
    reps: "10-15 per side",
    tips: ["Lie on side with legs stacked", "Support head with bottom arm", "Lift upper body with obliques", "Avoid using momentum"],
  },
  {
    id: 21,
    title: "Scissors",
    category: "core",
    description: "A core and hip workout where you lie on your back and alternate raising and lowering your legs in a crisscross 'scissor' motion, keeping them straight and off the ground.",
    difficulty: 1,
    image: scissorsImage,
    sets: "3",
    reps: "10-15 per side",
    tips: ["Press lower back to floor", "Keep legs straight", "Move with control", "Lower legs only as far as you maintain form"],
  },
  {
    id: 22,
    title: "Hip Flexor Stretch",
    category: "mobility",
    description: "A stretch targeting the hip flexors to improve hip extension, reduce lower back pain, and enhance posture.",
    difficulty: 1,
    image: hipFlexorStretchImage,
    sets: "2-3",
    reps: "30-60 seconds per side",
    tips: ["Kneel with one leg forward at 90°", "Keep torso upright", "Squeeze glute on stretching side", "Gently shift weight forward"],
  },
  {
    id: 23,
    title: "Downward Dog",
    category: "mobility",
    description: "A yoga pose that stretches the shoulders, hamstrings, calves, and arches of the feet while strengthening the arms and legs.",
    difficulty: 1,
    image: downwardDogImage,
    sets: "2-3",
    reps: "30-60 seconds",
    tips: ["Form inverted V shape", "Press heels toward floor", "Rotate arms so inner elbows face each other", "Lengthen spine"],
  },
  {
    id: 24,
    title: "World's Greatest Stretch",
    category: "mobility",
    description: "A comprehensive mobility exercise that targets hips, thoracic spine, and shoulders in one fluid sequence.",
    difficulty: 2,
    image: worldsGreatestStretchImage,
    sets: "2-3",
    reps: "5-8 per side",
    tips: ["Start in lunge position", "Place hand on floor inside front foot", "Rotate and open toward front leg", "Perform as a flowing sequence"],
  },
  {
    id: 25,
    title: "Butterfly",
    category: "mobility",
    description: "A seated stretch that targets the inner thighs and hips by bringing the soles of the feet together and allowing the knees to drop outward.",
    difficulty: 1,
    image: butterflyImage,
    sets: "2-3",
    reps: "30-60 seconds",
    tips: ["Sit tall with feet together", "Allow knees to drop outward", "Gently press knees with hands", "Lean forward for deeper stretch"],
  },
];



// Library moves that one of the camera tools can track.
const TRACKERS = {
  "Pseudo Planche Push-up": { to: "/repbot?exercise=pushup", label: "Count with RepBot" },
  "Decline Push-up": { to: "/repbot?exercise=pushup", label: "Count with RepBot" },
  "Supinated Push Ups": { to: "/repbot?exercise=pushup", label: "Count with RepBot" },
  "Pistol Squats": { to: "/repbot?exercise=pistolSquat", label: "Count with RepBot" },
  "Bench Dips": { to: "/repbot?exercise=dip", label: "Count with RepBot" },
  "Russian Twist": { to: "/repbot?exercise=russianTwist", label: "Count with RepBot" },
  "Cossack Squat Hold": { to: "/repbot?exercise=cossackSquat", label: "Count with RepBot" },
  "Hollow Body Hold": { to: "/holdbot?hold=hollowBody", label: "Time with HoldBot", hold: true },
  "Dead Hangs": { to: "/holdbot?hold=deadHang", label: "Time with HoldBot", hold: true },
  "L sit": { to: "/holdbot?hold=lSit", label: "Time with HoldBot", hold: true },
  "Front Lever": { to: "/holdbot?hold=frontLever", label: "Time with HoldBot", hold: true },
  "Straddle Planche": { to: "/holdbot?hold=planche", label: "Time with HoldBot", hold: true },
  "Planche Lean": { to: "/holdbot?hold=planche", label: "Time with HoldBot", hold: true },
  "Side Plank": { to: "/holdbot?hold=sidePlank", label: "Time with HoldBot", hold: true },
};

const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "calisthenics", label: "Calisthenics" },
  { id: "core", label: "Core" },
  { id: "mobility", label: "Mobility" },
];
const LEVELS = ["", "Beginner", "Intermediate", "Advanced"];
const CATEGORY_TONE = { calisthenics: "bg-brand-50 text-brand-700", core: "bg-orange-50 text-orange-700", mobility: "bg-emerald-50 text-emerald-700" };

function Difficulty({ level }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
      <span className="flex gap-0.5" aria-hidden="true">
        {[1, 2, 3].map((l) => (
          <span key={l} className={cn("h-1.5 w-3 rounded-full", l <= level ? "bg-brand-600" : "bg-slate-200")} />
        ))}
      </span>
      {LEVELS[level]}
    </span>
  );
}

Difficulty.propTypes = { level: PropTypes.number.isRequired };

const LibraryPage = () => {
  const [params, setParams] = useSearchParams();
  const [category, setCategory] = useState("all");
  const [level, setLevel] = useState(0);
  const [trackableOnly, setTrackableOnly] = useState(false);
  const [query, setQuery] = useState(() => params.get("q") || "");
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState(null);
  const { isAuthenticated } = useAuth();
  const { addSavedExercise, removeSavedExercise, isSaved } = useSavedExercises();

  // Open the matching exercise when arriving from a Mobility Scan suggestion.
  useEffect(() => {
    const q = params.get("q");
    if (!q) return;
    const exact = exercises.find((e) => e.title.toLowerCase() === q.toLowerCase());
    if (exact) setSelected(exact);
  }, [params]);

  useEffect(() => {
    if (!selected) return undefined;
    const onKey = (e) => e.key === "Escape" && setSelected(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    return exercises.filter(
      (e) =>
        (category === "all" || e.category === category) &&
        (!level || e.difficulty === level) &&
        (!trackableOnly || TRACKERS[e.title]) &&
        (!q || e.title.toLowerCase().includes(q) || e.description.toLowerCase().includes(q)),
    );
  }, [category, level, trackableOnly, query]);

  const toggleSave = (e, exercise) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      setNotice("Sign in to save exercises to your dashboard.");
      setTimeout(() => setNotice(null), 4000);
      return;
    }
    if (isSaved(exercise.id)) removeSavedExercise(exercise.id);
    else addSavedExercise(exercise);
  };

  const updateQuery = (v) => {
    setQuery(v);
    if (params.get("q")) setParams({}, { replace: true });
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Plan · Library"
        title="Exercise library"
        description={`${exercises.length} calisthenics, core and mobility moves with sets, reps and coaching points. Moves marked with a tracker can be counted or timed by camera.`}
      />

      {notice && (
        <div role="status" className="fixed right-4 top-4 z-50 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 shadow-lg animate-fade-in">
          {notice}
        </div>
      )}

      <div className="panel flex flex-col gap-3 p-3 lg:flex-row lg:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search exercises</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input type="search" placeholder="Search exercises" value={query} onChange={(e) => updateQuery(e.target.value)} className="field h-10 pl-9" />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              aria-pressed={category === c.id}
              className={cn("rounded-full px-3.5 py-1.5 text-sm font-medium transition", category === c.id ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200")}
            >
              {c.label}
            </button>
          ))}
          <select value={level} onChange={(e) => setLevel(Number(e.target.value))} className="field h-9 w-auto py-0 text-sm" aria-label="Difficulty">
            <option value={0}>Any level</option>
            <option value={1}>Beginner</option>
            <option value={2}>Intermediate</option>
            <option value={3}>Advanced</option>
          </select>
          <label className="flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-sm text-slate-600">
            <input type="checkbox" checked={trackableOnly} onChange={(e) => setTrackableOnly(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-brand-600" />
            Camera-tracked
          </label>
        </div>
      </div>

      <p className="-mt-2 text-sm text-slate-500" aria-live="polite">
        {filtered.length} {filtered.length === 1 ? "exercise" : "exercises"}
      </p>

      {filtered.length === 0 ? (
        <div className="panel flex flex-col items-center gap-2 p-10 text-center">
          <p className="font-medium">No exercises match those filters.</p>
          <button type="button" className="btn-secondary mt-2" onClick={() => { setCategory("all"); setLevel(0); setTrackableOnly(false); updateQuery(""); }}>
            Clear filters
          </button>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {filtered.map((ex, i) => {
            const tracker = TRACKERS[ex.title];
            return (
              <li key={ex.id} style={{ animation: `rise-in .4s ${Math.min(i, 12) * 0.03}s both` }}>
                <article className="panel group flex h-full flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md">
                  <button type="button" onClick={() => setSelected(ex)} className="relative block aspect-[4/3] overflow-hidden bg-slate-100 text-left" aria-label={`Open ${ex.title}`}>
                    <img src={ex.image} alt="" loading="lazy" decoding="async" width="400" height="300" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
                    <span className={cn("chip absolute left-3 top-3 capitalize", CATEGORY_TONE[ex.category])}>{ex.category}</span>
                  </button>
                  <div className="flex flex-1 flex-col gap-2 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-semibold leading-snug text-slate-900">{ex.title}</h2>
                      <button
                        type="button"
                        onClick={(e) => toggleSave(e, ex)}
                        aria-label={isSaved(ex.id) ? `Remove ${ex.title} from saved` : `Save ${ex.title}`}
                        aria-pressed={isSaved(ex.id)}
                        className="-mr-1 -mt-1 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-brand-700"
                      >
                        {isSaved(ex.id) ? <BookmarkCheck className="h-5 w-5 text-brand-600" /> : <BookmarkPlus className="h-5 w-5" />}
                      </button>
                    </div>
                    <p className="line-clamp-2 text-sm text-slate-600">{ex.description}</p>
                    <div className="mt-auto flex items-center justify-between pt-2">
                      <Difficulty level={ex.difficulty} />
                      {tracker && (
                        <Link to={tracker.to} className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline">
                          {tracker.hold ? <Timer className="h-3.5 w-3.5" /> : <Activity className="h-3.5 w-3.5" />}
                          {tracker.hold ? "HoldBot" : "RepBot"}
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}

      {selected && (
        <div className="fixed inset-0 z-[200] flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-sm sm:items-center sm:p-4 animate-fade-in" onClick={() => setSelected(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="exercise-title"
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl animate-rise-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[16/9] bg-slate-100">
              <img src={selected.image} alt={selected.title} className="h-full w-full object-cover" />
              <button type="button" onClick={() => setSelected(null)} className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-slate-700 shadow hover:bg-white" aria-label="Close" autoFocus>
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6">
              <div className="flex flex-wrap items-center gap-3">
                <span className={cn("chip capitalize", CATEGORY_TONE[selected.category])}>{selected.category}</span>
                <Difficulty level={selected.difficulty} />
              </div>
              <h2 id="exercise-title" className="mt-3 text-2xl font-semibold tracking-tight">{selected.title}</h2>
              <p className="mt-2 text-slate-600">{selected.description}</p>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="eyebrow">Sets</p>
                  <p className="mt-0.5 text-lg font-semibold">{selected.sets}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="eyebrow">Reps / time</p>
                  <p className="mt-0.5 text-lg font-semibold">{selected.reps}</p>
                </div>
              </div>
              <h3 className="mt-5 font-semibold">Coaching points</h3>
              <ol className="mt-2 space-y-2">
                {selected.tips.map((tip, i) => (
                  <li key={tip} className="flex gap-3 text-sm text-slate-700">
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-50 text-[11px] font-semibold text-brand-700">{i + 1}</span>
                    {tip}
                  </li>
                ))}
              </ol>
              <div className="mt-6 flex flex-wrap gap-2">
                {TRACKERS[selected.title] && (
                  <Link to={TRACKERS[selected.title].to} className="btn-primary">
                    {TRACKERS[selected.title].hold ? <Timer className="h-4 w-4" /> : <Activity className="h-4 w-4" />}
                    {TRACKERS[selected.title].label}
                  </Link>
                )}
                <button type="button" onClick={(e) => toggleSave(e, selected)} className="btn-secondary">
                  {isSaved(selected.id) ? <BookmarkCheck className="h-4 w-4" /> : <BookmarkPlus className="h-4 w-4" />}
                  {isSaved(selected.id) ? "Saved" : "Save to dashboard"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
};

export default LibraryPage;
