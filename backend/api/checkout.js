// POST /api/checkout  { initData }
// Creates a Stripe Checkout Session for the subscription. The telegram_id in the metadata comes
// only from the verified Telegram initData, never from the request body or query string.
const { verifyInitData } = require("../lib/telegram");
const { stripe } = require("../lib/stripe");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    const { initData } = req.body || {};
    const user = verifyInitData(initData, process.env.TELEGRAM_BOT_TOKEN);
    if (!user) return res.status(401).json({ error: "Otevřete prosím aplikaci znovu přes Telegram." });
    const priceId = process.env.STRIPE_PRICE_ID;
    const appUrl = process.env.APP_URL;
    if (!priceId || !appUrl) throw new Error("Missing STRIPE_PRICE_ID or APP_URL");
    const tid = String(user.id);

    const params = new URLSearchParams();
    params.append("mode", "subscription");
    params.append("line_items[0][price]", priceId);
    params.append("line_items[0][quantity]", "1");
    params.append("success_url", `${appUrl}?payment=success`);
    params.append("cancel_url", `${appUrl}?payment=cancel`);
    params.append("client_reference_id", tid);
    params.append("metadata[telegram_id]", tid);
    params.append("subscription_data[metadata][telegram_id]", tid);

    const session = await stripe("checkout/sessions", { params });
    return res.status(200).json({ url: session.url });
  } catch (e) {
    console.error("checkout error", e);
    return res.status(500).json({ error: "Platbu se teď nepodařilo připravit. Zkuste to prosím za chvíli." });
  }
};
