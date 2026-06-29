import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, X, Sun, Moon } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useApp } from "../context/AppContext";
import { useFirestore } from "../hooks/useFirestore";
import { useAwardXP } from "../hooks/useAwardXP";
import { DEMO_HABITS } from "../lib/demoData";
import { SkeletonLoader } from "../components/common/SkeletonLoader";
import { applyAchievementUnlocks } from "../lib/gameActions";
import { format } from "date-fns";

export interface Habit {
  id?: string;
  name: string;
  icon: string;
  streak: number;
  xpPerDay: number;
  completedToday: boolean;
  slot?: "morning" | "evening" | "anytime";
  userId?: string;
}

const MILESTONES = [7, 14, 30, 60, 100];

const EMOJIS = [
  "🏃", "🧊", "📵", "💧", "📚", "🧘", "😴", "🥗", "💪", "⚡",
  "🎯", "🌅", "🌙", "🏋️", "🚶", "✍️", "🎵", "🧹", "💊", "🫁",
];

const DEMO_HABITS_WITH_SLOTS: Habit[] = (DEMO_HABITS || []).map((h, i) => ({
  ...h,
  slot: (i < 2 ? "morning" : "evening") as "morning" | "evening",
}));

export default function Habits() {
  // ✅ FIXED: useAuth is now properly imported and used
  const { profile, updateProfile, user, isDemo } = useAuth();
  const { showToast, setShowPremiumModal } = useApp();
  const { awardXP } = useAwardXP();
  const {
    items: rawHabits,
    loading,
    addItem,
    updateItem,
  } = useFirestore<Habit>("habits", {
    demoData: DEMO_HABITS_WITH_SLOTS,
  });

  const [slot, setSlot] = useState<"morning" | "evening">("morning");
  const [showAdd, setShowAdd] = useState(false);
  const [ritualMode, setRitualMode] = useState(false);
  const [ritualIndex, setRitualIndex] = useState(0);
  const [newHabit, setNewHabit] = useState({
    name: "",
    icon: "🏃",
    xpPerDay: 50,
    slot: "morning" as "morning" | "evening" | "anytime",
  });

  // ✅ FIXED: Always default to empty array to prevent crashes
  const habits: Habit[] = rawHabits || [];

  // ✅ Daily reset: reset completedToday if it's a new day
  useEffect(() => {
    if (!user?.uid || isDemo || habits.length === 0) return;
    const today = format(new Date(), "yyyy-MM-dd");
    const lastReset = localStorage.getItem("habitsResetDate");
    if (lastReset !== today) {
      habits.forEach((habit) => {
        if (habit.id && habit.completedToday) {
          updateItem(habit.id, { completedToday: false }).catch(console.error);
        }
      });
      localStorage.setItem("habitsResetDate", today);
    }
  }, [habits.length, user?.uid]);

  // ✅ FIXED: Safe filtering with null checks
  const filtered = habits.filter(
    (h) => h.slot === slot || h.slot === "anytime" || !h.slot
  );
  const ritualHabits = habits.filter((h) => !h.completedToday);

  // Premium gate: max 5 habits for free users
  const isAtHabitLimit = !profile?.isPremium && habits.length >= 5;

  const completeHabit = async (id: string) => {
    const habit = habits.find((h) => h.id === id);
    if (!habit || habit.completedToday || !id) return;
    try {
      if (navigator.vibrate) navigator.vibrate(50);
      const newStreak = (habit.streak || 0) + 1;
      await updateItem(id, { completedToday: true, streak: newStreak });
      await awardXP(habit.xpPerDay || 50, "habitComplete");

      if (profile) {
        const nextMorningRitualStreak =
          (profile.morningRitualStreak || 0) + 1;
        await updateProfile({
          morningRitualStreak: nextMorningRitualStreak,
        });
        await applyAchievementUnlocks({
          profile,
          updateProfile,
          showToast,
          overrides: { morningRitualStreak: nextMorningRitualStreak },
        });
      }

      if (MILESTONES.includes(newStreak)) {
        showToast(`🔥 ${newStreak}-day streak on ${habit.name}!`, "success");
      } else {
        showToast(`+${habit.xpPerDay} XP — ${habit.name} done! ✅`, "success");
      }
    } catch (error) {
      console.error("Complete habit error:", error);
      showToast("Failed to complete habit", "error");
    }
  };

  const addHabit = async () => {
    if (!newHabit.name.trim()) {
      showToast("Please enter a habit name", "error");
      return;
    }
    if (isAtHabitLimit) {
      setShowPremiumModal(true);
      showToast(
        "Free plan allows 5 habits. Upgrade for unlimited!",
        "error"
      );
      return;
    }
    try {
      await addItem({
        name: newHabit.name.trim(),
        icon: newHabit.icon,
        xpPerDay: newHabit.xpPerDay,
        slot: newHabit.slot,
        streak: 0,
        completedToday: false,
      } as Omit<Habit, "id">);
      setShowAdd(false);
      setNewHabit({ name: "", icon: "🏃", xpPerDay: 50, slot: "morning" });
      showToast("Habit added! 🔥", "success");
    } catch (error) {
      console.error("Add habit error:", error);
      showToast("Failed to add habit", "error");
    }
  };

  const StreakRing = ({
    completed,
    onClick,
  }: {
    completed: boolean;
    onClick: () => void;
  }) => (
    <button
      onClick={onClick}
      disabled={completed}
      className={`w-12 h-12 rounded-full border-2 flex items-center justify-center transition-all ${
        completed
          ? "bg-success border-success cursor-default"
          : "border-border hover:border-accent hover:bg-accent/10 cursor-pointer"
      }`}
    >
      {completed ? (
        <span className="text-white text-lg">✓</span>
      ) : (
        <span className="w-3 h-3 rounded-full bg-border" />
      )}
    </button>
  );

  if (loading) {
    return <SkeletonLoader className="h-16 w-full" count={4} />;
  }

  // ✅ FIXED: Ritual mode with proper empty checks
  if (ritualMode) {
    // No habits at all
    if (habits.length === 0) {
      return (
        <div className="fixed inset-0 z-50 bg-void flex items-center justify-center p-8">
          <div className="text-center glass p-8 rounded-2xl max-w-md">
            <p className="text-4xl mb-4">🔥</p>
            <p className="font-display text-2xl glow-text mb-3">
              No habits yet, Hunter
            </p>
            <p className="font-ui text-text-secondary mb-6">
              Add habits first to use Ritual Mode.
            </p>
            <button
              className="btn-primary"
              onClick={() => {
                setRitualMode(false);
                setShowAdd(true);
              }}
            >
              Add First Habit
            </button>
          </div>
        </div>
      );
    }

    // All habits completed
    const current =
      ritualIndex < ritualHabits.length ? ritualHabits[ritualIndex] : null;

    if (!current) {
      return (
        <div className="fixed inset-0 z-50 bg-void flex items-center justify-center">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="text-center p-8"
          >
            <motion.p
              initial={{ y: 20 }}
              animate={{ y: 0 }}
              className="text-6xl mb-6"
            >
              🎉
            </motion.p>
            <p className="font-display text-3xl glow-text mb-3">
              Ritual Complete!
            </p>
            <p className="font-ui text-text-secondary mb-2">
              Total XP earned:{" "}
              <span className="text-gold font-bold">
                +
                {ritualHabits
                  .slice(0, ritualIndex)
                  .reduce((sum, h) => sum + (h.xpPerDay || 0), 0)}{" "}
                XP
              </span>
            </p>
            <p className="font-ui text-text-muted mb-8">
              You completed {ritualIndex} habits today. Keep going, Hunter!
            </p>
            <button
              className="btn-primary"
              onClick={() => {
                setRitualMode(false);
                setRitualIndex(0);
              }}
            >
              Done ✓
            </button>
          </motion.div>
        </div>
      );
    }

    return (
      <div className="fixed inset-0 z-50 bg-void flex flex-col items-center justify-center p-8">
        <p className="text-text-muted font-ui mb-2">
          {ritualIndex + 1} / {ritualHabits.length}
        </p>

        {/* Progress bar */}
        <div className="w-64 h-1 bg-elevated rounded-full mb-8">
          <div
            className="h-full bg-accent rounded-full transition-all"
            style={{
              width: `${(ritualIndex / ritualHabits.length) * 100}%`,
            }}
          />
        </div>

        <motion.span
          key={current.id}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="text-6xl mb-6"
        >
          {current.icon}
        </motion.span>
        <h2 className="font-display text-2xl mb-2 text-center">
          {current.name}
        </h2>
        <p className="font-ui text-gold mb-8">+{current.xpPerDay} XP</p>

        <StreakRing
          completed={false}
          onClick={() => {
            if (current.id) completeHabit(current.id);
            setRitualIndex((i) => i + 1);
          }}
        />
        <p className="font-ui text-text-muted text-sm mt-4">
          Tap the ring to complete
        </p>

        <button
          className="mt-8 text-text-muted font-ui text-sm hover:text-white transition-colors"
          onClick={() => setRitualMode(false)}
        >
          Exit Ritual
        </button>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="pb-24 md:pb-6"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl glow-text">Habits</h1>
        <button
          className="px-4 py-2 rounded-full font-ui text-sm border border-accent/50 text-accent-glow hover:bg-accent/10 transition-all"
          onClick={() => {
            setRitualIndex(0);
            setRitualMode(true);
          }}
        >
          ⚡ Ritual Mode
        </button>
      </div>

      {/* Habit count + premium warning */}
      <div className="flex items-center justify-between mb-4">
        <p className="font-ui text-sm text-text-muted">
          {habits.filter((h) => h.completedToday).length}/{habits.length} completed today
        </p>
        {isAtHabitLimit && (
          <button
            onClick={() => setShowPremiumModal(true)}
            className="text-xs font-ui text-gold hover:underline"
          >
            ⚠️ Upgrade for unlimited habits
          </button>
        )}
      </div>

      {/* Slot tabs */}
      <div className="flex gap-2 mb-6">
        <button
          className={`flex items-center gap-2 px-4 py-2 rounded-full font-ui text-sm transition-all ${
            slot === "morning"
              ? "bg-gold/20 text-gold border border-gold/40"
              : "bg-elevated text-text-secondary hover:bg-elevated/80"
          }`}
          onClick={() => setSlot("morning")}
        >
          <Sun size={16} /> Morning
        </button>
        <button
          className={`flex items-center gap-2 px-4 py-2 rounded-full font-ui text-sm transition-all ${
            slot === "evening"
              ? "bg-accent/20 text-accent-glow border border-accent/40"
              : "bg-elevated text-text-secondary hover:bg-elevated/80"
          }`}
          onClick={() => setSlot("evening")}
        >
          <Moon size={16} /> Evening
        </button>
      </div>

      {/* Habits list */}
      {filtered.length === 0 ? (
        <div className="glass p-12 text-center">
          <span className="text-5xl mb-4 block">🔥</span>
          <p className="font-display text-xl text-text-secondary mb-2">
            No habits yet, Hunter
          </p>
          <p className="font-ui text-text-muted mb-6">
            Habits are daily actions that build your character stats. Add your
            first habit to start your {slot} ritual.
          </p>
          <button className="btn-primary" onClick={() => setShowAdd(true)}>
            + Add Your First Habit
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence>
            {filtered.map((h) => (
              <motion.div
                key={h.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: h.completedToday ? 0.6 : 1, y: 0 }}
                className="glass p-4 flex items-center gap-4 card-hover"
              >
                <span className="text-2xl">{h.icon || "⭐"}</span>
                <div className="flex-1 min-w-0">
                  <p
                    className={`font-ui font-bold ${
                      h.completedToday
                        ? "line-through text-text-muted"
                        : "text-text-primary"
                    }`}
                  >
                    {h.name}
                  </p>
                  <div className="flex items-center gap-3 text-xs font-ui text-text-muted mt-1">
                    <span>🔥 {h.streak || 0} day streak</span>
                    <span className="text-gold font-bold">
                      +{h.xpPerDay} XP/day
                    </span>
                  </div>
                </div>
                <StreakRing
                  completed={h.completedToday}
                  onClick={() => h.id && completeHabit(h.id)}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* FAB */}
      <button
        className="fixed bottom-20 md:bottom-8 right-6 w-14 h-14 rounded-full bg-accent shadow-lg flex items-center justify-center z-30 group transition-transform hover:scale-110 active:scale-95"
        style={{ boxShadow: "0 0 24px rgba(124,58,237,0.6)" }}
        onClick={() => {
          if (isAtHabitLimit) {
            setShowPremiumModal(true);
            showToast("Upgrade to add more habits!", "error");
          } else {
            setShowAdd(true);
          }
        }}
        title="Add New Habit"
      >
        <Plus size={24} />
        <span className="absolute right-16 bg-elevated text-text-muted text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
          Add New Habit
        </span>
      </button>

      {/* Add Habit Modal */}
      <AnimatePresence>
        {showAdd && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
            onClick={() => setShowAdd(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="glass w-full max-w-md p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="font-display text-lg glow-text">Add Habit</h2>
                <button
                  onClick={() => setShowAdd(false)}
                  className="text-text-muted hover:text-white transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="font-ui text-xs text-text-muted mb-1 block">
                    Habit Name *
                  </label>
                  <input
                    placeholder="e.g. Cold Shower, Read 30 min..."
                    value={newHabit.name}
                    onChange={(e) =>
                      setNewHabit({ ...newHabit, name: e.target.value })
                    }
                    className="w-full bg-elevated border border-border rounded-lg px-4 py-2 font-ui outline-none focus:border-accent transition-colors"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="font-ui text-xs text-text-muted mb-2 block">
                    Choose Icon
                  </label>
                  <div className="flex flex-wrap gap-2 max-h-28 overflow-y-auto">
                    {EMOJIS.map((e) => (
                      <button
                        key={e}
                        className={`text-2xl p-2 rounded-lg transition-all ${
                          newHabit.icon === e
                            ? "bg-accent/30 ring-2 ring-accent scale-110"
                            : "hover:bg-elevated"
                        }`}
                        onClick={() => setNewHabit({ ...newHabit, icon: e })}
                      >
                        {e}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="font-ui text-xs text-text-muted mb-1 block">
                    Ritual Slot
                  </label>
                  <div className="flex gap-2">
                    {[
                      { value: "morning", label: "☀️ Morning" },
                      { value: "evening", label: "🌙 Evening" },
                      { value: "anytime", label: "⚡ Anytime" },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() =>
                          setNewHabit({
                            ...newHabit,
                            slot: opt.value as "morning" | "evening" | "anytime",
                          })
                        }
                        className={`flex-1 py-2 rounded-lg font-ui text-xs transition-all border ${
                          newHabit.slot === opt.value
                            ? "bg-accent/20 border-accent text-white"
                            : "border-border text-text-secondary hover:border-accent/50"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="font-ui text-xs text-text-muted mb-1 block">
                    XP per day:{" "}
                    <span className="text-gold font-bold">
                      {newHabit.xpPerDay} XP
                    </span>
                  </label>
                  <input
                    type="range"
                    min={25}
                    max={150}
                    step={25}
                    value={newHabit.xpPerDay}
                    onChange={(e) =>
                      setNewHabit({
                        ...newHabit,
                        xpPerDay: Number(e.target.value),
                      })
                    }
                    className="w-full accent-accent"
                  />
                  <div className="flex justify-between text-xs text-text-muted font-mono mt-1">
                    <span>25</span>
                    <span>150</span>
                  </div>
                </div>

                <button
                  className="btn-primary w-full"
                  onClick={addHabit}
                  disabled={!newHabit.name.trim()}
                  style={{ opacity: newHabit.name.trim() ? 1 : 0.5 }}
                >
                  🔥 Add Habit
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
