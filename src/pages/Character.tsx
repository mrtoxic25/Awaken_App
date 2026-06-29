import { useState, useEffect, type ReactNode } from "react";
import { motion } from "framer-motion";
import {
  LineChart, Line, BarChart, Bar, RadarChart, Radar, PolarGrid, PolarAngleAxis,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area,
} from "recharts";
import { Lock } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useApp } from "../context/AppContext";
import { CLASSES, STAT_LABELS } from "../lib/demoData";
import { generateChartInsight } from "../lib/gemini";
import { SkeletonLoader } from "../components/common/SkeletonLoader";
import { db, doc, updateDoc } from "../lib/firebase";
import { useProgressData } from "../hooks/useProgressData";  // ✅ NEW

// ─── Removed hardcoded chartData constant — now pulled from Firestore ──────────

const darkTooltip = { backgroundColor: "#18181F", border: "1px solid #2A2A3A", borderRadius: 8 };

const STAT_COLORS = {
  strength:     "#EF4444",
  agility:      "#F59E0B",
  intelligence: "#3B82F6",
  endurance:    "#10B981",
  vitality:     "#A855F7",
  willpower:    "#EC4899",
};

const getStartingStats = (className: string) => {
  const base = { strength: 10, agility: 10, intelligence: 10, endurance: 10, vitality: 10, willpower: 10 };
  switch (className) {
    case "Shadow Assassin":  return { ...base, agility: 18, strength: 16, endurance: 12 };
    case "Iron Juggernaut":  return { ...base, strength: 20, endurance: 18, vitality: 14 };
    case "Arcane Scholar":   return { ...base, intelligence: 20, willpower: 18, agility: 11 };
    case "Primal Berserker": return { ...base, strength: 19, agility: 17, endurance: 13 };
    case "Ethereal Monk":    return { ...base, willpower: 19, vitality: 18, intelligence: 14 };
    case "Storm Ranger":     return { ...base, agility: 18, endurance: 17, strength: 13 };
    default:                 return { ...base, agility: 18, strength: 16, endurance: 12 };
  }
};

export default function Character() {
  const { profile, user } = useAuth();
  const { setShowPremiumModal } = useApp();
  const [tab, setTab] = useState<"overview" | "analytics">("overview");
  const [insights, setInsights] = useState<Record<string, string>>({});
  const [loadingInsights, setLoadingInsights] = useState(false);

  // ✅ FIX: Pull real data from Firestore instead of hardcoded chartData
  const progressData = useProgressData(user?.uid || null);

  // Build live chart shapes from Firestore data, falling back to empty arrays
  const liveChartData = {
    xp: progressData.xpHistory.map((e) => ({ day: e.date.slice(5), xp: e.total })),
    stats: Object.entries(profile?.stats || {}).map(([k, v]) => ({
      stat: (STAT_LABELS[k] ?? k).slice(0, 3).toUpperCase(),
      value: v as number,
    })),
    workouts: progressData.workoutVolume.map((e) => ({
      week: e.week.slice(5),   // "MM-DD" short label
      count: e.volume,
    })),
    habits: progressData.habitCompletion.map((e) => ({
      day: e.name.slice(0, 6),
      rate: Math.round(e.completionRate),
    })),
  };

  const userClass  = CLASSES.find((c) => c.name === profile?.class);
  const statsData  = profile?.stats || { strength: 0, agility: 0, intelligence: 0, endurance: 0, vitality: 0, willpower: 0 };
  const maxStatVal = Math.max(100, ...Object.values(statsData));

  // Auto-fix all-10 stats for users whose class starting stats weren't applied
  useEffect(() => {
    if (!user || !profile?.class || !profile?.stats) return;
    const allTen = Object.values(profile.stats).every((v) => v === 10);
    if (!allTen) return;
    const newStats = getStartingStats(profile.class);
    updateDoc(doc(db, `users/${user.uid}`), { stats: newStats }).catch(console.error);
  }, [user, profile?.class, profile?.stats]);

  // Load AI insights when tab opens (premium only)
  useEffect(() => {
    if (tab !== "analytics" || !profile?.isPremium || progressData.loading) return;

    const loadInsights = async () => {
      try {
        setLoadingInsights(true);
        // ✅ FIX: Pass real data to generateChartInsight, not the old hardcoded object
        const entries: [string, unknown][] = [
          ["xp",       liveChartData.xp],
          ["stats",    liveChartData.stats],
          ["workouts", liveChartData.workouts],
          ["habits",   liveChartData.habits],
        ];
        const results: Record<string, string> = {};
        for (const [key, data] of entries) {
          results[key] = (await generateChartInsight(data as Record<string, unknown>))
            || "Keep pushing — consistency is your edge.";
        }
        setInsights(results);
      } catch (error) {
        console.error("Chart insights error:", error);
      } finally {
        setLoadingInsights(false);
      }
    };

    loadInsights();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, profile?.isPremium, progressData.loading]);

  const ChartWrap = ({ title, chartKey, children }: { title: string; chartKey: string; children: ReactNode }) => (
    <div className="glass p-4">
      <h4 className="font-ui font-bold text-sm mb-2">{title}</h4>
      <div className="h-48">{children}</div>
      {loadingInsights ? (
        <SkeletonLoader className="h-4 w-full mt-2" />
      ) : (
        <p className="text-text-muted text-xs font-ui mt-2 italic">{insights[chartKey]}</p>
      )}
    </div>
  );

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="pb-24 md:pb-6">
      <div className="flex gap-2 mb-6">
        {(["overview", "analytics"] as const).map((t) => (
          <button
            key={t}
            className={`px-4 py-2 rounded-full font-ui text-sm capitalize ${tab === t ? "bg-accent text-white" : "bg-elevated text-text-secondary"}`}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <>
          <div className="glass p-6 text-center mb-6">
            <div
              className="w-24 h-24 rounded-full mx-auto mb-4 flex items-center justify-center font-display text-3xl border-4"
              style={{
                borderColor: profile?.auraColor || "#7C3AED",
                boxShadow:  `0 0 40px ${profile?.auraColor || "#7C3AED"}60`,
              }}
            >
              {profile?.username?.[0]?.toUpperCase()}
            </div>
            <h1 className="font-display text-2xl mb-1">{profile?.username}</h1>
            <p className="font-ui text-accent-glow">{profile?.class}</p>
            <span className="inline-block mt-2 px-3 py-1 rounded-full bg-accent/20 font-display text-sm">
              Rank {profile?.rank}
            </span>
          </div>

          {userClass && (
            <div className="glass p-4 mb-6 border-l-4" style={{ borderColor: userClass.color }}>
              <p className="font-display text-sm text-text-secondary mb-1">{userClass.icon} Class Lore</p>
              <p className="font-ui leading-relaxed">{userClass.lore}</p>
            </div>
          )}

          <div className="glass p-4 mb-6">
            <h3 className="font-ui font-bold mb-4">Stats</h3>
            {Object.entries(statsData).map(([key, val], i) => (
              <div key={key} className="mb-3">
                <div className="flex justify-between font-ui text-sm mb-1">
                  <span className="text-text-secondary">{STAT_LABELS[key]}</span>
                  <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.1 }}>
                    {val as number}
                  </motion.span>
                </div>
                <div className="h-2 bg-elevated rounded-full overflow-hidden">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ backgroundColor: STAT_COLORS[key as keyof typeof STAT_COLORS] }}
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(((val as number) / (maxStatVal * 2)) * 100, 100)}%` }}
                    transition={{ duration: 1, delay: i * 0.1 + 0.2 }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mb-6">
            <h3 className="font-ui font-bold mb-3">Classes</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {CLASSES.map((c) => {
                const unlocked       = c.name === profile?.class || (!c.premium && (profile?.level ?? 0) >= 10);
                const isPremiumLocked = c.premium && !profile?.isPremium;
                return (
                  <div
                    key={c.name}
                    className={`glass p-3 text-center relative ${!unlocked ? "opacity-40" : ""} ${c.name === profile?.class ? "border border-accent" : ""}`}
                  >
                    {(!unlocked || isPremiumLocked) && <Lock size={14} className="absolute top-2 right-2 text-text-muted" />}
                    <span className="text-2xl">{c.icon}</span>
                    <p className="font-ui text-xs font-bold mt-1">{c.name}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="font-ui font-bold mb-3">Titles</h3>
            <div className="flex flex-wrap gap-2">
              {(profile?.titles || []).map((t) => (
                <span key={t} className="px-3 py-1 rounded-full bg-gold/20 border border-gold/40 text-gold font-ui text-sm">
                  {t}
                </span>
              ))}
            </div>
          </div>

          <div className="glass p-4 mt-6">
            <h3 className="font-ui font-bold mb-3">Build Focus</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-elevated rounded-lg">
                <p className="text-text-muted text-xs">Training Goals</p>
                <div className="mt-2 space-y-2">
                  {(profile?.trainingGoals || []).map((goal) => (
                    <span key={goal} className="block text-sm bg-white/5 rounded-full px-3 py-1">{goal}</span>
                  ))}
                </div>
              </div>
              <div className="p-3 bg-elevated rounded-lg">
                <p className="text-text-muted text-xs">Diet Goal</p>
                <p className="mt-2 text-sm font-semibold">{profile?.nutrition?.goal || "Maintain"}</p>
                <p className="text-text-secondary text-xs mt-1">
                  {profile?.nutrition?.goal ? `${profile.nutrition.goal} plan` : "No goal set"}
                </p>
              </div>
            </div>
          </div>
        </>
      )}

      {tab === "analytics" && (
        <div className="relative">
          {!profile?.isPremium && (
            <div className="absolute inset-0 z-10 backdrop-blur-sm bg-void/60 flex items-center justify-center rounded-xl min-h-[400px]">
              <div className="text-center p-6">
                <p className="font-ui text-lg mb-4">Advanced Analytics — Premium Feature</p>
                <button className="btn-primary" onClick={() => setShowPremiumModal(true)}>Upgrade Now</button>
              </div>
            </div>
          )}

          {/* ✅ Loading state while Firestore data fetches */}
          {progressData.loading && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((i) => <div key={i} className="glass h-64 animate-pulse" />)}
            </div>
          )}

          {!progressData.loading && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <ChartWrap title="Weekly XP" chartKey="xp">
                <ResponsiveContainer width="100%" height="100%">
                  {liveChartData.xp.length > 0 ? (
                    <AreaChart data={liveChartData.xp}>
                      <CartesianGrid stroke="#2A2A3A" />
                      <XAxis dataKey="day" stroke="#55556A" fontSize={10} />
                      <YAxis stroke="#55556A" fontSize={10} />
                      <Tooltip contentStyle={darkTooltip} />
                      <Area type="monotone" dataKey="xp" stroke="#7C3AED" fill="#7C3AED40" />
                    </AreaChart>
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <p className="text-text-muted font-ui text-xs">Earn XP to see your history</p>
                    </div>
                  )}
                </ResponsiveContainer>
              </ChartWrap>

              <ChartWrap title="Stat Radar" chartKey="stats">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={liveChartData.stats}>
                    <PolarGrid stroke="#2A2A3A" />
                    <PolarAngleAxis dataKey="stat" stroke="#55556A" fontSize={10} />
                    <Radar dataKey="value" stroke="#A855F7" fill="#A855F740" />
                  </RadarChart>
                </ResponsiveContainer>
              </ChartWrap>

              <ChartWrap title="Workout Volume" chartKey="workouts">
                <ResponsiveContainer width="100%" height="100%">
                  {liveChartData.workouts.length > 0 ? (
                    <BarChart data={liveChartData.workouts}>
                      <CartesianGrid stroke="#2A2A3A" />
                      <XAxis dataKey="week" stroke="#55556A" fontSize={10} />
                      <YAxis stroke="#55556A" fontSize={10} />
                      <Tooltip contentStyle={darkTooltip} />
                      <Bar dataKey="count" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <p className="text-text-muted font-ui text-xs">Log workouts to see volume trends</p>
                    </div>
                  )}
                </ResponsiveContainer>
              </ChartWrap>

              <ChartWrap title="Habit Completion %" chartKey="habits">
                <ResponsiveContainer width="100%" height="100%">
                  {liveChartData.habits.length > 0 ? (
                    <LineChart data={liveChartData.habits}>
                      <CartesianGrid stroke="#2A2A3A" />
                      <XAxis dataKey="day" stroke="#55556A" fontSize={10} />
                      <YAxis stroke="#55556A" fontSize={10} domain={[0, 100]} />
                      <Tooltip contentStyle={darkTooltip} />
                      <Line type="monotone" dataKey="rate" stroke="#10B981" strokeWidth={2} dot={false} />
                    </LineChart>
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <p className="text-text-muted font-ui text-xs">Complete habits to see your rate</p>
                    </div>
                  )}
                </ResponsiveContainer>
              </ChartWrap>
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}