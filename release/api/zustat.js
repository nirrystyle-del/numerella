// POST /api/zustat  { initData, action: "offer" | "accept" }
// The offer before cancelling. "offer" says whether Numerella may offer a lower price for the next
// periods (half price on a monthly plan, a third off on longer ones, at most OFFER_LIMIT times in
// 365 days). "accept" puts the discount on the person's Stripe subscription (a repeating coupon) and
// records it, so the person stays and pays less for OFFER_MONTHS periods. Cancelling itself happens
// in the Stripe customer portal as before; the app only shows this offer first.
const { authed } = require("./_lib/telegram");
const db = require("./_lib/supabase");
const { stripe } = require("./_lib/stripe");
const plans = require("./_lib/plans");

const sinceYear = () => new Date(Date.now() - 365 * 86400000).toISOString();

async function subscriptionOf(tid) {
  const sub = await db.getSubscription(tid);
  if (!db.isActive(sub) || !sub.stripe_subscription_id) return null;
  return sub;
}

module.exports = async function handler(req, res) {
  try {
    const a = await authed(req, res); if (!a) return;
    const { tid, body } = a;
    const action = body.action === "accept" ? "accept" : "offer";

    const sub = await subscriptionOf(tid);
    if (!sub) return res.status(402).json({ error: "Nemáte aktivní předplatné přes kartu." });
    const used = await db.countOffers(tid, sinceYear());
    const left = Math.max(0, plans.OFFER_LIMIT - used);

    const stripeSub = await stripe(`subscriptions/${sub.stripe_subscription_id}`, { method: "GET" });
    if (stripeSub.cancel_at_period_end) return res.status(200).json({ eligible: false, reason: "cancelled" });
    const months = plans.monthsOf(stripeSub);
    const percent = plans.offerPercent(months);
    const hasDiscount = Boolean((stripeSub.discounts && stripeSub.discounts.length) || stripeSub.discount);

    if (action === "offer") {
      return res.status(200).json({ eligible: left > 0 && !hasDiscount, percent, periods: plans.OFFER_MONTHS, months, left });
    }

    if (left <= 0) return res.status(409).json({ error: "Tuto nabídku jste letos už využili." });
    if (hasDiscount) return res.status(409).json({ error: "Na předplatném už sleva je." });

    const cp = new URLSearchParams();
    cp.append("percent_off", String(percent));
    cp.append("duration", "repeating");
    cp.append("duration_in_months", String(plans.OFFER_MONTHS * months));
    cp.append("name", `Numerella: zůstávám, ${percent} %`);
    cp.append("metadata[telegram_id]", String(tid));
    const coupon = await stripe("coupons", { params: cp });

    const up = new URLSearchParams();
    up.append("discounts[0][coupon]", coupon.id);
    await stripe(`subscriptions/${sub.stripe_subscription_id}`, { params: up });

    await db.saveOffer(tid, { percent, coupon: coupon.id, months });
    return res.status(200).json({ accepted: true, percent, periods: plans.OFFER_MONTHS, left: left - 1 });
  } catch (e) {
    console.error("zustat error", e);
    return res.status(500).json({ error: "Nabídku se teď nepodařilo připravit. Zkuste to prosím za chvíli." });
  }
};
