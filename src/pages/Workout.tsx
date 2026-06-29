import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Play, Square, Clock, Trophy, TrendingUp, Zap, ChevronDown, ChevronUp } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useApp } from "../context/AppContext";
import { useFirestore } from "../hooks/useFirestore";
import { useAwardXP } from "../hooks/useAwardXP";
import { EXERCISES } from "../lib/demoData";
import { generateWorkoutPlan } from "../lib/gemini";
import { SkeletonLoader } from "../components/common/SkeletonLoader";
import { applyAchievementUnlocks, muscleToActivity } from "../lib/gameActions";

const MUSCLES = ["All", "Chest", "Back", "Legs", "Shoulders", "Arms", "Core", "Cardio"];

interface SetRow {
  reps: string;
  weight: string;
  done: boolean;
}

// Detailed set data stored per workout
export interface SetData {
  reps: number;
  weight: number;
}

export interface WorkoutRecord {
  id?: string;
  date: string;
  exercise: string;
  muscleGroup: string;
  xp: number;
  duration: string;
  setsCompleted: number;
  sets: SetData[];          // Full set-by-set breakdown
  totalVolume: number;      // sum of (reps * weight) for each set
  maxWeight: number;        // heaviest weight this session
  isPR: boolean;            // was this a new personal record?
}

const DEMO_WORKOUTS: WorkoutRecord[] = [
  {
    id: "1", date: "2026-06-25", exercise: "Deadlift", muscleGroup: "Back",
    xp: 320, duration: "45:00", setsCompleted: 4,
    sets: [{ reps: 5, weight: 100 }, { reps: 5, weight: 110 }, { reps: 4, weight: 120 }, { reps: 3, weight: 130 }],
    totalVolume: 1990, maxWeight: 130, isPR: false,
  },
  {
    id: "2", date: "2026-06-23", exercise: "Bench Press", muscleGroup: "Chest",
    xp: 280, duration: "38:00", setsCompleted: 3,
    sets: [{ reps: 8, weight: 70 }, { reps: 6, weight: 80 }, { reps: 5, weight: 90 }],
    totalVolume: 1470, maxWeight: 90, isPR: true,
  },
];

const DIFFICULTY_XP: Record<string, number> = { E: 60, D: 80, C: 100, B: 140, A: 200, S: 300 };

export default function Workout() {
  const { profile, updateProfile } = useAuth();
  const { setShowPremiumModal, showToast } = useApp();
  const { awardXP } = useAwardXP();
  const { items: history, loading: historyLoading, addItem } = useFirestore<WorkoutRecord>("workouts", {
    demoData: DEMO_WORKOUTS,
  });

  const [tab, setTab]                     = useState<"browse" | "session" | "plan" | "history">("browse");
  const [search, setSearch]               = useState("");
  const [muscle, setMuscle]               = useState("All");
  const [activeExercise, setActiveExercise] = useState<(typeof EXERCISES)[0] | null>(null);
  const [sets, setSets]                   = useState<SetRow[]>([{ reps: "", weight: "", done: false }]);
  const [seconds, setSeconds]             = useState(0);
  const [restSeconds, setRestSeconds]     = useState(0);
  const [isResting, setIsResting]         = useState(false);
  const [showFinish, setShowFinish]       = useState(false);
  const [pendingXP, setPendingXP]         = useState(0);
  const [sessionPR, setSessionPR]         = useState(false);
  const [sessionVolume, setSessionVolume] = useState(0);
  const [expandedHistory, setExpandedHistory] = useState<string | null>(null);
  const [plan, setPlan]                   = useState<{ days: { day: string; focus: string; exercises: { name: string; sets: number; reps: string; rest: string; xp: number }[]; totalXP: number; tip: string }[] } | null>(null);
  const [planLoading, setPlanLoading]     = useState(false);
  const timerRef                          = useRef<ReturnType<typeof setInterval> | null>(null);

  const filtered = EXERCISES.filter(
    (e) =>
      (muscle === "All" || e.muscle === muscle) &&
      e.name.toLowerCase().includes(search.toLowerCase())
  );

  // Format seconds → MM:SS
  const formatTime = (s: number) => {
    const m   = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  };

  // Format large numbers → "1.2t" or "500kg"
  const formatVolume = (v: number) =>
    v >= 1000 ? `${(v / 1000).toFixed(1)}t` : `${v}kg`;

  useEffect(() => {
    if (tab === "session" && activeExercise) {
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [tab, activeExercise]);

  useEffect(() => {
    if (!isResting || restSeconds <= 0) return;
    const t = setTimeout(() => {
      setRestSeconds((s) => s - 1);
      if (restSeconds === 1) setIsResting(false);
    }, 1000);
    return () => clearTimeout(t);
  }, [isResting, restSeconds]);

  const startSession = (exercise: (typeof EXERCISES)[0]) => {
    setActiveExercise(exercise);
    setSets([{ reps: "", weight: "", done: false }]);
    setSeconds(0);
    setSessionPR(false);
    setSessionVolume(0);
    setTab("session");
  };

  const completeSet = (idx: number) => {
    const newSets = [...sets];
    newSets[idx].done = true;
    setSets(newSets);
    setRestSeconds(90);
    setIsResting(true);

    const w = parseFloat(newSets[idx].weight) || 0;
    if (w > 0 && activeExercise) {
      const currentPR = profile?.workoutPRs?.[activeExercise.name] ?? 0;
      if (w > currentPR) {
        setSessionPR(true);
      }
    }
  };

  const finishWorkout = () => {
    const doneSets = sets.filter((s) => s.done);
    const baseXP   = DIFFICULTY_XP[activeExercise?.difficulty ?? "C"] ?? 100;
    const xp       = baseXP + doneSets.length * 40;
    const volume   = doneSets.reduce((acc, s) => acc + (parseFloat(s.reps) || 0) * (parseFloat(s.weight) || 0), 0);
    setPendingXP(xp);
    setSessionVolume(volume);
    setShowFinish(true);
  };

  const saveWorkout = async () => {
    if (!activeExercise) return;
    try {
      const doneSets  = sets.filter((s) => s.done);
      const maxWeight = Math.max(0, ...doneSets.map((s) => parseFloat(s.weight) || 0));
      const volume    = doneSets.reduce((acc, s) => acc + (parseFloat(s.reps) || 0) * (parseFloat(s.weight) || 0), 0);
      const currentPR = profile?.workoutPRs?.[activeExercise.name] ?? 0;
      const isPR      = maxWeight > 0 && maxWeight > currentPR;

      const record: Omit<WorkoutRecord, "id"> = {
        date:          new Date().toISOString().split("T")[0],
        exercise:      activeExercise.name,
        muscleGroup:   activeExercise.muscle,
        xp:            pendingXP,
        duration:      formatTime(seconds),
        setsCompleted: doneSets.length,
        sets:          doneSets.map((s) => ({ reps: parseFloat(s.reps) || 0, weight: parseFloat(s.weight) || 0 })),
        totalVolume:   volume,
        maxWeight,
        isPR,
      };

      await addItem(record);

      // ✅ FIX: activity is now forwarded into awardXP so stat gains actually apply
      const activity = muscleToActivity(activeExercise.muscle);
      await awardXP(pendingXP, "success", activity);

      // Profile updates: workout count, PRs, total volume
      const nextTotalWorkouts = (profile?.totalWorkouts || 0) + 1;
      const nextTotalVolume   = (profile?.totalVolumeLifted || 0) + volume;
      const profileUpdates: Partial<typeof profile> = {
        totalWorkouts:     nextTotalWorkouts,
        totalVolumeLifted: nextTotalVolume,
      };

      if (isPR && profile) {
        profileUpdates.workoutPRs = {
          ...(profile.workoutPRs ?? {}),
          [activeExercise.name]: maxWeight,
        };
      }

      if (profile) {
        await updateProfile(profileUpdates as Parameters<typeof updateProfile>[0]);

        await applyAchievementUnlocks({
          profile,
          updateProfile,
          showToast,
          overrides: { totalWorkouts: nextTotalWorkouts, newPR: isPR },
        });
      }

      setShowFinish(false);
      setTab("browse");
      setActiveExercise(null);
      showToast(`Workout saved! +${pendingXP} XP${isPR ? " · NEW PR! 🏆" : ""}`, "success");
    } catch (error) {
      console.error("Save workout error:", error);
      showToast("Failed to save workout", "error");
    }
  };

  const loadPlan = async () => {
    if (!profile?.isPremium) {
      setShowPremiumModal(true);
      return;
    }
    try {
      setPlanLoading(true);
      const result = await generateWorkoutPlan(profile.stats, "Build muscle", "Full gym");
      setPlan(result);
      if (!result) showToast("Could not generate plan. Try again.", "error");
    } catch (error) {
      console.error("Load plan error:", error);
    } finally {
      setPlanLoading(false);
    }
  };

  const getPRForExercise = (name: string) => profile?.workoutPRs?.[name] ?? null;

  const statGainLabel = (muscle: string) => {
    switch (muscle) {
      case "Cardio": return "END +2 · AGI +1 on level-up";
      case "Core":   return "AGI +1 · VIT +1 on level-up";
      default:       return "STR +2 · VIT +1 on level-up";
    }
  };

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="pb-24 md:pb-6">
      <h1 className="font-display text-2xl glow-text mb-4">Workout</h1>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto">
        {(["browse", "session", "plan", "history"] as const).map((t) => (
          <button
            key={t}
            className={`px-4 py-2 rounded-full font-ui text-sm capitalize whitespace-nowrap ${
              tab === t ? "bg-accent text-white" : "bg-elevated text-text-secondary"
            }`}
            onClick={() => { if (t !== "session" || activeExercise) setTab(t); }}
          >
            {t === "browse" ? "Exercises" : t}
          </button>
        ))}
      </div>

      {/* ── Browse Tab ─────────────────────────────────────────────────── */}
      {tab === "browse" && (
        <>
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={18} />
            <input
              placeholder="Search exercises..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-elevated border border-border rounded-lg pl-10 pr-4 py-2 font-ui outline-none focus:border-accent"
            />
          </div>

          <div className="flex gap-2 mb-4 overflow-x-auto">
            {MUSCLES.map((m) => (
              <button
                key={m}
                className={`px-3 py-1 rounded-full font-ui text-xs whitespace-nowrap ${
                  muscle === m ? "bg-accent text-white" : "bg-elevated text-text-secondary"
                }`}
                onClick={() => setMuscle(m)}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filtered.map((e) => {
              const pr = getPRForExercise(e.name);
              return (
                <motion.div
                  key={e.id}
                  className="glass p-4 flex items-center justify-between card-hover cursor-pointer"
                  onClick={() => startSession(e)}
                  whileTap={{ scale: 0.98 }}
                >
                  <div className="flex-1">
                    <p className="font-ui font-bold">{e.name}</p>
                    <p className="text-text-muted text-xs">{e.muscle} · Rank {e.difficulty}</p>
                    {pr !== null && (
                      <p className="text-gold text-xs font-mono mt-1 flex items-center gap-1">
                        <Trophy size={10} /> PR: {pr} kg
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <Play size={18} className="text-accent-glow" />
                    <span className="text-text-muted text-xs font-mono">+{DIFFICULTY_XP[e.difficulty] ?? 100} XP</span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </>
      )}

      {/* ── Session Tab ────────────────────────────────────────────────── */}
      {tab === "session" && activeExercise && (
        <div>
          <div className="glass p-4 mb-4 flex items-center justify-between">
            <div>
              <p className="font-display text-lg">{activeExercise.name}</p>
              <p className="text-text-muted font-ui text-xs">{activeExercise.muscle} · {statGainLabel(activeExercise.muscle)}</p>
            </div>
            <div className="font-mono text-2xl text-accent-glow">{formatTime(seconds)}</div>
          </div>

          <AnimatePresence>
            {sessionPR && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass p-3 border border-gold mb-4 flex items-center gap-2"
              >
                <Trophy className="text-gold" size={20} />
                <span className="font-ui text-gold font-bold">New Personal Record!</span>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {isResting && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="glass p-6 mb-4 text-center"
              >
                <Clock className="mx-auto mb-2 text-accent-glow" size={32} />
                <p className="font-display text-4xl text-accent-glow">{restSeconds}s</p>
                <p className="font-ui text-text-secondary text-sm">Rest Timer</p>
                <button
                  className="mt-3 text-text-muted text-xs font-ui underline"
                  onClick={() => { setIsResting(false); setRestSeconds(0); }}
                >
                  Skip rest
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="grid grid-cols-[2rem_1fr_1fr_2.5rem] gap-2 px-3 mb-1">
            <span className="font-ui text-text-muted text-xs">Set</span>
            <span className="font-ui text-text-muted text-xs text-center">Reps</span>
            <span className="font-ui text-text-muted text-xs text-center">Weight (kg)</span>
            <span></span>
          </div>

          <div className="space-y-2 mb-6">
            {sets.map((set, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className={`glass p-3 grid grid-cols-[2rem_1fr_1fr_2.5rem] gap-2 items-center ${
                  set.done ? "border border-success/30 bg-success/5" : ""
                }`}
              >
                <span className={`font-ui text-sm font-bold ${set.done ? "text-success" : "text-text-muted"}`}>
                  #{i + 1}
                </span>
                <input
                  type="number"
                  inputMode="numeric"
                  placeholder="—"
                  value={set.reps}
                  disabled={set.done}
                  onChange={(e) => { const n = [...sets]; n[i].reps = e.target.value; setSets(n); }}
                  className="bg-elevated border border-border rounded px-3 py-2 font-mono text-sm outline-none text-center disabled:opacity-50 focus:border-accent"
                />
                <input
                  type="number"
                  inputMode="decimal"
                  placeholder="—"
                  value={set.weight}
                  disabled={set.done}
                  onChange={(e) => { const n = [...sets]; n[i].weight = e.target.value; setSets(n); }}
                  className="bg-elevated border border-border rounded px-3 py-2 font-mono text-sm outline-none text-center disabled:opacity-50 focus:border-accent"
                />
                <button
                  disabled={set.done}
                  className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm transition-colors ${
                    set.done
                      ? "bg-success text-white"
                      : "border border-border hover:border-accent hover:text-accent"
                  }`}
                  onClick={() => completeSet(i)}
                >
                  {set.done ? "✓" : "→"}
                </button>
              </motion.div>
            ))}

            <button
              className="text-accent-glow font-ui text-sm flex items-center gap-1 pt-1"
              onClick={() => setSets([...sets, { reps: "", weight: "", done: false }])}
            >
              + Add Set
            </button>
          </div>

          {sets.some((s) => s.done) && (
            <div className="glass p-3 mb-4 flex items-center gap-2 text-sm">
              <TrendingUp size={16} className="text-accent-glow" />
              <span className="font-ui text-text-secondary">
                Volume: {formatVolume(
                  sets
                    .filter((s) => s.done)
                    .reduce((a, s) => a + (parseFloat(s.reps) || 0) * (parseFloat(s.weight) || 0), 0)
                )}
              </span>
              <span className="text-text-muted">·</span>
              <span className="font-ui text-text-secondary">{sets.filter((s) => s.done).length} sets done</span>
            </div>
          )}

          <button
            className="btn-primary w-full flex items-center justify-center gap-2"
            onClick={finishWorkout}
            disabled={!sets.some((s) => s.done)}
          >
            <Square size={16} /> Finish Workout
          </button>
        </div>
      )}

      {/* ── Plan Tab ───────────────────────────────────────────────────── */}
      {tab === "plan" && (
        <div>
          {!plan && !planLoading && (
            <div className="glass p-8 text-center">
              <Zap className="mx-auto mb-3 text-accent-glow" size={32} />
              <p className="font-ui text-text-secondary mb-2">AI-generated 7-day plan tailored to your stats</p>
              <p className="font-ui text-text-muted text-xs mb-6">Requires Premium</p>
              <button className="btn-primary" onClick={loadPlan}>Generate AI Plan</button>
            </div>
          )}
          {planLoading && <SkeletonLoader className="h-48 w-full" count={3} />}
          {plan?.days && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {plan.days.map((d) => (
                <div key={d.day} className="glass p-4">
                  <div className="flex justify-between mb-2">
                    <h3 className="font-display text-sm">{d.day}</h3>
                    <span className="text-gold font-mono text-xs">+{d.totalXP} XP</span>
                  </div>
                  <p className="text-accent-glow font-ui text-sm mb-2">{d.focus}</p>
                  {d.exercises?.map((ex, i) => (
                    <p key={i} className="text-text-secondary text-xs font-ui">{ex.name} — {ex.sets}×{ex.reps}</p>
                  ))}
                  <p className="text-text-muted text-xs font-ui mt-2 italic">{d.tip}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── History Tab ────────────────────────────────────────────────── */}
      {tab === "history" && (
        <div className="space-y-3">
          {historyLoading ? (
            <SkeletonLoader className="h-16 w-full" count={3} />
          ) : history.length === 0 ? (
            <div className="glass p-12 text-center">
              <p className="font-ui text-text-secondary">No workouts logged yet. Start your first session!</p>
            </div>
          ) : (
            history.map((h) => (
              <div key={h.id} className="glass overflow-hidden">
                <button
                  className="w-full p-4 flex items-center justify-between text-left"
                  onClick={() => setExpandedHistory(expandedHistory === h.id ? null : (h.id ?? null))}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-ui font-bold">{h.exercise}</p>
                      {h.isPR && (
                        <span className="text-xs bg-gold/20 text-gold font-mono px-1.5 py-0.5 rounded flex items-center gap-1">
                          <Trophy size={10} /> PR
                        </span>
                      )}
                    </div>
                    <p className="text-text-muted text-xs">{h.date} · {h.duration} · {h.setsCompleted} sets</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-gold font-mono text-sm">+{h.xp} XP</span>
                    {expandedHistory === h.id
                      ? <ChevronUp size={16} className="text-text-muted" />
                      : <ChevronDown size={16} className="text-text-muted" />
                    }
                  </div>
                </button>

                <AnimatePresence>
                  {expandedHistory === h.id && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="px-4 pb-4 border-t border-border">
                        <div className="grid grid-cols-3 gap-2 mt-3 mb-3 text-xs font-ui text-text-muted">
                          <span>Set</span>
                          <span className="text-center">Reps</span>
                          <span className="text-right">Weight</span>
                        </div>
                        {(h.sets ?? []).map((s, i) => (
                          <div key={i} className="grid grid-cols-3 gap-2 text-sm font-mono py-1 border-b border-border/50 last:border-0">
                            <span className="text-text-secondary">#{i + 1}</span>
                            <span className="text-center">{s.reps}</span>
                            <span className="text-right">{s.weight} kg</span>
                          </div>
                        ))}
                        <div className="flex justify-between mt-3 pt-2 border-t border-border text-xs font-ui">
                          <span className="text-text-muted">
                            Volume: <span className="text-text-primary font-mono">{formatVolume(h.totalVolume ?? 0)}</span>
                          </span>
                          <span className="text-text-muted">
                            Max: <span className="text-text-primary font-mono">{h.maxWeight ?? 0} kg</span>
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))
          )}
        </div>
      )}

      {/* ── Finish Modal ───────────────────────────────────────────────── */}
      <AnimatePresence>
        {showFinish && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
            onClick={() => { setShowFinish(false); setTab("browse"); setActiveExercise(null); }}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="glass p-8 text-center max-w-sm w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="font-display text-2xl text-gold mb-2">Workout Complete!</h2>

              {sessionPR && (
                <div className="flex items-center justify-center gap-2 mb-3">
                  <Trophy className="text-gold" size={18} />
                  <span className="font-ui text-gold font-bold text-sm">New Personal Record!</span>
                </div>
              )}

              <p className="font-mono text-4xl text-gold mb-1">+{pendingXP} XP</p>

              <div className="grid grid-cols-2 gap-3 my-4 text-sm font-ui">
                <div className="bg-elevated rounded-lg p-3">
                  <p className="text-text-muted text-xs mb-1">Volume</p>
                  <p className="font-mono font-bold">{formatVolume(sessionVolume)}</p>
                </div>
                <div className="bg-elevated rounded-lg p-3">
                  <p className="text-text-muted text-xs mb-1">Duration</p>
                  <p className="font-mono font-bold">{formatTime(seconds)}</p>
                </div>
              </div>

              <p className="text-text-muted text-xs font-ui mb-5">
                {activeExercise?.muscle === "Cardio"
                  ? "END & AGI will grow on next level-up"
                  : activeExercise?.muscle === "Core"
                  ? "AGI & VIT will grow on next level-up"
                  : "STR & VIT will grow on next level-up"}
              </p>

              <button className="btn-primary w-full" onClick={saveWorkout}>
                Save & Continue
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
