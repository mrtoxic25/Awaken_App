import { useState } from "react";
import { motion } from "framer-motion";
import { LogOut, Download, Trash2, Github, Crown } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useApp } from "../context/AppContext";
import { AURA_COLORS } from "../lib/demoData";
import { setSoundEnabled, isSoundEnabled } from "../lib/sounds";

export default function Settings() {
  const { profile, signOut, updateProfile } = useAuth();
  const { setShowPremiumModal, showToast } = useApp();
  const [username, setUsername] = useState(profile?.username || "");
  const [bio, setBio] = useState(profile?.bio || "");
  const [auraColor, setAuraColor] = useState(profile?.auraColor || AURA_COLORS[0]);
  const [notifications, setNotifications] = useState({
    master: true,
    quests: true,
    streaks: true,
    raids: true,
    party: false,
  });
  const [quietHours, setQuietHours] = useState(false);
  const [healthSync, setHealthSync] = useState(false);
  const [soundEnabled, setSoundEnabledState] = useState(isSoundEnabled());
  const [resetConfirm, setResetConfirm] = useState("");
  const [showReset, setShowReset] = useState(false);

  const saveProfile = async () => {
    try {
      await updateProfile({ username, bio, auraColor });
      showToast("Profile updated!", "success");
    } catch {
      showToast("Failed to update profile", "error");
    }
  };

  const exportData = () => {
    try {
      const data = JSON.stringify({ profile, exportedAt: new Date().toISOString() }, null, 2);
      const blob = new Blob([data], { type: "application/json" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "awaken-export.json";
      link.click();
      showToast("Data exported!", "success");
    } catch (error) {
      console.error("Export error:", error);
      showToast("Export failed", "error");
    }
  };

  const resetData = () => {
    if (resetConfirm !== "RESET") return;
    try {
      showToast("Account data reset", "info");
      setShowReset(false);
      setResetConfirm("");
    } catch (error) {
      console.error("Reset error:", error);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      showToast("Signed out", "info");
    } catch {
      showToast("Sign out failed", "error");
    }
  };

  const Toggle = ({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) => (
    <div
      className={`w-12 h-6 rounded-full cursor-pointer relative transition-colors ${checked ? "bg-accent" : "bg-elevated border border-border"}`}
      onClick={() => onChange(!checked)}
    >
      <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all ${checked ? "left-6" : "left-0.5"}`} />
    </div>
  );

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="pb-24 md:pb-6 max-w-2xl">
      <h1 className="font-display text-2xl glow-text mb-6">Settings</h1>

      <section className="glass p-4 mb-4">
        <h2 className="font-ui font-bold mb-4">Profile</h2>
        <div className="space-y-4">
          <div>
            <label className="font-ui text-sm text-text-secondary">Username</label>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full mt-1 bg-elevated border border-border rounded-lg px-4 py-2 font-ui outline-none focus:border-accent"
            />
          </div>
          <div>
            <label className="font-ui text-sm text-text-secondary">Bio ({bio.length}/100)</label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value.slice(0, 100))}
              className="w-full mt-1 bg-elevated border border-border rounded-lg px-4 py-2 font-ui outline-none h-20 resize-none focus:border-accent"
            />
          </div>
          <div>
            <label className="font-ui text-sm text-text-secondary mb-2 block">Aura Color</label>
            <div className="flex gap-2">
              {AURA_COLORS.map((c) => (
                <button
                  key={c}
                  className={`w-8 h-8 rounded-full ${auraColor === c ? "ring-2 ring-white scale-110" : ""}`}
                  style={{ backgroundColor: c }}
                  onClick={() => setAuraColor(c)}
                />
              ))}
            </div>
          </div>
          <button className="btn-primary text-sm" onClick={saveProfile}>Save Profile</button>
        </div>
      </section>

      <section className="glass p-4 mb-4">
        <h2 className="font-ui font-bold mb-4">Notifications</h2>
        <div className="space-y-3">
          {[
            { key: "master" as const, label: "All Notifications" },
            { key: "quests" as const, label: "Quest Reminders" },
            { key: "streaks" as const, label: "Streak Alerts" },
            { key: "raids" as const, label: "Boss Raid Alerts" },
            { key: "party" as const, label: "Party Messages" },
          ].map(({ key, label }) => (
            <div key={key} className="flex items-center justify-between">
              <span className="font-ui text-sm">{label}</span>
              <Toggle checked={notifications[key]} onChange={(v) => setNotifications({ ...notifications, [key]: v })} />
            </div>
          ))}
          <div className="flex items-center justify-between pt-2 border-t border-border">
            <span className="font-ui text-sm">Quiet Hours (10PM - 7AM)</span>
            <Toggle checked={quietHours} onChange={setQuietHours} />
          </div>
        </div>
      </section>

      <section className="glass p-4 mb-4">
        <h2 className="font-ui font-bold mb-4">Audio</h2>
        <div className="flex items-center justify-between">
          <div>
            <p className="font-ui text-sm">Sound Effects</p>
            <p className="text-text-muted text-xs">Quest complete, level up, raid attacks</p>
          </div>
          <Toggle
            checked={soundEnabled}
            onChange={(v) => {
              setSoundEnabledState(v);
              setSoundEnabled(v);
            }}
          />
        </div>
      </section>

      <section className="glass p-4 mb-4">
        <h2 className="font-ui font-bold mb-4">Integrations</h2>
        <div className="flex items-center justify-between">
          <div>
            <p className="font-ui text-sm">Health Connect Sync</p>
            <p className="text-text-muted text-xs">Sync steps, workouts, and sleep</p>
          </div>
          <Toggle checked={healthSync} onChange={setHealthSync} />
        </div>
      </section>

      <section className="glass p-4 mb-4">
        <h2 className="font-ui font-bold mb-4">Data</h2>
        <div className="flex gap-3">
          <button className="btn-secondary flex items-center gap-2 text-sm flex-1" onClick={exportData}>
            <Download size={16} /> Export JSON
          </button>
          <button className="btn-secondary flex items-center gap-2 text-sm text-danger border-danger/30 flex-1" onClick={() => setShowReset(true)}>
            <Trash2 size={16} /> Reset
          </button>
        </div>
      </section>

      <section className="glass p-4 mb-4">
        <h2 className="font-ui font-bold mb-4">Account</h2>
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="font-ui text-sm">Current Plan</p>
            <div className="flex items-center gap-2 mt-1">
              {profile?.isPremium ? (
                <span className="flex items-center gap-1 text-gold font-ui font-bold text-sm">
                  <Crown size={14} /> {profile.premiumTier === "monarch" ? "Shadow Monarch" : "Awakened"}
                </span>
              ) : (
                <span className="text-text-muted font-ui text-sm">Free Hunter</span>
              )}
            </div>
          </div>
          {!profile?.isPremium && (
            <button className="btn-primary text-sm py-2 px-4" onClick={() => setShowPremiumModal(true)}>Upgrade</button>
          )}
        </div>
        <button className="w-full py-3 rounded-lg border border-danger/30 text-danger font-ui font-bold flex items-center justify-center gap-2 hover:bg-danger/10 transition-all" onClick={handleSignOut}>
          <LogOut size={16} /> Sign Out
        </button>
      </section>

      <section className="glass p-4">
        <h2 className="font-ui font-bold mb-2">App Info</h2>
        <p className="text-text-muted font-ui text-sm mb-2">Awaken v1.0.0</p>
        <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-accent-glow font-ui text-sm hover:text-white">
          <Github size={16} /> View on GitHub
        </a>
      </section>

      {showReset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={() => setShowReset(false)}>
          <div className="glass p-6 max-w-sm w-full" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display text-lg text-danger mb-4">Reset All Data</h3>
            <p className="font-ui text-text-secondary text-sm mb-4">This cannot be undone. Type RESET to confirm.</p>
            <input
              value={resetConfirm}
              onChange={(e) => setResetConfirm(e.target.value)}
              className="w-full bg-elevated border border-danger/30 rounded-lg px-4 py-2 font-mono outline-none mb-4"
              placeholder="RESET"
            />
            <div className="flex gap-3">
              <button className="btn-secondary flex-1" onClick={() => setShowReset(false)}>Cancel</button>
              <button className="flex-1 py-3 rounded-full bg-danger text-white font-ui font-bold disabled:opacity-40" disabled={resetConfirm !== "RESET"} onClick={resetData}>
                Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
