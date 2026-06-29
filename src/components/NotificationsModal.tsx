import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, X, Check } from "lucide-react";
import { useNotifications } from "../context/NotificationsContext";
import { useNavigate } from "react-router-dom";

interface NotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NotificationsModal = ({
  isOpen,
  onClose,
}: NotificationsModalProps) => {
  const { notifications, unreadCount, markAsRead, markAllAsRead, clearNotifications } =
    useNotifications();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<"all" | "unread">("unread");

  const filtered = notifications.filter(
    (n) => filter === "all" || !n.read
  );

  const handleNotificationClick = (notification: typeof notifications[0]) => {
    markAsRead(notification.id);
    if (notification.actionUrl) {
      navigate(notification.actionUrl);
      onClose();
    }
  };

  const getTypeIcon = (type: string): string => {
    const iconMap: Record<string, string> = {
      quest: "📜",
      achievement: "🏆",
      milestone: "🎯",
      reminder: "🔔",
      system: "⚙️",
    };
    return iconMap[type] || "📢";
  };

  const getTypeColor = (
    type: string
  ): "text-blue-400" | "text-yellow-400" | "text-purple-400" | "text-green-400" => {
    const colorMap: Record<string, any> = {
      quest: "text-blue-400",
      achievement: "text-yellow-400",
      milestone: "text-purple-400",
      reminder: "text-green-400",
      system: "text-gray-400",
    };
    return colorMap[type] || "text-gray-400";
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-start justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.6 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black"
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            initial={{ x: 400, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 400, opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="relative h-full w-full max-w-md bg-[var(--bg-surface)] border-l border-[var(--bg-border)] flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-[var(--bg-border)]">
              <div className="flex items-center gap-2">
                <Bell size={20} className="text-[#A855F7]" />
                <h2 className="text-lg font-display font-bold text-white">
                  Notifications
                </h2>
                {unreadCount > 0 && (
                  <span className="ml-auto px-2 py-1 rounded-full bg-red-500/20 text-red-400 text-xs font-bold">
                    {unreadCount}
                  </span>
                )}
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-lg hover:bg-[var(--bg-elevated)] transition-colors"
              >
                <X size={20} className="text-white" />
              </button>
            </div>

            {/* Filter Tabs */}
            <div className="flex gap-2 px-4 pt-3 border-b border-[var(--bg-border)]">
              <button
                onClick={() => setFilter("unread")}
                className={`px-3 py-2 rounded-lg text-sm font-ui transition-all ${
                  filter === "unread"
                    ? "bg-[#7C3AED] text-white"
                    : "text-[var(--text-muted)] hover:text-white"
                }`}
              >
                Unread ({unreadCount})
              </button>
              <button
                onClick={() => setFilter("all")}
                className={`px-3 py-2 rounded-lg text-sm font-ui transition-all ${
                  filter === "all"
                    ? "bg-[#7C3AED] text-white"
                    : "text-[var(--text-muted)] hover:text-white"
                }`}
              >
                All
              </button>
            </div>

            {/* Notifications List */}
            <div className="flex-1 overflow-y-auto">
              {filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full gap-3 py-8 px-4">
                  <Bell size={32} className="text-[var(--text-muted)] opacity-50" />
                  <p className="text-center text-[var(--text-muted)] font-ui">
                    {filter === "unread"
                      ? "No unread notifications"
                      : "No notifications yet"}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[var(--bg-border)]">
                  {filtered.map((notification) => (
                    <motion.div
                      key={notification.id}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      className={`p-4 cursor-pointer transition-all hover:bg-[var(--bg-elevated)] ${
                        !notification.read ? "bg-[rgba(168,85,247,0.1)]" : ""
                      }`}
                      onClick={() => handleNotificationClick(notification)}
                    >
                      <div className="flex items-start gap-3">
                        <span className="text-2xl mt-1">
                          {notification.icon || getTypeIcon(notification.type)}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-ui font-bold text-white truncate">
                              {notification.title}
                            </h3>
                            <span
                              className={`text-xs font-display px-2 py-0.5 rounded-full ${getTypeColor(
                                notification.type
                              )}`}
                            >
                              {notification.type}
                            </span>
                          </div>
                          <p className="text-sm text-[var(--text-muted)] line-clamp-2 mb-2">
                            {notification.message}
                          </p>
                          <time className="text-xs text-[var(--text-muted)]">
                            {formatTime(notification.createdAt)}
                          </time>
                        </div>
                        {!notification.read && (
                          <div className="w-2 h-2 rounded-full bg-[#A855F7] flex-shrink-0 mt-2" />
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer Actions */}
            {notifications.length > 0 && (
              <div className="flex gap-2 p-4 border-t border-[var(--bg-border)]">
                {unreadCount > 0 && (
                  <button
                    onClick={markAllAsRead}
                    className="flex-1 px-3 py-2 rounded-lg bg-[#7C3AED] text-white text-sm font-ui hover:bg-[#6D28D9] transition-colors flex items-center justify-center gap-2"
                  >
                    <Check size={16} />
                    Mark all as read
                  </button>
                )}
                <button
                  onClick={clearNotifications}
                  className="flex-1 px-3 py-2 rounded-lg bg-red-500/10 text-red-400 text-sm font-ui hover:bg-red-500/20 transition-colors"
                >
                  Clear all
                </button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

/** Format notification timestamp relative to now */
const formatTime = (timestamp: number): string => {
  const now = Date.now();
  const diff = now - timestamp;
  const minutes = Math.floor(diff / (1000 * 60));
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;

  const date = new Date(timestamp);
  return date.toLocaleDateString();
};
