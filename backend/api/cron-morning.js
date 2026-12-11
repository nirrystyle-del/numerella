// GET /api/cron-morning  (Vercel Cron, header Authorization: Bearer CRON_SECRET)
// Sends every user with a birth date and notifications on the energy of their day with one of
// Nina's short messages and a button that opens Numerella. Max 20 messages per second.
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const db = require("../lib/supabase");
const knowledge = require("../lib/knowledge");
const { pragueParts, pragueDate } = require("../lib/dates");

const DATA = path.join(__dirname, "..", "data");
const PAGE = 1000;
const PER_SECOND = 20;

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(path.join(DATA, file), "utf8")); } catch (e) { return null; }
}
let msgCache = null;
function messages() {
  if (!msgCache) msgCache = { z: readJson("day_messages.json") || {}, m: readJson("day_messages_m.json") || {} };
  return msgCache;
}

function pickMessage(energy, sex, telegramId, isoDate) {
  const M = messages();
  const list = (sex === "m" && (energy === 3 || energy === 4) && M.m[String(energy)]) || M.z[String(energy)] || [];
  if (!list.length) return "";
  const h = crypto.createHash("sha256").update(`${telegramId}${isoDate}`).digest();
  return list[h.readUInt32BE(0) % list.length];
}

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

async function loadUsers() {
  const all = [];
  for (let offset = 0; ; offset += PAGE) {
    const rows = await db.sb(
      `users?select=telegram_id,display_name,birth_day,birth_month,sex,notify` +
      `&birth_day=not.is.null&birth_month=not.is.null&or=(notify.is.null,notify.eq.true)` +
      `&order=telegram_id.asc&limit=${PAGE}&offset=${offset}`
    );
    if (!rows || !rows.length) break;
    all.push(...rows);
    if (rows.length < PAGE) break;
  }
  return all;
}

async function sendPhoto(token, payload) {
  const r = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  let body = null;
  try { body = await r.json(); } catch (e) { /* ignore */ }
  return { status: r.status, ok: r.ok && (!body || body.ok !== false), body };
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

module.exports = async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  const auth = (req.headers && (req.headers.authorization || req.headers.Authorization)) || "";
  if (!secret || auth !== `Bearer ${secret}`) return res.status(401).json({ error: "Unauthorized" });
  try {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const appUrl = process.env.APP_URL;
    if (!token || !appUrl) throw new Error("Missing TELEGRAM_BOT_TOKEN or APP_URL");

    const now = new Date();
    const today = pragueParts(now).iso;
    const localDay = pragueDate(now);
    const names = knowledge.data().names;
    const users = await loadUsers();
    const minGap = 1000 / PER_SECOND;

    let sent = 0, failed = 0, disabled = 0, last = 0;
    for (const u of users) {
      const d = Number(u.birth_day), m = Number(u.birth_month);
      if (!d || !m || u.notify === false) continue;
      const energy = knowledge.forecast(d, m, localDay).day;
      const text = pickMessage(energy, u.sex, u.telegram_id, today);
      const caption = `<b>Energie dne: ${energy}. ${esc(names[String(energy)] || "")}</b>\n\n${esc(text)}`;

      const wait = last + minGap - Date.now();
      if (wait > 0) await sleep(wait);
      last = Date.now();

      try {
        let r = await sendPhoto(token, {
          chat_id: u.telegram_id,
          photo: `${appUrl}/symbols/gold/${energy}.png`,
          caption,
          parse_mode: "HTML",
          reply_markup: { inline_keyboard: [[{ text: "Otevřít Numerellu", web_app: { url: appUrl } }]] }
        });
        if (r.status === 429) {
          // Telegram asks us to slow down: wait as told and try once more.
          const after = Number(r.body?.parameters?.retry_after || 1);
          await sleep(Math.min(after, 10) * 1000);
          r = await sendPhoto(token, {
            chat_id: u.telegram_id, photo: `${appUrl}/symbols/gold/${energy}.png`, caption, parse_mode: "HTML",
            reply_markup: { inline_keyboard: [[{ text: "Otevřít Numerellu", web_app: { url: appUrl } }]] }
          });
          last = Date.now();
        }
        if (r.ok) { sent++; continue; }
        if (r.status !== 403) { failed++; continue; }
        {
          await db.sb(`users?telegram_id=eq.${encodeURIComponent(u.telegram_id)}`, {
            method: "PATCH",
            body: JSON.stringify({ notify: false })
          });
          disabled++;
        }
      } catch (e) {
        failed++;
        console.error("morning send error", u.telegram_id, e.message);
      }
    }
    return res.status(200).json({ sent, failed, disabled });
  } catch (e) {
    console.error("cron-morning error", e);
    return res.status(500).json({ error: e.message });
  }
};

module.exports.pickMessage = pickMessage;
