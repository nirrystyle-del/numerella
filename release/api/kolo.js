// POST /api/kolo  { initData, values: { sphereId: 0..100, ... } }
// Saves this month's wheel of balance. Once per calendar month (Prague time) Numerella adds
// a short comment; later saves in the same month return the stored comment.
const { authed } = require("./_lib/telegram");
const db = require("./_lib/supabase");
const { ask, MODELS } = require("./_lib/claude");
const { data, buildContext } = require("./_lib/knowledge");
const { pragueParts } = require("./_lib/dates");

function cleanValues(v) {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const out = {};
  const entries = Object.entries(v);
  if (!entries.length || entries.length > 16) return null;
  for (const [k, raw] of entries) {
    const key = String(k).trim();
    const n = Number(raw);
    if (!key || key.length > 40 || !Number.isFinite(n) || n < 0 || n > 100) return null;
    out[key] = Math.round(n);
  }
  return out;
}

module.exports = async function handler(req, res) {
  try {
    const a = await authed(req, res); if (!a) return;
    const { tid } = a;
    const { values } = a.body;
    if (!(await db.hasActiveAccess(tid))) return res.status(402).json({ error: "Kolo rovnováhy je součástí předplatného." });

    const vals = cleanValues(values);
    if (!vals) return res.status(400).json({ error: "Ohodnoťte prosím každou oblast číslem od 0 do 100." });
    const profile = await db.getProfile(tid);
    if (!profile || !profile.birth_day) return res.status(400).json({ error: "Nejdříve si prosím vyplňte profil." });

    const monthKey = pragueParts().monthKey;
    const existing = await db.sb(`kolo?telegram_id=eq.${encodeURIComponent(tid)}&month_key=eq.${monthKey}&select=comment`);
    const stored = existing && existing[0] && existing[0].comment;

    await db.sb("kolo?on_conflict=telegram_id,month_key", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify({ telegram_id: Number(tid), month_key: monthKey, values: vals })
    });
    if (stored) return res.status(200).json({ saved: true, comment: stored });

    let comment = null;
    try {
      const [anketa, people] = await Promise.all([db.getAnketa(tid), db.getPeople(tid)]);
      const ctx = buildContext({ profile, kolo: vals, anketa, people });
      comment = await ask({
        system: data().system,
        messages: [{ role: "user", content: ctx.text + "\n\n## Úkol\nOkomentuj kolo rovnováhy podle pravidel pro kolo." }],
        model: MODELS.kolo, log: { tid, kind: "kolo" },
        maxTokens: 700
      });
      await db.sb(`kolo?telegram_id=eq.${encodeURIComponent(tid)}&month_key=eq.${monthKey}`, {
        method: "PATCH",
        body: JSON.stringify({ comment })
      });
    } catch (e) {
      // The values are saved; the comment will be prepared on the next save this month.
      console.error("kolo comment error", e);
    }
    return res.status(200).json({ saved: true, comment });
  } catch (e) {
    console.error("kolo error", e);
    return res.status(500).json({ error: "Kolo se teď nepodařilo uložit. Zkuste to prosím za chvíli." });
  }
};
