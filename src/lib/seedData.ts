// ─── src/lib/seedData.ts ─────────────────────────────────────────────────────
// Single source of truth for all default user data seeding.
// Previously duplicated in Dashboard.tsx and Quests.tsx — now both removed.
//
// ⚠️ IMPORTANT: every page in this app (Workout.tsx, Quests.tsx, Habits.tsx,
// Journal.tsx) reads/writes through useFirestore.ts, which uses TOP-LEVEL
// collections ("quests", "habits", ...) filtered by a `userId` field — NOT
// per-user subcollections. Seeding must write to the same place, or the
// seeded data will exist in Firestore but never appear in the app.
// ─────────────────────────────────────────────────────────────────────────────

import {
  db,
  collection,
  addDoc,
  getDocs,
  query,
  where,
  serverTimestamp,
} from "./firebase";

// ─── Default Quests ───────────────────────────────────────────────────────────
const DEFAULT_QUESTS = [
  { title: "Morning Run 5km",    category: "Fitness",    xpReward: 150, difficulty: "B", type: "daily" },
  { title: "Read 30 Minutes",    category: "Mind",       xpReward: 75,  difficulty: "D", type: "daily" },
  { title: "Drink 3L Water",     category: "Nutrition",  xpReward: 50,  difficulty: "E", type: "daily" },
  { title: "Cold Shower",        category: "Fitness",    xpReward: 100, difficulty: "C", type: "daily" },
  { title: "10-Min Meditation",  category: "Mind",       xpReward: 80,  difficulty: "D", type: "daily" },
  { title: "No Phone After 10PM",category: "Discipline", xpReward: 90,  difficulty: "C", type: "daily" },
  { title: "Weekly Workout Plan",category: "Fitness",    xpReward: 200, difficulty: "B", type: "weekly" },
  { title: "Read a Full Chapter",category: "Mind",       xpReward: 150, difficulty: "C", type: "weekly" },
];

// ─── Default Habits ───────────────────────────────────────────────────────────
const DEFAULT_HABITS = [
  { name: "Cold Shower",               icon: "🧊", streak: 0, xpPerDay: 50,  slot: "morning" },
  { name: "No Social Media Before 9AM",icon: "📵", streak: 0, xpPerDay: 75,  slot: "morning" },
  { name: "10k Steps",                 icon: "👟", streak: 0, xpPerDay: 100, slot: "evening" },
  { name: "Sleep by 11PM",             icon: "🌙", streak: 0, xpPerDay: 60,  slot: "evening" },
];

/**
 * Seeds default quests for a new user.
 * Safe to call multiple times — checks Firestore before writing.
 */
export const seedUserQuests = async (uid: string): Promise<void> => {
  const questsRef = collection(db, "quests");
  const existing  = await getDocs(query(questsRef, where("userId", "==", uid)));
  if (!existing.empty) return;  // Already seeded

  for (const quest of DEFAULT_QUESTS) {
    await addDoc(questsRef, {
      ...quest,
      userId:      uid,
      completed:   false,
      completedAt: null,
      createdAt:   serverTimestamp(),
    });
  }
};

/**
 * Seeds default habits for a new user.
 * Safe to call multiple times — checks Firestore before writing.
 */
export const seedUserHabits = async (uid: string): Promise<void> => {
  const habitsRef = collection(db, "habits");
  const existing  = await getDocs(query(habitsRef, where("userId", "==", uid)));
  if (!existing.empty) return;  // Already seeded

  for (const habit of DEFAULT_HABITS) {
    await addDoc(habitsRef, {
      ...habit,
      userId:         uid,
      completedToday: false,
      createdAt:      serverTimestamp(),
    });
  }
};

/**
 * Seeds all default data for a brand-new user.
 * Called once after account creation / first login.
 */
export const seedUserData = async (uid: string): Promise<void> => {
  try {
    await Promise.all([
      seedUserQuests(uid),
      seedUserHabits(uid),
    ]);
  } catch (error) {
    console.error("Seed user data error:", error);
  }
};
