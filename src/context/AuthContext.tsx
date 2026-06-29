import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import {
  auth,
  db,
  onAuthStateChanged,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  signOut as firebaseSignOut,
} from "../lib/firebase";
import { User } from "firebase/auth";
import { DEMO_USER } from "../lib/demoData";

export interface UserProfile {
  uid: string;
  username: string;
  email: string;
  avatarUrl: string;
  class: string;
  rank: string;
  level: number;
  totalXP: number;
  weeklyXP: number;
  streak: number;
  longestStreak: number;
  isPremium: boolean;
  premiumTier: string | null;
  stats: {
    strength: number;
    agility: number;
    intelligence: number;
    endurance: number;
    vitality: number;
    willpower: number;
  };
  titles: string[];
  auraColor?: string;
  bio?: string;
  onboardingComplete?: boolean;
  trainingGoals?: string[];
  achievements?: string[];
  weeklyQuestsCompleted?: number;
  totalQuestsCompleted?: number;
  totalWorkouts?: number;
  totalJournalEntries?: number;
  morningRitualStreak?: number;
  partyId?: string | null;
  lastXPEarned?: number;
  lastWeeklyResetAt?: string | null;
  lastHabitResetDate?: string | null;
  workoutPRs?: Record<string, number>;
  totalVolumeLifted?: number;
  nutrition?: {
    weight?: number;
    targetWeight?: number;
    height?: number;
    age?: number;
    gender?: string;
    activityLevel?: string;
    goal?: string;
    preference?: string[];
    dailyCalories?: number;
    macros?: {
      protein: number;
      carbs: number;
      fats: number;
    };
    water?: number;
  };
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isDemo: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
  enterDemoMode: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser]       = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDemo, setIsDemo]   = useState(false);

  const fetchProfile = async (uid: string) => {
    try {
      const snap = await getDoc(doc(db, "users", uid));
      if (snap.exists()) {
        const data = snap.data() as Partial<UserProfile>;
        setProfile({
          uid,
          username:              data.username || "",
          email:                 data.email || "",
          avatarUrl:             data.avatarUrl || "",
          class:                 data.class || "",
          rank:                  data.rank || "E",
          level:                 data.level || 1,
          totalXP:               data.totalXP || 0,
          weeklyXP:              data.weeklyXP || 0,
          streak:                data.streak || 0,
          longestStreak:         data.longestStreak || 0,
          isPremium:             data.isPremium || false,
          premiumTier:           data.premiumTier || null,
          stats:                 data.stats || { strength: 5, agility: 5, intelligence: 5, endurance: 5, vitality: 5, willpower: 5 },
          titles:                data.titles || [],
          bio:                   data.bio ?? undefined,
          auraColor:             data.auraColor ?? undefined,        // FIX: was missing — caused aura to vanish on reload
          trainingGoals:         data.trainingGoals ?? [],           // FIX: was missing — caused goals to reset on reload
          onboardingComplete:    data.onboardingComplete ?? false,
          achievements:          data.achievements || [],
          weeklyQuestsCompleted: data.weeklyQuestsCompleted ?? 0,
          totalQuestsCompleted:  data.totalQuestsCompleted ?? 0,
          totalWorkouts:         data.totalWorkouts ?? 0,
          totalJournalEntries:   data.totalJournalEntries ?? 0,
          morningRitualStreak:   data.morningRitualStreak ?? 0,
          partyId:               data.partyId ?? null,
          lastXPEarned:          data.lastXPEarned ?? 0,
          lastWeeklyResetAt:     data.lastWeeklyResetAt ?? null,
          lastHabitResetDate:    data.lastHabitResetDate ?? null,    // FIX: was missing — caused habits to re-reset every reload
          workoutPRs:            data.workoutPRs ?? {},
          totalVolumeLifted:     data.totalVolumeLifted ?? 0,
          nutrition:             data.nutrition,
        } as UserProfile);
      } else {
        setProfile(null);
      }
    } catch (error) {
      console.error("Fetch profile error:", error);
      setProfile(null);
    }
  };

  const refreshProfile = async () => {
    try {
      if (user) await fetchProfile(user.uid);
    } catch (error) {
      console.error("Refresh profile error:", error);
    }
  };

  const updateProfile = async (data: Partial<UserProfile>) => {
    try {
      if (!user && !isDemo) return;
      const uid = user?.uid || "demo-user";
      if (isDemo) {
        setProfile((prev) => (prev ? { ...prev, ...data } : null));
        return;
      }
      await updateDoc(doc(db, "users", uid), data);
      setProfile((prev) => (prev ? { ...prev, ...data } : null));
    } catch (error) {
      console.error("Update profile error:", error);
      throw error;
    }
  };

  const signOut = async () => {
    try {
      await firebaseSignOut(auth);
      setUser(null);
      setProfile(null);
      setIsDemo(false);
    } catch (error) {
      console.error("Sign out error:", error);
      throw error;
    }
  };

  const enterDemoMode = () => {
    setIsDemo(true);
    setProfile({
      ...DEMO_USER,
      weeklyQuestsCompleted: 0,
      totalQuestsCompleted:  0,
      totalWorkouts:         0,
      totalJournalEntries:   0,
      morningRitualStreak:   0,
      partyId:               null,
      lastXPEarned:          0,
      lastWeeklyResetAt:     null,
      lastHabitResetDate:    null,
      workoutPRs:            {},
      totalVolumeLifted:     0,
    } as UserProfile);
    setLoading(false);
  };

  useEffect(() => {
    try {
      const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
        setUser(firebaseUser);
        if (firebaseUser) {
          await fetchProfile(firebaseUser.uid);
        } else if (!isDemo) {
          setProfile(null);
        }
        setLoading(false);
      });
      return () => unsub();
    } catch (error) {
      console.error("Auth state error:", error);
      setLoading(false);
    }
  }, [isDemo]);

  return (
    <AuthContext.Provider
      value={{ user, profile, loading, isDemo, signOut, refreshProfile, updateProfile, enterDemoMode }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuthContext = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuthContext must be used within AuthProvider");
  return ctx;
};

export { setDoc, doc };
