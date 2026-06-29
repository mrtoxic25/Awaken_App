import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Zap, Crown, Check, Loader } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useApp } from "../../context/AppContext";
import { useAuthContext } from "../../context/AuthContext";

// ─── YOUR RAZORPAY KEY ID (from razorpay.com dashboard → Settings → API Keys) ──
const RAZORPAY_KEY_ID = "rzp_test_REPLACE_WITH_YOUR_KEY";

// ─── Pricing ─────────────────────────────────────────────────────────────────
const PLANS = {
  awakened: {
    monthly:  { amount: 24900, label: "₹249/mo",  display: "₹249",  period: "month"  },
    annually: { amount: 178800, label: "₹1,788/yr", display: "₹149", period: "month, billed annually" },
  },
  monarch: {
    monthly:  { amount: 39900, label: "₹399/mo",  display: "₹399",  period: "month"  },
    annually: { amount: 288000, label: "₹2,880/yr", display: "₹240", period: "month, billed annually" },
  },
};

const FEATURES = [
  { name: "Custom Quests",     free: "3",      awakened: "∞",      monarch: "∞"      },
  { name: "Habits",            free: "5",      awakened: "∞",      monarch: "∞"      },
  { name: "AI Journal Prompts",free: "✗",      awakened: "✓",      monarch: "✓"      },
  { name: "AI Workout Plans",  free: "✗",      awakened: "✗",      monarch: "✓"      },
  { name: "Analytics",         free: "Basic",  awakened: "Full",   monarch: "Full"   },
  { name: "Create Party",      free: "✗",      awakened: "✓",      monarch: "✓"      },
  { name: "Boss Attacks/day",  free: "3",      awakened: "∞",      monarch: "∞"      },
  { name: "XP Boost",          free: "1×",     awakened: "1×",     monarch: "1.5×"   },
  { name: "Void Walker Class", free: "✗",      awakened: "✗",      monarch: "✓"      },
];

// ─── Razorpay window type ────────────────────────────────────────────────────
declare global {
  interface Window {
    Razorpay: new (options: RazorpayOptions) => RazorpayInstance;
  }
}
interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  image?: string;
  prefill?: { name?: string; email?: string; contact?: string };
  theme?: { color?: string };
  handler: (response: RazorpayResponse) => void;
  modal?: { ondismiss?: () => void };
}
interface RazorpayResponse {
  razorpay_payment_id: string;
  razorpay_order_id?: string;
  razorpay_signature?: string;
}
interface RazorpayInstance {
  open(): void;
}

// ─── Props ───────────────────────────────────────────────────────────────────
interface PremiumModalProps {
  onClose: () => void;
}

// ─── Main Modal ──────────────────────────────────────────────────────────────
export const PremiumModal = ({ onClose }: PremiumModalProps) => {
  const { updateProfile, profile } = useAuth();
  const { showToast } = useApp();
  const [annual, setAnnual] = useState(false);
  const [loading, setLoading] = useState<"awakened" | "monarch" | null>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const handlePurchase = async (tier: "awakened" | "monarch") => {
    if (!window.Razorpay) {
      showToast("Payment system loading… try again in a moment.", "error");
      return;
    }

    const plan = PLANS[tier][annual ? "annually" : "monthly"];
    setLoading(tier);

    const options: RazorpayOptions = {
      key: RAZORPAY_KEY_ID,
      amount: plan.amount,           // paise (100 paise = ₹1)
      currency: "INR",
      name: "Awaken — Fitness RPG",
      description: `${tier === "monarch" ? "Shadow Monarch" : "Awakened"} — ${plan.label}`,
      image: "/awaken-icon.jpg",
      prefill: {
        name:  profile?.username || "",
        email: profile?.email    || "",
      },
      theme: { color: tier === "monarch" ? "#F59E0B" : "#7C3AED" },

      handler: async (response: RazorpayResponse) => {
        // Payment captured — save to Firestore
        try {
          await updateProfile({
            isPremium:          true,
            premiumTier:        tier,
            // store payment proof so you can verify later
            // @ts-ignore — extend UserProfile if you want strict typing
            razorpayPaymentId:  response.razorpay_payment_id,
            premiumSince:       new Date().toISOString(),
            premiumPlan:        annual ? "annual" : "monthly",
          });
          showToast(
            tier === "monarch"
              ? "👑 Shadow Monarch unlocked! The throne is yours."
              : "⚡ Awakened! Your power has been unlocked.",
            "achievement"
          );
          onClose();
        } catch {
          showToast("Payment succeeded but profile update failed. Contact support.", "error");
        } finally {
          setLoading(null);
        }
      },

      modal: {
        ondismiss: () => {
          setLoading(null);
          showToast("Payment cancelled.", "info");
        },
      },
    };

    const rzp = new window.Razorpay(options);
    rzp.open();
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
        className="glass w-full max-w-[560px] p-6 relative max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-text-secondary hover:text-white transition-colors"
        >
          <X size={20} />
        </button>

        {/* Header */}
        <h2 className="font-display text-2xl glow-text text-center mb-1">Unlock Your Potential</h2>
        <p className="text-text-secondary text-center text-sm mb-6">Choose your path to power</p>

        {/* Annual toggle */}
        <div className="flex justify-center mb-6">
          <div className="flex items-center gap-3 font-ui text-sm bg-elevated border border-border rounded-full px-4 py-2">
            <span className={!annual ? "text-white font-bold" : "text-text-muted"}>Monthly</span>
            <div
              className="w-12 h-6 rounded-full bg-void border border-border cursor-pointer relative transition-colors"
              onClick={() => setAnnual(!annual)}
              style={{ background: annual ? "rgba(124,58,237,0.4)" : undefined }}
            >
              <div
                className={`absolute top-0.5 w-5 h-5 rounded-full transition-all ${
                  annual ? "left-6 bg-accent" : "left-0.5 bg-text-muted"
                }`}
              />
            </div>
            <span className={annual ? "text-gold font-bold" : "text-text-muted"}>
              Annual{" "}
              <span className="text-xs" style={{ color: "#10B981" }}>Save 40%</span>
            </span>
          </div>
        </div>

        {/* Plan cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          {/* Awakened */}
          <div className="glass p-5 border border-accent/30 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Zap size={18} className="text-accent-glow" />
              <h3 className="font-display text-lg text-accent-glow">Awakened</h3>
            </div>
            <div>
              <span className="font-mono text-3xl text-gold">
                {annual ? "₹149" : "₹249"}
              </span>
              <span className="text-text-muted text-sm ml-1">
                /{annual ? "mo*" : "mo"}
              </span>
              {annual && (
                <p className="text-text-muted text-xs mt-0.5">*billed as ₹1,788/year</p>
              )}
            </div>
            <ul className="space-y-1.5 text-sm font-ui text-text-secondary flex-1">
              <li className="flex items-center gap-2"><Check size={14} className="text-accent-glow shrink-0" /> Unlimited quests &amp; habits</li>
              <li className="flex items-center gap-2"><Check size={14} className="text-accent-glow shrink-0" /> AI journal prompts</li>
              <li className="flex items-center gap-2"><Check size={14} className="text-accent-glow shrink-0" /> Full analytics</li>
              <li className="flex items-center gap-2"><Check size={14} className="text-accent-glow shrink-0" /> Create &amp; join parties</li>
              <li className="flex items-center gap-2"><Check size={14} className="text-accent-glow shrink-0" /> Unlimited boss attacks</li>
            </ul>
            <button
              className="btn-primary w-full text-sm py-3 flex items-center justify-center gap-2 disabled:opacity-60"
              onClick={() => handlePurchase("awakened")}
              disabled={loading !== null}
            >
              {loading === "awakened" ? (
                <><Loader size={16} className="animate-spin" /> Opening payment…</>
              ) : (
                "Begin Your Awakening"
              )}
            </button>
          </div>

          {/* Shadow Monarch */}
          <div
            className="glass p-5 relative overflow-hidden flex flex-col gap-3"
            style={{ border: "1px solid rgba(245,158,11,0.5)" }}
          >
            <div
              className="absolute top-0 right-0 text-xs px-3 py-1 font-ui font-bold rounded-bl-lg rounded-tr-lg"
              style={{ background: "#F59E0B", color: "#000" }}
            >
              BEST VALUE
            </div>
            <div className="flex items-center gap-2 mt-2">
              <Crown size={18} className="text-gold" />
              <h3 className="font-display text-lg text-gold">Shadow Monarch</h3>
            </div>
            <div>
              <span className="font-mono text-3xl text-gold">
                {annual ? "₹240" : "₹399"}
              </span>
              <span className="text-text-muted text-sm ml-1">
                /{annual ? "mo*" : "mo"}
              </span>
              {annual && (
                <p className="text-text-muted text-xs mt-0.5">*billed as ₹2,880/year</p>
              )}
            </div>
            <ul className="space-y-1.5 text-sm font-ui text-text-secondary flex-1">
              <li className="flex items-center gap-2"><Check size={14} className="text-gold shrink-0" /> Everything in Awakened</li>
              <li className="flex items-center gap-2"><Check size={14} className="text-gold shrink-0" /> AI workout plan generator</li>
              <li className="flex items-center gap-2"><Check size={14} className="text-gold shrink-0" /> 1.5× XP boost on all actions</li>
              <li className="flex items-center gap-2"><Check size={14} className="text-gold shrink-0" /> Void Walker exclusive class</li>
              <li className="flex items-center gap-2"><Check size={14} className="text-gold shrink-0" /> Priority support</li>
            </ul>
            <button
              className="w-full text-sm py-3 rounded-full font-ui font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-60"
              style={{
                background: "linear-gradient(135deg, #F59E0B, #FCD34D)",
                color: "#000",
                boxShadow: "0 0 20px rgba(245,158,11,0.4)",
              }}
              onClick={() => handlePurchase("monarch")}
              disabled={loading !== null}
            >
              {loading === "monarch" ? (
                <><Loader size={16} className="animate-spin" /> Opening payment…</>
              ) : (
                "Claim the Throne"
              )}
            </button>
          </div>
        </div>

        {/* Feature comparison table */}
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-sm font-ui">
            <thead>
              <tr style={{ background: "rgba(255,255,255,0.03)" }}>
                <th className="text-left py-2.5 px-3 text-text-muted">Feature</th>
                <th className="text-center py-2.5 px-3 text-text-muted">Free</th>
                <th className="text-center py-2.5 px-3 text-accent-glow">Awakened</th>
                <th className="text-center py-2.5 px-3 text-gold">Monarch</th>
              </tr>
            </thead>
            <tbody>
              {FEATURES.map((f, i) => (
                <tr
                  key={f.name}
                  className="border-t border-border/40"
                  style={{ background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.01)" }}
                >
                  <td className="py-2.5 px-3 text-text-secondary">{f.name}</td>
                  <td className="py-2.5 px-3 text-center text-text-muted">{f.free}</td>
                  <td className="py-2.5 px-3 text-center text-accent-glow">{f.awakened}</td>
                  <td className="py-2.5 px-3 text-center text-gold">{f.monarch}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-center text-text-muted text-xs mt-4 font-ui">
          Secure payments via Razorpay · Cancel anytime · INR billing
        </p>
      </motion.div>
    </motion.div>
  );
};


// ─── PremiumGate ─────────────────────────────────────────────────────────────
interface PremiumGateProps {
  requiredTier: "awakened" | "monarch";
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export const PremiumGate = ({ requiredTier, children, fallback }: PremiumGateProps) => {
  const { profile } = useAuthContext();
  const { setShowPremiumModal } = useApp();

  const hasAccess = () => {
    if (!profile?.isPremium) return false;
    if (requiredTier === "awakened") return true;
    if (requiredTier === "monarch") return profile.premiumTier === "monarch";
    return false;
  };

  if (hasAccess()) return <>{children}</>;

  if (fallback) return <>{fallback}</>;

  return (
    <div className="relative">
      <div style={{ filter: "blur(4px)", pointerEvents: "none", userSelect: "none" }}>
        {children}
      </div>
      <div
        style={{
          position: "absolute", inset: 0,
          display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center",
          background: "rgba(8,8,15,0.85)",
          borderRadius: "12px",
        }}
      >
        <span style={{ fontSize: "28px" }}>
          {requiredTier === "monarch" ? "👑" : "⚡"}
        </span>
        <p style={{ color: requiredTier === "monarch" ? "#F59E0B" : "#A855F7", fontFamily: "Orbitron", fontSize: "13px", marginTop: "8px", textAlign: "center" }}>
          {requiredTier === "monarch" ? "Shadow Monarch Exclusive" : "Awakened Feature"}
        </p>
        <button
          onClick={() => setShowPremiumModal(true)}
          className="btn-primary"
          style={{ marginTop: "12px", fontSize: "12px", padding: "8px 20px" }}
        >
          Unlock Now
        </button>
      </div>
    </div>
  );
};
