import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Swords, Trophy, Gift } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useApp } from "../context/AppContext";
import { playSound } from "../lib/sounds";
import { db, collection, onSnapshot, doc, updateDoc, addDoc, serverTimestamp, getDoc, setDoc } from "../lib/firebase";
import { applyAchievementUnlocks } from "../lib/gameActions";

interface RaidEvent {
  id: string;
  title: string;
  bossHp: number;
  currentHp: number;
  endDate: string | Date | null;
  isActive: boolean;
}

interface DamageEntry {
  id: string;
  userId: string;
  username: string;
  damage: number;
}

const REWARDS = [
  { tier: "Participation", reward: "500 XP + Raid Badge", threshold: "Any damage" },
  { tier: "Top 10", reward: "2,000 XP + Rare Title", threshold: "Top 10 damage" },
  { tier: "Top 3", reward: "5,000 XP + Epic Gear", threshold: "Top 3 damage" },
  { tier: "MVP", reward: "10,000 XP + Legendary Title", threshold: "#1 damage" },
];

export default function BossBattle() {
  const { profile, user, updateProfile } = useAuth();
  const { triggerXPFloat, showToast } = useApp();
  const [raid, setRaid] = useState<RaidEvent | null>(null);
  const [damageEntries, setDamageEntries] = useState<DamageEntry[]>([]);
  const [damageFloats, setDamageFloats] = useState<{ id: string; amount: number }[]>([]);
  const [defeated, setDefeated] = useState(false);
  const [attacking, setAttacking] = useState(false);
  const [timeLeft, setTimeLeft] = useState<string>("");

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "events"), (snap) => {
      const active = snap.docs.find((docSnap) => Boolean(docSnap.data().isActive));
      if (!active) {
        setRaid(null);
        setDamageEntries([]);
        return;
      }
      const data = active.data() as RaidEvent;
      setRaid({ ...data, id: active.id, endDate: data.endDate || null });
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!raid?.id) return;
    const unsubscribe = onSnapshot(collection(db, `events/${raid.id}/damage`), (snap) => {
      setDamageEntries(
        snap.docs.map((docSnap) => ({ id: docSnap.id, ...(docSnap.data() as Omit<DamageEntry, "id">) }))
      );
    });
    return () => unsubscribe();
  }, [raid?.id]);

  useEffect(() => {
    if (!raid?.endDate) return;
    const target = new Date(raid.endDate).getTime();
    const updateTimer = () => {
      const diff = target - Date.now();
      if (diff <= 0) {
        setTimeLeft("00:00:00");
        return;
      }
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / (1000 * 60)) % 60);
      const seconds = Math.floor((diff / 1000) % 60);
      setTimeLeft(`${days}d ${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`);
    };
    updateTimer();
    const interval = window.setInterval(updateTimer, 1000);
    return () => window.clearInterval(interval);
  }, [raid?.endDate]);

  const hpPercent = useMemo(() => {
    if (!raid?.bossHp || !raid.currentHp) return 100;
    return Math.max(0, (raid.currentHp / raid.bossHp) * 100);
  }, [raid]);

  const attack = async () => {
    if (attacking || defeated || !raid?.id || !profile || !user) return;
    try {
      setAttacking(true);
      const damage = profile.lastXPEarned || 250;
      const nextHp = Math.max(0, raid.currentHp - damage);
      const damageId = `${Date.now()}-${user.uid}`;
      await updateDoc(doc(db, "events", raid.id), { currentHp: nextHp, isActive: nextHp > 0 });
      await addDoc(collection(db, `events/${raid.id}/damage`), {
        userId: user.uid,
        username: profile.username,
        damage,
        createdAt: serverTimestamp(),
      });
      await updateProfile({ totalQuestsCompleted: (profile.totalQuestsCompleted || 0) + 1 });
      await applyAchievementUnlocks({
        profile,
        updateProfile,
        showToast,
        overrides: { totalQuestsCompleted: (profile.totalQuestsCompleted || 0) + 1 },
      });

      setDamageFloats((prev) => [...prev, { id: damageId, amount: damage }]);
      setTimeout(() => setDamageFloats((prev) => prev.filter((d) => d.id !== damageId)), 1500);

      if (navigator.vibrate) navigator.vibrate([50, 30, 50]);
      playSound("attack");
      triggerXPFloat(damage);

      if (nextHp <= 0) {
        setDefeated(true);
        showToast("RAID COMPLETE!", "success");
      }

      setTimeout(() => setAttacking(false), 500);
    } catch (error) {
      console.error("Attack error:", error);
      setAttacking(false);
    }
  };

  if (!raid) {
    return (
      <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="pb-24 md:pb-6">
        <h1 className="font-display text-2xl mb-4 text-center text-danger">Boss Raid</h1>
        <div className="glass p-6 text-center text-text-muted">No active raid yet.</div>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="pb-24 md:pb-6 relative">
      <AnimatePresence>
        {defeated && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", damping: 10 }}
              className="text-center"
            >
              <p className="font-display text-6xl text-danger glow-text mb-4">RAID COMPLETE</p>
              <p className="font-ui text-gold text-xl mb-8">The Colossus has fallen!</p>
              <button className="btn-primary" onClick={() => setDefeated(false)}>Claim Rewards</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <h1 className="font-display text-2xl mb-2 text-center" style={{ color: "#EF4444", textShadow: "0 0 20px rgba(239,68,68,0.8)" }}>
        BOSS RAID
      </h1>

      <div className="glass p-6 mb-6 text-center border border-danger/30">
        <Swords className="mx-auto mb-4 text-danger" size={48} />
        <h2 className="font-display text-3xl mb-4" style={{ color: "#EF4444", textShadow: "0 0 30px rgba(239,68,68,0.6)" }}>
          {raid.title}
        </h2>
        <p className="font-ui text-text-muted text-sm mb-3">Ends in {timeLeft || "--"}</p>

        <div className="mb-2 flex justify-between font-ui text-sm">
          <span className="text-danger">HP</span>
          <span className="font-mono">{raid.currentHp.toLocaleString()} / {raid.bossHp.toLocaleString()}</span>
        </div>
        <div className="h-6 bg-elevated rounded-full overflow-hidden border border-danger/30">
          <motion.div
            className="h-full rounded-full"
            style={{ background: "linear-gradient(90deg, #EF4444, #7F1D1D)" }}
            animate={{ width: `${hpPercent}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
      </div>

      <div className="relative mb-6">
        <AnimatePresence>
          {damageFloats.map((d) => (
            <motion.div
              key={d.id}
              initial={{ opacity: 1, y: 0, scale: 1 }}
              animate={{ opacity: 0, y: -80, scale: 1.5 }}
              exit={{ opacity: 0 }}
              className="absolute left-1/2 top-0 -translate-x-1/2 font-display text-2xl text-danger pointer-events-none z-10"
              style={{ textShadow: "0 0 20px rgba(239,68,68,0.8)" }}
            >
              -{d.amount.toLocaleString()} DMG
            </motion.div>
          ))}
        </AnimatePresence>

        <button
          className={`w-full py-6 rounded-xl font-display text-2xl transition-all ${
            attacking ? "scale-95" : "hover:scale-[1.02]"
          }`}
          style={{
            background: "linear-gradient(135deg, #EF4444, #991B1B)",
            boxShadow: "0 0 40px rgba(239,68,68,0.4)",
          }}
          onClick={() => void attack()}
          disabled={defeated}
        >
          ⚔️ ATTACK
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="glass p-4">
          <div className="flex items-center gap-2 mb-4">
            <Trophy className="text-gold" size={18} />
            <h3 className="font-ui font-bold">Damage Leaderboard</h3>
          </div>
          <div className="space-y-2">
            {damageEntries.slice().sort((a, b) => b.damage - a.damage).map((entry, index) => (
              <div key={entry.id} className={`flex items-center gap-3 p-2 rounded-lg ${entry.userId === user?.uid ? "bg-accent/10 border border-accent/30" : ""}`}>
                <span className={`font-display text-sm w-6 ${index <= 2 ? "text-gold" : "text-text-muted"}`}>
                  #{index + 1}
                </span>
                <span className="font-ui text-sm flex-1">{entry.username}</span>
                <span className="font-mono text-danger text-xs">{entry.damage.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass p-4">
          <div className="flex items-center gap-2 mb-4">
            <Gift className="text-accent-glow" size={18} />
            <h3 className="font-ui font-bold">Rewards</h3>
          </div>
          <div className="space-y-3">
            {REWARDS.map((r) => (
              <div key={r.tier} className="p-3 bg-elevated rounded-lg">
                <div className="flex justify-between mb-1">
                  <span className="font-ui font-bold text-sm">{r.tier}</span>
                  <span className="text-text-muted text-xs font-ui">{r.threshold}</span>
                </div>
                <p className="text-gold text-xs font-ui">{r.reward}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
