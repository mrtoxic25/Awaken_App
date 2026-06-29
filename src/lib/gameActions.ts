import { levelFromXP, xpForLevel } from "./demoData";
import type { UserProfile } from "../context/AuthContext";

export interface XPAwardResult {
  newTotalXP: number;
  newWeeklyXP: number;
  newLevel: number;
  leveledUp: boolean;
  statGains: Record<string, number>;
}

// ─── Activity types for skill-based stat attribution ──────────────────────────
export type ActivityType =
  | "workout_strength"   // Chest, Back, Legs, Shoulders, Arms
  | "workout_cardio"     // Cardio muscle group
  | "workout_core"       // Core / flexibility
  | "quest_fitness"
  | "quest_mind"
  | "quest_nutrition"
  | "quest_discipline"
  | "quest_social"
  | "quest_generic"
  | "journal"
  | "habit"
  | "morning_ritual"
  | "boss_raid";

// Maps an activity to stat gains — what you train is what grows
const ACTIVITY_STAT_GAINS: Record<ActivityType, Partial<Record<keyof UserProfile["stats"], number>>> = {
  workout_strength:  { strength: 2, vitality: 1 },
  workout_cardio:    { endurance: 2, agility: 1 },
  workout_core:      { agility: 1, vitality: 1 },
  quest_fitness:     { strength: 1, endurance: 1 },
  quest_mind:        { intelligence: 2, willpower: 1 },
  quest_nutrition:   { vitality: 2 },
  quest_discipline:  { willpower: 2, intelligence: 1 },
  quest_social:      { willpower: 1, vitality: 1 },
  quest_generic:     { willpower: 1 },
  journal:           { intelligence: 1, willpower: 1 },
  habit:             { willpower: 1, vitality: 1 },
  morning_ritual:    { vitality: 2, willpower: 1 },
  boss_raid:         { strength: 2, endurance: 2, agility: 1 },
};

// Maps exercise muscle group to activity type
export const muscleToActivity = (muscle: string): ActivityType => {
  switch (muscle) {
    case "Cardio": return "workout_cardio";
    case "Core":   return "workout_core";
    default:       return "workout_strength";
  }
};

// Maps quest category to activity type
export const questCategoryToActivity = (category: string): ActivityType => {
  switch (category.toLowerCase()) {
    case "fitness":    return "quest_fitness";
    case "mind":       return "quest_mind";
    case "nutrition":  return "quest_nutrition";
    case "discipline": return "quest_discipline";
    case "social":     return "quest_social";
    default:           return "quest_generic";
  }
};

const RANK_THRESHOLDS: [number, string][] = [
  [50, "SS"],
  [40, "S"],
  [30, "A"],
  [20, "B"],
  [10, "C"],
  [5,  "D"],
  [1,  "E"],
];

export const rankForLevel = (level: number): string => {
  for (const [min, rank] of RANK_THRESHOLDS) {
    if (level >= min) return rank;
  }
  return "E";
};

// ─── 25 Achievements ──────────────────────────────────────────────────────────
export const ACHIEVEMENT_DEFINITIONS = [
  // Quests
  { id: "the-spark",       title: "The Spark",        description: "Complete your first quest",         icon: "⚡", category: "Quest" },
  { id: "iron-will",       title: "Iron Will",         description: "Complete 50 quests",               icon: "🛡️", category: "Quest" },
  { id: "centurion",       title: "Centurion",         description: "Complete 100 quests",              icon: "🏛️", category: "Quest" },
  { id: "perfect-week",    title: "Perfect Week",      description: "Complete 7 quests in one week",    icon: "📅", category: "Quest" },

  // Workouts
  { id: "iron-initiate",   title: "Iron Initiate",     description: "Log your first workout",           icon: "💪", category: "Workout" },
  { id: "iron-body",       title: "Iron Body",         description: "Log 50 workouts",                  icon: "🏋️", category: "Workout" },
  { id: "beast-mode",      title: "Beast Mode",        description: "Log 100 workouts",                 icon: "🔩", category: "Workout" },
  { id: "personal-record", title: "Personal Record",   description: "Set a new PR on any exercise",     icon: "🏆", category: "Workout" },

  // Streaks
  { id: "unbroken",        title: "Unbroken",          description: "Reach a 7-day streak",             icon: "🔥", category: "Streak" },
  { id: "fortnight",       title: "Fortnight",         description: "Reach a 14-day streak",            icon: "🌕", category: "Streak" },
  { id: "one-month",       title: "One Month",         description: "Reach a 30-day streak",            icon: "🗓️", category: "Streak" },
  { id: "dawn-protocol",   title: "Dawn Protocol",     description: "Complete morning ritual 14 days",  icon: "🌅", category: "Streak" },

  // Rank milestones
  { id: "rank-d",          title: "Awakened",          description: "Reach Rank D",                     icon: "🔘", category: "Rank" },
  { id: "rank-c",          title: "Rising Hunter",     description: "Reach Rank C",                     icon: "🔵", category: "Rank" },
  { id: "rank-b",          title: "Shadow Elite",      description: "Reach Rank B",                     icon: "🟣", category: "Rank" },
  { id: "rank-a",          title: "Apex Predator",     description: "Reach Rank A",                     icon: "🟡", category: "Rank" },
  { id: "rank-s",          title: "S-Class Hunter",    description: "Reach Rank S",                     icon: "🔴", category: "Rank" },
  { id: "rank-ss",         title: "Shadow Monarch",    description: "Reach Rank SS",                    icon: "👑", category: "Rank" },

  // Journal
  { id: "inner-voice",     title: "Inner Voice",       description: "Write 10 journal entries",         icon: "📖", category: "Journal" },
  { id: "philosopher",     title: "Philosopher",       description: "Write 50 journal entries",         icon: "🧠", category: "Journal" },

  // Social
  { id: "social-hunter",   title: "Social Hunter",     description: "Join a party",                     icon: "👥", category: "Social" },
  { id: "raid-warrior",    title: "Raid Warrior",      description: "Deal damage in a boss battle",     icon: "⚔️", category: "Social" },
  { id: "raid-mvp",        title: "Raid MVP",          description: "Finish #1 in a boss raid",         icon: "🥇", category: "Social" },

  // Stats
  { id: "stat-50-str",     title: "Strength Ascendant","description": "Reach STR 50",                   icon: "💥", category: "Stat" },
  { id: "void-walker",     title: "Void Walker",       description: "Reach level 50",                   icon: "👁️", category: "Rare" },
];

// ─── Stat-based level-up gains ─────────────────────────────────────────────────
export const calculateXPAward = (
  profile: UserProfile,
  amount: number,
  activity?: ActivityType
): XPAwardResult => {
  const oldLevel = profile.level;
  const newTotalXP = profile.totalXP + amount;
  const newWeeklyXP = profile.weeklyXP + amount;
  const newLevel = levelFromXP(newTotalXP);
  const leveledUp = newLevel > oldLevel;

  const statGains: Record<string, number> = {};

  if (leveledUp && activity) {
    // Skill-based: gains come from what you actually did
    const template = ACTIVITY_STAT_GAINS[activity] || ACTIVITY_STAT_GAINS["quest_generic"];
    for (const [stat, gain] of Object.entries(template)) {
      statGains[stat] = (gain as number) * (newLevel - oldLevel); // Multi-level catch-up
    }
  } else if (leveledUp) {
    // Fallback: small balanced gain if activity unknown
    statGains["willpower"] = 1;
    statGains["vitality"] = 1;
  }

  return { newTotalXP, newWeeklyXP, newLevel, leveledUp, statGains };
};

export const profileAfterXP = (
  profile: UserProfile,
  amount: number,
  activity?: ActivityType
): Partial<UserProfile> => {
  const result = calculateXPAward(profile, amount, activity);
  const updates: Partial<UserProfile> = {
    totalXP: result.newTotalXP,
    weeklyXP: result.newWeeklyXP,
    level: result.newLevel,
    rank: rankForLevel(result.newLevel),
    lastXPEarned: amount,
  };

  if (result.leveledUp) {
    const newStats = { ...profile.stats };
    for (const [k, v] of Object.entries(result.statGains)) {
      newStats[k as keyof typeof newStats] += v;
    }
    updates.stats = newStats;
  }

  return updates;
};

export const getMoodScore = (mood: string) => {
  const n = mood.toLowerCase();
  if (n.includes("😞")) return 1;
  if (n.includes("😐")) return 3;
  if (n.includes("🙂")) return 4;
  if (n.includes("😤")) return 5;
  if (n.includes("🔥")) return 5;
  return 3;
};

export const getWeekKey = (date = new Date()) => {
  const day = date.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const monday = new Date(date);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() + mondayOffset);
  return `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, "0")}-${String(monday.getDate()).padStart(2, "0")}`;
};

export const shouldApplyWeeklyReset = (profile: UserProfile | null) => {
  if (!profile) return false;
  return !profile.lastWeeklyResetAt || profile.lastWeeklyResetAt !== getWeekKey();
};

export const applyWeeklyResetIfNeeded = async ({
  profile,
  updateProfile,
  showToast,
}: {
  profile: UserProfile | null;
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
  showToast: (message: string, type?: "success" | "error" | "info") => void;
}) => {
  if (!profile || !shouldApplyWeeklyReset(profile)) return false;

  const nextStats = { ...profile.stats };
  if ((profile.weeklyXP || 0) === 0) {
    // Inactive week: -1 to endurance and vitality (stat decay)
    nextStats.endurance = Math.max(1, nextStats.endurance - 1);
    nextStats.vitality  = Math.max(1, nextStats.vitality - 1);
  }

  await updateProfile({
    weeklyXP: 0,
    weeklyQuestsCompleted: 0,
    lastWeeklyResetAt: getWeekKey(),
    stats: nextStats,
  });
  showToast("Weekly reset complete. Stay consistent to avoid stat decay.", "info");
  return true;
};

// ─── Achievement detection — checks all 25 achievements ───────────────────────
export const getAchievementUnlocks = (
  profile: UserProfile | null,
  overrides: Partial<UserProfile & { raidDamageDealt?: number; isRaidMVP?: boolean; newPR?: boolean }> = {}
) => {
  if (!profile) return [];

  const totalQuestsCompleted = (profile.totalQuestsCompleted || 0) + (overrides.totalQuestsCompleted || 0);
  const weeklyQuestsCompleted = (profile.weeklyQuestsCompleted || 0) + (overrides.weeklyQuestsCompleted || 0);
  const totalWorkouts         = (profile.totalWorkouts || 0) + (overrides.totalWorkouts || 0);
  const totalJournalEntries   = (profile.totalJournalEntries || 0) + (overrides.totalJournalEntries || 0);
  const streak                = overrides.streak ?? profile.streak ?? 0;
  const longestStreak         = Math.max(streak, profile.longestStreak ?? 0);
  const morningRitualStreak   = overrides.morningRitualStreak ?? profile.morningRitualStreak ?? 0;
  const partyId               = overrides.partyId ?? profile.partyId ?? null;
  const level                 = overrides.level ?? profile.level ?? 1;
  const rank                  = overrides.rank ?? profile.rank ?? "E";
  const str                   = overrides.stats?.strength ?? profile.stats?.strength ?? 0;
  const raidDamage            = overrides.raidDamageDealt ?? 0;
  const isRaidMVP             = overrides.isRaidMVP ?? false;
  const newPR                 = overrides.newPR ?? false;

  const RANK_ORDER = ["E", "D", "C", "B", "A", "S", "SS"];
  const rankIndex = (r: string) => RANK_ORDER.indexOf(r);

  const unlocked = ACHIEVEMENT_DEFINITIONS.filter((a) => {
    switch (a.id) {
      // Quest
      case "the-spark":       return totalQuestsCompleted >= 1;
      case "iron-will":       return totalQuestsCompleted >= 50;
      case "centurion":       return totalQuestsCompleted >= 100;
      case "perfect-week":    return weeklyQuestsCompleted >= 7;
      // Workout
      case "iron-initiate":   return totalWorkouts >= 1;
      case "iron-body":       return totalWorkouts >= 50;
      case "beast-mode":      return totalWorkouts >= 100;
      case "personal-record": return newPR;
      // Streaks
      case "unbroken":        return longestStreak >= 7;
      case "fortnight":       return longestStreak >= 14;
      case "one-month":       return longestStreak >= 30;
      case "dawn-protocol":   return morningRitualStreak >= 14;
      // Rank
      case "rank-d":          return rankIndex(rank) >= rankIndex("D");
      case "rank-c":          return rankIndex(rank) >= rankIndex("C");
      case "rank-b":          return rankIndex(rank) >= rankIndex("B");
      case "rank-a":          return rankIndex(rank) >= rankIndex("A");
      case "rank-s":          return rankIndex(rank) >= rankIndex("S");
      case "rank-ss":         return rankIndex(rank) >= rankIndex("SS");
      // Journal
      case "inner-voice":     return totalJournalEntries >= 10;
      case "philosopher":     return totalJournalEntries >= 50;
      // Social
      case "social-hunter":   return Boolean(partyId);
      case "raid-warrior":    return raidDamage > 0;
      case "raid-mvp":        return isRaidMVP;
      // Stats
      case "stat-50-str":     return str >= 50;
      case "void-walker":     return level >= 50;
      default:                return false;
    }
  }).map((a) => a.id);

  return unlocked.filter((id) => !(profile.achievements || []).includes(id));
};

export const applyAchievementUnlocks = async ({
  profile,
  updateProfile,
  showToast,
  overrides = {},
}: {
  profile: UserProfile | null;
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
  showToast: (message: string, type?: "success" | "error" | "info") => void;
  overrides?: Parameters<typeof getAchievementUnlocks>[1];
}) => {
  if (!profile) return [];

  const unlocked = getAchievementUnlocks(profile, overrides);
  if (!unlocked.length) return [];

  const existing = profile.achievements || [];
  await updateProfile({ achievements: [...new Set([...existing, ...unlocked])] });

  for (const id of unlocked) {
    const def = ACHIEVEMENT_DEFINITIONS.find((a) => a.id === id);
    showToast(`${def?.icon ?? "🎖️"} Achievement Unlocked: ${def?.title ?? id}`, "success");
    await new Promise((r) => setTimeout(r, 400)); // Stagger toasts
  }

  return unlocked;
};

export const xpProgress = (totalXP: number, level: number) => {
  const needed  = xpForLevel(level);
  const current = totalXP % needed;
  return { current, needed, percent: (current / needed) * 100 };
};