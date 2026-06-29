import { motion } from "framer-motion";
import { STAT_LABELS } from "../../lib/demoData";

interface LevelUpModalProps {
  data: { newLevel: number; statGains: Record<string, number> };
  onDismiss: () => void;
}

export const LevelUpModal = ({ data, onDismiss }: LevelUpModalProps) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/90"
      onClick={onDismiss}
    >
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", damping: 15 }}
        className="text-center p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <svg className="w-64 h-64 mx-auto mb-4" viewBox="0 0 200 200">
          {[...Array(12)].map((_, i) => (
            <motion.line
              key={i}
              x1="100"
              y1="100"
              x2={100 + 80 * Math.cos((i * 30 * Math.PI) / 180)}
              y2={100 + 80 * Math.sin((i * 30 * Math.PI) / 180)}
              stroke="#A855F7"
              strokeWidth="2"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ delay: i * 0.05, duration: 0.5 }}
            />
          ))}
        </svg>
        <motion.h1
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.3, type: "spring" }}
          className="font-display text-5xl glow-text text-accent-glow mb-2"
        >
          LEVEL UP
        </motion.h1>
        <p className="font-ui text-2xl text-gold mb-6">Level {data.newLevel}</p>
        <div className="space-y-2 mb-8">
          {Object.entries(data.statGains).map(([stat, gain]) => (
            <div key={stat} className="flex justify-between font-ui text-lg">
              <span className="text-text-secondary">{STAT_LABELS[stat] || stat}</span>
              <span className="text-success">+{gain}</span>
            </div>
          ))}
        </div>
        <button className="btn-primary" onClick={onDismiss}>
          CONTINUE
        </button>
      </motion.div>
    </motion.div>
  );
};
