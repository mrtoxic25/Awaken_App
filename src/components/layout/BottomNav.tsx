import { NavLink, useLocation } from "react-router-dom";
import { LayoutDashboard, Scroll, User, Repeat, BookOpen } from "lucide-react";

const tabs = [
  { to: "/dashboard", icon: LayoutDashboard, label: "Home" },
  { to: "/quests", icon: Scroll, label: "Quests" },
  { to: "/character", icon: User, label: "Hero" },
  { to: "/habits", icon: Repeat, label: "Habits" },
  { to: "/journal", icon: BookOpen, label: "Journal" },
];

export const BottomNav = () => {
  const location = useLocation();

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-surface/95 backdrop-blur-lg border-t border-border">
      <div className="flex justify-around items-center h-16 px-2">
        {tabs.map(({ to, icon: Icon, label }) => {
          const active = location.pathname === to;
          return (
            <NavLink
              key={to}
              to={to}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg transition-all ${
                active ? "text-accent-glow" : "text-text-muted"
              }`}
              style={
                active
                  ? { filter: "drop-shadow(0 0 8px rgba(168,85,247,0.8))" }
                  : undefined
              }
            >
              <Icon size={20} />
              <span className="text-[10px] font-ui font-semibold">{label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
};
