// POST /api/vzkaz-public  { token, action: "info" | "send", answers?, date? }
// The public side of Anketa pro blízké: no Telegram, no account, only the secret token from the link.
// "info" tells the page whom the questions are about and whether answers already arrived;
// "send" stores the answers once. Nothing about the person who made the link leaves this endpoint
// except their first name.
const db = require("../lib/supabase");
const V = require("../lib/vzkaz");
const { readJson } = require("../lib/body");
const { parseBirthDate } = require("../lib/dates");

module.exports = async function handler(req, res) {
  try {
    if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
    const body = (await readJson(req)) || {};
    const token = String(body.token || "");
    if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) return res.status(404).json({ error: "Tenhle odkaz neplatí." });
    const row = await db.getVzkazByToken(token);
    if (!row) return res.status(404).json({ error: "Tenhle odkaz neplatí." });
    const owner = await db.getProfile(row.telegram_id);
    const name = V.firstName(owner && owner.display_name), sex = (owner && owner.sex) || "z";
    const F = t => V.fill(t, name, sex);
    const d = V.data();

    if (body.action === "send") {
      if (row.answered_at) return res.status(409).json({ error: "Odpovědi už jednou dorazily. Děkujeme." });
      const answers = V.cleanAnswers(body.answers);
      if (Object.keys(answers).length < 2) return res.status(400).json({ error: "Napište prosím aspoň dvě odpovědi." });
      const patch = { answers, answered_at: new Date().toISOString() };
      const date = body.date ? parseBirthDate(String(body.date)) : null;
      if (date && !date.error) Object.assign(patch, { birth_day: date.d, birth_month: date.m, birth_year: date.y });
      const ok = await db.answerVzkaz(token, patch);
      if (!ok) return res.status(409).json({ error: "Odpovědi už jednou dorazily. Děkujeme." });
      return res.status(200).json({ sent: true, thanks: F(d.podekovani), bot: process.env.BOT_LINK || "" });
    }

    return res.status(200).json({
      name, label: row.label, answered: Boolean(row.answered_at),
      title: F(d.titul), intro: F(d.uvod), optional: F(d.volitelne), dateNote: F(d.datum),
      questions: d.otazky.map(qn => ({ id: qn.id, q: F(qn.q), typ: qn.typ, tezke: Boolean(qn.tezke) })),
      bot: process.env.BOT_LINK || ""
    });
  } catch (e) {
    console.error("vzkaz-public error", e);
    return res.status(500).json({ error: "Něco se nepovedlo. Zkuste to prosím za chvíli." });
  }
};
