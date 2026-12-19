// Packs of extra questions on top of the daily limit: one-off Stripe payment, PACK.questions for
// PACK.price, valid PACK.days from purchase. Spent oldest first, only after the day's questions are gone.
const db = require("./supabase");

const PACK = {
  questions: Number(process.env.PACK_QUESTIONS || 15),
  days: Number(process.env.PACK_DAYS || 30),
  price: process.env.PACK_PRICE_TEXT || "50 Kč / 2 €"
};
const priceId = () => process.env.STRIPE_PACK_PRICE_ID || "";
const enabled = () => Boolean(priceId());

/** Unexpired packs with something left, oldest expiry first. */
async function openPacks(tid) {
  const rows = await db.getPacks(tid);
  const now = Date.now();
  return rows.filter(r => new Date(r.expires_at).getTime() > now && Number(r.used) < Number(r.bought))
    .sort((a, b) => new Date(a.expires_at) - new Date(b.expires_at));
}
async function balance(tid) {
  const rows = await openPacks(tid);
  const left = rows.reduce((s, r) => s + (Number(r.bought) - Number(r.used)), 0);
  return { left, until: rows.length ? rows[rows.length - 1].expires_at : null };
}
/** Takes one question from the pack that expires first. Returns the remaining balance, or null when there was none. */
async function spendOne(tid) {
  const rows = await openPacks(tid);
  if (!rows.length) return null;
  await db.patchPack(rows[0].id, { used: Number(rows[0].used) + 1 });
  return (await balance(tid)).left;
}
/** Credits a paid pack once per Stripe session (the webhook can arrive twice). */
async function credit(tid, sessionId) {
  if (sessionId && await db.getPackBySession(sessionId)) return false;
  const expires = new Date(Date.now() + PACK.days * 86400e3).toISOString();
  await db.addPack({ telegram_id: Number(tid), bought: PACK.questions, used: 0, expires_at: expires, stripe_session: sessionId || null });
  return true;
}

module.exports = { PACK, priceId, enabled, balance, spendOne, credit };
