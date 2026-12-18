// GET /api/cron-morning?slot=morning|evening|sunday  (Vercel Cron, header Authorization: Bearer CRON_SECRET)
// morning  8:00  the energy of the day with one of Nina's short messages, everyone with a birth date
// evening 21:00  "Jak Vám dnes bylo?" to those who have not written tonight's line
// sunday  19:00  "Váš nedělní dopis je připravený" to subscribers with something in their week
// Max 20 messages per second; a run stops after CRON_BUDGET_MS and the next run resumes, because
// every sent message is noted in users.<slot>_sent_on.
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const db = require("../lib/supabase");
const knowledge = require("../lib/knowledge");
const { botCall, escapeHtml } = require("../lib/telegram");
const { pragueParts, pragueDate } = require("../lib/dates");
const { letterWeek } = require("./dopis");

const DATA = path.join(__dirname, "..", "data");
const PAGE = 500;
const PER_SECOND = 20;
const budgetMs = () => Number(process.env.CRON_BUDGET_MS || 50000);
const SLOTS = { morning: "morning_sent_on", evening: "evening_sent_on", sunday: "sunday_sent_on" };
/** Prague hour of each slot. vercel.json fires every slot twice (winter and summer UTC offset); the run outside its hour does nothing. */
const HOUR = { morning: 8, evening: 21, sunday: 19 };

let msgCache = null;
function messages() {
  const read = f => { try { return JSON.parse(fs.readFileSync(path.join(DATA, f), "utf8")); } catch { return {}; } };
  if (!msgCache) msgCache = { z: read("day_messages.json"), m: read("day_messages_m.json") };
  return msgCache;
}
function pickMessage(energy, sex, telegramId, isoDate) {
  const M = messages();
  const list = (sex === "m" && (energy === 3 || energy === 4) && M.m[String(energy)]) || M.z[String(energy)] || [];
  if (!list.length) return "";
  const h = crypto.createHash("sha256").update(`${telegramId}${isoDate}`).digest();
  return list[h.readUInt32BE(0) % list.length];
}

/** Telegram users (positive id) with a birth date and notifications on, not yet served today in this slot. E-mail accounts get no bot messages. */
async function loadUsers(col, today) {
  const all = [];
  for (let offset = 0; ; offset += PAGE) {
    const rows = await db.sb(
      `users?select=telegram_id,display_name,birth_day,birth_month,sex,notify,${col}` +
      `&telegram_id=gt.0&birth_day=not.is.null&birth_month=not.is.null&or=(notify.is.null,notify.eq.true)&or=(${col}.is.null,${col}.neq.${today})` +
      `&order=telegram_id.asc&limit=${PAGE}&offset=${offset}`
    );
    if (!rows || !rows.length) break;
    all.push(...rows);
    if (rows.length < PAGE) break;
  }
  return all.filter(u => u[col] !== today);
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
const button = (text, url) => ({ inline_keyboard: [[{ text, web_app: { url } }]] });

/** Builds the Telegram call for one user, or null when this user gets nothing in this slot. */
async function compose(slot, u, { today, localDay, appUrl, names, week }) {
  const d = Number(u.birth_day), m = Number(u.birth_month);
  const energy = knowledge.forecast(d, m, localDay).day;
  if (slot === "morning") {
    const text = pickMessage(energy, u.sex, u.telegram_id, today);
    return ["sendPhoto", {
      chat_id: u.telegram_id,
      photo: `${appUrl}/symbols/gold/${energy}.png`,
      caption: `<b>Energie dne: ${energy}. ${escapeHtml(names[String(energy)] || "")}</b>\n\n${escapeHtml(text)}`,
      parse_mode: "HTML",
      reply_markup: button("Otevřít Numerellu", appUrl)
    }];
  }
  if (slot === "evening") {
    const row = await db.getDay(u.telegram_id, today);
    if (row && row.note) return null;
    return ["sendMessage", {
      chat_id: u.telegram_id,
      text: `Jak Vám dnes bylo? Dnes Vás provázela energie ${energy}. ${escapeHtml(names[String(energy)] || "")}. Jedna věta stačí, ráda si ji přečtu.`,
      reply_markup: button("Napsat Numerelle", `${appUrl}?open=vecer`)
    }];
  }
  // sunday: subscribers with something in the week that just ended
  if (!(await db.hasActiveAccess(u.telegram_id))) return null;
  const days = await db.getDaysBetween(u.telegram_id, week.from, week.to);
  if (!days.some(x => x.note)) return null;
  return ["sendMessage", {
    chat_id: u.telegram_id,
    text: "Váš nedělní dopis je připravený. Pár řádků o týdnu, který právě končí.",
    reply_markup: button("Přečíst dopis", `${appUrl}?open=dopis`)
  }];
}

module.exports = async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  const auth = (req.headers && (req.headers.authorization || req.headers.Authorization)) || "";
  if (!secret || auth !== `Bearer ${secret}`) return res.status(401).json({ error: "Unauthorized" });
  const slot = SLOTS[req.query && req.query.slot] ? req.query.slot : "morning";
  const col = SLOTS[slot];
  try {
    const appUrl = (process.env.APP_URL || "").replace(/\/$/, "");
    if (!process.env.TELEGRAM_BOT_TOKEN || !appUrl) throw new Error("Missing TELEGRAM_BOT_TOKEN or APP_URL");
    const started = Date.now(), now = new Date();
    const p = pragueParts(now);
    const force = Boolean(req.query && req.query.force);
    if (!force && (p.h !== HOUR[slot] || (slot === "sunday" && p.weekday !== 0))) return res.status(200).json({ slot, skipped: true, pragueHour: p.h });
    const env = { today: pragueParts(now).iso, localDay: pragueDate(now), appUrl, names: knowledge.data().names, week: letterWeek(now) };
    const users = await loadUsers(col, env.today);
    const minGap = 1000 / PER_SECOND;

    let sent = 0, skipped = 0, failed = 0, disabled = 0, last = 0, done = true;
    for (const u of users) {
      if (Date.now() - started > budgetMs()) { done = false; break; }
      try {
        const call = await compose(slot, u, env);
        if (!call) { skipped++; await db.patchUser(u.telegram_id, { [col]: env.today }); continue; }
        const wait = last + minGap - Date.now();
        if (wait > 0) await sleep(wait);
        last = Date.now();
        let r = await botCall(...call);
        if (r.status === 429) {   // Telegram asks us to slow down: wait as told and try once more
          await sleep(Math.min(Number(r.body?.parameters?.retry_after || 1), 10) * 1000);
          r = await botCall(...call);
          last = Date.now();
        }
        if (r.ok) { sent++; await db.patchUser(u.telegram_id, { [col]: env.today }); continue; }
        const desc = String(r.body?.description || "");
        if (r.status === 403 || (r.status === 400 && /chat not found|user is deactivated/i.test(desc))) {
          await db.patchUser(u.telegram_id, { notify: false, [col]: env.today });
          disabled++;
        } else failed++;
      } catch (e) {
        failed++;
        console.error(`${slot} send error`, u.telegram_id, e.message);
      }
    }
    return res.status(200).json({ slot, sent, skipped, failed, disabled, done });
  } catch (e) {
    console.error("cron error", e);
    return res.status(500).json({ error: e.message });
  }
};

module.exports.pickMessage = pickMessage;
