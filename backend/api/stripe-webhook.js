// POST /api/stripe-webhook  (called by Stripe)
// Same event handling as the production app, but the Stripe signature is verified first, so
// nobody can grant themselves access by posting a fake event.
const db = require("../lib/supabase");
const { stripe, verifySignature } = require("../lib/stripe");

function readRaw(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", c => chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c)));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function getSubscription(id) {
  return stripe(`subscriptions/${encodeURIComponent(id)}`, { method: "GET" });
}

async function saveAccess(subscription, statusOverride) {
  const telegramId = subscription.metadata?.telegram_id;
  if (!telegramId || telegramId === "unknown") throw new Error("Missing telegram_id in Stripe subscription metadata");

  const stripeStatus = statusOverride || subscription.status || "unknown";
  const accessStatus = stripeStatus === "active" || stripeStatus === "trialing" ? "active" : stripeStatus;
  // Newer Stripe API versions moved current_period_end onto the subscription items.
  const end = subscription.current_period_end || subscription.items?.data?.[0]?.current_period_end;
  const periodEnd = end ? new Date(end * 1000).toISOString() : null;

  const payload = {
    telegram_id: String(telegramId),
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

  const updated = await db.sb(`subscriptions?telegram_id=eq.${encodeURIComponent(String(telegramId))}`, {
    method: "PATCH",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify(payload)
  });
  if (Array.isArray(updated) && updated.length) return;
  await db.sb("subscriptions", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({ ...payload, started_at: new Date().toISOString() })
  });
}

async function processEvent(event) {
  const obj = event.data && event.data.object;
  if (!obj) return;
  if (event.type === "checkout.session.completed" && obj.subscription) {
    await saveAccess(await getSubscription(obj.subscription));
  }
  if (event.type === "invoice.paid" && obj.subscription) {
    await saveAccess(await getSubscription(obj.subscription));
  }
  if (event.type === "invoice.payment_failed" && obj.subscription) {
    await saveAccess(await getSubscription(obj.subscription), "payment_failed");
  }
  if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
    await saveAccess(obj);
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).send("Method not allowed");
  let event;
  try {
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!secret) return res.status(500).send("Missing STRIPE_WEBHOOK_SECRET");
    const raw = typeof req.body === "string" ? req.body : Buffer.isBuffer(req.body) ? req.body.toString("utf8") : await readRaw(req);
    if (!verifySignature(raw, req.headers["stripe-signature"], secret)) {
      return res.status(400).send("Invalid signature");
    }
    event = JSON.parse(raw);
  } catch (e) {
    return res.status(400).send("Invalid payload");
  }
  try {
    await processEvent(event);
    return res.status(200).json({ received: true });
  } catch (e) {
    console.error("Stripe webhook error:", e);
    // 500 makes Stripe retry later.
    return res.status(500).send("Webhook error: " + e.message);
  }
};

// Vercel must not parse the body: the signature is computed over the exact raw bytes.
module.exports.config = { api: { bodyParser: false } };
