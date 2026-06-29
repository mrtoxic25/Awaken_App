import { useState, useEffect } from "react";
import {
  db, collection, query, orderBy, limit, getDocs, getDoc, doc, where,
  updateDoc, setDoc, arrayUnion, serverTimestamp,
} from "../lib/firebase";
import { format, subDays } from "date-fns";

interface ProgressData {
  xpHistory: Array<{ date: string; total: number }>;
  statHistory: Array<{ date: string; stats: Record<string, number> }>;
  habitCompletion: Array<{ name: string; completionRate: number }>;
  workoutVolume: Array<{ week: string; volume: number }>;
  questCompletion: { completed: number; incomplete: number };
  moodTrend: Array<{ date: string; mood: number }>;
  loading: boolean;
}

export const useProgressData = (uid: string | null) => {
  const [data, setData] = useState<ProgressData>({
    xpHistory: [],
    statHistory: [],
    habitCompletion: [],
    workoutVolume: [],
    questCompletion: { completed: 0, incomplete: 0 },
    moodTrend: [],
    loading: true,
  });

  useEffect(() => {
    if (!uid) {
      setData((prev) => ({ ...prev, loading: false }));
      return;
    }

    const fetchAll = async () => {
      try {
        // XP History - last 30 days
        const xpLog = await getDocs(
          query(collection(db, `users/${uid}/xpLog`), orderBy("date", "desc"), limit(30))
        );
        const xpHistory = xpLog.docs.map((doc) => ({
          date: doc.data().date,
          total: doc.data().total || 0,
        }));

        // Workouts - last 12 weeks volume (top-level "workouts" collection, filtered by userId —
        // matches how Workout.tsx actually writes via useFirestore.ts)
        const workouts = await getDocs(
          query(collection(db, "workouts"), where("userId", "==", uid), orderBy("createdAt", "desc"), limit(50))
        );
        const workoutVolume = processWorkouts(workouts.docs);

        // Journal mood - last 30 days
        const journals = await getDocs(
          query(collection(db, "journal"), where("userId", "==", uid), orderBy("createdAt", "desc"), limit(30))
        );
        const moodTrend = journals.docs
          .map((doc) => ({
            date: format(doc.data().createdAt?.toDate() || new Date(), "yyyy-MM-dd"),
            mood: doc.data().mood || 3,
          }))
          .reverse();

        // Habits - completion history
        const habits = await getDocs(
          query(collection(db, "habits"), where("userId", "==", uid))
        );
        const habitCompletion = processHabits(habits.docs);

        // Quests - completion rate
        const quests = await getDocs(
          query(collection(db, "quests"), where("userId", "==", uid), orderBy("createdAt", "desc"), limit(100))
        );
        const questCompletion = processQuests(quests.docs);

        // Stat History - last 30 days
        const statLog = await getDocs(
          query(collection(db, `users/${uid}/statLog`), orderBy("date", "desc"), limit(30))
        );
        const statHistory = statLog.docs.map((doc) => ({
          date: doc.data().date,
          stats: doc.data().stats || {},
        }));

        setData({
          xpHistory: xpHistory.reverse(),
          statHistory,
          habitCompletion,
          workoutVolume,
          questCompletion,
          moodTrend,
          loading: false,
        });
      } catch (error) {
        console.error("Error fetching progress data:", error);
        setData((prev) => ({ ...prev, loading: false }));
      }
    };

    fetchAll();
  }, [uid]);

  return data;
};

const processWorkouts = (docs: any[]) => {
  const weeklyVolume: Record<string, number> = {};

  docs.forEach((doc) => {
    const data = doc.data();
    // WorkoutRecord stores `date` as a "yyyy-MM-dd" string and `totalVolume`
    // as a precomputed number — no need to recompute from a nested exercises array.
    const workoutDate = data?.date ? new Date(data.date) : new Date();
    const weekStart = getWeekStart(workoutDate);
    const weekKey = format(weekStart, "yyyy-MM-dd");
    const volume = data?.totalVolume || 0;

    weeklyVolume[weekKey] = (weeklyVolume[weekKey] || 0) + volume;
  });

  return Object.entries(weeklyVolume)
    .map(([week, volume]) => ({ week, volume }))
    .sort((a, b) => a.week.localeCompare(b.week))
    .slice(-12);
};

const processHabits = (docs: any[]) => {
  return docs.map((doc) => {
    const data = doc.data();
    const completionHistory = data.completionHistory || {};
    const days = Object.keys(completionHistory).length;
    const completedDays = Object.values(completionHistory).filter((v: any) => v === true).length;
    const completionRate = days > 0 ? (completedDays / days) * 100 : 0;
    return {
      name: data.name,
      completionRate,
    };
  });
};

const processQuests = (docs: any[]) => {
  const completed = docs.filter((doc) => doc.data().completed).length;
  const incomplete = docs.length - completed;
  return { completed, incomplete };
};

const getWeekStart = (date: Date) => {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.setDate(diff));
};

// Log XP to Firestore
export const logXP = async (uid: string, amount: number, source: string) => {
  const today = format(new Date(), "yyyy-MM-dd");
  const logRef = doc(db, `users/${uid}/xpLog/${today}`);
  const existing = await getDoc(logRef);

  if (existing.exists()) {
    await updateDoc(logRef, {
      total: existing.data().total + amount,
      entries: arrayUnion({ amount, source, time: new Date().toISOString() }),
    });
  } else {
    await setDoc(logRef, {
      date: today,
      total: amount,
      entries: [{ amount, source, time: new Date().toISOString() }],
    });
  }
};

// Log stats to Firestore
export const logStats = async (uid: string, stats: Record<string, number>) => {
  const today = format(new Date(), "yyyy-MM-dd");
  await setDoc(doc(db, `users/${uid}/statLog/${today}`), {
    date: today,
    stats,
    timestamp: serverTimestamp(),
  });
};
