import { useCallback } from "react";
import { useAuth } from "./useAuth";
import { useApp } from "../context/AppContext";
import { calculateXPAward, profileAfterXP, type ActivityType } from "../lib/gameActions";
import { playSound, playLevelUpSound } from "../lib/sounds";
import { logXP, logStats } from "./useProgressData";

export const useAwardXP = () => {
  const { profile, updateProfile, isDemo, user } = useAuth();
  const { triggerXPFloat, showLevelUp, showToast } = useApp();

  /**
   * Award XP to the current user.
   *
   * @param amount   - XP to award (must be > 0)
   * @param sound    - Sound effect to play
   * @param activity - What the user did. Determines which stats grow on level-up.
   *                   Pass "workout_strength", "quest_mind", "journal", etc.
   *                   If omitted, a small balanced fallback gain is applied.
   */
  const awardXP = useCallback(
    async (
      amount: number,
      sound: "questComplete" | "habitComplete" | "success" = "questComplete",
      activity?: ActivityType
    ) => {
      if (!profile || amount <= 0) return;
      try {
        // ✅ FIX: Pass `activity` through so skill-based stat growth works
        const result  = calculateXPAward(profile, amount, activity);
        const updates = profileAfterXP(profile, amount, activity);
        await updateProfile(updates);

        triggerXPFloat(amount);
        playSound(sound);

        // ✅ FIX: log this award to xpLog so the Weekly XP chart (Character.tsx)
        // has real data to show. Fire-and-forget — a logging failure should
        // never block the actual XP award the user just earned.
        if (user && !isDemo) {
          logXP(user.uid, amount, activity ?? sound).catch((err) =>
            console.error("logXP error:", err)
          );
          
          // ✅ NEW: Log stat changes if a level-up occurred (stats changed)
          if (result.leveledUp && Object.keys(result.statGains).length > 0) {
            logStats(user.uid, {
              ...updates.stats,
            }).catch((err) => console.error("logStats error:", err));
          }
        }

        if (result.leveledUp) {
          playLevelUpSound();
          showLevelUp({ newLevel: result.newLevel, statGains: result.statGains, activityType: activity });
          showToast(`⬆️ Level ${result.newLevel}! ${formatStatGains(result.statGains)}`, "success");
        }
      } catch (error) {
        console.error("Award XP error:", error);
        showToast("Failed to update XP", "error");
      }
    },
    [profile, updateProfile, triggerXPFloat, showLevelUp, showToast, user, isDemo]
  );

  return { awardXP, isDemo };
};

/** Formats stat gains into a short readable string, e.g. "STR +2, VIT +1" */
const STAT_SHORT: Record<string, string> = {
  strength:     "STR",
  agility:      "AGI",
  intelligence: "INT",
  endurance:    "END",
  vitality:     "VIT",
  willpower:    "WIL",
};

const formatStatGains = (gains: Record<string, number>): string => {
  const parts = Object.entries(gains)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => `${STAT_SHORT[k] ?? k} +${v}`);
  return parts.length ? `(${parts.join(", ")})` : "";
};
