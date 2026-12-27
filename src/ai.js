import { QUESTIONS, OPTIONS, MAX_SCORE } from "./questions";

// Vertex AI express-mode key, added at the owner's request.
// An environment variable (REACT_APP_VERTEX_API_KEY) takes priority if set.
const API_KEY =
  process.env.REACT_APP_VERTEX_API_KEY ||
  "";
const MODEL = process.env.REACT_APP_VERTEX_MODEL || "gemini-2.5-flash";
const TIMEOUT_MS = 25000;

// Express-mode keys use this short endpoint (no project/location in the path).
const endpoint = () =>
  `https://aiplatform.googleapis.com/v1/publishers/google/models/${MODEL}:generateContent?key=${API_KEY}`;

const SYSTEM_INSTRUCTION = `You are the wellness coach inside "Mentisura", a gamified daily self-care app.
Rules you must always follow:
- You are NOT a doctor or therapist. Never diagnose, never name disorders, never mention medication.
- Be warm, calm and practical. Speak directly to the user ("you").
- Suggest only small, safe, low-effort, real-world actions (breathing, water, a short walk, stretching, sunlight, a message to a friend, tidying one small thing, a short break from screens, a regular meal).
- If the user's strain is high, keep tasks extra gentle and gently encourage reaching out to someone they trust or a professional.
- Respond ONLY with valid JSON. No markdown, no code fences, no extra text.`;

const describeAnswers = (answers) =>
  QUESTIONS.map((q, i) => {
    const value = answers?.[i];
    const label = OPTIONS.find((o) => o.value === value)?.label;
    return label ? `- ${q} -> ${label}` : null;
  })
    .filter(Boolean)
    .join("\n");

const buildPrompt = ({ score, answers, history }) => `
Today's check-in score: ${score} out of ${MAX_SCORE} (0 = very balanced, ${MAX_SCORE} = severe overload).

The user's individual answers:
${describeAnswers(answers) || "(not available)"}

Recent days (most recent first): ${JSON.stringify(history)}

Tasks:
1. Write a "summary" of 2-3 sentences: a comforting, personal read on how their load looks today, mentioning the specific areas that stand out in their answers, and why you chose today's quests.
2. Write exactly 3 "quests": specific, actionable tasks that target the areas that stand out. Give each a short "title" (max 4 words), a one-sentence "desc", and "xp" (integer from 10 to 50 based on effort).

Return exactly this JSON shape:
{"summary":"...","quests":[{"title":"...","desc":"...","xp":20},{"title":"...","desc":"...","xp":15},{"title":"...","desc":"...","xp":30}]}
`;

const clampXp = (xp) => {
  const n = Math.round(Number(xp));
  if (!Number.isFinite(n)) return 20;
  return Math.min(50, Math.max(10, n));
};

const parseJson = (raw) => {
  const cleaned = String(raw)
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "")
    .trim();
  return JSON.parse(cleaned);
};

const normalizePlan = (parsed, today) => {
  if (
    !parsed ||
    typeof parsed.summary !== "string" ||
    !Array.isArray(parsed.quests) ||
    parsed.quests.length === 0
  ) {
    throw new Error("AI response had an unexpected shape");
  }
  const quests = parsed.quests
    .slice(0, 3)
    .filter(
      (q) => q && typeof q.title === "string" && typeof q.desc === "string"
    )
    .map((q, i) => ({
      id: `q${i + 1}-${today}`,
      title: q.title.trim(),
      desc: q.desc.trim(),
      xp: clampXp(q.xp),
    }));
  if (quests.length === 0) throw new Error("AI returned no usable quests");
  return { summary: parsed.summary.trim(), quests };
};

export const getFallbackPlan = (score, today) => ({
  summary:
    score >= 22
      ? "Your check-in shows you're carrying a lot right now, and that's okay. Our AI coach is unavailable at the moment, so here are three very gentle steps to help you settle. If things feel heavy, please consider talking to someone you trust."
      : "Our AI coach couldn't be reached just now, so here are three simple, proven grounding steps to help you reset and steady yourself today.",
  quests: [
    {
      id: `q1-${today}`,
      title: "Slow Breathing",
      desc: "Take 10 slow breaths, making each exhale longer than the inhale.",
      xp: 15,
    },
    {
      id: `q2-${today}`,
      title: "Hydrate",
      desc: "Drink a full glass of water, slowly and without your phone.",
      xp: 10,
    },
    {
      id: `q3-${today}`,
      title: "Screen Break",
      desc: "Step away from all screens for 10 minutes and look at something far away.",
      xp: 20,
    },
  ],
  isFallback: true,
});

/**
 * Asks Gemini for today's summary + quests.
 * Never throws: on any failure returns a clearly flagged fallback plan
 * ({ isFallback: true }) so the UI can offer a retry.
 */
export async function generateDailyPlan({ score, answers, history, today }) {
  try {
    const generationConfig = {
      responseMimeType: "application/json",
      temperature: 0.8,
      maxOutputTokens: 1024,
    };
    if (/2\.5-flash/.test(MODEL)) {
      generationConfig.thinkingConfig = { thinkingBudget: 0 };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    let response;
    try {
      response = await fetch(endpoint(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
          contents: [
            {
              role: "user",
              parts: [{ text: buildPrompt({ score, answers, history }) }],
            },
          ],
          generationConfig,
        }),
      });
    } finally {
      clearTimeout(timer);
    }

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`HTTP ${response.status}: ${body.slice(0, 400)}`);
    }

    const data = await response.json();
    const raw = data?.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || "")
      .join("");
    if (!raw) throw new Error("Empty AI response");

    return { ...normalizePlan(parseJson(raw), today), isFallback: false };
  } catch (error) {
    console.error("AI generation failed:", error);
    const plan = getFallbackPlan(score, today);
    plan.error = String(error?.message || error).slice(0, 300);
    return plan;
  }
}
