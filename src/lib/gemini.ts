// ─── IMPORTANT ───────────────────────────────────────────────────────────────
// Add this to your .env file at the project root (never commit it):
//   VITE_GEMINI_API_KEY=your_real_key_here
//
// Add .env to .gitignore if it isn't already.
// Also rotate your old key at https://aistudio.google.com/app/apikey
//   — it was exposed in source code.
// ─────────────────────────────────────────────────────────────────────────────

const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`;

export const callGemini = async (prompt: string): Promise<string> => {
  if (!GEMINI_API_KEY) {
    console.warn("Gemini API key not set. Add VITE_GEMINI_API_KEY to your .env file.");
    return "";
  }

  try {
    const response = await fetch(GEMINI_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 500, temperature: 0.7 },
      }),
    });
    if (!response.ok) throw new Error(`Gemini API error: ${response.status}`);
    const data = await response.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text || "";
  } catch (error) {
    console.error("Gemini error:", error);
    return "";
  }
};

export const generateWorkoutPlan = async (
  stats: Record<string, number>,
  goal: string,
  equipment: string
) => {
  const prompt = `You are a professional fitness coach AI inside a fitness RPG app called Awaken.
User stats: Strength ${stats.strength}, Agility ${stats.agility}, Endurance ${stats.endurance}.
Goal: ${goal}. Equipment: ${equipment}.
Generate a 7-day workout plan. Return ONLY valid JSON, no markdown:
{"days":[{"day":"Monday","focus":"Push","exercises":[{"name":"Bench Press","sets":4,"reps":"8-10","rest":"90s","xp":40}],"totalXP":280,"tip":"Keep shoulders retracted."}]}`;
  const result = await callGemini(prompt);
  try {
    return JSON.parse(result);
  } catch {
    return null;
  }
};

export const generateJournalPrompt = async (
  streak: number,
  questsToday: number,
  dominantStat: string
) => {
  const prompt = `You are the AI guide inside Awaken fitness app. User has a ${streak}-day streak, completed ${questsToday} quests today, dominant stat is ${dominantStat}. Generate ONE powerful reflection prompt under 20 words. Return only the prompt text.`;
  return await callGemini(prompt);
};

export const generateWeeklyInsight = async (data: Record<string, unknown>) => {
  const prompt = `You are an AI coach inside Awaken. Data: ${JSON.stringify(data)}. Write a 3-sentence personal insight about patterns, what's working, and one recommendation. Be direct and motivating. Return only the paragraph.`;
  return await callGemini(prompt);
};

export const generateChartInsight = async (chartData: Record<string, unknown>) => {
  const prompt = `Given this fitness data: ${JSON.stringify(chartData)}, write ONE coaching insight sentence under 15 words. Be specific. Return only the sentence.`;
  return await callGemini(prompt);
};
