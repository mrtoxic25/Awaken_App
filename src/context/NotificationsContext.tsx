import {
  createContext,
  useContext,
  useState,
  useCallback,
  ReactNode,
  useEffect,
} from "react";

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: "quest" | "achievement" | "milestone" | "reminder" | "system";
  icon: string;
  createdAt: number;
  read: boolean;
  actionUrl?: string;
}

interface NotificationsContextType {
  notifications: Notification[];
  unreadCount: number;
  addNotification: (
    title: string,
    message: string,
    type: Notification["type"],
    icon: string,
    actionUrl?: string
  ) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearNotifications: () => void;
  removeNotification: (id: string) => void;
}

const NotificationsContext = createContext<NotificationsContextType | null>(null);

export const useNotifications = () => {
  const context = useContext(NotificationsContext);
  if (!context) {
    throw new Error("useNotifications must be used within NotificationsProvider");
  }
  return context;
};

export const NotificationsProvider = ({ children }: { children: ReactNode }) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  // Load notifications from sessionStorage on mount (ephemeral, resets on page refresh)
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem("awaken-notifications");
      if (stored) {
        const parsed = JSON.parse(stored);
        // Filter out expired notifications (older than 1 hour)
        const oneHourAgo = Date.now() - 60 * 60 * 1000;
        const recent = parsed.filter((n: Notification) => n.createdAt > oneHourAgo);
        setNotifications(recent);
      }
    } catch (e) {
      // Ignore parsing errors
    }
  }, []);

  // Save notifications to sessionStorage whenever they change
  useEffect(() => {
    try {
      sessionStorage.setItem("awaken-notifications", JSON.stringify(notifications));
    } catch (e) {
      // Ignore storage errors
    }
  }, [notifications]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const addNotification = useCallback(
    (
      title: string,
      message: string,
      type: Notification["type"],
      icon: string,
      actionUrl?: string
    ) => {
      const id = Date.now().toString();
      const notification: Notification = {
        id,
        title,
        message,
        type,
        icon,
        createdAt: Date.now(),
        read: false,
        actionUrl,
      };
      setNotifications((prev) => [notification, ...prev]);
    },
    []
  );

  const markAsRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const removeNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  return (
    <NotificationsContext.Provider
      value={{
        notifications,
        unreadCount,
        addNotification,
        markAsRead,
        markAllAsRead,
        clearNotifications,
        removeNotification,
      }}
    >
      {children}
    </NotificationsContext.Provider>
  );
};
