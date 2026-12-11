// POST /api/customer-portal  { initData }
// Opens the Stripe billing portal for the VERIFIED Telegram user only. (The old version took
// telegram_id from the query string, so anyone could open someone else's billing.)
const { verifyInitData } = require("../lib/telegram");
const db = require("../lib/supabase");
const { stripe } = require("../lib/stripe");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    const { initData } = req.body || {};
    const user = verifyInitData(initData, process.env.TELEGRAM_BOT_TOKEN);
    if (!user) return res.status(401).json({ error: "Otevřete prosím aplikaci znovu přes Telegram." });
    const appUrl = process.env.APP_URL;
    if (!appUrl) throw new Error("Missing APP_URL");

    const sub = await db.getSubscription(String(user.id));
    if (!sub || !sub.stripe_customer_id) {
      return res.status(404).json({ error: "K Vašemu účtu zatím nepatří žádné předplatné přes kartu." });
    }
    const params = new URLSearchParams();
    params.append("customer", sub.stripe_customer_id);
    params.append("return_url", appUrl);
    const portal = await stripe("billing_portal/sessions", { params });
    return res.status(200).json({ url: portal.url });
  } catch (e) {
    console.error("customer portal error", e);
    return res.status(500).json({ error: "Správu předplatného se teď nepodařilo otevřít. Zkuste to prosím za chvíli." });
  }
};
