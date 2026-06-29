import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { format, startOfWeek, subDays, addDays } from "date-fns";
import { useAuth } from "../hooks/useAuth";
import { useApp } from "../context/AppContext";
import { useFirestore } from "../hooks/useFirestore";
import { useAwardXP } from "../hooks/useAwardXP";
import { MOODS } from "../lib/demoData";
import { generateJournalPrompt, generateWeeklyInsight } from "../lib/gemini";
import { SkeletonLoader } from "../components/common/SkeletonLoader";
import { applyAchievementUnlocks } from "../lib/gameActions";

export interface JournalEntry {
  id?: string;
  date: string;
  content: string;
  mood: string;
  wordCount: number;
}

const DEMO_ENTRIES: JournalEntry[] = [
  { id: "1", date: "2026-06-25", content: "Crushed my morning run.", mood: "🔥", wordCount: 5 },
  { id: "2", date: "2026-06-24", content: "Focused on deep work.", mood: "😤", wordCount: 5 },
  { id: "3", date: "2026-06-22", content: "Rest day but stayed disciplined.", mood: "🙂", wordCount: 6 },
];

const getMoodScore = (mood: string) => {
  const normalized = mood.toLowerCase();
  if (normalized.includes("😞")) return 1;
  if (normalized.includes("😐")) return 3;
  if (normalized.includes("🙂")) return 4;
  if (normalized.includes("😤")) return 5;
  if (normalized.includes("🔥")) return 5;
  return 3;
};

export default function Journal() {
  const { profile, updateProfile } = useAuth();
  const { setShowPremiumModal, showToast } = useApp();
  const { awardXP } = useAwardXP();
  const { items: entries, addItem } = useFirestore<JournalEntry>("journal", {
    demoData: DEMO_ENTRIES,
  });
  const [prompt, setPrompt] = useState("What did you conquer today, Hunter?");
  const [content, setContent] = useState("");
  const [mood, setMood] = useState("");
  const [promptLoading, setPromptLoading] = useState(true);
  const [weeklyInsight, setWeeklyInsight] = useState("");
  const [insightLoading, setInsightLoading] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<JournalEntry | null>(null);

  const wordCount = content.trim().split(/\s+/).filter(Boolean).length;
  const xpPreview = Math.min(wordCount * 5, 100);
  const heatmapStart = startOfWeek(subDays(new Date(), 83), { weekStartsOn: 1 });
  const heatmapGrid = Array.from({ length: 12 }, (_, weekIndex) =>
    Array.from({ length: 7 }, (_, dayIndex) => addDays(heatmapStart, weekIndex * 7 + dayIndex))
  );
  const entryLookup = entries.reduce<Record<string, JournalEntry>>((acc, entry) => {
    acc[entry.date] = entry;
    return acc;
  }, {});

  useEffect(() => {
    const loadPrompt = async () => {
      try {
        setPromptLoading(true);
        const dominant = Object.entries(profile?.stats || {}).sort((a, b) => (b[1] as number) - (a[1] as number))[0]?.[0] || "strength";
        const result = await generateJournalPrompt(profile?.streak || 0, 3, dominant);
        if (result) setPrompt(result);
      } catch (error) {
        console.error("Journal prompt error:", error);
      } finally {
        setPromptLoading(false);
      }
    };
    loadPrompt();
  }, [profile]);

  const saveEntry = async () => {
    if (!content.trim()) {
      showToast("Write something first", "error");
      return;
    }
    try {
      await addItem({
        date: format(new Date(), "yyyy-MM-dd"),
        content: content.trim(),
        mood: mood || "😐",
        wordCount,
      } as Omit<JournalEntry, "id">);
      await awardXP(xpPreview, "success", "journal");
      const nextStreak = (profile?.streak || 0) + 1;
      await updateProfile({
        streak: nextStreak,
        longestStreak: Math.max(profile?.longestStreak || 0, nextStreak),
        totalJournalEntries: (profile?.totalJournalEntries || 0) + 1,
      });
      await applyAchievementUnlocks({
        profile: profile ? { ...profile, totalJournalEntries: (profile.totalJournalEntries || 0) + 1 } : null,
        updateProfile,
        showToast,
        overrides: { totalJournalEntries: (profile?.totalJournalEntries || 0) + 1, streak: nextStreak },
      });
      setContent("");
      setMood("");
      showToast("Journal entry saved", "success");
    } catch (error) {
      console.error("Save journal error:", error);
      showToast("Failed to save entry", "error");
    }
  };

  const loadWeeklyInsight = async () => {
    if (!profile?.isPremium) {
      setShowPremiumModal(true);
      return;
    }
    try {
      setInsightLoading(true);
      const insight = await generateWeeklyInsight({
        streak: profile.streak,
        quests: profile.weeklyQuestsCompleted || 0,
        workouts: profile.totalWorkouts || 0,
        habits: profile.morningRitualStreak || 0,
      });
      setWeeklyInsight(insight || "Your consistency is building momentum. Keep the streak alive.");
    } catch (error) {
      console.error("Weekly insight error:", error);
    } finally {
      setInsightLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="pb-24 md:pb-6">
      <h1 className="font-display text-2xl glow-text mb-6">Journal</h1>

      <div className="glass p-4 mb-6 border-l-4 border-accent">
        {promptLoading ? (
          <SkeletonLoader className="h-4 w-full" count={2} />
        ) : (
          <p className="font-ui italic text-text-secondary">&ldquo;{prompt}&rdquo;</p>
        )}
      </div>

      <div className="glass p-4 mb-4">
        <textarea
          placeholder="What did you conquer today, Hunter?"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="w-full bg-transparent font-ui text-white outline-none resize-none h-40 placeholder:text-text-muted"
        />
        <div className="flex items-center justify-between mt-2 pt-2 border-t border-border">
          <span className="text-text-muted text-xs font-ui">{wordCount} words · +{xpPreview} XP preview</span>
        </div>
      </div>

      <div className="mb-6">
        <p className="font-ui text-sm text-text-secondary mb-2">How do you feel?</p>
        <div className="flex gap-2 flex-wrap">
          {MOODS.map((m) => (
            <button
              key={m.label}
              className={`flex flex-col items-center p-3 rounded-lg border transition-all ${
                mood === m.emoji ? "border-accent bg-accent/20" : "border-border hover:border-accent/50"
              }`}
              onClick={() => setMood(m.emoji)}
            >
              <span className="text-2xl">{m.emoji}</span>
              <span className="text-[10px] font-ui text-text-muted mt-1">{m.label}</span>
            </button>
          ))}
        </div>
      </div>

      <button className="btn-primary w-full mb-8" onClick={saveEntry}>Save Entry</button>

      <div className="glass p-4 mb-6">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-ui font-bold">Your Journey</h3>
          <span className="text-[10px] uppercase tracking-[0.3em] text-text-muted">12 weeks</span>
        </div>
        <div className="overflow-x-auto">
          <div className="inline-block min-w-[360px]">
            <div className="grid grid-cols-[auto_repeat(12,minmax(12px,12px))] gap-1 items-center mb-2">
              <div />
              {Array.from({ length: 12 }, (_, i) => (
                <div key={i} className="text-[10px] text-text-muted text-center">W{i + 1}</div>
              ))}
            </div>
            {heatmapGrid[0].map((_, dayIndex) => (
              <div key={dayIndex} className="grid grid-cols-[auto_repeat(12,minmax(12px,12px))] gap-1 items-center mb-1">
                <div className="text-[10px] text-text-muted w-4 text-right">{["M", "T", "W", "T", "F", "S", "S"][dayIndex]}</div>
                {heatmapGrid.map((week, weekIndex) => {
                  const date = week[dayIndex];
                  const key = format(date, "yyyy-MM-dd");
                  const entry = entryLookup[key];
                  const score = entry ? getMoodScore(entry.mood) : 0;
                  const color = !entry ? "#1A1A28" : score >= 4 ? "#A855F7" : score <= 2 ? "#4C1D95" : "#7C3AED";
                  return (
                    <button
                      key={`${weekIndex}-${dayIndex}`}
                      className="w-3 h-3 rounded-[2px] border border-black/20"
                      style={{ backgroundColor: color }}
                      title={entry ? `${format(date, "MMM d")} • ${entry.mood}` : `${format(date, "MMM d")} • No entry`}
                      onClick={() => entry && setSelectedEntry(entry)}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="glass p-4 relative">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-ui font-bold">Weekly AI Insight</h3>
          {!profile?.isPremium && (
            <span className="text-xs bg-gold/20 text-gold px-2 py-0.5 rounded-full font-ui">Premium</span>
          )}
        </div>
        {weeklyInsight ? (
          <p className="font-ui text-text-secondary leading-relaxed">{weeklyInsight}</p>
        ) : (
          <button className="btn-secondary text-sm" onClick={loadWeeklyInsight} disabled={insightLoading}>
            {insightLoading ? "Generating..." : "Generate Insight"}
          </button>
        )}
      </div>

      <AnimatePresence>
        {selectedEntry && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
            onClick={() => setSelectedEntry(null)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 8 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 8 }}
              className="glass max-w-md w-full p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-xl">Journal Entry</h3>
                <button className="text-text-muted" onClick={() => setSelectedEntry(null)}>✕</button>
              </div>
              <p className="text-text-muted text-xs font-ui mb-2">{format(new Date(selectedEntry.date), "MMMM d, yyyy")}</p>
              <p className="text-2xl mb-3">{selectedEntry.mood}</p>
              <p className="font-ui leading-relaxed text-text-secondary">{selectedEntry.content}</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
