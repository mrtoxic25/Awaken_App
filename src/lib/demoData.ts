export const DEMO_USER = {
  uid: "demo-user",
  username: "Kael Voss",
  email: "kael@awaken.app",
  avatarUrl: "",
  class: "Shadow Assassin",
  rank: "B",
  level: 34,
  totalXP: 14820,
  weeklyXP: 1240,
  streak: 23,
  longestStreak: 47,
  isPremium: false,
  premiumTier: null as string | null,
  onboardingComplete: true,
  stats: {
    strength: 28,
    agility: 31,
    intelligence: 19,
    endurance: 25,
    vitality: 22,
    willpower: 20,
  },
  titles: ["The Unbroken", "Early Riser", "Iron Will"],
};

export const DEMO_QUESTS = [
  { id: "q1", title: "Morning Run 5km", category: "Fitness", xpReward: 150, difficulty: "B", type: "daily", completed: false },
  { id: "q2", title: "Read 30 Minutes", category: "Mind", xpReward: 75, difficulty: "D", type: "daily", completed: true },
  { id: "q3", title: "Drink 3L Water", category: "Nutrition", xpReward: 50, difficulty: "E", type: "daily", completed: false },
  { id: "q4", title: "Cold Shower", category: "Fitness", xpReward: 100, difficulty: "C", type: "daily", completed: true },
  { id: "q5", title: "10-Min Meditation", category: "Mind", xpReward: 80, difficulty: "D", type: "daily", completed: false },
];

export const DEMO_HABITS = [
  { id: "h1", name: "Cold Shower", icon: "🧊", streak: 12, xpPerDay: 50, completedToday: false },
  { id: "h2", name: "No Social Media Before 9AM", icon: "📵", streak: 8, xpPerDay: 75, completedToday: false },
  { id: "h3", name: "10k Steps", icon: "👟", streak: 23, xpPerDay: 100, completedToday: true },
  { id: "h4", name: "Sleep by 11PM", icon: "🌙", streak: 5, xpPerDay: 60, completedToday: false },
];

export const DEMO_ACHIEVEMENTS = [
  { id: "a1", title: "The Spark", desc: "Complete your first quest", icon: "⚡", unlocked: true, unlockedAt: "2026-06-01", category: "Streak" },
  { id: "a2", title: "Iron Initiate", desc: "Log your first workout", icon: "💪", unlocked: true, unlockedAt: "2026-06-02", category: "Strength" },
  { id: "a3", title: "Unbroken", desc: "Reach a 7-day streak", icon: "🔥", unlocked: true, unlockedAt: "2026-06-07", category: "Streak" },
  { id: "a4", title: "Shadow Step", desc: "Reach Agility 20", icon: "🌑", unlocked: true, unlockedAt: "2026-06-10", category: "Strength" },
  { id: "a5", title: "Rank Up", desc: "Reach Rank A", icon: "👑", unlocked: false, category: "Consistency" },
  { id: "a6", title: "Shadow Monarch", desc: "Unlock premium", icon: "🗡️", unlocked: false, category: "Rare" },
  { id: "a7", title: "Inner Voice", desc: "Write 10 journal entries", icon: "📖", unlocked: false, category: "Consistency" },
  { id: "a8", title: "Dawn Protocol", desc: "Complete morning ritual 14 days", icon: "🌅", unlocked: false, category: "Streak" },
  { id: "a9", title: "Iron Will", desc: "Complete 50 quests", icon: "🛡️", unlocked: false, category: "Consistency" },
  { id: "a10", title: "Void Walker", desc: "Max all stats", icon: "🔮", unlocked: false, category: "Rare" },
  { id: "a11", title: "Raid Veteran", desc: "Participate in a boss battle", icon: "⚔️", unlocked: false, category: "Event" },
  { id: "a12", title: "Social Hunter", desc: "Join a party", icon: "👥", unlocked: false, category: "Social" },
];

export const DEMO_LEADERBOARD = [
  { uid: "u1", username: "Zephyr", class: "Storm Ranger", rank: "A", level: 42, totalXP: 21400, weeklyXP: 1840, streak: 31 },
  { uid: "u2", username: "Nova", class: "Arcane Scholar", rank: "A", level: 39, totalXP: 18900, weeklyXP: 1620, streak: 18 },
  { uid: "u3", username: "Kael Voss", class: "Shadow Assassin", rank: "B", level: 34, totalXP: 14820, weeklyXP: 1240, streak: 23 },
  { uid: "u4", username: "Brynn", class: "Iron Juggernaut", rank: "B", level: 31, totalXP: 13200, weeklyXP: 1100, streak: 12 },
  { uid: "u5", username: "Lyra", class: "Ethereal Monk", rank: "C", level: 28, totalXP: 11400, weeklyXP: 980, streak: 9 },
];

export const EXERCISES = [
  { id: "e1", name: "Bench Press", muscle: "Chest", difficulty: "B" },
  { id: "e2", name: "Incline DB Press", muscle: "Chest", difficulty: "C" },
  { id: "e3", name: "Push-ups", muscle: "Chest", difficulty: "D" },
  { id: "e4", name: "Pull-ups", muscle: "Back", difficulty: "B" },
  { id: "e5", name: "Deadlift", muscle: "Back", difficulty: "A" },
  { id: "e6", name: "Bent Over Row", muscle: "Back", difficulty: "B" },
  { id: "e7", name: "Squats", muscle: "Legs", difficulty: "B" },
  { id: "e8", name: "Romanian Deadlift", muscle: "Legs", difficulty: "B" },
  { id: "e9", name: "Leg Press", muscle: "Legs", difficulty: "C" },
  { id: "e10", name: "Lunges", muscle: "Legs", difficulty: "C" },
  { id: "e11", name: "Overhead Press", muscle: "Shoulders", difficulty: "B" },
  { id: "e12", name: "Lateral Raises", muscle: "Shoulders", difficulty: "D" },
  { id: "e13", name: "Bicep Curls", muscle: "Arms", difficulty: "D" },
  { id: "e14", name: "Tricep Dips", muscle: "Arms", difficulty: "C" },
  { id: "e15", name: "Skull Crushers", muscle: "Arms", difficulty: "C" },
  { id: "e16", name: "Plank", muscle: "Core", difficulty: "D" },
  { id: "e17", name: "Cable Crunches", muscle: "Core", difficulty: "C" },
  { id: "e18", name: "Russian Twists", muscle: "Core", difficulty: "D" },
  { id: "e19", name: "5km Run", muscle: "Cardio", difficulty: "C" },
  { id: "e20", name: "HIIT Sprint Intervals", muscle: "Cardio", difficulty: "B" },
  { id: "e21", name: "Jump Rope", muscle: "Cardio", difficulty: "C" },
  { id: "e22", name: "Rowing Machine", muscle: "Cardio", difficulty: "C" },
  { id: "e23", name: "Face Pulls", muscle: "Shoulders", difficulty: "D" },
  { id: "e24", name: "Hip Thrust", muscle: "Legs", difficulty: "C" },
  { id: "e25", name: "Arnold Press", muscle: "Shoulders", difficulty: "C" },
];

export const CLASSES = [
  { name: "Shadow Assassin", dominant: ["agility", "strength"], icon: "🌑", lore: "Born in darkness, strikes without warning. Masters of speed and precision.", color: "#7C3AED" },
  { name: "Iron Juggernaut", dominant: ["strength", "endurance"], icon: "🛡️", lore: "Immovable force forged in iron. No obstacle survives their advance.", color: "#6B7280" },
  { name: "Arcane Scholar", dominant: ["intelligence", "willpower"], icon: "🔮", lore: "Knowledge is power. Bends reality through sheer mental fortitude.", color: "#3B82F6" },
  { name: "Primal Berserker", dominant: ["strength", "agility"], icon: "⚔️", lore: "Unleashes raw fury. Strength and speed combined into pure destruction.", color: "#EF4444" },
  { name: "Ethereal Monk", dominant: ["willpower", "vitality"], icon: "🌿", lore: "Inner peace becomes outer strength. Mind and body in perfect harmony.", color: "#10B981" },
  { name: "Storm Ranger", dominant: ["agility", "endurance"], icon: "⚡", lore: "Never tires, never stops. Swift as lightning, relentless as thunder.", color: "#F59E0B" },
  { name: "Void Walker", dominant: ["all"], icon: "👁️", lore: "Transcends all classes. Exists beyond limits. Shadow Monarch exclusive.", color: "#A855F7", premium: true },
];

export const DIFFICULTY_COLORS: Record<string, string> = {
  E: "#6B7280",
  D: "#10B981",
  C: "#3B82F6",
  B: "#7C3AED",
  A: "#F59E0B",
  S: "#EF4444",
  SS: "#EC4899",
};

export const STAT_LABELS: Record<string, string> = {
  strength: "STR",
  agility: "AGI",
  intelligence: "INT",
  endurance: "END",
  vitality: "VIT",
  willpower: "WIL",
};

export const xpForLevel = (level: number) => level * 500;
export const levelFromXP = (totalXP: number) => Math.floor(Math.sqrt(totalXP / 100)) + 1;

export const TRAINING_GOALS = [
  "Build Strength",
  "Improve Speed",
  "Sharpen Mind",
  "Better Health",
  "Inner Discipline",
  "Build Consistency",
];

export const AURA_COLORS = [
  "#7C3AED",
  "#EF4444",
  "#3B82F6",
  "#10B981",
  "#F59E0B",
  "#EC4899",
];

export const MOODS = [
  { emoji: "😞", label: "Defeated" },
  { emoji: "😐", label: "Neutral" },
  { emoji: "🙂", label: "Focused" },
  { emoji: "😤", label: "Driven" },
  { emoji: "🔥", label: "Unstoppable" },
];

export const QUEST_CATEGORIES = ["Fitness", "Mind", "Nutrition", "Social", "Discipline", "Custom"];
