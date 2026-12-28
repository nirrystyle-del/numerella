// POST /api/stripe-webhook  (called by Stripe)
// The signature is verified over the raw bytes first, so nobody can grant themselves access by
// posting a fake event. The subscription state is then fetched from Stripe for every event, never
// taken from the event body, and mirrored into subscriptions (access) and users.extra_slots.
const db = require("./_lib/supabase");
const { stripe, verifySignature } = require("./_lib/stripe");
const { readRaw } = require("./_lib/body");
const slots = require("./_lib/slots");
const packs = require("./_lib/packs");
const gifts = require("./_lib/gifts");

const getSubscription = id => stripe(`subscriptions/${encodeURIComponent(id)}`, { method: "GET" });
const telegramIdOf = sub => { const t = sub.metadata && sub.metadata.telegram_id; return t && /^-?\d+$/.test(String(t)) ? String(t) : null; };   // negative = e-mail account

async function saveAccess(subscription, statusOverride) {
  const telegramId = telegramIdOf(subscription);
  if (!telegramId) { console.error("Stripe subscription without telegram_id:", subscription.id); return; }

  const stripeStatus = statusOverride || subscription.status || "unknown";
  const accessStatus = stripeStatus === "active" || stripeStatus === "trialing" ? "active" : stripeStatus;
  // Newer Stripe API versions moved current_period_end onto the subscription items.
  const end = subscription.current_period_end || subscription.items?.data?.[0]?.current_period_end;
  const periodEnd = end ? new Date(end * 1000).toISOString() : null;

  const payload = {
    telegram_id: telegramId,
    status: accessStatus,
    provider: "stripe",
    expires_at: periodEnd,
    payment_provider: "stripe",
    stripe_customer_id: String(subscription.customer || ""),
    stripe_subscription_id: String(subscription.id || ""),
    subscription_status: stripeStatus,
    subscription_until: periodEnd,
    updated_at: new Date().toISOString()
  };
  const updated = await db.sb(`subscriptions?telegram_id=eq.${db.q(telegramId)}`, {
    method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify(payload)
  });
  if (!(Array.isArray(updated) && updated.length)) {
    await db.sb("subscriptions", {
      method: "POST", headers: { Prefer: "return=representation" },
      body: JSON.stringify({ ...payload, started_at: new Date().toISOString() })
    });
  }
  // extra places for close people live as a recurring item on the subscription; its quantity is the truth
  const gone = stripeStatus === "canceled" || stripeStatus === "incomplete_expired";
  await db.patchUser(telegramId, { extra_slots: gone ? 0 : slots.slotsOf(subscription) });
}

async function processEvent(event) {
  const obj = event.data && event.data.object;
  if (!obj) return;
  const subId = typeof obj.subscription === "string" ? obj.subscription : obj.subscription?.id;
  switch (event.type) {
    case "checkout.session.completed":
      // a pack of questions: one-off payment, credited once per session
      if (obj.mode === "payment" && obj.metadata && obj.metadata.kind === "pack" && obj.payment_status === "paid") {
        const tid = telegramIdOf(obj);
        if (tid) await packs.credit(tid, obj.id);
        break;
      }
      // a gift: one-off payment, one code per session
      if (obj.mode === "payment" && obj.metadata && obj.metadata.kind === "gift" && obj.payment_status === "paid") {
        await gifts.credit({ sessionId: obj.id, buyerId: telegramIdOf(obj), months: obj.metadata.months, currency: obj.currency, amount: obj.amount_total });
        break;
      }
      if (subId) await saveAccess(await getSubscription(subId));
      break;
    case "invoice.paid":
      if (subId) await saveAccess(await getSubscription(subId));
      break;
    case "invoice.payment_failed":
      if (subId) await saveAccess(await getSubscription(subId), "payment_failed");
      break;
    case "customer.subscription.created":
    case "customer.subscription.updated":
      if (obj.id) await saveAccess(await getSubscription(obj.id));
      break;
    case "customer.subscription.deleted":
      await saveAccess(obj, "canceled");
      break;
    default:
      break;
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).send("Method not allowed");
  let event;
  try {
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!secret) return res.status(500).send("Missing STRIPE_WEBHOOK_SECRET");
    // a pre-parsed body means Vercel's body parser ran: re-serialised JSON cannot be checked against the signature
    if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) return res.status(400).send("Body must be raw");
    const raw = await readRaw(req);
    if (!verifySignature(raw, req.headers["stripe-signature"], secret)) return res.status(400).send("Invalid signature");
    event = JSON.parse(raw);
  } catch {
    return res.status(400).send("Invalid payload");
  }
  try {
    await processEvent(event);
    return res.status(200).json({ received: true });
  } catch (e) {
    console.error("Stripe webhook error:", e);
    return res.status(500).send("Webhook error: " + e.message);   // 500 makes Stripe retry later
  }
};

// Vercel must not parse the body: the signature is computed over the exact raw bytes.
module.exports.config = { api: { bodyParser: false } };
