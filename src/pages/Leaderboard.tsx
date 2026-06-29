import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Crown, Swords, X } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useApp } from "../context/AppContext";
import { db, collection, getDocs, query, orderBy, limit, doc, setDoc, onSnapshot } from "../lib/firebase";

const CHALLENGE_TYPES = ["XP Race", "Quest Count", "Workout Count"];
const CHALLENGE_DURATIONS = [3, 7, 14];

export default function Leaderboard() {
  const { profile, user } = useAuth();
  const { showToast } = useApp();
  const [tab, setTab] = useState<"global" | "weekly" | "friends" | "challenges">("global");
  const [showChallenge, setShowChallenge] = useState(false);
  const [challengeType, setChallengeType] = useState(CHALLENGE_TYPES[0]);
  const [challengeDays, setChallengeDays] = useState(7);
  const [leaderboardData, setLeaderboardData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [challenges] = useState([
    { id: "c1", opponent: "Zephyr", type: "XP Race", days: 7, yourScore: 840, theirScore: 920, daysLeft: 3 },
  ]);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    const fetchLeaderboard = async () => {
      try {
        const q = query(collection(db, "leaderboard"), orderBy("totalXP", "desc"), limit(50));
        const snapshot = await getDocs(q);
        const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        setLeaderboardData(data);
        setLoading(false);
      } catch (error) {
        console.error("Fetch leaderboard error:", error);
        setLoading(false);
      }
    };

    fetchLeaderboard();

    // Realtime listener for leaderboard updates
    const unsubscribe = onSnapshot(
      query(collection(db, "leaderboard"), orderBy("totalXP", "desc"), limit(50)),
      (snapshot) => {
        const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        setLeaderboardData(data);
      }
    );

    return () => unsubscribe();
  }, [user]);

  const sorted = [...leaderboardData].sort((a, b) =>
    tab === "weekly" ? b.weeklyXP - a.weeklyXP : b.totalXP - a.totalXP
  );

  // Update leaderboard entry when user earns XP
  const updateLeaderboard = async (uid: string, userData: any) => {
    try {
      await setDoc(doc(db, `leaderboard/${uid}`), {
        uid,
        username: userData.username,
        class: userData.class,
        rank: userData.rank,
        level: userData.level,
        totalXP: userData.totalXP,
        weeklyXP: userData.weeklyXP,
        streak: userData.streak,
        avatarColor: userData.auraColor,
        lastActive: new Date(),
      });
    } catch (error) {
      console.error("Update leaderboard error:", error);
    }
  };

  const crownColors = ["text-gold", "text-gray-300", "text-amber-700"];

  const sendChallenge = () => {
    try {
      showToast(`Challenge sent! ${challengeType} for ${challengeDays} days`, "success");
      setShowChallenge(false);
    } catch (error) {
      console.error("Send challenge error:", error);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="pb-24 md:pb-6">
      <h1 className="font-display text-2xl glow-text mb-6">Leaderboard</h1>

      {loading ? (
        <div className="glass p-12 text-center">
          <p className="font-ui text-text-muted">Loading leaderboard...</p>
        </div>
      ) : sorted.length === 0 ? (
        <div className="glass p-12 text-center">
          <p className="font-ui text-text-secondary">No hunters on the board yet. Complete quests to claim your rank.</p>
        </div>
      ) : (
        <>
          <div className="flex gap-2 mb-6 overflow-x-auto">
            {(["global", "weekly", "friends", "challenges"] as const).map((t) => (
              <button
                key={t}
                className={`px-4 py-2 rounded-full font-ui text-sm capitalize whitespace-nowrap ${tab === t ? "bg-accent text-white" : "bg-elevated text-text-secondary"}`}
                onClick={() => setTab(t)}
              >
                {t}
              </button>
            ))}
          </div>

          {tab === "challenges" ? (
            <div className="space-y-4">
              {challenges.length === 0 ? (
                <div className="glass p-12 text-center">
                  <p className="font-ui text-text-secondary">No active challenges. Challenge a hunter!</p>
                </div>
              ) : (
                challenges.map((c) => (
                  <div key={c.id} className="glass p-4">
                    <div className="flex justify-between mb-3">
                      <span className="font-ui font-bold">vs {c.opponent}</span>
                      <span className="text-text-muted text-xs font-ui">{c.daysLeft} days left</span>
                    </div>
                    <p className="text-accent-glow text-sm font-ui mb-3">{c.type}</p>
                    <div className="flex gap-4">
                      <div className="flex-1">
                        <p className="text-xs text-text-muted font-ui">You</p>
                        <p className="font-display text-lg">{c.yourScore}</p>
                      </div>
                      <Swords className="text-text-muted self-center" size={20} />
                      <div className="flex-1 text-right">
                        <p className="text-xs text-text-muted font-ui">{c.opponent}</p>
                        <p className="font-display text-lg">{c.theirScore}</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
              <button className="btn-primary w-full" onClick={() => setShowChallenge(true)}>New Challenge</button>
            </div>
          ) : (
            <div className="space-y-2">
              {tab === "friends" && (
                <div className="glass p-8 text-center mb-4">
                  <p className="font-ui text-text-secondary">Connect with hunters to see friend rankings</p>
                </div>
              )}
              {sorted.map((user, i) => {
                const isCurrentUser = user.uid === profile?.uid;
                return (
                  <div
                    key={user.id}
                    className={`glass p-4 flex items-center gap-3 ${isCurrentUser ? "border-l-4 border-accent" : ""}`}
                  >
                    <div className="w-8 text-center">
                      {i < 3 ? (
                        <Crown size={18} className={crownColors[i]} />
                      ) : (
                        <span className="font-ui text-text-muted">{i + 1}</span>
                      )}
                    </div>
                    <div
                      className="w-10 h-10 rounded-full bg-elevated flex items-center justify-center font-display text-sm border border-border"
                      style={{ borderColor: user.avatarColor || "#7C3AED" }}
                    >
                      {user.username?.[0] || "?"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-ui font-bold truncate">{user.username || "Anonymous"}</p>
                      <p className="text-text-muted text-xs">{user.class || "Unknown"}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-sm">Lv.{user.level || 1}</p>
                      <p className="text-gold font-mono text-xs">
                        {tab === "weekly" ? user.weeklyXP || 0 : user.totalXP || 0} XP
                      </p>
                    </div>
                    <span className="text-xs font-ui text-text-muted">🔥{user.streak || 0}</span>
                  </div>
                );
              })}
              <button className="btn-secondary w-full mt-4" onClick={() => setShowChallenge(true)}>Challenge a Hunter</button>
            </div>
          )}
        </>
      )}

      {showChallenge && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={() => setShowChallenge(false)}>
          <div className="glass w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between mb-4">
              <h2 className="font-display text-lg">Send Challenge</h2>
              <button onClick={() => setShowChallenge(false)}><X size={20} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <p className="font-ui text-sm text-text-secondary mb-2">Challenge Type</p>
                <div className="flex gap-2 flex-wrap">
                  {CHALLENGE_TYPES.map((t) => (
                    <button
                      key={t}
                      className={`px-3 py-1 rounded-full font-ui text-sm ${challengeType === t ? "bg-accent text-white" : "bg-elevated text-text-secondary"}`}
                      onClick={() => setChallengeType(t)}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="font-ui text-sm text-text-secondary mb-2">Duration</p>
                <div className="flex gap-2">
                  {CHALLENGE_DURATIONS.map((d) => (
                    <button
                      key={d}
                      className={`px-4 py-2 rounded-lg font-ui text-sm ${challengeDays === d ? "bg-accent text-white" : "bg-elevated text-text-secondary"}`}
                      onClick={() => setChallengeDays(d)}
                    >
                      {d} days
                    </button>
                  ))}
                </div>
              </div>
              <button className="btn-primary w-full" onClick={sendChallenge}>Send Challenge</button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
