import { useState } from "react";
import { motion } from "framer-motion";
import { useAuth } from "../hooks/useAuth";
import { useApp } from "../context/AppContext";
import { useFirestore } from "../hooks/useFirestore";
import { Plus, Trash2, Utensils, Droplet, Wheat, Apple, Beef } from "lucide-react";
import { format } from "date-fns";
import { db, doc, deleteDoc } from "../lib/firebase";

interface Meal {
  id?: string;
  type: "Breakfast" | "Lunch" | "Dinner" | "Snack";
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

export default function DietPlan() {
  const { profile, user } = useAuth();
  const { showToast } = useApp();
  const [showMealModal, setShowMealModal] = useState(false);
  const [mealForm, setMealForm] = useState<Meal>({
    type: "Breakfast",
    name: "",
    calories: 0,
    protein: 0,
    carbs: 0,
    fats: 0,
  });

  // FIX: fallback to legacy dietData field for older user docs
  const nutrition = profile?.nutrition ?? (profile as any)?.dietData ?? null;
  const dailyCalories = nutrition?.dailyCalories || 0;
  const macros = nutrition?.macros || { protein: 0, carbs: 0, fats: 0 };
  const water = nutrition?.water || 0;
  const goal = nutrition?.goal || "Maintain";
  const hasNutritionSetup = Boolean(nutrition?.dailyCalories && nutrition?.macros && nutrition?.water);

  const today = format(new Date(), "yyyy-MM-dd");
  const mealCollectionName = user
    ? `users/${user.uid}/mealLog/${today}/meals`
    : `users/demo/mealLog/${today}/meals`;

  // FIX: userField: null — the path is already user-scoped, the extra userId
  // filter was making any meal doc without userId invisible.
  const { items: todayMeals, loading, addItem, setItems } = useFirestore<Meal>(
    mealCollectionName,
    { demoData: [], silent: true, userField: null }
  );

  const totals = todayMeals.reduce(
    (acc, meal) => ({
      calories: acc.calories + (meal.calories || 0),
      protein:  acc.protein  + (meal.protein  || 0),
      carbs:    acc.carbs    + (meal.carbs    || 0),
      fats:     acc.fats     + (meal.fats     || 0),
    }),
    { calories: 0, protein: 0, carbs: 0, fats: 0 }
  );

  const addMeal = async () => {
    if (!mealForm.name || mealForm.calories <= 0) {
      showToast("Please fill in meal details", "error");
      return;
    }
    try {
      await addItem(mealForm);
      setShowMealModal(false);
      setMealForm({ type: "Breakfast", name: "", calories: 0, protein: 0, carbs: 0, fats: 0 });
      showToast("Meal logged successfully", "success");
    } catch (error) {
      console.error("Add meal error:", error);
      showToast("Failed to log meal", "error");
    }
  };

  const deleteMeal = async (id: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, `users/${user.uid}/mealLog/${today}/meals/${id}`));
      setItems(todayMeals.filter((m) => m.id !== id));
      showToast("Meal deleted", "success");
    } catch (error) {
      console.error("Delete meal error:", error);
      showToast("Failed to delete meal", "error");
    }
  };

  // FIX: guard target <= 0 to prevent Infinity% / NaN colours
  const getProgressColor = (current: number, target: number) => {
    if (!target || target <= 0) return "#6B7280";
    const ratio = current / target;
    if (ratio <= 1) return "#10B981";
    if (ratio <= 1.1) return "#F59E0B";
    return "#EF4444";
  };

  // FIX: guard target <= 0 — renders an empty grey ring instead of crashing SVG
  const getProgressRing = (current: number, target: number, label: string, unit: string) => {
    if (!target || target <= 0) {
      return (
        <div className="flex flex-col items-center">
          <div className="relative w-24 h-24">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="40" fill="none" stroke="#2A2A3A" strokeWidth="8" />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <p className="font-display text-lg font-bold text-[var(--text-muted)]">—</p>
                <p className="text-[10px] text-[var(--text-muted)]">{unit}</p>
              </div>
            </div>
          </div>
          <p className="text-xs text-[var(--text-muted)] font-ui mt-2">{label}</p>
          <p className="text-[10px] text-[var(--text-muted)]">No target set</p>
        </div>
      );
    }

    const percentage    = Math.min((current / target) * 100, 100);
    const circumference = 2 * Math.PI * 40;
    const offset        = circumference - (percentage / 100) * circumference;
    const color         = getProgressColor(current, target);

    return (
      <div className="flex flex-col items-center">
        <div className="relative w-24 h-24">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="40" fill="none" stroke="#2A2A3A" strokeWidth="8" />
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke={color}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              className="transition-all duration-500"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <p className="font-display text-lg font-bold" style={{ color }}>
                {Math.round(current)}
              </p>
              <p className="text-[10px] text-[var(--text-muted)]">{unit}</p>
            </div>
          </div>
        </div>
        <p className="text-xs text-[var(--text-muted)] font-ui mt-2">{label}</p>
        <p className="text-[10px] text-[var(--text-muted)]">Target: {target}</p>
      </div>
    );
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold">Diet Plan</h1>
      </div>

      {!hasNutritionSetup && (
        <div className="glass p-5 border border-gold/30">
          <p className="font-ui font-semibold text-sm mb-1">Nutrition setup is still empty.</p>
          <p className="font-ui text-text-muted text-sm">
            Finish onboarding or add your calorie targets so the plan can calculate your daily progress.
          </p>
        </div>
      )}

      {/* Daily Targets Card */}
      <div className="glass p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-[var(--text-muted)] font-ui text-sm">Daily Calorie Target</p>
            <p className="font-display text-4xl text-[#A855F7]">
              {dailyCalories ? dailyCalories.toLocaleString() : "—"}
            </p>
          </div>
          <div
            className="px-4 py-2 rounded-full font-display text-sm font-bold"
            style={{
              backgroundColor: goal === "Cut" ? "rgba(239,68,68,0.2)" : goal === "Bulk" ? "rgba(16,185,129,0.2)" : "rgba(245,158,11,0.2)",
              color:           goal === "Cut" ? "#EF4444"              : goal === "Bulk" ? "#10B981"              : "#F59E0B",
              border: `1px solid ${goal === "Cut" ? "rgba(239,68,68,0.4)" : goal === "Bulk" ? "rgba(16,185,129,0.4)" : "rgba(245,158,11,0.4)"}`,
            }}
          >
            {goal.toUpperCase()}
          </div>
        </div>

        {/* Macro Bars */}
        <div className="space-y-3 mb-6">
          <div>
            <div className="flex justify-between text-xs font-ui mb-1">
              <span className="flex items-center gap-1"><Beef size={12} /> Protein</span>
              <span>{Math.round(totals.protein)}g / {macros.protein || 0}g</span>
            </div>
            <div className="h-2 bg-[var(--bg-elevated)] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#7C3AED] transition-all duration-500"
                style={{ width: `${macros.protein > 0 ? Math.min((totals.protein / macros.protein) * 100, 100) : 0}%` }}
              />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-xs font-ui mb-1">
              <span className="flex items-center gap-1"><Wheat size={12} /> Carbs</span>
              <span>{Math.round(totals.carbs)}g / {macros.carbs || 0}g</span>
            </div>
            <div className="h-2 bg-[var(--bg-elevated)] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#F59E0B] transition-all duration-500"
                style={{ width: `${macros.carbs > 0 ? Math.min((totals.carbs / macros.carbs) * 100, 100) : 0}%` }}
              />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-xs font-ui mb-1">
              <span className="flex items-center gap-1"><Apple size={12} /> Fats</span>
              <span>{Math.round(totals.fats)}g / {macros.fats || 0}g</span>
            </div>
            <div className="h-2 bg-[var(--bg-elevated)] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#10B981] transition-all duration-500"
                style={{ width: `${macros.fats > 0 ? Math.min((totals.fats / macros.fats) * 100, 100) : 0}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-sm font-ui text-[var(--text-muted)]">
          <Droplet size={16} className="text-blue-400" />
          <span>Water Target: {water || 0}ml</span>
        </div>
      </div>

      {/* Progress Rings */}
      <div className="glass p-6">
        <h2 className="font-ui font-bold mb-4">Today's Progress</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {getProgressRing(totals.calories, dailyCalories, "Calories", "kcal")}
          {getProgressRing(totals.protein,  macros.protein, "Protein",  "g")}
          {getProgressRing(totals.carbs,    macros.carbs,   "Carbs",    "g")}
          {getProgressRing(totals.fats,     macros.fats,    "Fats",     "g")}
        </div>
      </div>

      {/* Daily Log Section */}
      <div className="glass p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-ui font-bold">Today's Meals</h2>
          <button
            onClick={() => setShowMealModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[rgba(124,58,237,0.2)] border border-[rgba(124,58,237,0.4)] text-[#A855F7] font-ui text-sm font-bold hover:bg-[rgba(124,58,237,0.3)] transition-colors"
          >
            <Plus size={16} />
            Log Meal
          </button>
        </div>

        {loading ? (
          <div className="text-center py-8 text-[var(--text-muted)] font-ui text-sm">
            <p>Loading meals...</p>
          </div>
        ) : todayMeals.length === 0 ? (
          <div className="text-center py-8 text-[var(--text-muted)] font-ui text-sm">
            <Utensils size={32} className="mx-auto mb-2 opacity-50" />
            <p>No meals logged today</p>
          </div>
        ) : (
          <div className="space-y-3">
            {todayMeals.map((meal) => (
              <div
                key={meal.id}
                className="flex items-center justify-between p-3 bg-[var(--bg-elevated)] rounded-lg"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2 py-0.5 rounded-full text-xs font-ui bg-[rgba(124,58,237,0.2)] text-[#A855F7]">
                      {meal.type}
                    </span>
                    <span className="font-ui font-bold text-sm">{meal.name}</span>
                  </div>
                  <div className="flex gap-3 text-xs text-[var(--text-muted)] font-ui">
                    <span>{meal.calories} kcal</span>
                    <span>P: {meal.protein}g</span>
                    <span>C: {meal.carbs}g</span>
                    <span>F: {meal.fats}g</span>
                  </div>
                </div>
                <button
                  onClick={() => meal.id && deleteMeal(meal.id)}
                  className="p-2 rounded-lg hover:bg-red-500/20 text-red-400 transition-colors"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Meal Modal */}
      {showMealModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass p-6 w-full max-w-md"
          >
            <h2 className="font-display text-xl font-bold mb-4">Log Meal</h2>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-ui text-[var(--text-muted)] mb-1 block">Meal Type</label>
                <select
                  value={mealForm.type}
                  onChange={(e) => setMealForm({ ...mealForm, type: e.target.value as Meal["type"] })}
                  className="w-full bg-[var(--bg-elevated)] border border-[var(--bg-border)] rounded-lg px-4 py-2 text-white font-ui outline-none focus:border-[#7C3AED]"
                >
                  <option value="Breakfast">Breakfast</option>
                  <option value="Lunch">Lunch</option>
                  <option value="Dinner">Dinner</option>
                  <option value="Snack">Snack</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-ui text-[var(--text-muted)] mb-1 block">Food Name</label>
                <input
                  type="text"
                  value={mealForm.name}
                  onChange={(e) => setMealForm({ ...mealForm, name: e.target.value })}
                  placeholder="e.g., Grilled Chicken Salad"
                  className="w-full bg-[var(--bg-elevated)] border border-[var(--bg-border)] rounded-lg px-4 py-2 text-white font-ui outline-none focus:border-[#7C3AED]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-ui text-[var(--text-muted)] mb-1 block">Calories</label>
                  <input
                    type="number"
                    value={mealForm.calories || ""}
                    onChange={(e) => setMealForm({ ...mealForm, calories: parseInt(e.target.value) || 0 })}
                    placeholder="0"
                    className="w-full bg-[var(--bg-elevated)] border border-[var(--bg-border)] rounded-lg px-4 py-2 text-white font-ui outline-none focus:border-[#7C3AED]"
                  />
                </div>
                <div>
                  <label className="text-xs font-ui text-[var(--text-muted)] mb-1 block">Protein (g)</label>
                  <input
                    type="number"
                    value={mealForm.protein || ""}
                    onChange={(e) => setMealForm({ ...mealForm, protein: parseInt(e.target.value) || 0 })}
                    placeholder="0"
                    className="w-full bg-[var(--bg-elevated)] border border-[var(--bg-border)] rounded-lg px-4 py-2 text-white font-ui outline-none focus:border-[#7C3AED]"
                  />
                </div>
                <div>
                  <label className="text-xs font-ui text-[var(--text-muted)] mb-1 block">Carbs (g)</label>
                  <input
                    type="number"
                    value={mealForm.carbs || ""}
                    onChange={(e) => setMealForm({ ...mealForm, carbs: parseInt(e.target.value) || 0 })}
                    placeholder="0"
                    className="w-full bg-[var(--bg-elevated)] border border-[var(--bg-border)] rounded-lg px-4 py-2 text-white font-ui outline-none focus:border-[#7C3AED]"
                  />
                </div>
                <div>
                  <label className="text-xs font-ui text-[var(--text-muted)] mb-1 block">Fats (g)</label>
                  <input
                    type="number"
                    value={mealForm.fats || ""}
                    onChange={(e) => setMealForm({ ...mealForm, fats: parseInt(e.target.value) || 0 })}
                    placeholder="0"
                    className="w-full bg-[var(--bg-elevated)] border border-[var(--bg-border)] rounded-lg px-4 py-2 text-white font-ui outline-none focus:border-[#7C3AED]"
                  />
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-4">
              <button
                onClick={() => {
                  setShowMealModal(false);
                  setMealForm({ type: "Breakfast", name: "", calories: 0, protein: 0, carbs: 0, fats: 0 });
                }}
                className="flex-1 py-2 rounded-lg border border-[var(--bg-border)] text-[var(--text-muted)] font-ui text-sm font-bold hover:bg-[var(--bg-elevated)] transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={addMeal}
                className="flex-1 py-2 rounded-lg bg-[#7C3AED] text-white font-ui text-sm font-bold hover:bg-[#A855F7] transition-colors"
              >
                Add Meal
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
}
