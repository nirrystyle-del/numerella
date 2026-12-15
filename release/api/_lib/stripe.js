// Plain REST calls to Stripe (same endpoints as the production app) plus webhook signature check.
const crypto = require("crypto");

async function stripe(path, { method = "POST", params } = {}) {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("Missing STRIPE_SECRET_KEY");
  const r = await fetch(`https://api.stripe.com/v1/${path}`, {
    method,
    headers: { Authorization: `Bearer ${key}`, ...(params ? { "Content-Type": "application/x-www-form-urlencoded" } : {}) },
    body: params || undefined
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error?.message || `Stripe ${r.status}`);
  return data;
}

// Stripe-Signature: t=1700000000,v1=hex[,v1=hex...]  signed payload = `${t}.${rawBody}`
function verifySignature(rawBody, header, secret, toleranceSec = 300, nowSec = Math.floor(Date.now() / 1000)) {
  if (!rawBody || !header || !secret) return false;
  let t = null; const sigs = [];
  for (const part of String(header).split(",")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    const k = part.slice(0, i).trim(), v = part.slice(i + 1).trim();
    if (k === "t") t = Number(v);
    if (k === "v1") sigs.push(v);
  }
  if (!t || !sigs.length) return false;
  if (Math.abs(nowSec - t) > toleranceSec) return false;
  const expected = Buffer.from(crypto.createHmac("sha256", secret).update(`${t}.${rawBody}`).digest("hex"), "hex");
  return sigs.some(s => {
    if (!/^[0-9a-f]+$/i.test(s)) return false;
    const b = Buffer.from(s, "hex");
    return b.length === expected.length && crypto.timingSafeEqual(b, expected);
  });
}

module.exports = { stripe, verifySignature };
