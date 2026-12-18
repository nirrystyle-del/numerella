// Sessions for people signed in by e-mail (outside Telegram). A token is "<uid>.<expires>.<hmac>":
// stateless, signed with SESSION_SECRET (or, until that is set, a key derived from the bot token).
// uid is the negative id used as telegram_id in every table, so the rest of the server needs no change.
const crypto = require("crypto");

const DAYS = Number(process.env.SESSION_DAYS || 180);

function secret() {
  const s = process.env.SESSION_SECRET || process.env.TELEGRAM_BOT_TOKEN;
  if (!s) throw new Error("Missing SESSION_SECRET");
  return crypto.createHash("sha256").update("numerella-session:" + s).digest();
}

const mac = data => crypto.createHmac("sha256", secret()).update(data).digest("base64url");

function sign(uid, nowMs = Date.now()) {
  const exp = Math.floor(nowMs / 1000) + DAYS * 86400;
  const data = `${uid}.${exp}`;
  return `${data}.${mac(data)}`;
}

/** The uid inside a valid, unexpired token; null otherwise. */
function verify(token, nowMs = Date.now()) {
  if (typeof token !== "string" || token.length > 120) return null;
  const m = /^(-?\d{1,18})\.(\d{1,12})\.([A-Za-z0-9_-]{43})$/.exec(token);
  if (!m) return null;
  const a = Buffer.from(mac(`${m[1]}.${m[2]}`)), b = Buffer.from(m[3]);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  if (Number(m[2]) <= nowMs / 1000) return null;
  return Number(m[1]);
}

/** Hash of a sign-in code bound to the e-mail, so a stolen table is useless. */
const codeHash = (email, code) => crypto.createHmac("sha256", secret()).update(`${email}:${code}`).digest("hex");

module.exports = { sign, verify, codeHash, DAYS };
