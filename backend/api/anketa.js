// POST /api/anketa  { initData, answers: { questionId: text } }
// Saves answers of the questionnaire "O mně" (merged with what is stored; an empty value deletes
// the answer). Free as well as paid: the answers make Numerella's replies personal later.
const { authed } = require("../lib/telegram");
const db = require("../lib/supabase");
const anketa = require("../lib/anketa");

module.exports = async function handler(req, res) {
  try {
    const a = await authed(req, res); if (!a) return;
    const { tid, body } = a;
    if (!body.answers || typeof body.answers !== "object" || Array.isArray(body.answers)) return res.status(400).json({ error: "Chybí odpovědi." });
    if (Object.keys(body.answers).length > 60) return res.status(400).json({ error: "Příliš mnoho odpovědí najednou." });
    const saved = await db.getAnketa(tid);
    const next = anketa.merge(saved, body.answers);
    await db.saveAnketa(tid, next);
    return res.status(200).json({ answers: next, answered: anketa.answered(next), total: anketa.questions().length });
  } catch (e) {
    console.error("anketa error", e);
    return res.status(500).json({ error: "Odpověď se teď nepodařilo uložit. Zkuste to prosím za chvíli." });
  }
};
