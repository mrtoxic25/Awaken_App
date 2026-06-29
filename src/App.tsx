import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { AuthProvider, useAuthContext } from "./context/AuthContext";
import { AppProvider, useApp } from "./context/AppContext";
import { NotificationsProvider, useNotifications } from "./context/NotificationsContext";
import { Sidebar } from "./components/layout/Sidebar";
import { MobileHeader, MobileSidebar, QuickActionBar } from "./components/layout/MobileSidebar";
import { Toast } from "./components/common/Toast";
import { XPFloatContainer } from "./components/common/XPFloat";
import { LevelUpModal } from "./components/common/LevelUpModal";
import { PremiumModal } from "./components/common/PremiumModal";
import { NotificationsModal } from "./components/NotificationsModal";
import { SkeletonLoader } from "./components/common/SkeletonLoader";
import Auth from "./pages/Auth";
import Onboarding from "./pages/Onboarding";
import Dashboard from "./pages/Dashboard";
import Quests from "./pages/Quests";
import Character from "./pages/Character";
import Workout from "./pages/Workout";
import Habits from "./pages/Habits";
import Journal from "./pages/Journal";
import Leaderboard from "./pages/Leaderboard";
import Achievements from "./pages/Achievements";
import Party from "./pages/Party";
import BossBattle from "./pages/BossBattle";
import Settings from "./pages/Settings";
import DietPlan from "./pages/DietPlan";
import Progress from "./pages/Progress";
import { WifiOff } from "lucide-react";

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, profile, loading, isDemo } = useAuthContext();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-void">
        <SkeletonLoader className="h-8 w-48" />
      </div>
    );
  }

  // Not logged in and not demo → send to auth
  if (!user && !isDemo) {
    return <Navigate to="/auth" replace />;
  }

  // Logged in but profile hasn't loaded yet (undefined = still fetching)
  if ((user || isDemo) && profile === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-void">
        <SkeletonLoader className="h-8 w-48" />
      </div>
    );
  }

  // Logged in but profile doc is null (missing from Firestore — silent crash bug)
  if (user && !isDemo && profile === null) {
    return <Navigate to="/onboarding" replace />;
  }

  // Logged in, profile exists, but onboarding not done
  if ((user || isDemo) && profile && !profile.onboardingComplete && !isDemo) {
    return <Navigate to="/onboarding" replace />;
  }

  return <>{children}</>;
};

const AppLayout = ({ children }: { children: React.ReactNode }) => {
  const { isOffline } = useApp();

  return (
    <div className="min-h-screen bg-void">
      {isOffline && (
        <div className="fixed top-0 left-0 right-0 z-[9997] bg-gold/90 text-black text-center py-2 font-ui text-sm flex items-center justify-center gap-2">
          <WifiOff size={14} />
          You&apos;re offline — some features unavailable
        </div>
      )}
      <MobileHeader />
      <MobileSidebar />
      <Sidebar />
      <main className="md:ml-[260px] mt-[60px] md:mt-0 min-h-screen pb-[56px] md:pb-0">
        <div className="p-4 md:p-6 max-w-6xl mx-auto">{children}</div>
      </main>
      <QuickActionBar />
    </div>
  );
};

const AnimatedRoutes = () => {
  const location = useLocation();
  const { toasts, removeToast, xpFloats, levelUpData, dismissLevelUp, showPremiumModal, setShowPremiumModal, showNotificationsModal, setShowNotificationsModal } = useApp();

  return (
    <>
      <Toast toasts={toasts} onRemove={removeToast} />
      <XPFloatContainer floats={xpFloats} />
      {levelUpData && <LevelUpModal data={levelUpData} onDismiss={dismissLevelUp} />}
      {showPremiumModal && <PremiumModal onClose={() => setShowPremiumModal(false)} />}
      {showNotificationsModal && <NotificationsModal isOpen={showNotificationsModal} onClose={() => setShowNotificationsModal(false)} />}

      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route path="/auth" element={<Auth />} />
          <Route
            path="/onboarding"
            element={
              <ProtectedRoute>
                <Onboarding />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <Dashboard />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/quests"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <Quests />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/character"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <Character />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/workout"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <Workout />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/habits"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <Habits />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/journal"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <Journal />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/leaderboard"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <Leaderboard />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/achievements"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <Achievements />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/party"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <Party />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/boss-battle"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <BossBattle />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/settings"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <Settings />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/progress"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <Progress />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/diet-plan"
            element={
              <ProtectedRoute>
                <AppLayout>
                  <DietPlan />
                </AppLayout>
              </ProtectedRoute>
            }
          />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AnimatePresence>
    </>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <AppProvider>
        <NotificationsProvider>
          <AnimatedRoutes />
        </NotificationsProvider>
      </AppProvider>
    </AuthProvider>
  );
}
