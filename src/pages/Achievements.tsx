import { useState, useRef } from "react";
import { motion } from "framer-motion";
import { Lock, Share2 } from "lucide-react";
import html2canvas from "html2canvas";
import { useAuth } from "../hooks/useAuth";

const ACHIEVEMENTS = [
  { id: "the-spark", title: "The Spark", desc: "Complete your first quest", icon: "⚡", category: "Streak" },
  { id: "iron-initiate", title: "Iron Initiate", desc: "Log your first workout", icon: "💪", category: "Strength" },
  { id: "unbroken", title: "Unbroken", desc: "Reach a 7-day streak", icon: "🔥", category: "Streak" },
  { id: "shadow-step", title: "Shadow Step", desc: "Reach Agility 20", icon: "🌑", category: "Strength" },
  { id: "rank-up", title: "Rank Up", desc: "Reach Rank A", icon: "👑", category: "Consistency" },
  { id: "shadow-monarch", title: "Shadow Monarch", desc: "Unlock premium", icon: "🗡️", category: "Rare" },
  { id: "inner-voice", title: "Inner Voice", desc: "Write 10 journal entries", icon: "📖", category: "Consistency" },
  { id: "dawn-protocol", title: "Dawn Protocol", desc: "Complete morning ritual 14 days", icon: "🌅", category: "Streak" },
  { id: "iron-will", title: "Iron Will", desc: "Complete 50 quests", icon: "🛡️", category: "Consistency" },
  { id: "void-walker", title: "Void Walker", desc: "Max all stats", icon: "🔮", category: "Rare" },
  { id: "raid-veteran", title: "Raid Veteran", desc: "Participate in a boss battle", icon: "⚔️", category: "Event" },
  { id: "social-hunter", title: "Social Hunter", desc: "Join a party", icon: "👥", category: "Social" },
];

const FILTERS = ["All", "Streak", "Strength", "Consistency", "Social", "Rare", "Event"];

export default function Achievements() {
  const { profile } = useAuth();
  const [filter, setFilter] = useState("All");
  const shareRef = useRef<HTMLDivElement>(null);

  const unlockedAchievements = profile?.achievements || [];
  const filtered = ACHIEVEMENTS.filter(
    (a) => filter === "All" || a.category === filter
  ).map((a) => ({
    ...a,
    unlocked: unlockedAchievements.includes(a.id),
  }));

  const shareAchievement = async (achievement: typeof ACHIEVEMENTS[0]) => {
    if (!shareRef.current) return;
    try {
      const canvas = await html2canvas(shareRef.current, {
        backgroundColor: "#08080F",
        scale: 2,
        width: 540,
        height: 540,
      });
      const link = document.createElement("a");
      link.download = `awaken-${achievement.title.toLowerCase().replace(/\s/g, "-")}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch (error) {
      console.error("Share achievement error:", error);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="pb-24 md:pb-6">
      <h1 className="font-display text-2xl glow-text mb-2">Achievements</h1>
      <p className="text-text-muted font-ui text-sm mb-6">
        {filtered.filter((a) => a.unlocked).length} / {filtered.length} unlocked
      </p>

      <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
        {FILTERS.map((f) => (
          <button
            key={f}
            className={`px-3 py-1 rounded-full font-ui text-xs whitespace-nowrap ${filter === f ? "bg-accent text-white" : "bg-elevated text-text-secondary"}`}
            onClick={() => setFilter(f)}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {filtered.map((a) => (
          <div
            key={a.id}
            className={`glass p-4 text-center relative ${
              a.unlocked ? "border border-accent/40" : "opacity-60"
            } ${a.category === "Rare" && a.unlocked ? "holographic-border" : ""}`}
          >
            {!a.unlocked && (
              <div className="absolute inset-0 backdrop-blur-sm bg-void/40 rounded-xl flex flex-col items-center justify-center z-10">
                <Lock size={20} className="text-text-muted mb-1" />
                <span className="font-display text-sm text-text-muted">???</span>
                <span className="text-[10px] text-text-muted font-ui mt-1 px-2">{a.desc}</span>
              </div>
            )}
            <span className="text-3xl">{a.unlocked ? a.icon : "🔒"}</span>
            <p className="font-ui font-bold text-sm mt-2">{a.unlocked ? a.title : "Locked"}</p>
            {a.unlocked && (
              <>
                <p className="text-text-muted text-xs font-ui">{a.desc}</p>
                <button
                  className="mt-2 flex items-center gap-1 mx-auto text-accent-glow text-xs font-ui hover:text-white"
                  onClick={() => shareAchievement(a)}
                >
                  <Share2 size={12} /> Share
                </button>
              </>
            )}
          </div>
        ))}
      </div>

      <div ref={shareRef} className="fixed -left-[9999px] w-[540px] h-[540px] bg-void flex flex-col items-center justify-center p-8">
        <p className="font-display text-4xl glow-text mb-4">AWAKEN</p>
        <span className="text-6xl mb-4">⚡</span>
        <p className="font-display text-2xl text-gold">Achievement Unlocked</p>
      </div>
    </motion.div>
  );
}
