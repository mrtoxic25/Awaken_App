import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { X, Check, Lock } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useApp } from "../../context/AppContext";
import { useAuthContext } from "../../context/AuthContext";

interface PremiumModalProps {
  onClose: () => void;
}

const FEATURES = [
  { name: "Custom Quests", free: "3", awakened: "∞", monarch: "∞" },
  { name: "Habits", free: "5", awakened: "∞", monarch: "∞" },
  { name: "AI Journal Prompts", free: "✗", awakened: "✓", monarch: "✓" },
  { name: "AI Workout Plans", free: "✗", awakened: "✗", monarch: "✓" },
  { name: "Analytics Charts", free: "Basic", awakened: "Full", monarch: "Full" },
  { name: "Create Party", free: "✗", awakened: "✓", monarch: "✓" },
  { name: "Boss Attacks/day", free: "3", awakened: "∞", monarch: "∞" },
  { name: "XP Boost", free: "1x", awakened: "1x", monarch: "1.5x" },
  { name: "Void Walker Class", free: "✗", awakened: "✗", monarch: "✓" },
];

export const PremiumModal = ({ onClose }: PremiumModalProps) => {
  const { updateProfile } = useAuth();
  const { showToast } = useApp();
  const [annual, setAnnual] = useState(false);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const handlePurchase = async (tier: "awakened" | "monarch") => {
    try {
      await updateProfile({ isPremium: true, premiumTier: tier });
      showToast(`Welcome to ${tier === "monarch" ? "Shadow Monarch" : "Awakened"}!`, "success");
      onClose();
    } catch {
      showToast("Purchase failed. Try again.", "error");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/80 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        className="glass w-full max-w-[540px] p-6 relative max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-text-secondary hover:text-white"
        >
          <X size={20} />
        </button>
        <h2 className="font-display text-2xl glow-text text-center mb-2">Unlock Your Potential</h2>
        <p className="text-text-secondary text-center text-sm mb-6">
          Choose your path to power
        </p>

        <div className="flex justify-center mb-6">
          <div className="flex items-center gap-3 font-ui text-sm">
            <span className={!annual ? "text-white" : "text-text-muted"}>Monthly</span>
            <div
              className="w-12 h-6 rounded-full bg-elevated border border-border cursor-pointer relative"
              onClick={() => setAnnual(!annual)}
            >
              <div
                className={`absolute top-0.5 w-5 h-5 rounded-full bg-accent transition-all ${
                  annual ? "left-6" : "left-0.5"
                }`}
              />
            </div>
            <span className={annual ? "text-gold" : "text-text-muted"}>
              Annual <span className="text-success text-xs">Save 40%</span>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          <div className="glass p-4 border border-accent/30">
            <h3 className="font-display text-lg text-accent-glow mb-1">Awakened</h3>
            <p className="font-mono text-2xl text-gold mb-4">
              ${annual ? "21.49" : "2.99"}
              <span className="text-sm text-text-muted">/mo</span>
            </p>
            <button className="btn-primary w-full text-sm" onClick={() => handlePurchase("awakened")}>
              Begin Your Awakening
            </button>
          </div>
          <div className="glass p-4 border border-gold/40 relative overflow-hidden">
            <div className="absolute top-2 right-2 text-xs bg-gold text-black px-2 py-0.5 rounded-full font-ui font-bold">
              BEST
            </div>
            <h3 className="font-display text-lg text-gold mb-1">Shadow Monarch</h3>
            <p className="font-mono text-2xl text-gold mb-4">
              ${annual ? "35.88" : "4.99"}
              <span className="text-sm text-text-muted">/mo</span>
            </p>
            <button
              className="btn-primary w-full text-sm bg-gradient-to-r from-gold to-gold-light text-black"
              onClick={() => handlePurchase("monarch")}
            >
              Claim the Throne
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
  <table className="w-full text-sm font-ui">
    <thead>
      <tr className="border-b border-border">
        <th className="text-left py-2 text-text-muted">Feature</th>
        <th className="text-center py-2 text-text-muted">Free</th>
        <th className="text-center py-2 text-accent-glow">Awakened</th>
        <th className="text-center py-2 text-gold">Monarch</th>
      </tr>
    </thead>
    <tbody>
      {FEATURES.map((f) => (
        <tr key={f.name} className="border-b border-border/30">
          <td className="py-2 text-text-secondary">{f.name}</td>
          <td className="py-2 text-center text-text-muted">{f.free}</td>
          <td className="py-2 text-center text-accent-glow">{f.awakened}</td>
          <td className="py-2 text-center text-gold">{f.monarch}</td>
        </tr>
      ))}
    </tbody>
  </table>
</div>
      </motion.div>
    </motion.div>
  );
};
interface PremiumGateProps {
  requiredTier: 'awakened' | 'shadow-monarch';
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export const PremiumGate = ({ 
  requiredTier, 
  children, 
  fallback 
}: PremiumGateProps) => {
  const { profile } = useAuthContext();
  
  const hasAccess = () => {
    if (!profile?.isPremium) return false;
    if (requiredTier === 'awakened') return true;
    if (requiredTier === 'shadow-monarch') 
      return profile.premiumTier === 'shadow-monarch';
    return false;
  };
  
  if (hasAccess()) return <>{children}</>;
  
  return fallback ? (
    <>{fallback}</>
  ) : (
    <div className="relative">
      <div style={{ filter: 'blur(4px)', pointerEvents: 'none' }}>
        {children}
      </div>
      <div style={{
        position: 'absolute', inset: 0,
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        background: 'rgba(8,8,15,0.8)',
        borderRadius: '12px'
      }}>
        <span style={{ fontSize: '24px' }}>🔒</span>
        <p style={{ 
          color: '#F59E0B', 
          fontFamily: 'Orbitron',
          fontSize: '14px',
          marginTop: '8px'
        }}>
          {requiredTier === 'shadow-monarch' 
            ? 'Shadow Monarch Exclusive' 
            : 'Awakened Feature'}
        </p>
        <button 
          onClick={() => {}}
          className="btn-primary"
          style={{ marginTop: '12px', fontSize: '12px' }}
        >
          Unlock Now
        </button>
      </div>
    </div>
  );
};
