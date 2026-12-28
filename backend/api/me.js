// POST /api/me  { initData }
// Everything the Mini App needs on start: who the person is, the saved profile, access state,
// remaining limits, the latest wheel, questionnaire answers, close people, lived days and letters.
// Creates the users row on first visit and marks today as lived (energy mosaic).
const { authed } = require("../lib/telegram");
const db = require("../lib/supabase");
const { isAdmin } = require("./admin");
const prepis = require("./prepis");
const plans = require("../lib/plans");
const packs = require("../lib/packs");
const V = require("../lib/vzkaz");
const { formatDate, pragueParts, pragueDate } = require("../lib/dates");
const { LIMITS, KIND, left } = require("../lib/limits");
const { FREE_SLOTS, slotCount, peopleOut } = require("../lib/blizci");
const { forecast } = require("../lib/knowledge");
const { letterWeek } = require("./dopis");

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
  if (Object.keys(patch).length) await db.patchUser(tid, patch);
}

module.exports = async function handler(req, res) {
  try {
    const a = await authed(req, res); if (!a) return;
    const { user, tid, via } = a;
    const now = new Date();

    const [row, sub, qUsed, sUsed, oneUsed, koloRows, anketa, peopleRows, days, letters, vzkazy] = await Promise.all([
      db.getProfile(tid), db.getSubscription(tid),
      db.getUsage(tid, KIND.questions, now), db.getUsage(tid, KIND.spreads, now), db.getUsage(tid, KIND.single, now),
      db.sb(`kolo?telegram_id=eq.${db.q(tid)}&select=month_key,values,comment&order=month_key.desc&limit=1`),
      db.getAnketa(tid), db.getPeople(tid), db.getDays(tid), db.getLetters(tid), db.getVzkazy(tid).catch(() => [])
    ]);
    await ensureUser(user, row);

    const active = db.isFree(tid) || db.isActive(sub);
    const profile = profileOut(row);
    let dayList = days;
    if (profile) {
      // today counts as lived once the app is opened
      const todayKey = pragueParts(now).iso;
      if (!days.some(x => x.day === todayKey)) {
        const energy = forecast(Number(row.birth_day), Number(row.birth_month), pragueDate(now)).day;
        try { await db.touchDay(tid, todayKey, energy); dayList = [{ day: todayKey, energy, note: null, reply: null }, ...days]; } catch (e) { console.error("touchDay", e.message); }
      }
    }
    // the letter of the week is offered once there is something in that week to write about
    let week = null;
    if (active && profile) {
      const lw = letterWeek(now);
      if (letters.some(l => l.week_key === lw.key) || dayList.some(x => x.day >= lw.from && x.day <= lw.to && (x.note || x.reply))) week = lw.key;
    }

    const k = koloRows && koloRows[0];
    return res.status(200).json({
      user: { id: user.id, first_name: user.first_name || "", email: user.email || null, via, admin: isAdmin(tid) },
      profile,
      access: { active, expiresAt: (sub && sub.expires_at) || null, managed: !!(sub && sub.stripe_customer_id) },
      voice: prepis.enabled(),
      limits: {
        questions: LIMITS.questions, spreads: LIMITS.spreads, single: LIMITS.single,
        questionsLeft: left("questions", qUsed), spreadsLeft: left("spreads", sUsed), singleLeft: left("single", oneUsed)
      },
      kolo: k ? { monthKey: k.month_key, values: k.values, comment: k.comment || null } : null,
      anketa: anketa || {},
      people: peopleOut(peopleRows),
      slots: {
        total: slotCount(row), free: FREE_SLOTS, extra: slotCount(row) - FREE_SLOTS,
        price: process.env.SLOT_PRICE_TEXT || "", canBuy: Boolean(process.env.STRIPE_SLOT_PRICE_ID)
      },
      days: dayList.map(x => ({ day: x.day, energy: x.energy, note: x.note || null, reply: x.reply || null })),
      letters: letters.map(l => ({ week_key: l.week_key, text: l.text, created_at: l.created_at })),
      letterWeek: week,
      plans: plans.available(),
      pack: { ...(active ? await packs.balance(tid) : { left: 0, until: null }), questions: packs.PACK.questions, days: packs.PACK.days, price: packs.PACK.price, canBuy: packs.enabled() },
      vzkazy: V.rowsOut(vzkazy, (process.env.APP_URL || "").replace(/\/$/, ""))
    });
  } catch (e) {
    console.error("me error", e);
    return res.status(500).json({ error: "Údaje se teď nepodařilo načíst. Zkuste to prosím za chvíli." });
  }
};

module.exports.profileOut = profileOut;
