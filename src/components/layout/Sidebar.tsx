import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Scroll,
  User,
  Repeat,
  BookOpen,
  Dumbbell,
  Trophy,
  Award,
  Users,
  Swords,
  BarChart3,
  Salad,
  Settings,
  Crown,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useApp } from "../../context/AppContext";

const navItems = [
  { to: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/quests", icon: Scroll, label: "Quests" },
  { to: "/character", icon: User, label: "Character" },
  { to: "/workout", icon: Dumbbell, label: "Workout" },
  { to: "/habits", icon: Repeat, label: "Habits" },
  { to: "/journal", icon: BookOpen, label: "Journal" },
  { to: "/leaderboard", icon: Trophy, label: "Leaderboard" },
  { to: "/achievements", icon: Award, label: "Achievements" },
  { to: "/party", icon: Users, label: "Party" },
  { to: "/boss-battle", icon: Swords, label: "Boss Raid" },
  { to: "/progress", icon: BarChart3, label: "Progress" },
  { to: "/diet-plan", icon: Salad, label: "Diet Plan" },
  { to: "/settings", icon: Settings, label: "Settings" },
];

export const Sidebar = () => {
  const { profile } = useAuth();
  const { setShowPremiumModal } = useApp();
  const location = useLocation();

  return (
    <aside className="hidden md:flex flex-col fixed left-0 top-0 h-screen w-[260px] bg-surface border-r border-border z-40">
      <div className="p-6 border-b border-border">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <svg width="20" height="20" viewBox="0 0 20 20">
            <polygon points="10,2 18,17 2,17" 
              fill="none" stroke="#A855F7" strokeWidth="1.5"/>
            <polygon points="10,6 15,15 5,15" 
              fill="#7C3AED" opacity="0.7"/>
            <circle cx="10" cy="12" r="2" fill="#F59E0B"/>
          </svg>
          <span style={{
            fontFamily: 'Orbitron, sans-serif',
            fontWeight: 900,
            fontSize: '20px',
            letterSpacing: '0.2em',
            background: 'linear-gradient(135deg, #A855F7, #7C3AED, #F59E0B)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            filter: 'drop-shadow(0 0 10px rgba(168,85,247,0.5))'
          }}>AWAKEN</span>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {navItems.map(({ to, icon: Icon, label }) => {
          const active = location.pathname === to;
          return (
            <NavLink
              key={to}
              to={to}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-ui text-sm transition-all ${
                active
                  ? "bg-accent/20 text-accent-glow border border-accent/30"
                  : "text-text-secondary hover:text-white hover:bg-elevated"
              }`}
            >
              <Icon size={18} />
              {label}
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
};
