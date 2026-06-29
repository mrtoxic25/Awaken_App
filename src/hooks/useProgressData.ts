import { useState, useEffect } from "react";
import {
  db, collection, query, orderBy, limit, getDocs, getDoc, doc, where,
  updateDoc, setDoc, arrayUnion, serverTimestamp,
} from "../lib/firebase";
import { format } from "date-fns";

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
      // FIX: each query gets its own try/catch so one failed index
      // doesn't kill the entire analytics page. The index URL from
      // Firestore is surfaced in the console so you can create it.

      let xpHistory: ProgressData["xpHistory"] = [];
      try {
        const xpLog = await getDocs(
          query(collection(db, `users/${uid}/xpLog`), orderBy("date", "desc"), limit(30))
        );
        xpHistory = xpLog.docs.map((d) => ({
          date:  d.data().date,
          total: d.data().total || 0,
        }));
      } catch (e: any) {
        if (e?.code === "failed-precondition") {
          console.warn("Missing Firestore index for xpLog. Create it at:", e?.message);
        } else {
          console.error("xpLog fetch error:", e);
        }
      }

      let workoutVolume: ProgressData["workoutVolume"] = [];
      try {
        const workouts = await getDocs(
          query(
            collection(db, "workouts"),
            where("userId", "==", uid),
            orderBy("createdAt", "desc"),
            limit(50)
          )
        );
        workoutVolume = processWorkouts(workouts.docs);
      } catch (e: any) {
        if (e?.code === "failed-precondition") {
          console.warn("Missing Firestore composite index for workouts(userId, createdAt). Create it at:", e?.message);
        } else {
          console.error("workouts fetch error:", e);
        }
      }

      let moodTrend: ProgressData["moodTrend"] = [];
      try {
        const journals = await getDocs(
          query(
            collection(db, "journal"),
            where("userId", "==", uid),
            orderBy("createdAt", "desc"),
            limit(30)
          )
        );
        moodTrend = journals.docs
          .map((d) => ({
            date: format(d.data().createdAt?.toDate() || new Date(), "yyyy-MM-dd"),
            mood: d.data().mood || 3,
          }))
          .reverse();
      } catch (e: any) {
        if (e?.code === "failed-precondition") {
          console.warn("Missing Firestore composite index for journal(userId, createdAt). Create it at:", e?.message);
        } else {
          console.error("journal fetch error:", e);
        }
      }

      let habitCompletion: ProgressData["habitCompletion"] = [];
      try {
        const habits = await getDocs(
          query(collection(db, "habits"), where("userId", "==", uid))
        );
        habitCompletion = processHabits(habits.docs);
      } catch (e: any) {
        console.error("habits fetch error:", e);
      }

      let questCompletion: ProgressData["questCompletion"] = { completed: 0, incomplete: 0 };
      try {
        const quests = await getDocs(
          query(
            collection(db, "quests"),
            where("userId", "==", uid),
            orderBy("createdAt", "desc"),
            limit(100)
          )
        );
        questCompletion = processQuests(quests.docs);
      } catch (e: any) {
        if (e?.code === "failed-precondition") {
          console.warn("Missing Firestore composite index for quests(userId, createdAt). Create it at:", e?.message);
        } else {
          console.error("quests fetch error:", e);
        }
      }

      let statHistory: ProgressData["statHistory"] = [];
      try {
        const statLog = await getDocs(
          query(collection(db, `users/${uid}/statLog`), orderBy("date", "desc"), limit(30))
        );
        statHistory = statLog.docs.map((d) => ({
          date:  d.data().date,
          stats: d.data().stats || {},
        }));
      } catch (e: any) {
        if (e?.code === "failed-precondition") {
          console.warn("Missing Firestore index for statLog. Create it at:", e?.message);
        } else {
          console.error("statLog fetch error:", e);
        }
      }

      setData({
        xpHistory: xpHistory.reverse(),
        statHistory,
        habitCompletion,
        workoutVolume,
        questCompletion,
        moodTrend,
        loading: false,
      });
    };

    fetchAll();
  }, [uid]);

  return data;
};

const processWorkouts = (docs: any[]) => {
  const weeklyVolume: Record<string, number> = {};

  docs.forEach((d) => {
    const data        = d.data();
    const workoutDate = data?.date ? new Date(data.date) : new Date();
    const weekStart   = getWeekStart(workoutDate);
    const weekKey     = format(weekStart, "yyyy-MM-dd");
    const volume      = data?.totalVolume || 0;

    weeklyVolume[weekKey] = (weeklyVolume[weekKey] || 0) + volume;
  });

  return Object.entries(weeklyVolume)
    .map(([week, volume]) => ({ week, volume }))
    .sort((a, b) => a.week.localeCompare(b.week))
    .slice(-12);
};

const processHabits = (docs: any[]) => {
  return docs.map((d) => {
    const data              = d.data();
    const completionHistory = data.completionHistory || {};
    const days              = Object.keys(completionHistory).length;
    const completedDays     = Object.values(completionHistory).filter((v: any) => v === true).length;
    const completionRate    = days > 0 ? (completedDays / days) * 100 : 0;
    return { name: data.name, completionRate };
  });
};

const processQuests = (docs: any[]) => {
  const completed = docs.filter((d) => d.data().completed).length;
  return { completed, incomplete: docs.length - completed };
};

const getWeekStart = (date: Date) => {
  const d    = new Date(date);
  const day  = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.setDate(diff));
};

// Log XP to Firestore
export const logXP = async (uid: string, amount: number, source: string) => {
  const today  = format(new Date(), "yyyy-MM-dd");
  const logRef = doc(db, `users/${uid}/xpLog/${today}`);
  const existing = await getDoc(logRef);

  if (existing.exists()) {
    await updateDoc(logRef, {
      total:   existing.data().total + amount,
      entries: arrayUnion({ amount, source, time: new Date().toISOString() }),
    });
  } else {
    await setDoc(logRef, {
      date:    today,
      total:   amount,
      entries: [{ amount, source, time: new Date().toISOString() }],
    });
  }
};

// Log stats to Firestore
export const logStats = async (uid: string, stats: Record<string, number>) => {
  const today = format(new Date(), "yyyy-MM-dd");
  await setDoc(doc(db, `users/${uid}/statLog/${today}`), {
    date:      today,
    stats,
    timestamp: serverTimestamp(),
  });
};
