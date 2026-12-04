import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Footer } from "@/layouts/footer";
import { cn } from "@/utils/cn";
import { Activity, ArrowRight, BookmarkCheck, BookmarkPlus, Camera, Check, ListPlus, Plus, Search, Timer, X } from "lucide-react";
import { CAMERA_CATEGORIES, CAMERA_MOVES, MUSCLES } from "@/features/library/camera-moves";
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
    description: "Hands by the hips, lean forward. Builds planche pressing strength.",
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
    description: "Feet raised to load the upper chest and shoulders.",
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
    description: "One-leg squat to full depth. Quads, glutes, balance.",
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
    description: "Lower back pressed down, body in a dish shape. Core tension.",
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
    description: "Straddled legs, straight arms, body level. An elite hold.",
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
    description: "Rigid body lowered from the shoulders. Full-core strength.",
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
    description: "Deep side squat, shifting from leg to leg. Hips and adductors.",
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
    description: "Hang with straight arms. Grip and shoulder health.",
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
    description: "Legs straight out, hips off the floor. Compression strength.",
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
    description: "One arm on a wall, turn away. Opens chest and shoulders.",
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
    description: "Clasp hands behind you and lift. Opens chest and shoulders.",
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
    description: "Palms turned back. Loads biceps and wrists.",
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
    description: "Hands on a bench behind you. Triceps focus.",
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
    description: "Body straight and level under the bar. Lats and core.",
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
    description: "Push-up position, shoulders past the hands. Planche prep.",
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
    description: "Knees wide, hips back. Deep groin and hip opener.",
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
    description: "Seated twist side to side. Obliques.",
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
    description: "Lying down, tap heel to heel. Obliques.",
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
    description: "Body in a line on one forearm. Obliques and hips.",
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
    description: "Lift the torso sideways. Obliques.",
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
    description: "Alternate straight legs in a crisscross. Lower abs and hips.",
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
    description: "Lunge and push the hips forward. Hip flexors.",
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
    description: "Hips high, heels down. Shoulders, hamstrings, calves.",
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
    description: "Lunge, rotate, reach. Hips, spine and shoulders in one flow.",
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
    description: "Soles together, knees down. Inner thighs and hips.",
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

const CAM_TONE = {
  push: "bg-brand-50 text-brand-700",
  pull: "bg-orange-50 text-orange-700",
  legs: "bg-emerald-50 text-emerald-700",
  core: "bg-amber-50 text-amber-700",
  cardio: "bg-pink-50 text-pink-700",
  holds: "bg-green-50 text-green-800",
  mobility: "bg-violet-50 text-violet-700",
};
const SORTS = [
  { id: "default", label: "Recommended" },
  { id: "name", label: "Name" },
  { id: "easy", label: "Easiest first" },
  { id: "hard", label: "Hardest first" },
];

function sortList(list, sort, nameKey, levelKey) {
  if (sort === "name") return [...list].sort((a, b) => a[nameKey].localeCompare(b[nameKey]));
  if (sort === "easy") return [...list].sort((a, b) => a[levelKey] - b[levelKey]);
  if (sort === "hard") return [...list].sort((a, b) => b[levelKey] - a[levelKey]);
  return list;
}

function Modal({ onClose, labelledBy, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[200] flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-sm sm:items-center sm:p-4 animate-fade-in" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl animate-rise-in"
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

Modal.propTypes = { onClose: PropTypes.func.isRequired, labelledBy: PropTypes.string, children: PropTypes.node };

const LibraryPage = () => {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const tab = params.get("view") === "camera" ? "camera" : "guides";
  const [category, setCategory] = useState("all");
  const [camCategory, setCamCategory] = useState("all");
  const [muscle, setMuscle] = useState("");
  const [level, setLevel] = useState(0);
  const [sort, setSort] = useState("default");
  const [trackableOnly, setTrackableOnly] = useState(false);
  const [query, setQuery] = useState(() => params.get("q") || "");
  const [selected, setSelected] = useState(null);
  const [selectedMove, setSelectedMove] = useState(null);
  const [workout, setWorkout] = useState([]);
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

  const q = query.toLowerCase().trim();
  const filtered = useMemo(
    () =>
      sortList(
        exercises.filter(
          (e) =>
            (category === "all" || e.category === category) &&
            (!level || e.difficulty === level) &&
            (!trackableOnly || TRACKERS[e.title]) &&
            (!q || e.title.toLowerCase().includes(q) || e.description.toLowerCase().includes(q)),
        ),
        sort,
        "title",
        "difficulty",
      ),
    [category, level, trackableOnly, q, sort],
  );

  const moves = useMemo(
    () =>
      sortList(
        CAMERA_MOVES.filter(
          (m) =>
            (camCategory === "all" || m.category === camCategory) &&
            (!level || m.level === level) &&
            (!muscle || m.muscles.includes(muscle)) &&
            (!q || m.name.toLowerCase().includes(q) || m.muscles.some((x) => x.includes(q))),
        ),
        sort,
        "name",
        "level",
      ),
    [camCategory, level, muscle, q, sort],
  );

  const related = selected
    ? exercises.filter((e) => e.id !== selected.id && e.category === selected.category && Math.abs(e.difficulty - selected.difficulty) <= 1).slice(0, 3)
    : [];
  const relatedMoves = selectedMove
    ? CAMERA_MOVES.filter((m) => m.id !== selectedMove.id && m.muscles.some((x) => selectedMove.muscles.includes(x))).slice(0, 4)
    : [];

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3500);
  };

  const toggleSave = (e, exercise) => {
    e.stopPropagation();
    if (!isAuthenticated) return flash("Sign in to save exercises to your dashboard.");
    if (isSaved(exercise.id)) removeSavedExercise(exercise.id);
    else addSavedExercise(exercise);
  };

  const inWorkout = (name) => workout.includes(name);
  const toggleWorkout = (e, name) => {
    e.stopPropagation();
    setWorkout((w) => (w.includes(name) ? w.filter((x) => x !== name) : w.length >= 12 ? w : [...w, name]));
  };

  const setTab = (t) => {
    const next = new URLSearchParams(params);
    next.delete("q");
    if (t === "camera") next.set("view", "camera");
    else next.delete("view");
    setParams(next, { replace: true });
  };

  const updateQuery = (v) => {
    setQuery(v);
    if (params.get("q")) setTab(tab);
  };

  const clearFilters = () => {
    setCategory("all");
    setCamCategory("all");
    setMuscle("");
    setLevel(0);
    setTrackableOnly(false);
    updateQuery("");
  };

  const count = tab === "guides" ? filtered.length : moves.length;
  const chip = (active) => cn("rounded-full px-3.5 py-1.5 text-sm font-medium transition", active ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200");
  const addBtn = (name) => (
    <button
      type="button"
      onClick={(e) => toggleWorkout(e, name)}
      aria-pressed={inWorkout(name)}
      aria-label={inWorkout(name) ? `Remove ${name} from workout` : `Add ${name} to workout`}
      className={cn("-mr-1 -mt-1 rounded-lg p-1.5 transition", inWorkout(name) ? "bg-brand-600 text-white" : "text-slate-400 hover:bg-slate-100 hover:text-brand-700")}
    >
      {inWorkout(name) ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
    </button>
  );

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        eyebrow="Plan & progress"
        title="Exercise library"
        description={`${exercises.length} illustrated guides and ${CAMERA_MOVES.length} camera-tracked moves. Tap + to build a workout.`}
      />

      {notice && (
        <div role="status" className="fixed bottom-4 right-4 z-50 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg animate-cue-in">
          {notice}
        </div>
      )}

      <div className="flex gap-1 self-start rounded-xl bg-slate-200/70 p-1" role="tablist" aria-label="Library sections">
        {[
          ["guides", `Guides · ${exercises.length}`],
          ["camera", `Camera-tracked · ${CAMERA_MOVES.length}`],
        ].map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn("rounded-lg px-4 py-2 text-sm font-semibold transition", tab === id ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900")}>
            {label}
          </button>
        ))}
      </div>

      <div className="panel flex flex-col gap-3 p-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="relative flex-1">
            <span className="sr-only">Search</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input type="search" placeholder={tab === "guides" ? "Search guides" : "Search moves or muscles"} value={query} onChange={(e) => updateQuery(e.target.value)} className="field h-10 pl-9" />
          </label>
          <div className="flex gap-2">
            <select value={level} onChange={(e) => setLevel(Number(e.target.value))} className="field h-10 w-auto py-0 text-sm" aria-label="Difficulty">
              <option value={0}>Any level</option>
              <option value={1}>Beginner</option>
              <option value={2}>Intermediate</option>
              <option value={3}>Advanced</option>
            </select>
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="field h-10 w-auto py-0 text-sm" aria-label="Sort">
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {tab === "guides" ? (
            <>
              {CATEGORIES.map((c) => (
                <button key={c.id} type="button" onClick={() => setCategory(c.id)} aria-pressed={category === c.id} className={chip(category === c.id)}>
                  {c.label}
                </button>
              ))}
              <label className="flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-sm text-slate-600">
                <input type="checkbox" checked={trackableOnly} onChange={(e) => setTrackableOnly(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-brand-600" />
                Has a camera tool
              </label>
            </>
          ) : (
            <>
              {CAMERA_CATEGORIES.map((c) => (
                <button key={c.id} type="button" onClick={() => setCamCategory(c.id)} aria-pressed={camCategory === c.id} className={chip(camCategory === c.id)}>
                  {c.label}
                </button>
              ))}
              <select value={muscle} onChange={(e) => setMuscle(e.target.value)} className="field h-9 w-auto py-0 text-sm capitalize" aria-label="Muscle">
                <option value="">Any muscle</option>
                {MUSCLES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>
      </div>

      <p className="-mt-2 text-sm text-slate-500" aria-live="polite">
        {count} {count === 1 ? "result" : "results"}
      </p>

      {count === 0 ? (
        <div className="panel flex flex-col items-center gap-2 p-10 text-center">
          <p className="font-medium">Nothing matches those filters.</p>
          <button type="button" className="btn-secondary mt-2" onClick={clearFilters}>
            Clear filters
          </button>
        </div>
      ) : tab === "guides" ? (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {filtered.map((ex, i) => {
            const tracker = TRACKERS[ex.title];
            return (
              <li key={ex.id} style={{ animation: `rise-in .4s ${Math.min(i, 12) * 0.03}s both` }}>
                <article className="panel group flex h-full flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md">
                  <div className="relative">
                    <button type="button" onClick={() => setSelected(ex)} className="block aspect-[4/3] w-full overflow-hidden bg-slate-100 text-left" aria-label={`Open ${ex.title}`}>
                      <img src={ex.image} alt="" loading="lazy" decoding="async" width="400" height="300" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
                    </button>
                    <span className={cn("chip pointer-events-none absolute left-3 top-3 capitalize", CATEGORY_TONE[ex.category])}>{ex.category}</span>
                  </div>
                  <div className="flex flex-1 flex-col gap-2 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-semibold leading-snug text-slate-900">{ex.title}</h2>
                      <div className="flex">
                        {addBtn(ex.title)}
                        <button
                          type="button"
                          onClick={(e) => toggleSave(e, ex)}
                          aria-label={isSaved(ex.id) ? `Remove ${ex.title} from saved` : `Save ${ex.title}`}
                          aria-pressed={isSaved(ex.id)}
                          className="-mr-1 -mt-1 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-brand-700"
                        >
                          {isSaved(ex.id) ? <BookmarkCheck className="h-4 w-4 text-brand-600" /> : <BookmarkPlus className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-slate-500">
                      {ex.sets} sets · {ex.reps}
                    </p>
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
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {moves.map((m, i) => (
            <li key={`${m.kind}-${m.id}`} style={{ animation: `rise-in .35s ${Math.min(i, 15) * 0.02}s both` }}>
              <article className="panel flex h-full flex-col p-4 transition hover:border-slate-300 hover:shadow-md">
                <div className="flex items-start justify-between gap-2">
                  <button type="button" onClick={() => setSelectedMove(m)} className="min-w-0 text-left">
                    <span className={cn("chip capitalize", CAM_TONE[m.category])}>{m.category}</span>
                    <h2 className="mt-2 font-semibold leading-snug text-slate-900 hover:underline">{m.name}</h2>
                  </button>
                  {addBtn(m.name)}
                </div>
                <p className="mt-1 truncate text-xs capitalize text-slate-500">{m.muscles.join(" · ")}</p>
                <div className="mt-auto flex items-center justify-between pt-3">
                  <Difficulty level={m.level} />
                  <Link to={m.to} className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline">
                    <Camera className="h-3.5 w-3.5" /> {m.tool}
                  </Link>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}

      {workout.length > 0 && (
        <div className="sticky bottom-3 z-40 mx-auto flex w-full max-w-3xl flex-wrap items-center gap-2 rounded-2xl bg-slate-900 p-2.5 pl-4 text-white shadow-2xl animate-rise-in">
          <ListPlus className="h-4 w-4 text-brand-300" />
          <span className="text-sm font-semibold">{workout.length} in workout</span>
          <span className="hidden min-w-0 flex-1 truncate text-sm text-slate-400 sm:block">{workout.join(", ")}</span>
          <button type="button" onClick={() => setWorkout([])} className="ml-auto rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/10 sm:ml-0">
            Clear
          </button>
          <button type="button" onClick={() => navigate("/exercise-tracker", { state: { prefill: workout } })} className="btn-primary h-9 bg-white text-slate-900 shadow-none hover:bg-slate-100">
            Log in tracker <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {selected && (
        <Modal onClose={() => setSelected(null)} labelledBy="exercise-title">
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
            <h2 id="exercise-title" className="mt-3 text-2xl font-semibold tracking-tight">
              {selected.title}
            </h2>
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
            {related.length > 0 && (
              <>
                <h3 className="mt-5 font-semibold">Pairs well with</h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {related.map((r) => (
                    <button key={r.id} type="button" onClick={() => setSelected(r)} className="chip bg-slate-100 py-1 text-slate-700 hover:bg-slate-200">
                      {r.title}
                    </button>
                  ))}
                </div>
              </>
            )}
            <div className="mt-6 flex flex-wrap gap-2">
              {TRACKERS[selected.title] && (
                <Link to={TRACKERS[selected.title].to} className="btn-primary">
                  {TRACKERS[selected.title].hold ? <Timer className="h-4 w-4" /> : <Activity className="h-4 w-4" />}
                  {TRACKERS[selected.title].label}
                </Link>
              )}
              <button type="button" onClick={(e) => toggleWorkout(e, selected.title)} className="btn-secondary">
                {inWorkout(selected.title) ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {inWorkout(selected.title) ? "In workout" : "Add to workout"}
              </button>
              <button type="button" onClick={(e) => toggleSave(e, selected)} className="btn-secondary">
                {isSaved(selected.id) ? <BookmarkCheck className="h-4 w-4" /> : <BookmarkPlus className="h-4 w-4" />}
                {isSaved(selected.id) ? "Saved" : "Save"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {selectedMove && (
        <Modal onClose={() => setSelectedMove(null)} labelledBy="move-title">
          <div className="p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className={cn("chip capitalize", CAM_TONE[selectedMove.category])}>{selectedMove.category}</span>
                <Difficulty level={selectedMove.level} />
              </div>
              <button type="button" onClick={() => setSelectedMove(null)} className="btn-ghost -mr-2 -mt-2" aria-label="Close" autoFocus>
                <X className="h-5 w-5" />
              </button>
            </div>
            <h2 id="move-title" className="mt-3 text-2xl font-semibold tracking-tight">
              {selectedMove.name}
            </h2>
            <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                ["Muscles", selectedMove.muscles.join(", ")],
                ["Equipment", selectedMove.equipment],
                ["Camera", `${selectedMove.view === "front" ? "Facing" : "Side-on"}${selectedMove.sides === "each" ? " · each side" : ""}`],
                ...(selectedMove.target ? [["Target hold", `${selectedMove.target} s`]] : []),
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-slate-50 p-3">
                  <dt className="eyebrow">{k}</dt>
                  <dd className="mt-0.5 text-sm font-medium capitalize text-slate-800">{v}</dd>
                </div>
              ))}
            </dl>
            <h3 className="mt-5 font-semibold">Setup</h3>
            <p className="mt-1 text-sm text-slate-600">{selectedMove.setup}</p>
            <h3 className="mt-5 font-semibold">{selectedMove.kind === "hold" ? "The clock runs while" : selectedMove.kind === "test" ? "Next steps" : "Cues"}</h3>
            <ul className="mt-2 space-y-1.5">
              {selectedMove.cues.map((c) => (
                <li key={c} className="flex gap-2 text-sm text-slate-700">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  {c}
                </li>
              ))}
            </ul>
            {relatedMoves.length > 0 && (
              <>
                <h3 className="mt-5 font-semibold">Same muscles</h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {relatedMoves.map((r) => (
                    <button key={`${r.kind}-${r.id}`} type="button" onClick={() => setSelectedMove(r)} className="chip bg-slate-100 py-1 text-slate-700 hover:bg-slate-200">
                      {r.name}
                    </button>
                  ))}
                </div>
              </>
            )}
            <div className="mt-6 flex flex-wrap gap-2">
              <Link to={selectedMove.to} className="btn-primary">
                <Camera className="h-4 w-4" /> Start in {selectedMove.tool}
              </Link>
              <button type="button" onClick={(e) => toggleWorkout(e, selectedMove.name)} className="btn-secondary">
                {inWorkout(selectedMove.name) ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {inWorkout(selectedMove.name) ? "In workout" : "Add to workout"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      <Footer />
    </div>
  );
};

export default LibraryPage;
