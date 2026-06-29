import { motion, AnimatePresence } from "framer-motion";

interface XPFloatProps {
  amount: number;
  x?: number;
  y?: number;
}

export const XPFloat = ({ amount, x = 50, y = 50 }: XPFloatProps) => {
  return (
    <motion.div
      initial={{ opacity: 1, y: 0, scale: 1 }}
      animate={{ opacity: 0, y: -60, scale: 1.2 }}
      transition={{ duration: 1.2, ease: "easeOut" }}
      className="fixed z-[9999] pointer-events-none font-ui font-bold text-gold text-lg"
      style={{ left: `${x}%`, top: `${y}%`, transform: "translateX(-50%)" }}
    >
      +{amount} XP ⚡
    </motion.div>
  );
};

export const XPFloatContainer = ({
  floats,
}: {
  floats: { id: string; amount: number; x: number; y: number }[];
}) => (
  <AnimatePresence>
    {floats.map((f) => (
      <XPFloat key={f.id} amount={f.amount} x={f.x} y={f.y} />
    ))}
  </AnimatePresence>
);
