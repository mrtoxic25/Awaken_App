import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, X } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useApp } from "../context/AppContext";
import { useFirestore } from "../hooks/useFirestore";
import { useAwardXP } from "../hooks/useAwardXP";
import { DEMO_QUESTS, DIFFICULTY_COLORS, QUEST_CATEGORIES } from "../lib/demoData";
import { SkeletonLoader } from "../components/common/SkeletonLoader";
import { db, doc, updateDoc } from "../lib/firebase";
import { applyAchievementUnlocks, questCategoryToActivity } from "../lib/gameActions";

export interface Quest {
  id?: string;
  title: string;
  category: string;
  xpReward: number;
  difficulty: string;
  type: string;
  completed: boolean;
  notes?: string;
}

const TABS = ["daily", "weekly", "custom", "completed"] as const;

const RANK_COLORS = {
  E: "#6B7280",
  D: "#10B981",
  C: "#3B82F6",
  B: "#7C3AED",
  A: "#F59E0B",
  S: "#EF4444",
};

// ✅ FIX (duplicate seeding): seedDefaultQuests removed from this file.
// Dashboard.tsx now seeds quests/habits once via lib/seedData.ts (single source of truth).

export default function Quests() {
  const { profile, user, updateProfile } = useAuth();
  const { setShowPremiumModal, showToast } = useApp();
  const { awardXP } = useAwardXP();
  const { items: quests, loading, addItem, updateItem } = useFirestore<Quest>("quests", {
    demoData: DEMO_QUESTS as Quest[],
  });
  const [tab, setTab] = useState<(typeof TABS)[number]>("daily");
  const [showCreate, setShowCreate] = useState(false);
  const [newQuest, setNewQuest] = useState({
    title: "",
    category: "Fitness",
    xpReward: 100,
    type: "daily",
    difficulty: "C",
    notes: "",
  });

  const filtered = quests.filter((q) => {
    if (tab === "completed") return q.completed;
    if (tab === "custom") return q.type === "custom";
    return q.type === tab && !q.completed;
  });

  const customCount = quests.filter((q) => q.type === "custom").length;
  const premiumGate = tab === "custom" && customCount >= 3 && !profile?.isPremium;

  const completeQuest = async (id: string) => {
    const quest = quests.find((q) => q.id === id);
    if (!quest || quest.completed || !id) return;
    try {
      if (navigator.vibrate) navigator.vibrate(50);
      await updateItem(id, { completed: true });
      // ✅ FIX: forward activity so skill-based stat growth applies to quests too
      await awardXP(quest.xpReward, "questComplete", questCategoryToActivity(quest.category));

      if (user && profile) {
        const nextWeeklyQuests = (profile.weeklyQuestsCompleted || 0) + 1;
        const nextTotalQuests = (profile.totalQuestsCompleted || 0) + 1;
        const nextStats = { ...profile.stats };
        if (quest.category === "Fitness") {
          nextStats.strength = (nextStats.strength || 10) + 1;
          nextStats.agility = (nextStats.agility || 10) + 1;
        } else if (quest.category === "Mind") {
          nextStats.intelligence = (nextStats.intelligence || 10) + 1;
          nextStats.willpower = (nextStats.willpower || 10) + 1;
        } else if (quest.category === "Nutrition") {
          nextStats.vitality = (nextStats.vitality || 10) + 1;
        }

        await updateDoc(doc(db, `users/${user.uid}`), {
          weeklyQuestsCompleted: nextWeeklyQuests,
          totalQuestsCompleted: nextTotalQuests,
          stats: nextStats,
        });
        await updateProfile({
          weeklyQuestsCompleted: nextWeeklyQuests,
          totalQuestsCompleted: nextTotalQuests,
          stats: nextStats,
        });
        await applyAchievementUnlocks({
          profile,
          updateProfile: async (data) => {
            await updateDoc(doc(db, `users/${user.uid}`), data);
          },
          showToast,
          overrides: { weeklyQuestsCompleted: nextWeeklyQuests, totalQuestsCompleted: nextTotalQuests },
        });
      }

      showToast(`Quest complete! +${quest.xpReward} XP`, "success");
    } catch (error) {
      console.error("Complete quest error:", error);
    }
  };

  const createQuest = async () => {
    if (!newQuest.title.trim()) return;
    try {
      await addItem({
        title: newQuest.title,
        category: newQuest.category,
        xpReward: newQuest.xpReward,
        difficulty: newQuest.difficulty,
        type: newQuest.type,
        completed: false,
        notes: newQuest.notes,
      } as Omit<Quest, "id">);
      setShowCreate(false);
      setNewQuest({ title: "", category: "Fitness", xpReward: 100, type: "daily", difficulty: "C", notes: "" });
    } catch (error) {
      console.error("Create quest error:", error);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <SkeletonLoader className="h-8 w-48" />
        <SkeletonLoader className="h-16 w-full" count={4} />
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="pb-24 md:pb-6 relative">
      <h1 className="font-display text-2xl glow-text mb-6">Quests</h1>

      <div className="flex gap-2 mb-6 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t}
            className={`px-4 py-2 rounded-full font-ui text-sm capitalize whitespace-nowrap ${
              tab === t ? "bg-accent text-white" : "bg-elevated text-text-secondary"
            }`}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="relative">
        {premiumGate && (
          <div className="absolute inset-0 z-10 backdrop-blur-sm bg-void/60 flex items-center justify-center rounded-xl">
            <div className="text-center p-6">
              <p className="font-ui text-lg mb-4">Unlock unlimited custom quests</p>
              <button className="btn-primary" onClick={() => setShowPremiumModal(true)}>Upgrade to Premium</button>
            </div>
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="glass p-12 text-center">
            <p className="font-display text-xl text-text-secondary mb-2">No quests here</p>
            <p className="font-ui text-text-muted">
              {tab === "completed"
                ? "Complete quests to see them here, Hunter."
                : "Your next challenge awaits. Create one or check back tomorrow."}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence>
              {filtered.map((q) => (
                <motion.div
                  key={q.id}
                  layout
                  initial={{ opacity: 1 }}
                  animate={{ opacity: q.completed ? 0.4 : 1 }}
                  className="glass p-4 flex items-center gap-4 card-hover"
                >
                  <span
                    className="px-2 py-1 rounded text-xs font-display font-bold"
                    style={{ backgroundColor: `${RANK_COLORS[q.difficulty as keyof typeof RANK_COLORS]}30`, color: RANK_COLORS[q.difficulty as keyof typeof RANK_COLORS] }}
                  >
                    {q.difficulty}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className={`font-ui font-bold ${q.completed ? "line-through text-text-muted" : ""}`}>{q.title}</p>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-ui bg-elevated text-text-secondary">{q.category}</span>
                  </div>
                  <span className="text-gold font-mono text-sm">+{q.xpReward} XP</span>
                  <button
                    className={`w-8 h-8 rounded-full border-2 flex-shrink-0 ${
                      q.completed ? "bg-success border-success" : "border-border hover:border-accent"
                    }`}
                    onClick={() => q.id && completeQuest(q.id)}
                  >
                    {q.completed && <span className="text-white text-sm flex items-center justify-center h-full">✓</span>}
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      <button
        className="fixed bottom-20 md:bottom-8 right-6 w-14 h-14 rounded-full bg-accent shadow-lg flex items-center justify-center z-30"
        style={{ boxShadow: "0 0 24px rgba(124,58,237,0.5)" }}
        onClick={() => setShowCreate(true)}
      >
        <Plus size={24} />
      </button>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={() => setShowCreate(false)}>
          <div className="glass w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-display text-lg">Create Quest</h2>
              <button onClick={() => setShowCreate(false)}><X size={20} /></button>
            </div>
            <div className="space-y-4">
              <input
                placeholder="Quest Title *"
                value={newQuest.title}
                onChange={(e) => setNewQuest({ ...newQuest, title: e.target.value })}
                className="w-full bg-elevated border border-border rounded-lg px-4 py-2 font-ui outline-none focus:border-accent"
                required
              />
              <select
                value={newQuest.category}
                onChange={(e) => setNewQuest({ ...newQuest, category: e.target.value })}
                className="w-full bg-elevated border border-border rounded-lg px-4 py-2 font-ui outline-none"
                required
              >
                {QUEST_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select
                value={newQuest.type}
                onChange={(e) => setNewQuest({ ...newQuest, type: e.target.value })}
                className="w-full bg-elevated border border-border rounded-lg px-4 py-2 font-ui outline-none"
                required
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="custom">One-time</option>
              </select>
              <div>
                <label className="font-ui text-sm text-text-secondary">XP Reward: {newQuest.xpReward}</label>
                <input
                  type="range"
                  min={25}
                  max={500}
                  value={newQuest.xpReward}
                  onChange={(e) => setNewQuest({ ...newQuest, xpReward: Number(e.target.value) })}
                  className="w-full accent-accent"
                />
              </div>
              <select
                value={newQuest.difficulty}
                onChange={(e) => setNewQuest({ ...newQuest, difficulty: e.target.value })}
                className="w-full bg-elevated border border-border rounded-lg px-4 py-2 font-ui outline-none"
                required
              >
                {["E", "D", "C", "B", "A", "S"].map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
              <textarea
                placeholder="Notes (optional)"
                value={newQuest.notes}
                onChange={(e) => setNewQuest({ ...newQuest, notes: e.target.value })}
                className="w-full bg-elevated border border-border rounded-lg px-4 py-2 font-ui outline-none h-20 resize-none"
              />
              <button className="btn-primary w-full" onClick={createQuest} disabled={!newQuest.title.trim()}>Create Quest</button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
