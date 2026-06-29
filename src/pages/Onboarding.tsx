import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../hooks/useAuth";
import { useApp } from "../context/AppContext";
import { doc, setDoc, db, serverTimestamp, addDoc, collection } from "../lib/firebase";
import {
  CLASSES,
  TRAINING_GOALS,
  AURA_COLORS,
} from "../lib/demoData";

const STARTER_QUESTS: Record<string, string[]> = {
  "Build Strength": ["Morning Push Session", "Protein Goal Hit", "Deadlift PR Attempt"],
  "Improve Speed": ["Sprint Intervals", "Agility Ladder Drills", "5km Tempo Run"],
  "Sharpen Mind": ["Read 30 Minutes", "Learn Something New", "Meditation 10 Min"],
  "Better Health": ["Drink 3L Water", "Sleep by 11PM", "Walk 10k Steps"],
  "Inner Discipline": ["Cold Shower", "No Social Media Before 9AM", "Journal Entry"],
  "Build Consistency": ["Complete All Daily Quests", "Morning Ritual", "Evening Review"],
};

export default function Onboarding() {
  const [step, setStep] = useState(0);
  const [username, setUsername] = useState("");
  const [auraColor, setAuraColor] = useState(AURA_COLORS[0]);
  const [goals, setGoals] = useState<string[]>([]);
  const [selectedQuests, setSelectedQuests] = useState<string[]>([]);
  const [revealedClass, setRevealedClass] = useState<(typeof CLASSES)[0] | null>(null);
  const [dietData, setDietData] = useState({
    weight: "",
    targetWeight: "",
    height: "",
    age: "",
    gender: "",
    activityLevel: "",
    goal: "",
    preference: [] as string[],
  });
  const { user, isDemo, updateProfile } = useAuth();
  const { showToast } = useApp();
  const navigate = useNavigate();

  const toggleGoal = (g: string) => {
    setGoals((prev) =>
      prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]
    );
  };

  const availableQuests = goals.flatMap((g) => STARTER_QUESTS[g] || []).slice(0, 9);

  const pickClass = () => {
    const statMap: Record<string, number> = {
      strength: goals.includes("Build Strength") ? 3 : 0,
      agility: goals.includes("Improve Speed") ? 3 : 0,
      intelligence: goals.includes("Sharpen Mind") ? 3 : 0,
      vitality: goals.includes("Better Health") ? 3 : 0,
      willpower: goals.includes("Inner Discipline") ? 3 : 0,
      endurance: goals.includes("Build Consistency") ? 3 : 0,
    };
    const sorted = Object.entries(statMap).sort((a, b) => b[1] - a[1]);
    const top = sorted[0][0];
    const second = sorted[1][0];
    const match = CLASSES.find(
      (c) =>
        !c.premium &&
        c.dominant.includes(top) &&
        (c.dominant.length === 1 || c.dominant.includes(second))
    );
    return match || CLASSES[0];
  };

  const calculateNutrition = (
    weight: number,
    height: number,
    age: number,
    gender: string,
    activityLevel: string,
    goal: string
  ) => {
    const bmr =
      gender === "Male"
        ? 88.362 + 13.397 * weight + 4.799 * height - 5.677 * age
        : 447.593 + 9.247 * weight + 3.098 * height - 4.33 * age;

    const multipliers: Record<string, number> = {
      "Sedentary": 1.2,
      "Lightly Active": 1.375,
      "Moderately Active": 1.55,
      "Very Active": 1.725,
    };

    const tdee = bmr * (multipliers[activityLevel] || 1.55);

    const calories =
      goal === "Cut"
        ? Math.round(tdee - 400)
        : goal === "Bulk"
        ? Math.round(tdee + 300)
        : Math.round(tdee);

    return {
      calories,
      protein: Math.round(weight * 2.2),
      carbs: Math.round((calories * 0.4) / 4),
      fats: Math.round((calories * 0.3) / 9),
      water: Math.round(weight * 0.033 * 1000),
    };
  };

  const getClassStats = (className: string) => {
    switch (className) {
      case "Shadow Assassin":
        return { strength: 16, agility: 18, intelligence: 10, endurance: 12, vitality: 10, willpower: 10 };
      case "Iron Juggernaut":
        return { strength: 20, agility: 10, intelligence: 10, endurance: 18, vitality: 14, willpower: 10 };
      case "Arcane Scholar":
        return { strength: 10, agility: 11, intelligence: 20, endurance: 10, vitality: 10, willpower: 18 };
      case "Primal Berserker":
        return { strength: 19, agility: 17, intelligence: 10, endurance: 13, vitality: 10, willpower: 10 };
      case "Ethereal Monk":
        return { strength: 10, agility: 10, intelligence: 14, endurance: 10, vitality: 18, willpower: 19 };
      case "Storm Ranger":
        return { strength: 13, agility: 18, intelligence: 10, endurance: 17, vitality: 10, willpower: 10 };
      default:
        return { strength: 16, agility: 18, intelligence: 10, endurance: 12, vitality: 10, willpower: 10 };
    }
  };

  const getGoalStatBoosts = (goals: string[]) => {
    const boosts = {
      strength: 0,
      agility: 0,
      intelligence: 0,
      endurance: 0,
      vitality: 0,
      willpower: 0,
    };
    if (goals.includes("Build Strength")) boosts.strength += 3;
    if (goals.includes("Improve Speed")) boosts.agility += 3;
    if (goals.includes("Sharpen Mind")) boosts.intelligence += 3;
    if (goals.includes("Better Health")) boosts.vitality += 3;
    if (goals.includes("Inner Discipline")) boosts.willpower += 3;
    if (goals.includes("Build Consistency")) boosts.endurance += 3;
    return boosts;
  };

  const seedChosenQuests = async (uid: string) => {
    const QUEST_DETAILS: Record<string, { category: string; xpReward: number; difficulty: string }> = {
      "Morning Push Session": { category: "Fitness", xpReward: 150, difficulty: "B" },
      "Protein Goal Hit": { category: "Nutrition", xpReward: 75, difficulty: "D" },
      "Deadlift PR Attempt": { category: "Fitness", xpReward: 200, difficulty: "A" },
      "Sprint Intervals": { category: "Fitness", xpReward: 120, difficulty: "C" },
      "Agility Ladder Drills": { category: "Fitness", xpReward: 100, difficulty: "C" },
      "5km Tempo Run": { category: "Fitness", xpReward: 130, difficulty: "B" },
      "Read 30 Minutes": { category: "Mind", xpReward: 75, difficulty: "D" },
      "Learn Something New": { category: "Mind", xpReward: 80, difficulty: "D" },
      "Meditation 10 Min": { category: "Mind", xpReward: 80, difficulty: "D" },
      "Drink 3L Water": { category: "Nutrition", xpReward: 50, difficulty: "E" },
      "Sleep by 11PM": { category: "Sleep", xpReward: 60, difficulty: "D" },
      "Walk 10k Steps": { category: "Fitness", xpReward: 90, difficulty: "D" },
      "Cold Shower": { category: "Fitness", xpReward: 100, difficulty: "C" },
      "No Social Media Before 9AM": { category: "Mind", xpReward: 75, difficulty: "C" },
      "Journal Entry": { category: "Mind", xpReward: 60, difficulty: "E" },
      "Complete All Daily Quests": { category: "Fitness", xpReward: 200, difficulty: "B" },
      "Morning Ritual": { category: "Fitness", xpReward: 100, difficulty: "C" },
      "Evening Review": { category: "Mind", xpReward: 70, difficulty: "D" },
    };

    for (const questTitle of selectedQuests) {
      const details = QUEST_DETAILS[questTitle] || { category: "Fitness", xpReward: 100, difficulty: "C" };
      await addDoc(collection(db, "quests"), {
        title: questTitle,
        category: details.category,
        xpReward: details.xpReward,
        difficulty: details.difficulty,
        type: "daily",
        completed: false,
        completedAt: null,
        userId: uid,
        createdAt: serverTimestamp(),
      });
    }
  };

  const handleComplete = async () => {
    const chosenClass = revealedClass || pickClass();
    try {
      const nutrition = calculateNutrition(
        parseFloat(dietData.weight) || 70,
        parseFloat(dietData.height) || 175,
        parseFloat(dietData.age) || 25,
        dietData.gender || "Male",
        dietData.activityLevel || "Moderately Active",
        dietData.goal || "Maintain"
      );

      const baseStats = getClassStats(chosenClass.name);
      const goalBoosts = getGoalStatBoosts(goals);
      const finalStats = {
        strength: baseStats.strength + goalBoosts.strength,
        agility: baseStats.agility + goalBoosts.agility,
        intelligence: baseStats.intelligence + goalBoosts.intelligence,
        endurance: baseStats.endurance + goalBoosts.endurance,
        vitality: baseStats.vitality + goalBoosts.vitality,
        willpower: baseStats.willpower + goalBoosts.willpower,
      };

      const profileData = {
        username: username || "Hunter",
        auraColor,
        class: chosenClass.name,
        rank: "E",
        level: 1,
        totalXP: 0,
        weeklyXP: 0,
        streak: 0,
        longestStreak: 0,
        isPremium: false,
        premiumTier: null,
        stats: finalStats,
        titles: ["The Awakened"],
        selectedQuests,
        trainingGoals: goals,
        dietData,
        onboardingComplete: true,
        nutrition: {
          weight: parseFloat(dietData.weight) || 70,
          targetWeight: parseFloat(dietData.targetWeight) || 70,
          height: parseFloat(dietData.height) || 175,
          age: parseFloat(dietData.age) || 25,
          gender: dietData.gender || "Male",
          activityLevel: dietData.activityLevel || "Moderately Active",
          goal: dietData.goal || "Maintain",
          preference: dietData.preference,
          dailyCalories: nutrition.calories,
          macros: {
            protein: nutrition.protein,
            carbs: nutrition.carbs,
            fats: nutrition.fats,
          },
          water: nutrition.water,
        },
      };

      if (user && !isDemo) {
        await setDoc(
          doc(db, "users", user.uid),
          { ...profileData, uid: user.uid, email: user.email, updatedAt: serverTimestamp() },
          { merge: true }
        );
        await seedChosenQuests(user.uid);
      }
      await updateProfile(profileData);
      showToast("Your awakening begins!", "success");
      navigate("/dashboard");
    } catch (error) {
      console.error("Onboarding complete error:", error);
      showToast("Failed to save profile", "error");
    }
  };

  const nextStep = () => {
    if (step === 3) {
      setRevealedClass(pickClass());
    }
    setStep((s) => s + 1);
  };

  const toggleDietPreference = (pref: string) => {
    setDietData((prev) => ({
      ...prev,
      preference: prev.preference.includes(pref)
        ? prev.preference.filter((p) => p !== pref)
        : [...prev.preference, pref],
    }));
  };

  const isDietStepValid = () => {
    return (
      dietData.weight &&
      dietData.targetWeight &&
      dietData.height &&
      dietData.age &&
      dietData.gender &&
      dietData.activityLevel &&
      dietData.goal
    );
  };

  return (
    <div className="min-h-screen bg-void flex items-center justify-center p-4">
      <AnimatePresence mode="wait">
        {step === 0 && (
          <motion.div
            key="s0"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="text-center max-w-md"
          >
            <motion.h1
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ repeat: Infinity, duration: 2 }}
              className="font-display text-6xl glow-text mb-6"
            >
              AWAKEN
            </motion.h1>
            <p className="font-ui text-xl text-text-secondary mb-8">
              You were not built to be ordinary.
            </p>
            <button className="btn-primary" onClick={nextStep}>I&apos;m Ready</button>
          </motion.div>
        )}

        {step === 1 && (
          <motion.div key="s1" initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }} className="max-w-md w-full">
            <h2 className="font-display text-2xl mb-6 text-center">What shall we call you, Hunter?</h2>
            <input
              type="text"
              placeholder="Enter your name"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-elevated border border-border rounded-lg px-4 py-3 text-white font-ui mb-6 outline-none focus:border-accent"
            />
            <p className="font-ui text-text-secondary mb-3">Choose your aura</p>
            <div className="flex gap-3 justify-center mb-8">
              {AURA_COLORS.map((c) => (
                <button
                  key={c}
                  className={`w-10 h-10 rounded-full transition-all ${auraColor === c ? "ring-2 ring-white scale-110" : ""}`}
                  style={{ backgroundColor: c, boxShadow: `0 0 12px ${c}60` }}
                  onClick={() => setAuraColor(c)}
                />
              ))}
            </div>
            <button className="btn-primary w-full" onClick={nextStep} disabled={!username.trim()}>Continue</button>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div key="s2" initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }} className="max-w-lg w-full">
            <h2 className="font-display text-2xl mb-6 text-center">What do you train for?</h2>
            <div className="flex flex-wrap gap-3 justify-center mb-8">
              {TRAINING_GOALS.map((g) => (
                <button
                  key={g}
                  className={`px-4 py-2 rounded-full font-ui text-sm border transition-all ${
                    goals.includes(g)
                      ? "bg-accent/30 border-accent text-white"
                      : "border-border text-text-secondary hover:border-accent/50"
                  }`}
                  onClick={() => toggleGoal(g)}
                >
                  {g}
                </button>
              ))}
            </div>
            <button className="btn-primary w-full" onClick={nextStep} disabled={goals.length === 0}>Continue</button>
          </motion.div>
        )}

        {step === 3 && (
          <motion.div key="s3" initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }} className="max-w-lg w-full">
            <h2 className="font-display text-2xl mb-2 text-center">Choose 3 Starter Quests</h2>
            <p className="text-text-secondary text-center font-ui text-sm mb-6">Your first missions await</p>
            <div className="space-y-2 mb-8 max-h-64 overflow-y-auto">
              {availableQuests.map((q) => (
                <button
                  key={q}
                  className={`w-full text-left p-3 rounded-lg border font-ui transition-all ${
                    selectedQuests.includes(q)
                      ? "border-accent bg-accent/20"
                      : "border-border hover:border-accent/50"
                  }`}
                  onClick={() =>
                    setSelectedQuests((prev) =>
                      prev.includes(q)
                        ? prev.filter((x) => x !== q)
                        : prev.length < 3
                        ? [...prev, q]
                        : prev
                    )
                  }
                >
                  {q}
                </button>
              ))}
            </div>
            <button className="btn-primary w-full" onClick={nextStep} disabled={selectedQuests.length < 3}>
              Continue ({selectedQuests.length}/3)
            </button>
          </motion.div>
        )}

        {step === 4 && (
          <motion.div key="s4" initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }} className="max-w-lg w-full">
            <h2 className="font-display text-2xl mb-2 text-center">Fuel your awakening, Hunter.</h2>
            <p className="text-text-secondary text-center font-ui text-sm mb-6">Set your nutrition goals</p>
            
            <div className="space-y-6 max-h-[60vh] overflow-y-auto">
              {/* Section A - Body Stats */}
              <div>
                <h3 className="font-ui font-bold text-sm mb-3 text-accent-glow">Body Stats</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-text-muted font-ui mb-1 block">Weight (kg)</label>
                    <input
                      type="number"
                      value={dietData.weight}
                      onChange={(e) => setDietData({ ...dietData, weight: e.target.value })}
                      className="w-full bg-elevated border border-border rounded-lg px-3 py-2 text-white font-ui text-sm outline-none focus:border-accent"
                      placeholder="75"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-text-muted font-ui mb-1 block">Target Weight (kg)</label>
                    <input
                      type="number"
                      value={dietData.targetWeight}
                      onChange={(e) => setDietData({ ...dietData, targetWeight: e.target.value })}
                      className="w-full bg-elevated border border-border rounded-lg px-3 py-2 text-white font-ui text-sm outline-none focus:border-accent"
                      placeholder="70"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-text-muted font-ui mb-1 block">Height (cm)</label>
                    <input
                      type="number"
                      value={dietData.height}
                      onChange={(e) => setDietData({ ...dietData, height: e.target.value })}
                      className="w-full bg-elevated border border-border rounded-lg px-3 py-2 text-white font-ui text-sm outline-none focus:border-accent"
                      placeholder="178"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-text-muted font-ui mb-1 block">Age</label>
                    <input
                      type="number"
                      value={dietData.age}
                      onChange={(e) => setDietData({ ...dietData, age: e.target.value })}
                      className="w-full bg-elevated border border-border rounded-lg px-3 py-2 text-white font-ui text-sm outline-none focus:border-accent"
                      placeholder="25"
                    />
                  </div>
                </div>
                <div className="mt-3">
                  <label className="text-xs text-text-muted font-ui mb-2 block">Gender</label>
                  <div className="flex gap-2">
                    {["Male", "Female", "Other"].map((g) => (
                      <button
                        key={g}
                        onClick={() => setDietData({ ...dietData, gender: g })}
                        className={`flex-1 py-2 rounded-lg font-ui text-sm border transition-all ${
                          dietData.gender === g
                            ? "bg-accent/30 border-accent text-white"
                            : "border-border text-text-secondary hover:border-accent/50"
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Section B - Activity Level */}
              <div>
                <h3 className="font-ui font-bold text-sm mb-3 text-accent-glow">Activity Level</h3>
                <div className="space-y-2">
                  {[
                    { id: "Sedentary", label: "🪑 Sedentary", desc: "Desk job, little exercise" },
                    { id: "Lightly Active", label: "🚶 Lightly Active", desc: "Light exercise 1-3 days/week" },
                    { id: "Moderately Active", label: "🏃 Moderately Active", desc: "Moderate exercise 3-5 days" },
                    { id: "Very Active", label: "⚡ Very Active", desc: "Hard exercise 6-7 days/week" },
                  ].map((level) => (
                    <button
                      key={level.id}
                      onClick={() => setDietData({ ...dietData, activityLevel: level.id })}
                      className={`w-full text-left p-3 rounded-lg border font-ui transition-all ${
                        dietData.activityLevel === level.id
                          ? "border-accent bg-accent/20"
                          : "border-border hover:border-accent/50"
                      }`}
                    >
                      <div className="font-bold text-sm">{level.label}</div>
                      <div className="text-xs text-text-muted">{level.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Section C - Diet Goal */}
              <div>
                <h3 className="font-ui font-bold text-sm mb-3 text-accent-glow">Diet Goal</h3>
                <div className="space-y-2">
                  {[
                    { id: "Cut", label: "🔥 Cut", desc: "Shed the excess, reveal the warrior beneath" },
                    { id: "Bulk", label: "💪 Bulk", desc: "Feed the beast. Size is power." },
                    { id: "Maintain", label: "⚖️ Maintain", desc: "Hold the line. Stay sharp." },
                  ].map((goal) => (
                    <button
                      key={goal.id}
                      onClick={() => setDietData({ ...dietData, goal: goal.id })}
                      className={`w-full text-left p-3 rounded-lg border font-ui transition-all ${
                        dietData.goal === goal.id
                          ? "border-accent bg-accent/20"
                          : "border-border hover:border-accent/50"
                      }`}
                    >
                      <div className="font-bold text-sm">{goal.label}</div>
                      <div className="text-xs text-text-muted">{goal.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Section D - Diet Preference */}
              <div>
                <h3 className="font-ui font-bold text-sm mb-3 text-accent-glow">Diet Preferences (optional)</h3>
                <div className="flex flex-wrap gap-2">
                  {[
                    "🥩 No restrictions",
                    "🥗 Vegetarian",
                    "🌱 Vegan",
                    "🫙 High Protein",
                    "🚫🍞 Low Carb",
                    "🥑 Keto",
                  ].map((pref) => (
                    <button
                      key={pref}
                      onClick={() => toggleDietPreference(pref)}
                      className={`px-3 py-2 rounded-full font-ui text-xs border transition-all ${
                        dietData.preference.includes(pref)
                          ? "bg-accent/30 border-accent text-white"
                          : "border-border text-text-secondary hover:border-accent/50"
                      }`}
                    >
                      {pref}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button className="btn-primary w-full mt-6" onClick={nextStep} disabled={!isDietStepValid()}>
              Continue →
            </button>
          </motion.div>
        )}

        {step === 5 && revealedClass && (
          <motion.div key="s5" initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} className="text-center max-w-md">
            <motion.div
              initial={{ rotate: 0 }}
              animate={{ rotate: 360 }}
              transition={{ duration: 1 }}
              className="text-6xl mb-4"
            >
              {revealedClass.icon}
            </motion.div>
            <h2 className="font-display text-3xl glow-text mb-2" style={{ color: revealedClass.color }}>
              {revealedClass.name}
            </h2>
            <p className="font-ui text-text-secondary mb-8 leading-relaxed">{revealedClass.lore}</p>
            <p className="font-display text-lg text-gold mb-6">Your awakening begins.</p>
            <button className="btn-primary" onClick={handleComplete}>Enter the Realm</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
