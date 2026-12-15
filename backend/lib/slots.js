// Extra places for close people: a recurring item on the person's Stripe subscription (quantity = slots).
// The item is added or removed here; the webhook mirrors the quantity into users.extra_slots.
const { stripe } = require("./stripe");

const slotPriceId = () => process.env.STRIPE_SLOT_PRICE_ID || "";
const priceOf = it => (it.price && it.price.id) || it.price;

/** Number of extra slots carried by a Stripe subscription object (0 when the price is not configured). */
function slotsOf(subscription) {
  const price = slotPriceId();
  if (!price || !subscription || !Array.isArray(subscription.items?.data)) return 0;
  return subscription.items.data.filter(it => priceOf(it) === price).reduce((n, it) => n + Number(it.quantity || 0), 0);
}

function slotItem(subscription) {
  const price = slotPriceId();
  return (subscription.items?.data || []).find(it => priceOf(it) === price) || null;
}

/** Adds one slot; the prorated part of the month is invoiced right away. Returns the new quantity. */
async function addSlot(subscriptionId) {
  const sub = await stripe(`subscriptions/${encodeURIComponent(subscriptionId)}`, { method: "GET" });
  const item = slotItem(sub);
  const p = new URLSearchParams();
  p.append("proration_behavior", "always_invoice");
  if (item) {
    const qty = Number(item.quantity || 0) + 1;
    p.append("quantity", String(qty));
    await stripe(`subscription_items/${encodeURIComponent(item.id)}`, { params: p });
    return qty;
  }
  p.append("subscription", sub.id); p.append("price", slotPriceId()); p.append("quantity", "1");
  await stripe("subscription_items", { params: p });
  return 1;
}

/** Removes one slot; the unused part of the month comes back as credit on the next invoice. Returns the new quantity. */
async function removeSlot(subscriptionId) {
  const sub = await stripe(`subscriptions/${encodeURIComponent(subscriptionId)}`, { method: "GET" });
  const item = slotItem(sub);
  if (!item) return 0;
  const left = Number(item.quantity || 0) - 1;
  const p = new URLSearchParams();
  p.append("proration_behavior", "create_prorations");
  if (left > 0) {
    p.append("quantity", String(left));
    await stripe(`subscription_items/${encodeURIComponent(item.id)}`, { params: p });
  } else {
    await stripe(`subscription_items/${encodeURIComponent(item.id)}`, { method: "DELETE", params: p });
  }
  return Math.max(0, left);
}

module.exports = { slotPriceId, slotsOf, addSlot, removeSlot };
