// POST /api/spread  { initData, type: "tri" | "vz", question?, partnerDob? }
// Draws three of Nina's 22 cards on the server (so nobody can pick cards) and asks Numerella
// for one personal reading. Max SPREAD_LIMIT spreads per week.
const crypto = require("crypto");
const { verifyInitData } = require("../lib/telegram");
const db = require("../lib/supabase");
const { ask } = require("../lib/claude");
const { data, buildContext } = require("../lib/knowledge");

const SPREAD_LIMIT = Number(process.env.SPREAD_LIMIT || 3);
const POS = {
  tri: [["situace", "Situace"], ["prekazka", "Co brání"], ["rada", "Rada"]],
  vz: [["ja", "Já"], ["partner", "Partner"], ["mezi_nami", "Mezi námi"]]
};

function drawThree() {
  const deck = Array.from({ length: 22 }, (_, i) => i + 1);
  for (let i = deck.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  return deck.slice(0, 3);
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    const { initData, type, question, partnerDob } = req.body || {};
    const user = verifyInitData(initData, process.env.TELEGRAM_BOT_TOKEN);
    if (!user) return res.status(401).json({ error: "Otevřete prosím aplikaci znovu přes Telegram." });
    const kind = type === "vz" ? "vz" : "tri";
    const tid = String(user.id);
    if (!(await db.hasActiveAccess(tid))) return res.status(402).json({ error: "Rozklady jsou součástí předplatného." });
    const used = await db.getUsage(tid, "spread");
    if (used >= SPREAD_LIMIT) return res.status(429).json({ error: "Tento týden jste už rozklady vyčerpala. Nové budou v pondělí." });

    const profile = await db.getProfile(tid);
    if (!profile || !profile.birth_day) return res.status(400).json({ error: "Nejdříve si prosím vyplňte profil." });

    const drawn = drawThree();
    const cards = POS[kind].map(([position, positionLabel], i) => ({ card: drawn[i], position, positionLabel }));
    const ctx = buildContext({ profile, cards, partnerDob: kind === "vz" ? partnerDob : null });
    const q = String(question || "").trim().slice(0, 600);
    const task = kind === "vz"
      ? "Vylož rozklad Vztahy (Já, Partner, Mezi námi) podle pravidel pro rozklady."
      : "Vylož rozklad 3 karty (Situace, Co brání, Rada) podle pravidel pro rozklady.";
    const reading = await ask({
      system: data().system,
      messages: [{ role: "user", content: `${ctx.text}\n\n## Úkol\n${task}${q ? `\nOtázka uživatele: ${q}` : ""}` }],
      model: process.env.SPREAD_MODEL || "claude-opus-5-5",
      maxTokens: 1200
    });
    await db.saveMessage(tid, "assistant", `[Rozklad ${kind}: ${drawn.join(", ")}] ${reading}`, "spread");
    const count = await db.addUsage(tid, "spread");
    return res.status(200).json({ cards, reading, left: Math.max(0, SPREAD_LIMIT - count) });
  } catch (e) {
    console.error("spread error", e);
    return res.status(500).json({ error: "Rozklad se teď nepodařilo připravit. Zkuste to prosím za chvíli." });
  }
};
