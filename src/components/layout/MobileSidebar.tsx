import { useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Scroll,
  User,
  Dumbbell,
  Repeat,
  BookOpen,
  Trophy,
  Award,
  Users,
  Swords,
  BarChart3,
  Salad,
  Settings,
  Crown,
  LogOut,
  Menu,
  Bell,
  X,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useApp } from "../../context/AppContext";
import { useNotifications } from "../../context/NotificationsContext";
import { xpForLevel } from "../../lib/demoData";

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
  { to: "/boss-battle", icon: Swords, label: "Boss Battle" },
  { to: "/progress", icon: BarChart3, label: "Progress" },
  { to: "/diet-plan", icon: Salad, label: "Diet Plan" },
  { to: "/settings", icon: Settings, label: "Settings" },
];

export const MobileHeader = () => {
  const { profile } = useAuth();
  const { setShowSidebar, setShowNotificationsModal } = useApp();
  const { unreadCount } = useNotifications();
  const xpNeeded = xpForLevel(profile?.level || 1);
  const xpProgress = profile ? ((profile.totalXP % xpNeeded) / xpNeeded) * 100 : 0;

  return (
    <header className="md:hidden fixed top-0 left-0 right-0 z-50 h-[60px] bg-[var(--bg-surface)] border-b border-[var(--bg-border)] flex items-center justify-between px-4">
      <button
        onClick={() => setShowSidebar(true)}
        className="p-2 rounded-lg hover:bg-[var(--bg-elevated)] transition-colors"
      >
        <Menu size={24} className="text-white" />
      </button>

      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <svg width="18" height="18" viewBox="0 0 20 20">
          <polygon points="10,2 18,17 2,17" 
            fill="none" stroke="#A855F7" strokeWidth="1.5"/>
          <polygon points="10,6 15,15 5,15" 
            fill="#7C3AED" opacity="0.7"/>
          <circle cx="10" cy="12" r="2" fill="#F59E0B"/>
        </svg>
        <span style={{
          fontFamily: 'Orbitron, sans-serif',
          fontWeight: 900,
          fontSize: '18px',
          letterSpacing: '0.2em',
          background: 'linear-gradient(135deg, #A855F7, #7C3AED, #F59E0B)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          filter: 'drop-shadow(0 0 10px rgba(168,85,247,0.5))'
        }}>AWAKEN</span>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1 px-3 py-1 rounded-full bg-[rgba(245,158,11,0.2)] border border-[rgba(245,158,11,0.4)]">
          <span className="text-[#F59E0B] font-display text-sm font-bold">{profile?.totalXP || 0}</span>
          <span className="text-[#F59E0B] text-xs font-ui">XP</span>
        </div>
        <button 
          onClick={() => setShowNotificationsModal(true)}
          className="p-2 rounded-lg relative hover:bg-[var(--bg-elevated)] transition-colors"
        >
          <Bell size={20} className="text-white" />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full animate-pulse" />
          )}
        </button>
      </div>
    </header>
  );
};

export const MobileSidebar = () => {
  const { isOpen, setShowSidebar } = useApp();
  const { profile, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const xpNeeded = xpForLevel(profile?.level || 1);
  const xpProgress = profile ? ((profile.totalXP % xpNeeded) / xpNeeded) * 100 : 0;

  const handleNav = (to: string) => {
    navigate(to);
    setShowSidebar(false);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.6 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black z-[60]"
            onClick={() => setShowSidebar(false)}
          />
          <motion.aside
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="fixed left-0 top-0 h-full w-[280px] bg-[var(--bg-surface)] z-[70] flex flex-col"
          >
            <div className="flex items-center justify-between p-4 border-b border-[var(--bg-border)]">
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <svg width="18" height="18" viewBox="0 0 20 20">
                  <polygon points="10,2 18,17 2,17" 
                    fill="none" stroke="#A855F7" strokeWidth="1.5"/>
                  <polygon points="10,6 15,15 5,15" 
                    fill="#7C3AED" opacity="0.7"/>
                  <circle cx="10" cy="12" r="2" fill="#F59E0B"/>
                </svg>
                <span style={{
                  fontFamily: 'Orbitron, sans-serif',
                  fontWeight: 900,
                  fontSize: '18px',
                  letterSpacing: '0.2em',
                  background: 'linear-gradient(135deg, #A855F7, #7C3AED, #F59E0B)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                  filter: 'drop-shadow(0 0 10px rgba(168,85,247,0.5))'
                }}>AWAKEN</span>
              </div>
              <button
                onClick={() => setShowSidebar(false)}
                className="p-2 rounded-lg hover:bg-[var(--bg-elevated)] transition-colors"
              >
                <X size={20} className="text-white" />
              </button>
            </div>

            <div className="p-4 border-b border-[var(--bg-border)]">
              <div className="flex items-center gap-3 mb-3">
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center font-display text-lg border-2"
                  style={{
                    borderColor: profile?.auraColor || "#7C3AED",
                    boxShadow: `0 0 16px ${profile?.auraColor || "#7C3AED"}60`,
                  }}
                >
                  {profile?.username?.[0]?.toUpperCase() || "?"}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-ui font-bold text-white text-base">{profile?.username || "Hunter"}</p>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-ui text-[var(--text-muted)]">{profile?.class || "Unclassified"}</span>
                    <span className="px-2 py-0.5 rounded-full bg-[rgba(124,58,237,0.2)] border border-[rgba(124,58,237,0.4)] text-[#A855F7] text-xs font-display">
                      Rank {profile?.rank || "E"}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs font-ui mb-1">
                <span className="text-[var(--text-muted)]">Level {profile?.level || 1}</span>
                <span className="text-[var(--text-muted)]">{Math.round(xpProgress)}%</span>
              </div>
              <div className="h-1.5 bg-[var(--bg-elevated)] rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#7C3AED] to-[#A855F7]"
                  style={{ width: `${xpProgress}%` }}
                />
              </div>
            </div>

            <nav className="flex-1 overflow-y-auto py-2">
              {navItems.map(({ to, icon: Icon, label }) => {
                const active = location.pathname === to;
                return (
                  <button
                    key={to}
                    onClick={() => handleNav(to)}
                    className={`w-full flex items-center gap-3 px-4 py-3 font-ui text-sm transition-all ${
                      active
                        ? "bg-[rgba(124,58,237,0.15)] text-white border-l-3 border-l-[#7C3AED]"
                        : "text-[var(--text-muted)] hover:text-white hover:bg-[var(--bg-elevated)]"
                    }`}
                    style={active ? { borderLeftWidth: "3px" } : undefined}
                  >
                    <Icon size={20} />
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="p-4 border-t border-[var(--bg-border)] space-y-3">
              {!profile?.isPremium && (
                <button
                  onClick={() => {
                    setShowSidebar(false);
                    // setShowPremiumModal(true); - will need to add this to AppContext
                  }}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-lg bg-gradient-to-r from-[#7C3AED] to-[#A855F7] text-white font-ui text-sm font-bold"
                >
                  <Crown size={16} />
                  Upgrade to Shadow Monarch
                </button>
              )}
              <button
                onClick={async () => {
                  await signOut();
                  setShowSidebar(false);
                }}
                className="w-full py-2 rounded-lg text-red-400 font-ui text-sm font-bold hover:bg-red-500/10 transition-colors"
              >
                Sign Out
              </button>
              <p className="text-center text-[var(--text-muted)] text-xs font-ui">v1.0.0</p>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};

export const QuickActionBar = () => {
  const location = useLocation();

  const quickActions = [
    { to: "/dashboard", icon: LayoutDashboard, label: "Home" },
    { to: "/quests", icon: Scroll, label: "Quests" },
    { to: "/workout", icon: Dumbbell, label: "Workout" },
    { to: "/habits", icon: Repeat, label: "Habits" },
    { to: "/journal", icon: BookOpen, label: "Journal" },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 h-[56px] bg-[var(--bg-surface)] border-t border-[var(--bg-border)] flex items-center justify-around px-2 pb-safe">
      {quickActions.map(({ to, icon: Icon, label }) => {
        const active = location.pathname === to;
        return (
          <NavLink
            key={to}
            to={to}
            className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg transition-all ${
              active ? "text-[#7C3AED]" : "text-[var(--text-muted)]"
            }`}
            style={active ? { filter: "drop-shadow(0 0 8px rgba(124,58,237,0.8))" } : undefined}
          >
            <Icon size={20} fill={active ? "currentColor" : "none"} />
            <span className="text-[10px] font-ui font-semibold">{label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
};
