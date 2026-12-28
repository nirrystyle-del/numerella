// GET /api/cron-morning?slot=morning|evening|sunday  (Vercel Cron, header Authorization: Bearer CRON_SECRET)
// morning  8:00  the energy of the day with one of Nina's short messages, everyone with a birth date
// evening 21:00  "Jak Vám dnes bylo?" to those who have not written tonight's line
// sunday  19:00  "Váš nedělní dopis je připravený" to subscribers with something in their week
// Telegram users get bot messages; e-mail accounts (negative ids, users.email) get the same three
// moments as e-mails through Resend, once RESEND_API_KEY is set. Max 20 bot messages and 2 e-mails
// per second; a run stops after CRON_BUDGET_MS and the next run resumes, because every sent
// message is noted in users.<slot>_sent_on.
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const db = require("../lib/supabase");
const knowledge = require("../lib/knowledge");
const { botCall, escapeHtml } = require("../lib/telegram");
const { pragueParts, pragueDate } = require("../lib/dates");
const { letterWeek } = require("./dopis");
const mail = require("../lib/mail");

const DATA = path.join(__dirname, "..", "data");
const PAGE = 500;
const PER_SECOND = 20;
const MAILS_PER_SECOND = 2;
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

/** Users with a birth date and notifications on, not yet served today in this slot: Telegram users (positive id)
 *  always, e-mail accounts (negative id with an address) only when a mail provider is configured. */
async function loadUsers(col, today) {
  const all = [];
  const kinds = [`telegram_id=gt.0`];
  if (mail.enabled()) kinds.push(`telegram_id=lt.0&email=not.is.null`);
  for (const kind of kinds) {
    for (let offset = 0; ; offset += PAGE) {
      const rows = await db.sb(
        `users?select=telegram_id,display_name,birth_day,birth_month,sex,notify,email,${col}` +
        `&${kind}&birth_day=not.is.null&birth_month=not.is.null&or=(notify.is.null,notify.eq.true)&or=(${col}.is.null,${col}.neq.${today})` +
        `&order=telegram_id.asc&limit=${PAGE}&offset=${offset}`
      );
      if (!rows || !rows.length) break;
      all.push(...rows);
      if (rows.length < PAGE) break;
    }
  }
  return all.filter(u => u[col] !== today);
}

const isMailUser = u => Number(u.telegram_id) < 0 && Boolean(u.email);

/** One e-mail in the app's dark tone: a small label, a heading, the text, one button. */
function mailOf({ to, subject, heading, text, button: btn, image }) {
  const foot = "Zprávy od Numerelly si vypnete v aplikaci v části Já, v profilu.";
  const plain = `${heading}\n\n${text}\n\n${btn.text}: ${btn.url}\n\n${foot}\nNumerella, kapesní numeroložka od Niny Zakharové · maticeosudu.cz`;
  const html = `<div style="font-family:Georgia,serif;background:#0b0407;color:#f1e6d2;padding:36px 24px;text-align:center">
  <p style="margin:0 0 18px;font-size:13px;letter-spacing:.24em;text-transform:uppercase;color:#c9a96a">Numerella</p>
  ${image ? `<img src="${image}" width="96" height="96" alt="" style="display:block;margin:0 auto 18px">` : ""}
  <p style="margin:0 0 16px;font-size:22px;color:#f6ead3">${escapeHtml(heading)}</p>
  <p style="margin:0 auto 24px;max-width:460px;font-size:16px;line-height:1.65;color:#e8dcc6">${escapeHtml(text)}</p>
  <a href="${btn.url}" style="display:inline-block;padding:12px 26px;border:1px solid #c9a96a;border-radius:999px;color:#f6ead3;text-decoration:none;font-size:14px;letter-spacing:.08em">${escapeHtml(btn.text)}</a>
  <p style="margin:30px 0 0;font-size:12px;line-height:1.6;color:#8d7d64">${foot}<br>Numerella, kapesní numeroložka od Niny Zakharové · maticeosudu.cz</p></div>`;
  return ["mail", { to, subject, text: plain, html }];
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
const button = (text, url) => ({ inline_keyboard: [[{ text, web_app: { url } }]] });

/** Builds the Telegram call for one user, or null when this user gets nothing in this slot. */
async function compose(slot, u, { today, localDay, appUrl, names, week }) {
  const d = Number(u.birth_day), m = Number(u.birth_month);
  const energy = knowledge.forecast(d, m, localDay).day;
  const name = names[String(energy)] || "";
  if (isMailUser(u)) return composeMail(slot, u, { today, appUrl, energy, name, week });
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

/** The same three moments for an e-mail account, as e-mails. */
async function composeMail(slot, u, { today, appUrl, energy, name, week }) {
  const to = u.email;
  if (slot === "morning") {
    return mailOf({
      to, subject: `Energie dne: ${energy}. ${name}`, heading: `Energie dne: ${energy}. ${name}`,
      text: pickMessage(energy, u.sex, u.telegram_id, today), image: `${appUrl}/symbols/gold/${energy}.png`,
      button: { text: "Otevřít Numerellu", url: appUrl }
    });
  }
  if (slot === "evening") {
    const row = await db.getDay(u.telegram_id, today);
    if (row && row.note) return null;
    return mailOf({
      to, subject: "Jak Vám dnes bylo?", heading: "Jak Vám dnes bylo?",
      text: `Dnes Vás provázela energie ${energy}. ${name}. Jedna věta stačí, ráda si ji přečtu.`,
      button: { text: "Napsat Numerelle", url: `${appUrl}?open=vecer` }
    });
  }
  if (!(await db.hasActiveAccess(u.telegram_id))) return null;
  const days = await db.getDaysBetween(u.telegram_id, week.from, week.to);
  if (!days.some(x => x.note)) return null;
  return mailOf({
    to, subject: "Váš nedělní dopis je připravený", heading: "Váš nedělní dopis je připravený",
    text: "Pár řádků o týdnu, který právě končí.",
    button: { text: "Přečíst dopis", url: `${appUrl}?open=dopis` }
  });
}

/** Sends one e-mail; a rejected address switches the person's notifications off like a blocked bot does. */
async function sendOneMail(payload) {
  try { await mail.sendMail(payload); return { ok: true }; }
  catch (e) {
    const m = /^Resend (\d{3})/.exec(e.message);
    const status = m ? Number(m[1]) : 0;
    return { ok: false, status, invalid: status === 422 || /invalid.*(to|email|address)/i.test(e.message) };
  }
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

    let sent = 0, skipped = 0, failed = 0, disabled = 0, mailed = 0, last = 0, lastMail = 0, done = true;
    for (const u of users) {
      if (Date.now() - started > budgetMs()) { done = false; break; }
      try {
        const call = await compose(slot, u, env);
        if (!call) { skipped++; await db.patchUser(u.telegram_id, { [col]: env.today }); continue; }
        if (call[0] === "mail") {
          const waitM = lastMail + 1000 / MAILS_PER_SECOND - Date.now();
          if (waitM > 0) await sleep(waitM);
          lastMail = Date.now();
          const m = await sendOneMail(call[1]);
          if (m.ok) { mailed++; await db.patchUser(u.telegram_id, { [col]: env.today }); }
          else if (m.invalid) { disabled++; await db.patchUser(u.telegram_id, { notify: false, [col]: env.today }); }
          else failed++;
          continue;
        }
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
    return res.status(200).json({ slot, sent, mailed, skipped, failed, disabled, done });
  } catch (e) {
    console.error("cron error", e);
    return res.status(500).json({ error: e.message });
  }
};

module.exports.pickMessage = pickMessage;
