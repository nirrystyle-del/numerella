// POST /api/export  { initData | session }
// "Stáhnout moje údaje": everything the app keeps about the person, as one JSON file.
// In Telegram the bot sends the file into the chat (the webview cannot save downloads reliably);
// an e-mail account gets the data in the response and the browser saves it. Nothing is changed.
const { authed, escapeHtml } = require("../lib/telegram");
const db = require("../lib/supabase");

const TABLES = ["users", "subscriptions", "anketa", "kolo", "dny", "dopisy", "blizci", "pary", "messages", "vzkazy", "balicky", "nabidky", "usage"];
const DROP = new Set(["stripe_customer_id", "stripe_subscription_id", "stripe_session", "telegram_id"]);

function clean(row) {
  const out = {};
  for (const [k, v] of Object.entries(row || {})) if (!DROP.has(k)) out[k] = v;
  return out;
}

async function collect(tid) {
  const data = { exported_at: new Date().toISOString(), app: "Numerella", note: "Vaše údaje z aplikace Numerella. Čísla energií a texty Numerelly patří k Vašemu účtu; kódy plateb v souboru nejsou." };
  for (const t of TABLES) {
    try {
      const rows = await db.sb(`${t}?telegram_id=eq.${db.q(tid)}&select=*&limit=5000`);
      if (Array.isArray(rows) && rows.length) data[t] = rows.map(clean);
    } catch (e) { data[t] = { error: "nepodařilo se načíst" }; console.error("export", t, e.message); }
  }
  return data;
}

/** Sends the JSON as a document into the person's Telegram chat (multipart upload). */
async function sendDocument(tid, json) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("Missing TELEGRAM_BOT_TOKEN");
  const form = new FormData();
  form.append("chat_id", String(tid));
  form.append("document", new Blob([json], { type: "application/json" }), `numerella-udaje-${new Date().toISOString().slice(0, 10)}.json`);
  form.append("caption", "Vaše údaje z Numerelly v jednom souboru.");
  const r = await fetch(`https://api.telegram.org/bot${token}/sendDocument`, { method: "POST", body: form });
  const body = await r.json().catch(() => null);
  if (!r.ok || (body && body.ok === false)) throw new Error(`Telegram ${r.status} ${body && body.description ? escapeHtml(body.description) : ""}`);
}

module.exports = async function handler(req, res) {
  try {
    const a = await authed(req, res); if (!a) return;
    const data = await collect(a.tid);
    const json = JSON.stringify(data, null, 2);
    if (a.via === "tg") {
      await sendDocument(a.tid, json);
      return res.status(200).json({ sent: true });
    }
    return res.status(200).json({ sent: false, data });
  } catch (e) {
    console.error("export error", e);
    return res.status(500).json({ error: "Soubor se teď nepodařilo připravit. Zkuste to prosím za chvíli." });
  }
};

module.exports.collect = collect;
