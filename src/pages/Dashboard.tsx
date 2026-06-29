// Awaken App - Real data fixes applied

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { format, subDays } from "date-fns";
import { Bell, Flame, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useApp } from "../context/AppContext";
import { useFirestore } from "../hooks/useFirestore";
import { useAwardXP } from "../hooks/useAwardXP";
import { DEMO_QUESTS, STAT_LABELS, xpForLevel } from "../lib/demoData";
import { seedUserData } from "../lib/seedData";   // ✅ single seeding source
import { db, doc, getDoc } from "../lib/firebase"; // ✅ removed addDoc/getDocs/collection/serverTimestamp — seeding is now in seedData.ts
import type { Quest } from "./Quests";
import { SkeletonCard } from "../components/common/SkeletonLoader";
import { applyAchievementUnlocks, questCategoryToActivity } from "../lib/gameActions";

const CountUp = ({ value, delay = 0 }: { value: number; delay?: number }) => {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const timeout = setTimeout(() => {
      let start   = 0;
      const step  = Math.ceil(value / 20);
      const interval = setInterval(() => {
        start += step;
        if (start >= value) { setDisplay(value); clearInterval(interval); }
        else                { setDisplay(start); }
      }, 50);
      return () => clearInterval(interval);
    }, delay);
    return () => clearTimeout(timeout);
  }, [value, delay]);
  return <span>{display}</span>;
};

export default function Dashboard() {
  const { profile, loading, user, isDemo, updateProfile } = useAuth();
  const { bossRaidActive, showToast } = useApp();
  const { awardXP } = useAwardXP();
  const { items: allQuests, loading: questsLoading, updateItem } = useFirestore<Quest>("quests", {
    demoData: DEMO_QUESTS as Quest[],
  });

  const [heatmapData, setHeatmapData] = useState<number[]>([0, 0, 0, 0, 0, 0, 0]);
  const quests = allQuests.filter((q) => q.type === "daily").slice(0, 5);

  // ✅ FIX: Single seeding effect — no more duplicate inline seed logic
  useEffect(() => {
    if (!user || isDemo || questsLoading || allQuests.length > 0) return;
    seedUserData(user.uid).catch((err) => console.error("Seed error:", err));
  }, [user, isDemo, questsLoading, allQuests.length]);

  // Fetch heatmap data from xpLog
  useEffect(() => {
    if (!user) return;
    const fetchHeatmap = async () => {
      try {
        const last7Days = Array.from({ length: 7 }, (_, i) =>
          format(subDays(new Date(), 6 - i), "yyyy-MM-dd")
        );
        const values = await Promise.all(
          last7Days.map(async (date) => {
            const snap = await getDoc(doc(db, `users/${user.uid}/xpLog/${date}`));
            return snap.exists() ? Math.min((snap.data().total || 0) / 10, 100) : 0;
          })
        );
        setHeatmapData(values);
      } catch (error) {
        console.error("Fetch heatmap error:", error);
      }
    };
    fetchHeatmap();
  }, [user]);

  const xpForNextLevel  = (level: number) => level * 500;
  const currentLevelXP  = profile?.totalXP || 0;
  const nextLevelXP     = xpForNextLevel(profile?.level || 1);
  const xpProgress      = profile ? (currentLevelXP / nextLevelXP) * 100 : 0;

  const statCards = [
    { key: "strength",     label: "STR", icon: "💪", color: "#EF4444" },
    { key: "agility",      label: "AGI", icon: "⚡", color: "#F59E0B" },
    { key: "intelligence", label: "INT", icon: "🧠", color: "#3B82F6" },
    { key: "endurance",    label: "END", icon: "🛡️", color: "#10B981" },
    { key: "vitality",     label: "VIT", icon: "🌿", color: "#A855F7" },
    { key: "willpower",    label: "WIL", icon: "🔮", color: "#EC4899" },
  ];

  const ACHIEVEMENTS = [
    { id: "the-spark",      title: "The Spark",      desc: "Complete your first quest",   icon: "⚡" },
    { id: "iron-initiate",  title: "Iron Initiate",  desc: "Log your first workout",      icon: "💪" },
    { id: "unbroken",       title: "Unbroken",       desc: "Reach a 7-day streak",        icon: "🔥" },
    { id: "shadow-step",    title: "Shadow Step",    desc: "Reach Agility 20",            icon: "🌑" },
    { id: "rank-up",        title: "Rank Up",        desc: "Reach Rank A",                icon: "👑" },
    { id: "shadow-monarch", title: "Shadow Monarch", desc: "Unlock premium",              icon: "🗡️" },
    { id: "inner-voice",    title: "Inner Voice",    desc: "Write 10 journal entries",    icon: "📖" },
    { id: "dawn-protocol",  title: "Dawn Protocol",  desc: "Complete morning ritual 14 days", icon: "🌅" },
    { id: "iron-will",      title: "Iron Will",      desc: "Complete 50 quests",          icon: "🛡️" },
    { id: "void-walker",    title: "Void Walker",    desc: "Max all stats",               icon: "🔮" },
    { id: "raid-veteran",   title: "Raid Veteran",   desc: "Participate in a boss battle",icon: "⚔️" },
    { id: "social-hunter",  title: "Social Hunter",  desc: "Join a party",                icon: "👥" },
  ];

  const unlockedAchievements = profile?.achievements || [];
  const recentAchievements   = ACHIEVEMENTS.filter((a) => unlockedAchievements.includes(a.id)).slice(-3);

  const completeQuest = async (id: string) => {
    const quest = allQuests.find((q) => q.id === id);
    if (!quest || quest.completed || !id || !profile) return;
    try {
      if (navigator.vibrate) navigator.vibrate(50);
      await updateItem(id, { completed: true });
      await awardXP(quest.xpReward, "questComplete", questCategoryToActivity(quest.category));
      const nextWeekly = (profile.weeklyQuestsCompleted || 0) + 1;
      const nextTotal  = (profile.totalQuestsCompleted  || 0) + 1;
      await updateProfile({ weeklyQuestsCompleted: nextWeekly, totalQuestsCompleted: nextTotal });
      await applyAchievementUnlocks({
        profile, updateProfile, showToast,
        overrides: { weeklyQuestsCompleted: nextWeekly, totalQuestsCompleted: nextTotal },
      });
    } catch (error) {
      console.error("Complete quest error:", error);
    }
  };

  if (loading || questsLoading) {
    return (
      <div className="space-y-4 p-4">
        <SkeletonCard /><SkeletonCard />
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6 pb-24 md:pb-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-ui text-2xl font-bold">
            Welcome back, {profile?.username || "Hunter"}
          </h1>
          <p className="text-text-secondary text-sm font-ui">{format(new Date(), "EEEE, MMMM d, yyyy")}</p>
        </div>
        <button className="p-2 rounded-lg glass relative">
          <Bell size={20} />
          <span className="absolute top-1 right-1 w-2 h-2 bg-danger rounded-full" />
        </button>
      </div>

      {bossRaidActive && (
        <Link to="/boss-battle">
          <div className="glass p-4 border-2 border-danger animate-pulse cursor-pointer card-hover">
            <p className="font-display text-danger text-center glow-text">⚠️ RAID ACTIVE — Join the battle!</p>
          </div>
        </Link>
      )}

      <div className="glass p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="text-text-muted font-ui text-sm">Weekly Momentum</p>
            <p className="font-display text-2xl text-accent-glow">{profile?.weeklyXP || 0} XP</p>
          </div>
          <div className="text-right">
            <p className="text-text-muted font-ui text-xs">Resets Sunday</p>
            <p className="font-ui text-sm text-gold">{profile?.weeklyQuestsCompleted || 0} quests</p>
          </div>
        </div>
      </div>

      <div className="glass p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-text-muted font-ui text-sm">Level</p>
            <p className="font-display text-4xl text-gold">{profile?.level || 1}</p>
          </div>
          <div className="text-right">
            <p className="font-ui text-sm text-text-secondary">{profile?.class}</p>
            <span className="inline-block mt-1 px-3 py-1 rounded-full bg-accent/30 border border-accent font-display text-sm">
              Rank {profile?.rank || "E"}
            </span>
          </div>
        </div>
        <div className="mb-1 flex justify-between text-xs font-ui text-text-muted">
          <span>{currentLevelXP} XP</span>
          <span>{nextLevelXP} XP to next level</span>
        </div>
        <div className="h-2 bg-elevated rounded-full overflow-hidden">
          <motion.div
            className="progress-bar h-full"
            initial={{ width: 0 }}
            animate={{ width: `${xpProgress}%` }}
            transition={{ duration: 1 }}
          />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-ui font-bold text-lg">Daily Quests</h2>
          <Link to="/quests" className="text-accent-glow text-sm font-ui flex items-center gap-1">
            View All <ChevronRight size={14} />
          </Link>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
          {quests.map((q) => (
            <div
              key={q.id}
              className={`glass p-4 min-w-[180px] flex-shrink-0 transition-all ${q.completed ? "opacity-50" : "card-hover"}`}
            >
              <div className="flex items-start justify-between mb-2">
                <span className="text-xs font-ui px-2 py-0.5 rounded-full bg-accent/20 text-accent-glow">
                  {q.difficulty}
                </span>
                <button
                  className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                    q.completed ? "bg-success border-success" : "border-border hover:border-accent"
                  }`}
                  onClick={() => q.id && completeQuest(q.id)}
                >
                  {q.completed && <span className="text-white text-xs">✓</span>}
                </button>
              </div>
              <p className="font-ui font-bold text-sm mb-1">{q.title}</p>
              <p className="text-gold text-xs font-mono">+{q.xpReward} XP</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass p-4 flex flex-col items-center">
          <div className="relative w-24 h-24 mb-2">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="42" fill="none" stroke="#18181F" strokeWidth="8" />
              <motion.circle
                cx="50" cy="50" r="42" fill="none" stroke="#F59E0B" strokeWidth="8"
                strokeLinecap="round"
                initial={{ strokeDasharray: "0 264" }}
                animate={{ strokeDasharray: `${Math.min((profile?.streak || 0) * 8, 264)} 264` }}
                transition={{ duration: 1.5 }}
              />
            </svg>
            <Flame className="absolute inset-0 m-auto text-gold" size={28} />
          </div>
          <p className="font-display text-2xl text-gold">{profile?.streak || 0}</p>
          <p className="text-text-muted font-ui text-sm">Day Streak</p>
        </div>

        <div className="md:col-span-2 glass p-4">
          <h3 className="font-ui font-bold mb-3">Stats</h3>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {Object.entries(profile?.stats || {}).map(([key, val], i) => (
              <div key={key} className="text-center p-2 bg-elevated rounded-lg">
                <p className="text-text-muted text-xs font-ui">{STAT_LABELS[key]}</p>
                <p className="font-display text-lg text-accent-glow">
                  <CountUp value={val as number} delay={i * 100} />
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="glass p-4">
        <h3 className="font-ui font-bold mb-3">Weekly Activity</h3>
        <div className="flex gap-2 justify-between">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day, i) => (
            <div key={day} className="flex flex-col items-center gap-1 flex-1">
              <div
                className="w-full rounded-md transition-all"
                style={{
                  height: `${heatmapData[i] + 20}px`,
                  backgroundColor: `rgba(124,58,237,${heatmapData[i] / 100})`,
                }}
              />
              <span className="text-text-muted text-[10px] font-ui">{day}</span>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h3 className="font-ui font-bold mb-3">Recent Achievements</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {recentAchievements.map((a) => (
            <div key={a.id} className="glass p-3 border border-accent/40 card-hover">
              <span className="text-2xl">{a.icon}</span>
              <p className="font-ui font-bold text-sm mt-1">{a.title}</p>
              <p className="text-text-muted text-xs">{a.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
