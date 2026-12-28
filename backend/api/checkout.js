// POST /api/checkout  { initData, kind?, plan? }   plan: m1 | m3 | m6 | m12 (lib/plans.js)
// Creates a Stripe Checkout Session for the subscription. The telegram_id in the metadata comes
// only from the verified Telegram initData, never from the request body or query string.
// kind "slot" / "slot_remove": one more (one less) monthly place for a close person on the existing
// subscription; no Checkout page, the card on file is charged for the rest of the month.
// kind "pack": a one-off Checkout for a pack of extra questions (lib/packs.js); subscribers only.
const { authed } = require("../lib/telegram");
const { stripe } = require("../lib/stripe");
const db = require("../lib/supabase");
const slots = require("../lib/slots");
const { FREE_SLOTS } = require("../lib/blizci");
const plans = require("../lib/plans");
const packs = require("../lib/packs");
const gifts = require("../lib/gifts");

async function slotChange(res, tid, kind) {
  if (!slots.slotPriceId()) return res.status(400).json({ error: "Další místa pro blízké zatím nejde přidat." });
  const sub = await db.getSubscription(tid);
  if (!db.isActive(sub) || !sub.stripe_subscription_id) return res.status(402).json({ error: "Další místa pro blízké jsou součástí předplatného." });
  const row = await db.getProfile(tid);
  const extra = Number((row && row.extra_slots) || 0);
  let now;
  if (kind === "slot") {
    now = await slots.addSlot(sub.stripe_subscription_id);
  } else {
    if (extra < 1) return res.status(400).json({ error: "Žádné přidané místo nemáte." });
    const people = await db.getPeople(tid);
    const top = people.find(p => Number(p.slot) === FREE_SLOTS + extra);
    if (top && top.name) return res.status(409).json({ error: "Nejdřív prosím odeberte člověka z posledního místa." });
    now = await slots.removeSlot(sub.stripe_subscription_id);
  }
  await db.patchUser(tid, { extra_slots: now });
  return res.status(200).json({ slots: FREE_SLOTS + now, extra: now });
}

/** One-off payment for a pack of questions; the webhook credits it on checkout.session.completed. */
async function packCheckout(res, tid, user, via) {
  if (!packs.enabled()) return res.status(400).json({ error: "Další otázky zatím nejde přikoupit." });
  if (!(await db.hasActiveAccess(tid))) return res.status(402).json({ error: "Balíček otázek je doplněk k předplatnému." });
  const appUrl = (process.env.APP_URL || "").replace(/\/$/, "");
  const sub = await db.getSubscription(tid);
  const bot = process.env.BOT_LINK ? `&bot=${encodeURIComponent(process.env.BOT_LINK)}` : "";
  const params = new URLSearchParams();
  params.append("mode", "payment");
  params.append("line_items[0][price]", packs.priceId());
  params.append("line_items[0][quantity]", "1");
  params.append("success_url", via === "email" ? `${appUrl}/?platba=ok` : `${appUrl}/platba.html?stav=ok${bot}`);
  params.append("cancel_url", via === "email" ? `${appUrl}/?platba=zruseno` : `${appUrl}/platba.html?stav=zruseno${bot}`);
  params.append("client_reference_id", tid);
  params.append("metadata[telegram_id]", tid);
  params.append("metadata[kind]", "pack");
  if (sub && sub.stripe_customer_id) params.append("customer", sub.stripe_customer_id);
  else if (via === "email" && user.email) params.append("customer_email", user.email);
  const session = await stripe("checkout/sessions", { params });
  return res.status(200).json({ url: session.url });
}

/** A gift: one payment with an inline price (no Stripe price to create), the webhook writes the code. */
async function giftCheckout(res, tid, user, via, body) {
  const months = Number(body.months) || 1;
  const price = gifts.prices()[months];
  if (!price) return res.status(400).json({ error: "Takovou délku dárku nenabízím." });
  const currency = body.currency === "eur" ? "eur" : "czk";
  const appUrl = (process.env.APP_URL || "").replace(/\/$/, "");
  const sub = await db.getSubscription(tid);
  const bot = process.env.BOT_LINK ? `&bot=${encodeURIComponent(process.env.BOT_LINK)}` : "";
  const params = new URLSearchParams();
  params.append("mode", "payment");
  params.append("line_items[0][price_data][currency]", currency);
  params.append("line_items[0][price_data][unit_amount]", String(price[currency]));
  params.append("line_items[0][price_data][product_data][name]", `Numerella dárkem: ${price.label}`);
  params.append("line_items[0][price_data][product_data][description]", "Dárkový kód na předplatné Numerelly. Po zaplacení ho najdete v aplikaci v části Já → Darovat Numerellu.");
  params.append("line_items[0][quantity]", "1");
  params.append("success_url", via === "email" ? `${appUrl}/?platba=ok&dar=1` : `${appUrl}/platba.html?stav=ok&dar=1${bot}`);
  params.append("cancel_url", via === "email" ? `${appUrl}/?platba=zruseno` : `${appUrl}/platba.html?stav=zruseno${bot}`);
  params.append("client_reference_id", tid);
  params.append("metadata[telegram_id]", tid);
  params.append("metadata[kind]", "gift");
  params.append("metadata[months]", String(months));
  if (sub && sub.stripe_customer_id) params.append("customer", sub.stripe_customer_id);
  else if (via === "email" && user.email) params.append("customer_email", user.email);
  const session = await stripe("checkout/sessions", { params });
  return res.status(200).json({ url: session.url });
}

module.exports = async function handler(req, res) {
  try {
    const a = await authed(req, res); if (!a) return;
    const { tid, body, user, via } = a;
    const kind = body.kind || "subscription";
    if (kind === "slot" || kind === "slot_remove") return slotChange(res, tid, kind);
    if (kind === "pack") return packCheckout(res, tid, user, via);
    if (kind === "gift") return giftCheckout(res, tid, user, via, body);

    const plan = plans.priceFor(body.plan);
    const priceId = plan.priceId;
    const appUrl = (process.env.APP_URL || "").replace(/\/$/, "");
    if (!priceId || !appUrl) throw new Error("Missing STRIPE_PRICE_ID or APP_URL");

    const sub = await db.getSubscription(tid);
    if (db.isActive(sub)) return res.status(409).json({ error: "Předplatné už máte aktivní." });

    const bot = process.env.BOT_LINK ? `&bot=${encodeURIComponent(process.env.BOT_LINK)}` : "";
    const params = new URLSearchParams();
    params.append("mode", "subscription");
    params.append("line_items[0][price]", priceId);
    params.append("line_items[0][quantity]", "1");
    // outside Telegram the browser comes straight back into the signed-in app
    params.append("success_url", via === "email" ? `${appUrl}/?platba=ok` : `${appUrl}/platba.html?stav=ok${bot}`);
    params.append("cancel_url", via === "email" ? `${appUrl}/?platba=zruseno` : `${appUrl}/platba.html?stav=zruseno${bot}`);
    if (via === "email" && user.email && !(sub && sub.stripe_customer_id)) params.append("customer_email", user.email);
    params.append("client_reference_id", tid);
    params.append("metadata[telegram_id]", tid);
    params.append("subscription_data[metadata][telegram_id]", tid);
    params.append("subscription_data[metadata][plan]", plan.id);
    params.append("allow_promotion_codes", "true");
    if (sub && sub.stripe_customer_id) params.append("customer", sub.stripe_customer_id);

    const session = await stripe("checkout/sessions", { params });
    return res.status(200).json({ url: session.url });
  } catch (e) {
    console.error("checkout error", e);
    return res.status(500).json({ error: "Platbu se teď nepodařilo připravit. Zkuste to prosím za chvíli." });
  }
};
