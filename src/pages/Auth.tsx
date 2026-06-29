import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import {
  auth,
  db,
  signInWithCredential,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from "../lib/firebase";
import { useAuth } from "../hooks/useAuth";
import { useApp } from "../context/AppContext";

const particles = Array.from({ length: 20 }, (_, i) => ({
  id: i,
  left: `${Math.random() * 100}%`,
  top: `${Math.random() * 100}%`,
  delay: `${Math.random() * 5}s`,
  duration: `${3 + Math.random() * 4}s`,
}));

declare global {
  interface Window {
    google?: any;
    recaptchaVerifier?: any;
  }
}

export default function Auth() {
  const [tab, setTab] = useState<"signin" | "signup" | "phone">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("+91");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [confirmationResult, setConfirmationResult] = useState<any>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { user, profile, loading: authLoading, enterDemoMode } = useAuth();
  const { showToast } = useApp();
  const googleButtonLabel = user?.displayName ? `Continue as ${user.displayName}` : "Choose Google Account";
  const googleButtonImage = user?.photoURL;

  useEffect(() => {
    if (!authLoading && user && profile?.onboardingComplete) {
      navigate("/dashboard");
    } else if (!authLoading && user && profile && !profile.onboardingComplete) {
      navigate("/onboarding");
    }
  }, [user, profile, authLoading, navigate]);

  useEffect(() => {
    const initOneTap = () => {
      if (!window.google?.accounts?.id) return;
      window.google.accounts.id.initialize({
        client_id: "994523541656-b3utdbdoera6kp7av46nrn9g95fo6r6o.apps.googleusercontent.com",
        callback: handleGoogleOneTap,
        auto_select: true,
        cancel_on_tap_outside: false,
      });
      window.google.accounts.id.prompt();
    };

    if (window.google?.accounts?.id) {
      initOneTap();
    } else {
      window.addEventListener("load", initOneTap);
      return () => window.removeEventListener("load", initOneTap);
    }
  }, []);

  const handleGoogleOneTap = async (response: { credential?: string }) => {
    if (!response?.credential) return;
    setLoading(true);
    try {
      const credential = GoogleAuthProvider.credential(response.credential);
      const cred = await signInWithCredential(auth, credential);
      const snap = await getDoc(doc(db, "users", cred.user.uid));
      if (!snap.exists()) {
        await setDoc(doc(db, "users", cred.user.uid), {
          uid: cred.user.uid,
          username: cred.user.displayName || "Hunter",
          email: cred.user.email,
          avatarUrl: cred.user.photoURL || "",
          class: "",
          rank: "E",
          level: 1,
          totalXP: 0,
          weeklyXP: 0,
          streak: 0,
          longestStreak: 0,
          isPremium: false,
          premiumTier: null,
          stats: { strength: 5, agility: 5, intelligence: 5, endurance: 5, vitality: 5, willpower: 5 },
          titles: [],
          onboardingComplete: false,
          createdAt: serverTimestamp(),
        });
        navigate("/onboarding");
      } else {
        await handleAuthSuccess(cred.user.uid, cred.user.email || "");
      }
    } catch (err: unknown) {
      console.error("Google One Tap error:", err);
      setError(err instanceof Error ? err.message : "Google sign-in failed");
    } finally {
      setLoading(false);
    }
  };

  const sendOTP = async () => {
    setError("");
    if (!phoneNumber.trim()) {
      setError("Enter a valid phone number");
      return;
    }

    setLoading(true);
    try {
      window.recaptchaVerifier = new RecaptchaVerifier(auth, "recaptcha-container", {
        size: "invisible",
      });
      const result = await signInWithPhoneNumber(auth, phoneNumber, window.recaptchaVerifier);
      setConfirmationResult(result);
      setOtpSent(true);
      showToast("OTP sent. Check your phone.", "success");
    } catch (err: unknown) {
      console.error("Send OTP error:", err);
      setError(err instanceof Error ? err.message : "Failed to send OTP");
    } finally {
      setLoading(false);
    }
  };

  const verifyOTP = async () => {
    setError("");
    if (!otp.trim() || !confirmationResult) {
      setError("Enter the OTP sent to your phone");
      return;
    }

    setLoading(true);
    try {
      const result = await confirmationResult.confirm(otp);
      const phoneUser = result.user;
      const snap = await getDoc(doc(db, "users", phoneUser.uid));
      if (!snap.exists()) {
        await setDoc(doc(db, "users", phoneUser.uid), {
          uid: phoneUser.uid,
          username: phoneUser.phoneNumber || "Hunter",
          email: phoneUser.email || "",
          avatarUrl: "",
          class: "",
          rank: "E",
          level: 1,
          totalXP: 0,
          weeklyXP: 0,
          streak: 0,
          longestStreak: 0,
          isPremium: false,
          premiumTier: null,
          stats: { strength: 5, agility: 5, intelligence: 5, endurance: 5, vitality: 5, willpower: 5 },
          titles: [],
          onboardingComplete: false,
          createdAt: serverTimestamp(),
        });
        navigate("/onboarding");
      } else {
        await handleAuthSuccess(phoneUser.uid, phoneUser.email || "");
      }
    } catch (err: unknown) {
      console.error("Verify OTP error:", err);
      setError(err instanceof Error ? err.message : "OTP verification failed");
    } finally {
      setLoading(false);
    }
  };

  const handleAuthSuccess = async (uid: string, emailAddr: string, displayName?: string) => {
    try {
      const userRef = doc(db, "users", uid);
      const snap = await getDoc(userRef);
      if (!snap.exists()) {
        navigate("/onboarding");
      } else {
        const data = snap.data();
        if (data.onboardingComplete) {
          navigate("/dashboard");
        } else {
          navigate("/onboarding");
        }
      }
    } catch (err) {
      console.error("Auth success handler error:", err);
      navigate("/dashboard");
    }
  };

  const handleSignIn = async () => {
    setError("");
    setLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      await handleAuthSuccess(cred.user.uid, cred.user.email || email);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async () => {
    setError("");
    if (!username.trim()) {
      setError("Username is required");
      return;
    }
    setLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await setDoc(doc(db, "users", cred.user.uid), {
        uid: cred.user.uid,
        username,
        email,
        avatarUrl: "",
        class: "",
        rank: "E",
        level: 1,
        totalXP: 0,
        weeklyXP: 0,
        streak: 0,
        longestStreak: 0,
        isPremium: false,
        premiumTier: null,
        stats: { strength: 5, agility: 5, intelligence: 5, endurance: 5, vitality: 5, willpower: 5 },
        titles: [],
        onboardingComplete: false,
        createdAt: serverTimestamp(),
      });
      navigate("/onboarding");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Sign up failed");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError("");
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({
        prompt: "select_account",
      });
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      const userDoc = await getDoc(doc(db, "users", user.uid));
      if (userDoc.exists()) {
        navigate("/dashboard");
      } else {
        navigate("/onboarding");
      }
    } catch (error: unknown) {
      console.error("Google sign in error:", error);
      showToast("Google sign in failed", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email) {
      setError("Enter your email first");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email);
      setError("");
      alert("Password reset email sent!");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Reset failed");
    }
  };

  const inputClass = (hasError: boolean) =>
    `w-full bg-elevated border rounded-lg px-4 py-3 text-white font-ui outline-none transition-colors ${
      hasError ? "border-danger" : "border-border focus:border-accent"
    }`;

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-void">
      {particles.map((p) => (
        <div
          key={p.id}
          className="absolute w-1 h-1 rounded-full bg-accent-glow"
          style={{
            left: p.left,
            top: p.top,
            animation: `particle-float ${p.duration} ease-in-out infinite`,
            animationDelay: p.delay,
          }}
        />
      ))}

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass w-full max-w-[420px] mx-4 p-8 relative z-10 border border-accent/30"
      >
        <div className="flex justify-center mb-4">
          <div className="w-14 h-14 rounded-2xl border border-accent/40 bg-gradient-to-br from-accent to-gold/80 shadow-[0_0_24px_rgba(124,58,237,0.35)] flex items-center justify-center">
            <span className="font-display text-xl tracking-[0.35em]">A</span>
          </div>
        </div>
        <h1 className="font-display text-4xl text-center glow-text mb-2">AWAKEN</h1>
        <p className="text-text-secondary text-center text-sm font-ui mb-8">
          Your journey to becoming ungovernable starts now.
        </p>

        <div className="flex mb-6 bg-elevated rounded-full p-1 overflow-x-auto">
          {(["signin", "signup", "phone"] as const).map((t) => (
            <button
              key={t}
              className={`flex-1 min-w-[100px] py-2 rounded-full font-ui font-bold text-sm transition-all ${
                tab === t ? "bg-accent text-white" : "text-text-secondary"
              }`}
              onClick={() => { setTab(t); setError(""); setOtpSent(false); setOtp(""); }}
            >
              {t === "signin" ? "Sign In" : t === "signup" ? "Create Account" : "📱 Phone"}
            </button>
          ))}
        </div>

        <div className="space-y-4">
          {tab === "signup" && (
            <div>
              <input
                type="text"
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className={inputClass(!!error && !username)}
              />
            </div>
          )}
          {tab === "phone" ? (
            <>
              <div className="flex gap-2">
                <select
                  value={phoneNumber.indexOf(" ") >= 0 ? phoneNumber.slice(0, phoneNumber.indexOf(" ")) : "+91"}
                  onChange={(e) => setPhoneNumber(`${e.target.value}`)}
                  className="w-32 bg-elevated border border-border rounded-lg px-4 py-3 text-white font-ui outline-none"
                >
                  <option value="+91">+91</option>
                  <option value="+1">+1</option>
                  <option value="+44">+44</option>
                  <option value="+61">+61</option>
                  <option value="+81">+81</option>
                </select>
                <input
                  type="tel"
                  placeholder="Phone number"
                  value={phoneNumber.replace(/^\+\d+\s*/, "")}
                  onChange={(e) => setPhoneNumber(`${phoneNumber.split(" ")[0] || "+91"} ${e.target.value.replace(/\D/g, "")}`)}
                  className={inputClass(!!error)}
                />
              </div>
              {otpSent && (
                <div>
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="Enter 6-digit OTP"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                    className={inputClass(!!error)}
                  />
                </div>
              )}
            </>
          ) : (
            <>
              <div>
                <input
                  type="email"
                  placeholder="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClass(!!error)}
                />
              </div>
              <div>
                <input
                  type="password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={inputClass(!!error)}
                />
              </div>
            </>
          )}

          {error && <p className="text-danger text-sm font-ui">{error}</p>}

          <button
            className="btn-primary w-full"
            onClick={tab === "phone" ? (otpSent ? verifyOTP : sendOTP) : tab === "signin" ? handleSignIn : handleSignUp}
            disabled={loading}
          >
            {loading
              ? "..."
              : tab === "phone"
              ? otpSent
                ? "Verify & Enter"
                : "Send OTP"
              : tab === "signin"
              ? "Enter the Realm"
              : "Begin Awakening"}
          </button>

          {tab === "signin" && (
            <button
              className="text-text-secondary text-sm font-ui hover:text-accent-glow w-full text-center"
              onClick={handleForgotPassword}
            >
              Forgot password?
            </button>
          )}

          <div id="recaptcha-container" className="h-0 w-0 overflow-hidden" />

          <div className="flex items-center gap-3 my-2">
            <div className="flex-1 h-px bg-border" />
            <span className="text-text-muted text-xs font-ui">OR</span>
            <div className="flex-1 h-px bg-border" />
          </div>

          <button
            className="w-full rounded-full bg-white/10 border border-white/15 backdrop-blur-xl px-4 py-3 text-left text-white transition hover:bg-white/15 flex items-center gap-3"
            onClick={handleGoogleSignIn}
            disabled={loading}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white overflow-hidden">
              {googleButtonImage ? (
                <img src={googleButtonImage} alt="Google account" className="h-full w-full object-cover" />
              ) : (
                <span className="text-lg font-bold text-google">G</span>
              )}
            </div>
            <div className="flex-1">
              <span className="block text-sm font-semibold">{googleButtonLabel}</span>
              <span className="block text-xs text-text-secondary">Choose Google Account</span>
            </div>
          </button>

          <button
            className="text-text-muted text-xs font-ui hover:text-accent-glow w-full text-center mt-2"
            onClick={() => {
              enterDemoMode();
              navigate("/dashboard");
            }}
          >
            Try Demo Mode →
          </button>
        </div>
      </motion.div>
    </div>
  );
}
