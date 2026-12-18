// POST /api/ucet  the e-mail account (versions outside Telegram: App Store, Google Play, web)
//   { action: "start",  email }         sends a six-digit code (5 per hour per e-mail)
//   { action: "verify", email, code }   -> { session, email }   the token the app sends instead of initData
//   { action: "delete", initData|session }  deletes the whole account and every row of the person (GDPR, App Store rule)
// Codes live 15 minutes and allow 5 attempts; only their hash is stored.
// REVIEW_EMAIL + REVIEW_CODE: a fixed sign-in for store reviewers (no mail, no rate limit on that address).
const crypto = require("crypto");
const db = require("./_lib/supabase");
const session = require("./_lib/session");
const mail = require("./_lib/mail");
const { stripe } = require("./_lib/stripe");
const { readJson } = require("./_lib/body");
const { authed } = require("./_lib/telegram");

const CODE_MINUTES = 15, CODES_PER_HOUR = 5, ATTEMPTS = 5;
const NOT_ENABLED = "Přihlášení e-mailem zatím není zapnuté. Otevřete prosím Numerellu přes Telegram.";
const BAD_EMAIL = "Zkontrolujte prosím e-mailovou adresu.";
const TOO_MANY = "Kódů už bylo dost. Zkuste to prosím za hodinu, nebo se podívejte do nevyžádané pošty.";
const EXPIRED = "Kód už neplatí. Pošlete si prosím nový.";
const WRONG = "Kód nesedí. Zkontrolujte ho prosím a zkuste to znovu.";
const LOCKED = "Příliš mnoho pokusů. Pošlete si prosím nový kód.";

const cleanEmail = v => String(v || "").trim().toLowerCase().slice(0, 254);
const validEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
const newCode = () => String(crypto.randomInt(0, 1000000)).padStart(6, "0");

/** App Store / Google Play reviewers sign in with REVIEW_EMAIL and the fixed REVIEW_CODE; no mail is sent for that address. */
const isReviewer = email => Boolean(process.env.REVIEW_EMAIL && process.env.REVIEW_CODE && email === cleanEmail(process.env.REVIEW_EMAIL));

async function start(res, body) {
  const email = cleanEmail(body.email);
  if (!validEmail(email)) return res.status(400).json({ error: BAD_EMAIL });
  if (isReviewer(email)) return res.status(200).json({ ok: true, minutes: CODE_MINUTES });
  if (!mail.enabled()) return res.status(503).json({ error: NOT_ENABLED });
  const now = new Date();
  const row = await db.getCode(email);
  const withinHour = row && now - new Date(row.first_sent_at) < 3600e3;
  if (withinHour && row.sent_count >= CODES_PER_HOUR) return res.status(429).json({ error: TOO_MANY });
  const code = newCode();
  await db.saveCode({
    email, code_hash: session.codeHash(email, code),
    expires_at: new Date(now.getTime() + CODE_MINUTES * 60e3).toISOString(),
    attempts: 0,
    sent_count: withinHour ? row.sent_count + 1 : 1,
    first_sent_at: withinHour ? row.first_sent_at : now.toISOString()
  });
  await mail.sendMail({ to: email, ...mail.codeMail(code) });
  return res.status(200).json({ ok: true, minutes: CODE_MINUTES });
}

async function verify(res, body) {
  const email = cleanEmail(body.email);
  const code = String(body.code || "").replace(/\D/g, "");
  if (!validEmail(email) || code.length !== 6) return res.status(400).json({ error: WRONG });
  if (isReviewer(email)) {
    if (code !== String(process.env.REVIEW_CODE).replace(/\D/g, "")) return res.status(401).json({ error: WRONG });
    return signIn(res, email);
  }
  const row = await db.getCode(email);
  if (!row || row.code_hash === "used" || new Date(row.expires_at) <= new Date()) return res.status(410).json({ error: EXPIRED });
  if (row.attempts >= ATTEMPTS) return res.status(429).json({ error: LOCKED });
  const a = Buffer.from(session.codeHash(email, code), "hex"), b = Buffer.from(String(row.code_hash), "hex");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    await db.patchCode(email, { attempts: row.attempts + 1 });
    return res.status(401).json({ error: WRONG, left: ATTEMPTS - row.attempts - 1 });
  }
  // used up, the hourly counter stays
  await db.patchCode(email, { code_hash: "used", expires_at: new Date().toISOString() });
  return signIn(res, email);
}

/** Finds or creates the account and the users row, answers with the session token. */
async function signIn(res, email) {
  let acc = await db.getAccountByEmail(email);
  if (!acc) acc = await db.createAccount(email);
  if (!acc) throw new Error("account not created");
  const uid = -Number(acc.id);
  await Promise.all([
    db.touchAccount(acc.id),
    db.sb("users?on_conflict=telegram_id", { method: "POST", headers: { Prefer: "resolution=ignore-duplicates" }, body: JSON.stringify({ telegram_id: uid, email }) })
  ]);
  // the store reviewer sees every paid part: a subscription row of its own, no Stripe behind it
  if (isReviewer(email) && !db.isActive(await db.getSubscription(uid))) {
    await db.upsert("subscriptions", "telegram_id", { telegram_id: uid, status: "active", payment_provider: "review", expires_at: "2099-01-01T00:00:00Z", updated_at: new Date().toISOString() });
  }
  return res.status(200).json({ session: session.sign(uid), email });
}

/** Deletes the person entirely: an open Stripe subscription is cancelled first, then every table, then the account. */
async function remove(req, res) {
  const a = await authed(req, res); if (!a) return;
  const { tid, user } = a;
  const sub = await db.getSubscription(tid);
  if (sub && sub.stripe_subscription_id && db.isActive(sub)) {
    try { await stripe(`subscriptions/${encodeURIComponent(sub.stripe_subscription_id)}`, { method: "DELETE" }); }
    catch (e) { console.error("cancel on delete", e.message); }
  }
  await db.deleteUserData(tid);
  if (Number(user.id) < 0) await db.deleteAccount(-Number(user.id));
  return res.status(200).json({ ok: true });
}

module.exports = async function handler(req, res) {
  try {
    if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
    const body = await readJson(req);
    if (body.action === "start") return await start(res, body);
    if (body.action === "verify") return await verify(res, body);
    if (body.action === "delete") return await remove({ ...req, body }, res);
    return res.status(400).json({ error: "Neznámá akce." });
  } catch (e) {
    console.error("ucet error", e);
    return res.status(500).json({ error: "Teď se to nepovedlo. Zkuste to prosím za chvíli." });
  }
};
