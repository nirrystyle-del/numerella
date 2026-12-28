// POST /api/dar  { initData | session, action: "list" | "redeem", code? }
// Gifts. "list": prices for the gift screen and the codes this person bought (with whether each was
// redeemed), so the giver can copy a code and send it on. "redeem": the recipient enters a code and
// the months are added to their access (lib/gifts.js).
const { authed } = require("../lib/telegram");
const db = require("../lib/supabase");
const gifts = require("../lib/gifts");

const fmt = (amount, cur) => cur === "eur" ? `${Math.round(amount / 100)} €` : `${Math.round(amount / 100).toLocaleString("cs-CZ")} Kč`;

module.exports = async function handler(req, res) {
  try {
    const a = await authed(req, res); if (!a) return;
    const { tid, body } = a;
    if (body.action === "redeem") {
      if (!String(body.code || "").trim()) return res.status(400).json({ error: "Napište prosím kód." });
      const r = await gifts.redeem(tid, body.code);
      if (r.error) return res.status(400).json({ error: r.error });
      return res.status(200).json(r);
    }
    const P = gifts.prices();
    const options = Object.keys(P).map(Number).sort((x, y) => x - y).map(m => ({ months: m, label: P[m].label, czk: fmt(P[m].czk, "czk"), eur: fmt(P[m].eur, "eur") }));
    const bought = (await db.giftsBought(tid)) || [];
    return res.status(200).json({ options, bought: bought.map(g => ({ code: g.code, months: g.months, redeemed: Boolean(g.redeemed_at), at: g.created_at })) });
  } catch (e) {
    console.error("dar error", e);
    return res.status(500).json({ error: "Dárky se teď nenačetly. Zkuste to prosím za chvíli." });
  }
};
