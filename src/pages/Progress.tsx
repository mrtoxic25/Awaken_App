import { useState } from "react";
import { motion } from "framer-motion";
import {
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { useAuth } from "../hooks/useAuth";
import { useProgressData } from "../hooks/useProgressData";
import { useApp } from "../context/AppContext";
import { STAT_LABELS } from "../lib/demoData";
import { Calendar, TrendingUp, Activity, Target, Brain, Zap } from "lucide-react";

const EmptyState = ({ icon: Icon, message, action, onAction }: any) => (
  <div className="flex flex-col items-center justify-center py-12 text-center">
    <div className="w-16 h-16 rounded-full bg-[var(--bg-elevated)] flex items-center justify-center mb-4">
      <Icon size={32} className="text-[var(--text-muted)]" />
    </div>
    <p className="text-[var(--text-muted)] font-ui text-sm mb-4">{message}</p>
    {action && (
      <button
        onClick={onAction}
        className="px-4 py-2 rounded-lg bg-[rgba(124,58,237,0.2)] border border-[rgba(124,58,237,0.4)] text-[#A855F7] font-ui text-sm font-bold hover:bg-[rgba(124,58,237,0.3)] transition-colors"
      >
        {action}
      </button>
    )}
  </div>
);

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[rgba(17,17,24,0.95)] border border-[rgba(124,58,237,0.3)] rounded-lg p-3 backdrop-blur-sm">
        <p className="text-[var(--text-muted)] text-xs font-ui mb-1">{label}</p>
        {payload.map((entry: any, index: number) => (
          <p key={index} className="text-white text-sm font-ui" style={{ color: entry.color }}>
            {entry.name}: {entry.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function Progress() {
  const { profile } = useAuth();
  const { setShowPremiumModal } = useApp();
  const { user } = useAuth();
  const [timeRange, setTimeRange] = useState<"7d" | "30d" | "90d">("30d");
  const data = useProgressData(user?.uid || null);
  const isPremium = profile?.isPremium || false;

  const gridColor = "#2A2A3A";
  const tooltipBg = "rgba(17,17,24,0.95)";
  const tooltipBorder = "rgba(124,58,237,0.3)";

  const filteredXPHistory = data.xpHistory.slice(
    timeRange === "7d" ? -7 : timeRange === "30d" ? -30 : -90
  );
  const hasAnyProgress = filteredXPHistory.length > 0 || data.habitCompletion.length > 0 || data.workoutVolume.length > 0;

  if (data.loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="glass p-6 h-64 animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      {!hasAnyProgress && (
        <div className="glass p-5 border border-accent/20">
          <p className="font-ui font-semibold text-sm mb-1">Your progress is waiting to be written.</p>
          <p className="font-ui text-text-muted text-sm">Complete a quest, log a workout, or save a journal entry to unlock your first charts.</p>
        </div>
      )}
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold">Progress</h1>
        <div className="flex gap-2">
          {(["7d", "30d", "90d"] as const).map((range) => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={`px-3 py-1 rounded-lg font-ui text-xs font-bold transition-all ${
                timeRange === range
                  ? "bg-[rgba(124,58,237,0.3)] border border-[rgba(124,58,237,0.5)] text-[#A855F7]"
                  : "bg-[var(--bg-elevated)] border border-[var(--bg-border)] text-[var(--text-muted)]"
              }`}
            >
              {range === "7d" ? "7 Days" : range === "30d" ? "30 Days" : "90 Days"}
            </button>
          ))}
        </div>
      </div>

      {/* XP Over Time Chart */}
      <div className="glass p-6">
        <div className="flex items-center gap-2 mb-4">
          <Zap className="text-[#A855F7]" size={20} />
          <h2 className="font-ui font-bold">XP Over Time</h2>
        </div>
        {filteredXPHistory.length > 0 ? (
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={filteredXPHistory}>
              <defs>
                <linearGradient id="xpGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#7C3AED" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
              <XAxis dataKey="date" stroke="#666" fontSize={12} tickFormatter={(v) => v.slice(5)} />
              <YAxis stroke="#666" fontSize={12} />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="total"
                stroke="#7C3AED"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#xpGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <EmptyState
            icon={Zap}
            message="Complete quests to see your XP progress"
            action="View Quests →"
          />
        )}
      </div>

      {/* Stat Radar Chart */}
      <div className="glass p-6">
        <div className="flex items-center gap-2 mb-4">
          <Target className="text-[#A855F7]" size={20} />
          <h2 className="font-ui font-bold">Stats Overview</h2>
        </div>
        {profile?.stats ? (
          <ResponsiveContainer width="100%" height={300}>
            <RadarChart data={[
              { stat: "STR", value: profile.stats.strength },
              { stat: "AGI", value: profile.stats.agility },
              { stat: "INT", value: profile.stats.intelligence },
              { stat: "END", value: profile.stats.endurance },
              { stat: "VIT", value: profile.stats.vitality },
              { stat: "WIL", value: profile.stats.willpower },
            ]}>
              <PolarGrid stroke={gridColor} />
              <PolarAngleAxis dataKey="stat" tick={{ fill: "#999", fontSize: 12 }} />
              <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: "#999", fontSize: 10 }} />
              <Radar
                name="Current"
                dataKey="value"
                stroke="#7C3AED"
                strokeWidth={2}
                fill="#7C3AED"
                fillOpacity={0.3}
              />
            </RadarChart>
          </ResponsiveContainer>
        ) : (
          <EmptyState icon={Target} message="No stats data available" />
        )}
      </div>

      {/* Habit Completion Rate */}
      <div className="glass p-6">
        <div className="flex items-center gap-2 mb-4">
          <Activity className="text-[#A855F7]" size={20} />
          <h2 className="font-ui font-bold">Habit Completion Rate</h2>
        </div>
        {data.habitCompletion.length > 0 ? (
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={data.habitCompletion.map(h => ({
              ...h,
              color: h.completionRate >= 70 ? "#10B981" : h.completionRate >= 40 ? "#F59E0B" : "#EF4444"
            }))}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
              <XAxis dataKey="name" stroke="#666" fontSize={12} />
              <YAxis stroke="#666" fontSize={12} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="completionRate" radius={[4, 4, 0, 0]} fill="#7C3AED">
                {data.habitCompletion.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.completionRate >= 70 ? "#10B981" : entry.completionRate >= 40 ? "#F59E0B" : "#EF4444"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <EmptyState
            icon={Activity}
            message="Create habits to track your completion rate"
            action="Create Habit →"
          />
        )}
      </div>

      {/* Workout Volume - Premium */}
      <div className="glass p-6 relative">
        {!isPremium && (
          <div className="absolute inset-0 bg-[var(--bg-surface)]/80 backdrop-blur-sm z-10 flex items-center justify-center">
            <button
              onClick={() => setShowPremiumModal(true)}
              className="px-6 py-3 rounded-lg bg-gradient-to-r from-[#7C3AED] to-[#A855F7] text-white font-ui font-bold"
            >
              Unlock Premium to View Workout Charts
            </button>
          </div>
        )}
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="text-[#A855F7]" size={20} />
          <h2 className="font-ui font-bold">Workout Volume</h2>
        </div>
        {data.workoutVolume.length > 0 ? (
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={data.workoutVolume}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
              <XAxis dataKey="week" stroke="#666" fontSize={12} tickFormatter={(v) => v.slice(5)} />
              <YAxis stroke="#666" fontSize={12} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="volume" stroke="#7C3AED" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <EmptyState
            icon={TrendingUp}
            message="Log workouts to see your volume trends"
            action="Log Workout →"
          />
        )}
      </div>

      {/* Quest Completion Rate - Premium */}
      <div className="glass p-6 relative">
        {!isPremium && (
          <div className="absolute inset-0 bg-[var(--bg-surface)]/80 backdrop-blur-sm z-10 flex items-center justify-center">
            <button
              onClick={() => setShowPremiumModal(true)}
              className="px-6 py-3 rounded-lg bg-gradient-to-r from-[#7C3AED] to-[#A855F7] text-white font-ui font-bold"
            >
              Unlock Premium to View Quest Analytics
            </button>
          </div>
        )}
        <div className="flex items-center gap-2 mb-4">
          <Target className="text-[#A855F7]" size={20} />
          <h2 className="font-ui font-bold">Quest Completion Rate</h2>
        </div>
        {data.questCompletion.completed + data.questCompletion.incomplete >= 5 ? (
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={[
                  { name: "Completed", value: data.questCompletion.completed, fill: "#10B981" },
                  { name: "Incomplete", value: data.questCompletion.incomplete, fill: "#2A2A3A" },
                ]}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={80}
                paddingAngle={5}
                dataKey="value"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
              >
                <Cell fill="#10B981" />
                <Cell fill="#2A2A3A" />
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <EmptyState
            icon={Target}
            message="Complete at least 5 quests to see your completion rate"
            action="View Quests →"
          />
        )}
      </div>

      {/* Mood Trend - Premium */}
      <div className="glass p-6 relative">
        {!isPremium && (
          <div className="absolute inset-0 bg-[var(--bg-surface)]/80 backdrop-blur-sm z-10 flex items-center justify-center">
            <button
              onClick={() => setShowPremiumModal(true)}
              className="px-6 py-3 rounded-lg bg-gradient-to-r from-[#7C3AED] to-[#A855F7] text-white font-ui font-bold"
            >
              Unlock Premium to View Mood Analytics
            </button>
          </div>
        )}
        <div className="flex items-center gap-2 mb-4">
          <Brain className="text-[#A855F7]" size={20} />
          <h2 className="font-ui font-bold">Mood Trend</h2>
        </div>
        {data.moodTrend.length > 0 ? (
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={data.moodTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
              <XAxis dataKey="date" stroke="#666" fontSize={12} tickFormatter={(v) => v.slice(5)} />
              <YAxis domain={[1, 5]} stroke="#666" fontSize={12} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="mood" stroke="#7C3AED" strokeWidth={2} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <EmptyState
            icon={Brain}
            message="Write journal entries to track your mood"
            action="Open Journal →"
          />
        )}
      </div>

      {/* Activity Heatmap - Premium */}
      <div className="glass p-6 relative">
        {!isPremium && (
          <div className="absolute inset-0 bg-[var(--bg-surface)]/80 backdrop-blur-sm z-10 flex items-center justify-center">
            <button
              onClick={() => setShowPremiumModal(true)}
              className="px-6 py-3 rounded-lg bg-gradient-to-r from-[#7C3AED] to-[#A855F7] text-white font-ui font-bold"
            >
              Unlock Premium to View Activity Heatmap
            </button>
          </div>
        )}
        <div className="flex items-center gap-2 mb-4">
          <Calendar className="text-[#A855F7]" size={20} />
          <h2 className="font-ui font-bold">Activity Heatmap</h2>
        </div>
        <div className="grid grid-cols-12 gap-1">
          {Array.from({ length: 84 }).map((_, i) => {
            const weekIndex = Math.floor(i / 7);
            const dayIndex = i % 7;
            const xpData = data.xpHistory[weekIndex];
            const xp = xpData?.total || 0;
            const opacity = xp === 0 ? 0.1 : xp < 100 ? 0.3 : xp < 300 ? 0.6 : 1;
            return (
              <div
                key={i}
                className="aspect-square rounded-sm"
                style={{
                  backgroundColor: `rgba(124,58,237,${opacity})`,
                }}
                title={`${xp} XP`}
              />
            );
          })}
        </div>
        <div className="flex items-center justify-end gap-2 mt-3 text-xs text-[var(--text-muted)] font-ui">
          <span>Less</span>
          <div className="flex gap-1">
            {[0.1, 0.3, 0.6, 1].map((opacity) => (
              <div
                key={opacity}
                className="w-3 h-3 rounded-sm"
                style={{ backgroundColor: `rgba(124,58,237,${opacity})` }}
              />
            ))}
          </div>
          <span>More</span>
        </div>
      </div>
    </motion.div>
  );
}
