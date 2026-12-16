const NOUL_MIN = 0.5;
const CONFIDENCE_MIN = 0.5;

const LANGS = {
  es: "Spanish", en: "English", pt: "Portuguese", fr: "French", it: "Italian",
  de: "German", ru: "Russian", zh: "Chinese", ja: "Japanese", ar: "Arabic",
};
const NAMES = Object.values(LANGS).join(", ");

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const text = String(req.body?.text ?? "").trim();
  if (!text) return res.json({ lang: null });

  const r = await fetch("https://api.typesafe.ai/v1/systemone", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.TYPESAFE_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "jev-latest",
      state: { text },
      questions: {
        is_language: {
          type: "noul",
          instructions: `Is \`text\` meaningful text (even a single word or greeting) written in one of these languages: ${NAMES}?`,
          criteria: {
            true: `Real words or phrases in ${NAMES}.`,
            false: "Random letters, keyboard mashing, gibberish, or a language not in the list.",
          },
        },
        language: {
          type: "choice",
          instructions: "Which language is `text` written in?",
          criteria: LANGS,
        },
      },
    }),
  });
  const data = await r.json();
  if (!r.ok) return res.status(r.status).json({ error: data });

  const { is_language, language } = data.answers;
  const ok = is_language.noul >= NOUL_MIN && language.confidence >= CONFIDENCE_MIN;
  res.json({
    lang: ok ? language.choice : null,
    choice: language.choice,
    confidence: language.confidence,
    probabilities: language.probabilities,
    isLanguage: is_language.noul,
  });
}
