// POST /api/profile  { initData, name, date: "DD.MM.RRRR", sex: "z" | "m", notify }
// Saves the profile for the verified Telegram user. The birth date may change at most once
// every 30 days (the very first entry does not start the 30 days).
const { verifyInitData } = require("../lib/telegram");
const db = require("../lib/supabase");
const { parseBirthDate, dny } = require("../lib/dates");
const { profileOut } = require("./me");

const LOCK_DAYS = 30;
const DAY_MS = 86400000;

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    const { initData, name, date, sex, notify } = req.body || {};
    const user = verifyInitData(initData, process.env.TELEGRAM_BOT_TOKEN);
    if (!user) return res.status(401).json({ error: "Otevřete prosím aplikaci znovu přes Telegram." });

    const nm = String(name == null ? "" : name).trim();
    if (nm.length > 60) return res.status(400).json({ error: "Jméno může mít nejvýše 60 znaků." });
    if (sex !== "z" && sex !== "m") return res.status(400).json({ error: "Vyberte prosím, zda jste žena, nebo muž." });
    const b = parseBirthDate(date);
    if (b.error === "format") return res.status(400).json({ error: "Zadejte prosím datum narození ve tvaru DD.MM.RRRR, například 14.09.1992." });
    if (b.error === "year") return res.status(400).json({ error: `Rok narození musí být mezi 1900 a ${b.maxYear}.` });
    if (b.error) return res.status(400).json({ error: "Takové datum v kalendáři neexistuje. Zkontrolujte ho prosím." });

    const tid = String(user.id);
    const row = await db.getProfile(tid);
    const hadDate = !!(row && row.birth_day && row.birth_month && row.birth_year);
    const dateChanges = hadDate && (Number(row.birth_day) !== b.d || Number(row.birth_month) !== b.m || Number(row.birth_year) !== b.y);

    const payload = {
      telegram_id: Number(tid),
      display_name: nm,
      sex,
      notify: notify !== false,
      birth_day: b.d,
      birth_month: b.m,
      birth_year: b.y,
      updated_at: new Date().toISOString()
    };
    if (!row || !row.telegram_username) payload.telegram_username = user.username || "";
    if (!row || !row.telegram_first_name) payload.telegram_first_name = user.first_name || "";

    if (dateChanges) {
      const last = row.birthdate_changed_at ? new Date(row.birthdate_changed_at).getTime() : 0;
      const elapsed = Date.now() - last;
      if (last && elapsed < LOCK_DAYS * DAY_MS) {
        const left = Math.max(1, Math.ceil((LOCK_DAYS * DAY_MS - elapsed) / DAY_MS));
        return res.status(409).json({
          error: `Datum narození lze měnit jen jednou za ${LOCK_DAYS} dní. Znovu ho budete moci změnit za ${dny(left)}. Jméno a ostatní údaje můžete upravit hned.`,
          daysLeft: left
        });
      }
      payload.birthdate_changed_at = new Date().toISOString();
    }

    const rows = await db.sb("users?on_conflict=telegram_id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=representation" },
      body: JSON.stringify(payload)
    });
    const saved = (rows && rows[0]) || { ...(row || {}), ...payload };
    return res.status(200).json({ profile: profileOut(saved) });
  } catch (e) {
    console.error("profile error", e);
    return res.status(500).json({ error: "Profil se teď nepodařilo uložit. Zkuste to prosím za chvíli." });
  }
};
