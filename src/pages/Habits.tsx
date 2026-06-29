import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, X, Sun, Moon } from "lucide-react";
import { format } from "date-fns";
import { useApp } from "../context/AppContext";
import { useAuth } from "../hooks/useAuth";
import { useFirestore } from "../hooks/useFirestore";
import { useAwardXP } from "../hooks/useAwardXP";
import { DEMO_HABITS } from "../lib/demoData";
import { SkeletonLoader } from "../components/common/SkeletonLoader";
import { applyAchievementUnlocks } from "../lib/gameActions";

export interface Habit {
  id?: string;
  name: string;
  icon: string;
  streak: number;
  xpPerDay: number;
  completedToday: boolean;
  slot?: "morning" | "evening" | "anytime";
  completionHistory?: Record<string, boolean>;
}

const MILESTONES = [7, 14, 30, 60, 100];
const EMOJIS = ["🏃", "🧊", "📵", "💤", "📚", "🧘", "🏃", "🥗", "🥤", "⚡", "🎯", "🌅", "🌙", "🏋️", "🚶", "✍️", "🎵", "🧠", "🫀", "🫁"];

const DEMO_HABITS_WITH_SLOTS: Habit[] = DEMO_HABITS.map((h, i) => ({
  ...h,
  slot: i < 2 ? "morning" : "evening",
}));

export default function Habits() {
  const { showToast } = useApp();
  const { profile, updateProfile } = useAuth();
  const { awardXP } = useAwardXP();
  const { items: habits, loading, addItem, updateItem } = useFirestore<Habit>("habits", {
    demoData: DEMO_HABITS_WITH_SLOTS,
  });
  
  // ✅ FIX: Move habit reset date to Firestore instead of localStorage
  // This way it persists across browsers/devices and syncs with user profile
  useEffect(() => {
    const resetDailyHabits = async () => {
      const today = format(new Date(), "yyyy-MM-dd");
      const lastReset = profile?.lastHabitResetDate;
      
      if (lastReset !== today) {
        // Reset all habits for the day
        for (const habit of habits) {
          if (habit.id && habit.completedToday) {
            await updateItem(habit.id, { completedToday: false });
          }
        }
        // Update the reset date in Firestore via profile
        if (profile) {
          await updateProfile({ lastHabitResetDate: today });
        }
      }
    };
    
    if (!loading && habits.length > 0) {
      resetDailyHabits();
    }
  }, [habits, updateItem, profile, updateProfile, loading]);
  
  const [slot, setSlot] = useState<"morning" | "evening">("morning");
  const [showAdd, setShowAdd] = useState(false);
  const [ritualMode, setRitualMode] = useState(false);
  const [ritualIndex, setRitualIndex] = useState(0);
  const [newHabit, setNewHabit] = useState({ name: "", icon: "🏃", xpPerDay: 50, slot: "morning" as "morning" | "evening" | "anytime" });

  const filtered = habits.filter((h) => h.slot === slot || !h.slot);
  const ritualHabits = habits.filter((h) => !h.completedToday);

  const completeHabit = async (id: string) => {
    const habit = habits.find((h) => h.id === id);
    if (!habit || habit.completedToday || !id) return;
    try {
      if (navigator.vibrate) navigator.vibrate(50);
      const newStreak = habit.streak + 1;
      const today = format(new Date(), "yyyy-MM-dd");
      await updateItem(id, {
        completedToday: true,
        streak: newStreak,
        // ✅ FIX: record today's completion so the Habit Completion % chart
        // (Character.tsx → useProgressData → processHabits) has real data
        completionHistory: { ...habit.completionHistory, [today]: true },
      });
      await awardXP(habit.xpPerDay, "habitComplete", "habit");
      if (profile) {
        const nextMorningRitualStreak = (profile.morningRitualStreak || 0) + 1;
        await updateProfile({ morningRitualStreak: nextMorningRitualStreak });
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
        showToast(`+${habit.xpPerDay} XP — ${habit.name} done!`, "success");
      }
    } catch (error) {
      console.error("Complete habit error:", error);
    }
  };

  const addHabit = async () => {
    if (!newHabit.name.trim()) return;
    try {
      await addItem({
        name: newHabit.name,
        icon: newHabit.icon,
        xpPerDay: newHabit.xpPerDay,
        slot: newHabit.slot,
        streak: 0,
        completedToday: false,
      } as Omit<Habit, "id">);
      setShowAdd(false);
      setNewHabit({ name: "", icon: "🏃", xpPerDay: 50, slot: "morning" });
    } catch (error) {
      console.error("Add habit error:", error);
    }
  };

  const StreakRing = ({ completed, onClick }: { completed: boolean; onClick: () => void }) => (
    <button
      onClick={onClick}
      className={`w-12 h-12 rounded-full border-2 flex items-center justify-center transition-all ${
        completed ? "bg-success border-success" : "border-border hover:border-accent"
      }`}
    >
      {completed ? <span className="text-white">✓</span> : <span className="w-3 h-3 rounded-full bg-border" />}
    </button>
  );

  if (loading) {
    return <SkeletonLoader className="h-16 w-full" count={4} />;
  }

  if (ritualMode) {
    const current = ritualHabits[ritualIndex];
    if (!current) {
      return (
        <div className="fixed inset-0 z-50 bg-void flex items-center justify-center">
          <div className="text-center">
            <p className="font-display text-3xl glow-text mb-4">Ritual Complete! 🎉</p>
            <button className="btn-primary" onClick={() => { setRitualMode(false); setRitualIndex(0); }}>Done</button>
          </div>
        </div>
      );
    }
    return (
      <div className="fixed inset-0 z-50 bg-void flex flex-col items-center justify-center p-8">
        <p className="text-text-muted font-ui mb-2">{ritualIndex + 1} / {ritualHabits.length}</p>
        <span className="text-6xl mb-6">{current.icon}</span>
        <h2 className="font-display text-2xl mb-8 text-center">{current.name}</h2>
        <StreakRing completed={false} onClick={() => {
          if (current.id) completeHabit(current.id);
          setRitualIndex((i) => i + 1);
        }} />
        <button className="mt-8 text-text-muted font-ui text-sm" onClick={() => setRitualMode(false)}>Exit Ritual</button>
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="pb-24 md:pb-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl glow-text">Habits</h1>
        <button className="btn-secondary text-sm py-2 px-4" onClick={() => setRitualMode(true)}>Ritual Mode</button>
      </div>

      <div className="flex gap-2 mb-6">
        <button
          className={`flex items-center gap-2 px-4 py-2 rounded-full font-ui text-sm ${slot === "morning" ? "bg-gold/20 text-gold border border-gold/40" : "bg-elevated text-text-secondary"}`}
          onClick={() => setSlot("morning")}
        >
          <Sun size={16} /> Morning
        </button>
        <button
          className={`flex items-center gap-2 px-4 py-2 rounded-full font-ui text-sm ${slot === "evening" ? "bg-accent/20 text-accent-glow border border-accent/40" : "bg-elevated text-text-secondary"}`}
          onClick={() => setSlot("evening")}
        >
          <Moon size={16} /> Evening
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="glass p-12 text-center">
          <span className="text-5xl mb-4 block">🔥</span>
          <p className="font-display text-xl text-text-secondary mb-2">No habits yet, Hunter</p>
          <p className="font-ui text-text-muted mb-6">
            Habits are daily actions that build your character stats. Add your first habit to start your morning ritual.
          </p>
          <button className="btn-primary" onClick={() => setShowAdd(true)}>+ Add Your First Habit</button>
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence>
            {filtered.map((h) => (
              <motion.div key={h.id} layout className={`glass p-4 flex items-center gap-4 ${h.completedToday ? "opacity-60" : ""}`}>
                <span className="text-2xl">{h.icon}</span>
                <div className="flex-1">
                  <p className="font-ui font-bold">{h.name}</p>
                  <div className="flex items-center gap-3 text-xs font-ui text-text-muted">
                    <span>🔥 {h.streak} day streak</span>
                    <span className="text-gold">+{h.xpPerDay} XP</span>
                  </div>
                </div>
                <StreakRing completed={h.completedToday} onClick={() => h.id && completeHabit(h.id)} />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      <button
        className="fixed bottom-20 md:bottom-8 right-6 w-14 h-14 rounded-full bg-accent shadow-lg flex items-center justify-center z-30 group"
        style={{ boxShadow: "0 0 24px rgba(236,72,153,0.5)" }}
        onClick={() => setShowAdd(true)}
        title="Add New Habit"
      >
        <Plus size={24} />
        <span className="absolute right-16 bg-elevated text-text-muted text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
          Add New Habit
        </span>
      </button>

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={() => setShowAdd(false)}>
          <div className="glass w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between mb-4">
              <h2 className="font-display text-lg">Add Habit</h2>
              <button onClick={() => setShowAdd(false)}><X size={20} /></button>
            </div>
            <div className="space-y-4">
              <input
                placeholder="Habit name"
                value={newHabit.name}
                onChange={(e) => setNewHabit({ ...newHabit, name: e.target.value })}
                className="w-full bg-elevated border border-border rounded-lg px-4 py-2 font-ui outline-none"
                required
              />
              <div className="flex flex-wrap gap-2">
                {EMOJIS.map((e) => (
                  <button
                    key={e}
                    className={`text-2xl p-2 rounded ${newHabit.icon === e ? "bg-accent/30 ring-2 ring-accent" : ""}`}
                    onClick={() => setNewHabit({ ...newHabit, icon: e })}
                  >
                    {e}
                  </button>
                ))}
              </div>
              <select
                value={newHabit.slot}
                onChange={(e) => setNewHabit({ ...newHabit, slot: e.target.value as "morning" | "evening" | "anytime" })}
                className="w-full bg-elevated border border-border rounded-lg px-4 py-2 font-ui outline-none"
              >
                <option value="morning">Morning ☀️</option>
                <option value="evening">Evening 🌙</option>
                <option value="anytime">Anytime</option>
              </select>
              <div>
                <label className="font-ui text-sm text-text-secondary">XP per day: {newHabit.xpPerDay}</label>
                <input type="range" min={25} max={150} value={newHabit.xpPerDay} onChange={(e) => setNewHabit({ ...newHabit, xpPerDay: Number(e.target.value) })} className="w-full accent-accent" />
              </div>
              <button className="btn-primary w-full" onClick={addHabit} disabled={!newHabit.name.trim()}>Add Habit</button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
