import { createContext, useContext, useState, useCallback, useEffect, ReactNode } from "react";
import { db, collection, query, where, onSnapshot, doc, setDoc, serverTimestamp } from "../lib/firebase";
import { useAuth } from "../hooks/useAuth";
import { applyWeeklyResetIfNeeded } from "../lib/gameActions";

export interface ToastItem {
  id: string;
  message: string;
  type: "success" | "error" | "info" | "achievement";
}

export interface XPFloatItem {
  id: string;
  amount: number;
  x: number;
  y: number;
}

export interface LevelUpData {
  newLevel: number;
  statGains: Record<string, number>;
  activityType?: string;
}

interface AppContextType {
  toasts: ToastItem[];
  showToast: (message: string, type?: ToastItem["type"]) => void;
  removeToast: (id: string) => void;
  xpFloats: XPFloatItem[];
  triggerXPFloat: (amount: number, x?: number, y?: number) => void;
  removeXPFloat: (id: string) => void;
  levelUpData: LevelUpData | null;
  showLevelUp: (data: LevelUpData) => void;
  dismissLevelUp: () => void;
  showPremiumModal: boolean;
  setShowPremiumModal: (show: boolean) => void;
  isOffline: boolean;
  bossRaidActive: boolean;
  showSidebar: boolean;
  isOpen: boolean;
  setShowSidebar: (show: boolean) => void;
  showNotificationsModal: boolean;
  setShowNotificationsModal: (show: boolean) => void;
}

const AppContext = createContext<AppContextType | null>(null);

// ─── 7 unique bosses rotating weekly ─────────────────────────────────────────
const WEEKLY_BOSSES = [
  { name: "The Iron Colossus",     hp: 100_000, lore: "A titan of rusted steel awakened from the deep forge." },
  { name: "Shadow Monarch",        hp: 150_000, lore: "The void itself given form. Its eyes see through all illusions." },
  { name: "Frost Titan",           hp: 120_000, lore: "Born from a dying star's cold heart. Freezes time itself." },
  { name: "Void Serpent",          hp: 200_000, lore: "Ancient beyond memory. Its hunger has consumed entire realms." },
  { name: "Storm Juggernaut",      hp: 130_000, lore: "Lightning walks beside it. Thunder kneels before it." },
  { name: "Ancient Dragon",        hp: 180_000, lore: "The first predator. Has outlasted every civilisation." },
  { name: "Crimson Berserker",     hp: 110_000, lore: "Rage given flesh. Every scar makes it stronger." },
];

/** Returns a deterministic boss index from the current ISO week number */
const currentBossIndex = () => {
  const now   = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  const week  = Math.floor((now.getTime() - start.getTime()) / (7 * 24 * 60 * 60 * 1000));
  return week % WEEKLY_BOSSES.length;
};

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const { user, isDemo, profile, updateProfile } = useAuth();
  const [toasts, setToasts]                     = useState<ToastItem[]>([]);
  const [xpFloats, setXpFloats]                 = useState<XPFloatItem[]>([]);
  const [levelUpData, setLevelUpData]           = useState<LevelUpData | null>(null);
  const [showPremiumModal, setShowPremiumModal] = useState(false);
  const [isOffline, setIsOffline]               = useState(!navigator.onLine);
  const [showSidebar, setShowSidebar]           = useState(false);
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);
  const [bossRaidActive, setBossRaidActive]     = useState(false);
  const isOpen = showSidebar;

  const showToast = useCallback((message: string, type: ToastItem["type"] = "info") => {
    const id = Date.now().toString();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  }, []);

  const removeToast    = useCallback((id: string) => setToasts((prev) => prev.filter((t) => t.id !== id)), []);
  const triggerXPFloat = useCallback((amount: number, x = 50, y = 50) => {
    const id = Date.now().toString();
    setXpFloats((prev) => [...prev, { id, amount, x, y }]);
    setTimeout(() => setXpFloats((prev) => prev.filter((f) => f.id !== id)), 1200);
  }, []);
  const removeXPFloat  = useCallback((id: string) => setXpFloats((prev) => prev.filter((f) => f.id !== id)), []);
  const showLevelUp    = useCallback((data: LevelUpData) => setLevelUpData(data), []);
  const dismissLevelUp = useCallback(() => setLevelUpData(null), []);

  // Online/offline detection
  useEffect(() => {
    const goOffline = () => setIsOffline(true);
    const goOnline  = () => setIsOffline(false);
    window.addEventListener("offline", goOffline);
    window.addEventListener("online",  goOnline);
    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online",  goOnline);
    };
  }, []);

  // Weekly reset
  useEffect(() => {
    if (!user || isDemo || !profile) return;
    void applyWeeklyResetIfNeeded({ profile, updateProfile, showToast });
  }, [user, isDemo, profile, updateProfile, showToast]);

  // Boss raid — weekly rotating boss, self-creating
  useEffect(() => {
    if (!user || isDemo) {
      setBossRaidActive(false);
      return;
    }

    const activeQuery = query(collection(db, "events"), where("isActive", "==", true));

    const unsubscribe = onSnapshot(
      activeQuery,
      async (snap) => {
        if (snap.empty) {
          // No active raid — spin up this week's boss
          const bossIdx = currentBossIndex();
          const boss    = WEEKLY_BOSSES[bossIdx];
          const raidId  = `raid-week-${bossIdx}-${new Date().getFullYear()}`;

          await setDoc(doc(db, "events", raidId), {
            id:        raidId,
            title:     boss.name,
            lore:      boss.lore,
            bossHp:    boss.hp,
            currentHp: boss.hp,
            endDate:   new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            isActive:  true,
            weekIndex: bossIdx,
            createdAt: serverTimestamp(),
          });
          setBossRaidActive(true);
          return;
        }

        const [eventDoc] = snap.docs;
        const data = eventDoc.data();

        // Auto-expire boss if endDate passed
        if (data.endDate) {
          const endDate = data.endDate?.toDate ? data.endDate.toDate() : new Date(data.endDate);
          if (endDate < new Date() && data.isActive) {
            await setDoc(
              doc(db, "events", eventDoc.id),
              { isActive: false },
              { merge: true }
            );
            setBossRaidActive(false);
            showToast(`${data.title ?? "The boss"} has been defeated by the guild!`, "info");
            return;
          }
        }

        setBossRaidActive(Boolean(data.isActive) && (data.currentHp ?? 0) > 0);
      },
      (error) => console.error("Raid subscription error:", error)
    );

    return () => unsubscribe();
  }, [user, isDemo, showToast]);

  return (
    <AppContext.Provider
      value={{
        toasts, showToast, removeToast,
        xpFloats, triggerXPFloat, removeXPFloat,
        levelUpData, showLevelUp, dismissLevelUp,
        showPremiumModal, setShowPremiumModal,
        isOffline, bossRaidActive,
        showSidebar, isOpen, setShowSidebar,
        showNotificationsModal, setShowNotificationsModal,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
};
