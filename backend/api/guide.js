// POST /api/guide  { initData, question }
// Numerella answers a question in Nina's voice. Only for verified Telegram users with an
// active subscription, max QUESTION_LIMIT questions per day.
const { verifyInitData } = require("../lib/telegram");
const db = require("../lib/supabase");
const { ask } = require("../lib/claude");
const { data, buildContext } = require("../lib/knowledge");

const QUESTION_LIMIT = Number(process.env.QUESTION_LIMIT || 3);

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    const { initData, question } = req.body || {};
    const user = verifyInitData(initData, process.env.TELEGRAM_BOT_TOKEN);
    if (!user) return res.status(401).json({ error: "Otevřete prosím aplikaci znovu přes Telegram." });
    const q = String(question || "").trim().slice(0, 1500);
    if (!q) return res.status(400).json({ error: "Napište, co dnes řešíte." });

    const tid = String(user.id);
    if (!(await db.hasActiveAccess(tid))) return res.status(402).json({ error: "Pro rozhovor s Numerellou je potřeba aktivní přístup." });
    const used = await db.getUsage(tid, "question");
    if (used >= QUESTION_LIMIT) return res.status(429).json({ error: "Dnešní otázky jsou vyčerpané. Numerella na Vás čeká zítra ráno." });

    const profile = await db.getProfile(tid);
    if (!profile || !profile.birth_day) return res.status(400).json({ error: "Nejdříve si prosím vyplňte profil." });

    const ctx = buildContext({ profile });
    const history = await db.recentMessages(tid, 6);
    const messages = [
      ...history.map(h => ({ role: h.role === "assistant" ? "assistant" : "user", content: h.content })),
      { role: "user", content: `${ctx.text}\n\n## Otázka\n${q}` }
    ];
    // The API needs the first message from the user and roles alternating.
    while (messages.length && messages[0].role !== "user") messages.shift();

    const answer = await ask({ system: data().system, messages, model: process.env.GUIDE_MODEL || "claude-sonnet-5-5", maxTokens: 900 });
    await db.saveMessage(tid, "user", q);
    await db.saveMessage(tid, "assistant", answer);
    const count = await db.addUsage(tid, "question");
    return res.status(200).json({ answer, left: Math.max(0, QUESTION_LIMIT - count) });
  } catch (e) {
    console.error("guide error", e);
    return res.status(500).json({ error: "Výklad se teď nepodařilo připravit. Zkuste to prosím za chvíli." });
  }
};
