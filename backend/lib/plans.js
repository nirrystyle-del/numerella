// Subscription plans: one Stripe recurring price per length. The monthly price is the only required
// one; a longer plan is offered in the app only when its price id is set in Vercel.
// Prices are shown by the app (PLANS in app/js/config.js), Stripe charges what the price id says.
const PLANS = [
  { id: "m1", months: 1, env: "STRIPE_PRICE_ID" },
  { id: "m3", months: 3, env: "STRIPE_PRICE_3M_ID" },
  { id: "m6", months: 6, env: "STRIPE_PRICE_6M_ID" },
  { id: "m12", months: 12, env: "STRIPE_PRICE_12M_ID" }
];

const priceIdOf = plan => process.env[plan.env] || "";
/** Plans the app may offer right now: the monthly one always, the others when configured. */
const available = () => PLANS.filter(p => priceIdOf(p)).map(p => p.id);
/** The Stripe price for a plan id, or the monthly price when the plan is unknown or not configured. */
function priceFor(planId) {
  const plan = PLANS.find(p => p.id === planId && priceIdOf(p)) || PLANS[0];
  return { id: plan.id, months: plan.months, priceId: priceIdOf(plan) };
}

/* ---------- the offer before cancelling ---------- */
const OFFER_LIMIT = Number(process.env.OFFER_LIMIT || 2);          // per 365 days
const OFFER_MONTHS = Number(process.env.OFFER_MONTHS || 3);        // the discount runs this many billing periods
/** Percent off for the plan the person is on: half price on a monthly plan, a third off on longer ones. */
const offerPercent = months => (Number(months) <= 1 ? 50 : 30);
/** Months of a Stripe subscription from its price's recurring interval. */
function monthsOf(sub) {
  const r = sub && sub.items && sub.items.data && sub.items.data[0] && sub.items.data[0].price && sub.items.data[0].price.recurring;
  if (!r) return 1;
  return r.interval === "year" ? 12 * (r.interval_count || 1) : (r.interval_count || 1);
}

module.exports = { PLANS, available, priceFor, OFFER_LIMIT, OFFER_MONTHS, offerPercent, monthsOf };
