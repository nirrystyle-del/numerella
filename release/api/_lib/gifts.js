// Gift subscriptions: 1 or 3 months, paid once by the giver, redeemed by a code.
// Prices in the smallest unit (haléře / cents) mirror PLANS in app/js/config.js; GIFT_PRICES_JSON overrides.
const crypto = require("crypto");
const db = require("./supabase");
const { stripe } = require("./stripe");

const DEFAULT = { 1: { czk: 34900, eur: 1400, label: "1 měsíc" }, 3: { czk: 78900, eur: 3200, label: "3 měsíce" } };
function prices() {
  try { return { ...DEFAULT, ...JSON.parse(process.env.GIFT_PRICES_JSON || "{}") }; } catch { return DEFAULT; }
}
const MONTHS = () => Object.keys(prices()).map(Number);

/** A code people can read aloud: no 0/O/1/I, grouped NUMA-XXXX-XXXX. */
function makeCode() {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(8);
  const s = Array.from(bytes, b => abc[b % abc.length]).join("");
  return `NUMA-${s.slice(0, 4)}-${s.slice(4, 8)}`;
}
const normalize = code => String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^NUMA/, "").replace(/(.{4})(.{4})/, "NUMA-$1-$2");

/** Writes the gift once per Checkout session. Returns the code (new or already stored). */
async function credit({ sessionId, buyerId, months, currency, amount }) {
  const seen = sessionId ? await db.getGiftBySession(sessionId) : null;
  if (seen) return seen.code;
  for (let i = 0; i < 5; i++) {
    const code = makeCode();
    if (await db.getGift(code)) continue;
    await db.addGift({ code, months: Number(months), buyer_id: buyerId == null ? null : Number(buyerId), currency: currency || null, amount: amount == null ? null : Number(amount), stripe_session: sessionId || null });
    return code;
  }
  throw new Error("gift code collision");
}

/** Adds the months to the person's access. A running Stripe subscription cannot take a gift (Stripe would bill on regardless). */
async function redeem(tid, rawCode) {
  const code = normalize(rawCode);
  const gift = await db.getGift(code);
  if (!gift) return { error: "Takový kód neznám. Zkontrolujte prosím písmena a číslice." };
  if (gift.redeemed_by) return { error: Number(gift.redeemed_by) === Number(tid) ? "Tenhle kód už máte uplatněný." : "Tenhle kód už někdo uplatnil." };
  const sub = await db.getSubscription(tid);
  const active = db.isActive(sub);
  if (active && sub.stripe_subscription_id && ["active", "trialing"].includes(sub.subscription_status || sub.status)) {
    // a Stripe subscription that will renew keeps billing whatever we write here; one that is cancelled runs out and the gift follows
    let renews = true;
    try { const ss = await stripe(`subscriptions/${sub.stripe_subscription_id}`, { method: "GET" }); renews = !ss.cancel_at_period_end && ss.status !== "canceled"; } catch { renews = true; }
    if (renews) return { error: "Máte běžící předplatné, které se obnovuje samo. Kód si schovejte a uplatněte ho, až předplatné zrušíte nebo skončí, měsíce se nikam neztratí." };
  }
  const base = active && sub.expires_at ? new Date(sub.expires_at) : new Date();
  const until = new Date(base); until.setMonth(until.getMonth() + Number(gift.months));
  await db.upsert("subscriptions", "telegram_id", {
    telegram_id: Number(tid), status: "active", payment_provider: "gift", provider: "gift", expires_at: until.toISOString(), subscription_until: until.toISOString(),
    stripe_subscription_id: null, subscription_status: "gift", stripe_customer_id: sub && sub.stripe_customer_id ? sub.stripe_customer_id : null,
    updated_at: new Date().toISOString()
  });
  await db.updateGift(code, { redeemed_by: Number(tid), redeemed_at: new Date().toISOString() });
  return { ok: true, months: Number(gift.months), expiresAt: until.toISOString() };
}

module.exports = { prices, MONTHS, makeCode, normalize, credit, redeem };
