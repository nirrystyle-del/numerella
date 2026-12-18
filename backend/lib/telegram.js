// Telegram: verifying Mini App initData (who is really asking) and sending bot messages.
// Docs: https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
const crypto = require("crypto");
const { readJson } = require("./body");
const session = require("./session");
const db = require("./supabase");

const NOT_TELEGRAM = "Otevřete prosím aplikaci znovu přes Telegram.";
const SESSION_OVER = "Přihlášení vypršelo. Přihlaste se prosím znovu.";

function verifyInitData(initData, botToken, maxAgeSeconds = 24 * 3600, nowSec = Date.now() / 1000) {
  if (!initData || !botToken || typeof initData !== "string" || initData.length > 8192) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash || !/^[0-9a-f]{64}$/i.test(hash)) return null;
  params.delete("hash");

  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join("\n");

  const secret = crypto.createHmac("sha256", "WebAppData").update(botToken).digest();
  const expected = crypto.createHmac("sha256", secret).update(dataCheckString).digest("hex");
  const a = Buffer.from(expected, "hex"), b = Buffer.from(hash, "hex");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  // Signed data is good for a day; a timestamp from the future (beyond clock skew) is refused too.
  const authDate = Number(params.get("auth_date") || 0);
  if (!authDate || nowSec - authDate > maxAgeSeconds || authDate - nowSec > 300) return null;

  try {
    const user = JSON.parse(params.get("user") || "null");
    return user && Number.isInteger(user.id) && user.id > 0 ? user : null;
  } catch {
    return null;
  }
}

/**
 * Reads the JSON body and checks who is asking: Telegram initData, or a session token of an e-mail
 * account (outside Telegram). Returns { body, user, tid, via } or sends 401 and returns null.
 * E-mail accounts have a negative tid and user = { id, first_name: "", email }.
 */
async function authed(req, res) {
  if (req.method !== "POST") { res.status(405).json({ error: "Method not allowed" }); return null; }
  const body = await readJson(req);
  if (body.session && !body.initData) {
    const uid = session.verify(body.session);
    const acc = uid && uid < 0 ? await db.getAccount(-uid) : null;
    if (!acc) { res.status(401).json({ error: SESSION_OVER, relogin: true }); return null; }
    return { body, user: { id: uid, first_name: "", email: acc.email }, tid: String(uid), via: "email" };
  }
  const user = verifyInitData(body.initData, process.env.TELEGRAM_BOT_TOKEN);
  if (!user) { res.status(401).json({ error: NOT_TELEGRAM }); return null; }
  return { body, user, tid: String(user.id), via: "tg" };
}

/** Bot API call; returns { status, ok, body } without throwing on HTTP errors. */
async function botCall(method, payload) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("Missing TELEGRAM_BOT_TOKEN");
  const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  let body = null;
  try { body = await r.json(); } catch { /* no JSON body */ }
  return { status: r.status, ok: r.ok && (!body || body.ok !== false), body };
}

const escapeHtml = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

module.exports = { verifyInitData, authed, botCall, escapeHtml, NOT_TELEGRAM, SESSION_OVER };
