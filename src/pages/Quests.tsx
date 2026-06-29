import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, X } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useApp } from "../context/AppContext";
import { useFirestore } from "../hooks/useFirestore";
import { useAwardXP } from "../hooks/useAwardXP";
import { DEMO_QUESTS, QUEST_CATEGORIES } from "../lib/demoData";
import { SkeletonLoader } from "../components/common/SkeletonLoader";
import {
  db,
  collection,
  getDocs,
  addDoc,
  doc,
  updateDoc,
  serverTimestamp,
  query,
  where,
} from "../lib/firebase";
import { applyAchievementUnlocks } from "../lib/gameActions";

export interface Quest {
  id?: string;
  title: string;
  category: string;
  xpReward: number;
  difficulty: string;
  type: string;
  completed: boolean;
  completedAt?: string | null;   // ← ADD THIS LINE
  notes?: string;
  userId?: string;
}

const TABS = ["daily", "weekly", "custom", "completed"] as const;

const RANK_COLORS: Record<string, string> = {
  E: "#6B7280",
  D: "#10B981",
  C: "#3B82F6",
  B: "#7C3AED",
  A: "#F59E0B",
  S: "#EF4444",
};

const seedDefaultQuests = async (uid: string) => {
  try {
    const questsRef = collection(db, "quests");
    const existing = await getDocs(
      query(questsRef, where("userId", "==", uid))
    );
    if (!existing.empty) return;

    const defaultQuests = [
      {
        title: "Morning Run 5km",
        category: "Fitness",
        xpReward: 150,
        difficulty: "B",
        type: "daily",
        completed: false,
        completedAt: null,
        userId: uid,
        createdAt: serverTimestamp(),
      },
      {
        title: "Read 30 Minutes",
        category: "Mind",
        xpReward: 75,
        difficulty: "D",
        type: "daily",
        completed: false,
        completedAt: null,
        userId: uid,
        createdAt: serverTimestamp(),
      },
      {
        title: "Drink 3L Water",
        category: "Nutrition",
        xpReward: 50,
        difficulty: "E",
        type: "daily",
        completed: false,
        completedAt: null,
        userId: uid,
        createdAt: serverTimestamp(),
      },
      {
        title: "Cold Shower",
        category: "Fitness",
        xpReward: 100,
        difficulty: "C",
        type: "daily",
        completed: false,
        completedAt: null,
        userId: uid,
        createdAt: serverTimestamp(),
      },
      {
        title: "10-Min Meditation",
        category: "Mind",
        xpReward: 80,
        difficulty: "D",
        type: "daily",
        completed: false,
        completedAt: null,
        userId: uid,
        createdAt: serverTimestamp(),
      },
    ];

    for (const quest of defaultQuests) {
      await addDoc(questsRef, quest);
    }
    console.log("Default quests seeded successfully");
  } catch (error) {
    console.error("Seed default quests error:", error);
  }
};

export default function Quests() {
  const { profile, user, isDemo } = useAuth();
  const { setShowPremiumModal, showToast } = useApp();
  const { awardXP } = useAwardXP();
  const {
    items: quests,
    loading,
    addItem,
    updateItem,
  } = useFirestore<Quest>("quests", {
    demoData: DEMO_QUESTS as Quest[],
  });

  const [tab, setTab] = useState<(typeof TABS)[number]>("daily");
  const [showCreate, setShowCreate] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [newQuest, setNewQuest] = useState({
    title: "",
    category: "Fitness",
    xpReward: 100,
    type: "daily",
    difficulty: "C",
    notes: "",
  });

  useEffect(() => {
    if (isDemo || !user?.uid || loading || seeding) return;
    if (quests.length === 0) {
      setSeeding(true);
      seedDefaultQuests(user.uid).finally(() => setSeeding(false));
    }
  }, [user?.uid, loading, quests.length, isDemo]);

  const safeQuests = quests || [];

  const filtered = safeQuests.filter((q) => {
    if (tab === "completed") return q.completed;
    if (tab === "custom") return q.type === "custom";
    return q.type === tab && !q.completed;
  });

  const customCount = safeQuests.filter((q) => q.type === "custom").length;
  const premiumGate = tab === "custom" && customCount >= 3 && !profile?.isPremium;

  const completeQuest = async (id: string) => {
    const quest = safeQuests.find((q) => q.id === id);
    if (!quest || quest.completed || !id) return;
    try {
      if (navigator.vibrate) navigator.vibrate(50);
      await updateItem(id, {
        completed: true,
        completedAt: new Date().toISOString(),
      });
      await awardXP(quest.xpReward, "questComplete");

      if (user?.uid && profile) {
        const nextWeeklyQuests = (profile.weeklyQuestsCompleted || 0) + 1;
        const nextTotalQuests  = (profile.totalQuestsCompleted  || 0) + 1;

        const currentStats = profile.stats || {
          strength: 10, agility: 10, intelligence: 10,
          endurance: 10, vitality: 10, willpower: 10,
        };
        const newStats = { ...currentStats };

        // FIX: use ?? 0 instead of || 10
        // || 10 treated a stat of 0 as falsy and inflated it to 11 instead of 1
        if (quest.category === "Fitness") {
          newStats.strength = (newStats.strength ?? 0) + 1;
          newStats.agility  = (newStats.agility  ?? 0) + 1;
        } else if (quest.category === "Mind") {
          newStats.intelligence = (newStats.intelligence ?? 0) + 1;
          newStats.willpower    = (newStats.willpower    ?? 0) + 1;
        } else if (quest.category === "Nutrition") {
          newStats.vitality = (newStats.vitality ?? 0) + 1;
        } else if (quest.category === "Sleep") {
          newStats.vitality  = (newStats.vitality  ?? 0) + 1;
          newStats.endurance = (newStats.endurance ?? 0) + 1;
        }

        await updateDoc(doc(db, "users", user.uid), {
          weeklyQuestsCompleted: nextWeeklyQuests,
          totalQuestsCompleted:  nextTotalQuests,
          stats:                 newStats,
          lastActive:            serverTimestamp(),
        });

        await applyAchievementUnlocks({
          profile,
          updateProfile: async (data) => {
            await updateDoc(doc(db, "users", user.uid), data);
          },
          showToast,
          overrides: {
            weeklyQuestsCompleted: nextWeeklyQuests,
            totalQuestsCompleted:  nextTotalQuests,
          },
        });
      }

      showToast(`Quest complete! +${quest.xpReward} XP ⚡`, "success");
    } catch (error) {
      console.error("Complete quest error:", error);
      showToast("Failed to complete quest", "error");
    }
  };

  const createQuest = async () => {
    if (!newQuest.title.trim()) {
      showToast("Please enter a quest title", "error");
      return;
    }
    try {
      await addItem({
        title:      newQuest.title.trim(),
        category:   newQuest.category,
        xpReward:   newQuest.xpReward,
        difficulty: newQuest.difficulty,
        type:       newQuest.type,
        completed:  false,
        notes:      newQuest.notes,
      } as Omit<Quest, "id">);
      setShowCreate(false);
      setNewQuest({
        title: "", category: "Fitness", xpReward: 100,
        type: "daily", difficulty: "C", notes: "",
      });
      showToast("Quest created! ⚔️", "success");
    } catch (error) {
      console.error("Create quest error:", error);
      showToast("Failed to create quest", "error");
    }
  };

  if (loading || seeding) {
    return (
      <div className="space-y-4">
        <SkeletonLoader className="h-8 w-48" />
        <SkeletonLoader className="h-16 w-full" count={4} />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="pb-24 md:pb-6 relative"
    >
      <h1 className="font-display text-2xl glow-text mb-6">Quests</h1>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t}
            className={`px-4 py-2 rounded-full font-ui text-sm capitalize whitespace-nowrap transition-all ${
              tab === t
                ? "bg-accent text-white"
                : "bg-elevated text-text-secondary hover:bg-elevated/80"
            }`}
            onClick={() => setTab(t)}
          >
            {t}
            {t === "completed" && safeQuests.filter((q) => q.completed).length > 0 && (
              <span className="ml-1 text-xs opacity-70">
                ({safeQuests.filter((q) => q.completed).length})
              </span>
            )}
          </button>
        ))}
      </div>

      {tab === "daily" && (
        <p className="font-ui text-sm text-text-muted mb-4">
          {safeQuests.filter((q) => q.type === "daily" && q.completed).length}/
          {safeQuests.filter((q) => q.type === "daily").length} completed today
        </p>
      )}

      <div className="relative">
        {premiumGate && (
          <div className="absolute inset-0 z-10 backdrop-blur-sm bg-void/70 flex items-center justify-center rounded-xl">
            <div className="text-center p-6 glass rounded-xl">
              <p className="text-2xl mb-3">🔒</p>
              <p className="font-display text-lg mb-2 text-gold">Unlock Unlimited Quests</p>
              <p className="font-ui text-sm text-text-secondary mb-4">
                Free plan allows 3 custom quests. Upgrade to Awakened for unlimited.
              </p>
              <button
                className="btn-primary"
                onClick={() => setShowPremiumModal(true)}
              >
                Upgrade Now ⚡
              </button>
            </div>
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="glass p-12 text-center">
            <p className="text-4xl mb-4">
              {tab === "completed" ? "✅" : "⚔️"}
            </p>
            <p className="font-display text-xl text-text-secondary mb-2">
              {tab === "completed" ? "No completed quests yet" : "No quests here"}
            </p>
            <p className="font-ui text-text-muted">
              {tab === "completed"
                ? "Complete quests to see them here, Hunter."
                : tab === "daily"
                ? "The weak rest. The awakened create. Add your first quest."
                : "Your next challenge awaits. Create one below."}
            </p>
            {tab !== "completed" && (
              <button
                className="btn-primary mt-4"
                onClick={() => setShowCreate(true)}
              >
                + Create Quest
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence>
              {filtered.map((q) => (
                <motion.div
                  key={q.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: q.completed ? 0.4 : 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="glass p-4 flex items-center gap-4 card-hover"
                >
                  <span
                    className="px-2 py-1 rounded text-xs font-display font-bold flex-shrink-0"
                    style={{
                      backgroundColor: `${RANK_COLORS[q.difficulty] || "#6B7280"}30`,
                      color:           RANK_COLORS[q.difficulty] || "#6B7280",
                      border: `1px solid ${RANK_COLORS[q.difficulty] || "#6B7280"}50`,
                    }}
                  >
                    {q.difficulty}
                  </span>

                  <div className="flex-1 min-w-0">
                    <p
                      className={`font-ui font-bold truncate ${
                        q.completed ? "line-through text-text-muted" : "text-text-primary"
                      }`}
                    >
                      {q.title}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-ui bg-elevated text-text-secondary">
                        {q.category}
                      </span>
                      <span className="text-[10px] font-ui text-text-muted capitalize">
                        {q.type}
                      </span>
                    </div>
                  </div>

                  <span className="text-gold font-mono text-sm font-bold flex-shrink-0">
                    +{q.xpReward} XP
                  </span>

                  <button
                    className={`w-8 h-8 rounded-full border-2 flex-shrink-0 transition-all flex items-center justify-center ${
                      q.completed
                        ? "bg-success border-success"
                        : "border-border hover:border-accent hover:bg-accent/10"
                    }`}
                    onClick={() => q.id && !q.completed && completeQuest(q.id)}
                    disabled={q.completed}
                  >
                    {q.completed && (
                      <span className="text-white text-sm">✓</span>
                    )}
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* FAB */}
      <button
        className="fixed bottom-20 md:bottom-8 right-6 w-14 h-14 rounded-full bg-accent shadow-lg flex items-center justify-center z-30 transition-transform hover:scale-110 active:scale-95"
        style={{ boxShadow: "0 0 24px rgba(124,58,237,0.6)" }}
        onClick={() => setShowCreate(true)}
        title="Create Quest"
      >
        <Plus size={24} />
      </button>

      {/* Create Quest Modal */}
      <AnimatePresence>
        {showCreate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
            onClick={() => setShowCreate(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="glass w-full max-w-md p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="font-display text-lg glow-text">Create Quest</h2>
                <button
                  onClick={() => setShowCreate(false)}
                  className="text-text-muted hover:text-white transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="font-ui text-xs text-text-muted mb-1 block">
                    Quest Title *
                  </label>
                  <input
                    placeholder="Enter quest title..."
                    value={newQuest.title}
                    onChange={(e) => setNewQuest({ ...newQuest, title: e.target.value })}
                    className="w-full bg-elevated border border-border rounded-lg px-4 py-2 font-ui outline-none focus:border-accent transition-colors"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="font-ui text-xs text-text-muted mb-1 block">Category</label>
                  <select
                    value={newQuest.category}
                    onChange={(e) => setNewQuest({ ...newQuest, category: e.target.value })}
                    className="w-full bg-elevated border border-border rounded-lg px-4 py-2 font-ui outline-none focus:border-accent"
                  >
                    {(QUEST_CATEGORIES || ["Fitness", "Mind", "Nutrition", "Sleep", "Social", "Other"]).map(
                      (c) => (
                        <option key={c} value={c}>{c}</option>
                      )
                    )}
                  </select>
                </div>

                <div>
                  <label className="font-ui text-xs text-text-muted mb-1 block">Quest Type</label>
                  <select
                    value={newQuest.type}
                    onChange={(e) => setNewQuest({ ...newQuest, type: e.target.value })}
                    className="w-full bg-elevated border border-border rounded-lg px-4 py-2 font-ui outline-none focus:border-accent"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="custom">One-time</option>
                  </select>
                </div>

                <div>
                  <label className="font-ui text-xs text-text-muted mb-1 block">
                    XP Reward: {newQuest.xpReward}
                  </label>
                  <input
                    type="range"
                    min={25}
                    max={500}
                    step={25}
                    value={newQuest.xpReward}
                    onChange={(e) => setNewQuest({ ...newQuest, xpReward: Number(e.target.value) })}
                    className="w-full accent-accent"
                  />
                  <div className="flex justify-between text-xs text-text-muted font-mono mt-1">
                    <span>25</span>
                    <span className="text-gold font-bold">{newQuest.xpReward} XP</span>
                    <span>500</span>
                  </div>
                </div>

                <div>
                  <label className="font-ui text-xs text-text-muted mb-1 block">Difficulty</label>
                  <div className="flex gap-2">
                    {["E", "D", "C", "B", "A", "S"].map((d) => (
                      <button
                        key={d}
                        onClick={() => setNewQuest({ ...newQuest, difficulty: d })}
                        className="flex-1 py-2 rounded-lg font-display text-sm font-bold transition-all"
                        style={{
                          backgroundColor: newQuest.difficulty === d ? `${RANK_COLORS[d]}30` : "transparent",
                          color:           newQuest.difficulty === d ? RANK_COLORS[d] : "#55556A",
                          border: `1px solid ${newQuest.difficulty === d ? RANK_COLORS[d] : "#2A2A3A"}`,
                        }}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="font-ui text-xs text-text-muted mb-1 block">
                    Notes (optional)
                  </label>
                  <textarea
                    placeholder="Any notes about this quest..."
                    value={newQuest.notes}
                    onChange={(e) => setNewQuest({ ...newQuest, notes: e.target.value })}
                    className="w-full bg-elevated border border-border rounded-lg px-4 py-2 font-ui outline-none focus:border-accent h-20 resize-none"
                  />
                </div>

                <button
                  className="btn-primary w-full"
                  onClick={createQuest}
                  disabled={!newQuest.title.trim()}
                  style={{ opacity: newQuest.title.trim() ? 1 : 0.5 }}
                >
                  ⚔️ Create Quest
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
