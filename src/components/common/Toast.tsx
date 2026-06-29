import { motion, AnimatePresence } from "framer-motion";
import { X, CheckCircle, AlertCircle, Info, Trophy } from "lucide-react";

interface ToastItem {
  id: string;
  message: string;
  type: "success" | "error" | "info" | "achievement";
}

interface ToastProps {
  toasts: ToastItem[];
  onRemove: (id: string) => void;
}

const icons = {
  success: CheckCircle,
  error: AlertCircle,
  info: Info,
  achievement: Trophy,
};

const colors = {
  success: "border-success text-success",
  error: "border-danger text-danger",
  info: "border-accent text-accent-glow",
  achievement: "border-gold text-gold",
};

export const Toast = ({ toasts, onRemove }: ToastProps) => {
  return (
    <div className="fixed top-4 right-4 z-[9999] space-y-2 max-w-sm">
      <AnimatePresence>
        {toasts.map((toast) => {
          const Icon = icons[toast.type];
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, x: 100 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 100 }}
              className={`glass px-4 py-3 flex items-center gap-3 border-l-4 ${colors[toast.type]}`}
            >
              <Icon size={18} />
              <span className="font-ui text-sm flex-1">{toast.message}</span>
              <button onClick={() => onRemove(toast.id)} className="text-text-muted hover:text-white">
                <X size={14} />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
