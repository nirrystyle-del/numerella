// POST /api/me  { initData }
// Everything the Mini App needs on start: who the user is, the saved profile, access state,
// remaining limits and the latest wheel of balance. Creates the users row on first visit.
const { verifyInitData } = require("../lib/telegram");
const db = require("../lib/supabase");
const { formatDate } = require("../lib/dates");

const QUESTION_LIMIT = Number(process.env.QUESTION_LIMIT || 3);
const SPREAD_LIMIT = Number(process.env.SPREAD_LIMIT || 3);

function profileOut(row) {
  if (!row || !row.birth_day || !row.birth_month || !row.birth_year) return null;
  return {
    name: row.display_name || "",
    date: formatDate(row.birth_day, row.birth_month, row.birth_year),
    sex: row.sex === "m" ? "m" : "z",
    notify: row.notify !== false,
    birthdateChangedAt: row.birthdate_changed_at || null
  };
}

async function ensureUser(user, row) {
  const tid = Number(user.id);
  const username = user.username || "", first = user.first_name || "";
  if (!row) {
    await db.sb("users?on_conflict=telegram_id", {
      method: "POST",
      headers: { Prefer: "resolution=ignore-duplicates" },
      body: JSON.stringify({ telegram_id: tid, telegram_username: username, telegram_first_name: first })
    });
    return;
  }
  const patch = {};
  if (!row.telegram_username && username) patch.telegram_username = username;
  if (!row.telegram_first_name && first) patch.telegram_first_name = first;
  if (Object.keys(patch).length) {
    await db.sb(`users?telegram_id=eq.${tid}`, { method: "PATCH", body: JSON.stringify(patch) });
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    const { initData } = req.body || {};
    const user = verifyInitData(initData, process.env.TELEGRAM_BOT_TOKEN);
    if (!user) return res.status(401).json({ error: "Otevřete prosím aplikaci znovu přes Telegram." });
    const tid = String(user.id);

    const [row, sub, questionsUsed, spreadsUsed, koloRows] = await Promise.all([
      db.getProfile(tid),
      db.getSubscription(tid),
      db.getUsage(tid, "question"),
      db.getUsage(tid, "spread"),
      db.sb(`kolo?telegram_id=eq.${encodeURIComponent(tid)}&select=month_key,values,comment&order=month_key.desc&limit=1`)
    ]);
    await ensureUser(user, row);

    const k = koloRows && koloRows[0];
    return res.status(200).json({
      user: { id: user.id, first_name: user.first_name || "" },
      profile: profileOut(row),
      access: {
        active: db.isActive(sub),
        expiresAt: (sub && sub.expires_at) || null,
        managed: !!(sub && sub.stripe_customer_id)
      },
      limits: {
        questionsLeft: Math.max(0, QUESTION_LIMIT - questionsUsed),
        spreadsLeft: Math.max(0, SPREAD_LIMIT - spreadsUsed)
      },
      kolo: k ? { monthKey: k.month_key, values: k.values, comment: k.comment || null } : null
    });
  } catch (e) {
    console.error("me error", e);
    return res.status(500).json({ error: "Údaje se teď nepodařilo načíst. Zkuste to prosím za chvíli." });
  }
};

module.exports.profileOut = profileOut;
