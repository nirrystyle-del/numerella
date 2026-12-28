// POST /api/admin  { initData | session }
// Nina's overview (Já → Správa): people, subscriptions, what they did this week, and what Claude cost,
// from the token counts in `naklady` (sql/013). Only ids in ADMIN_IDS (or, without it, FREE_ACCESS_IDS).
const { authed } = require("../lib/telegram");
const db = require("../lib/supabase");

/** USD per million tokens; CLAUDE_PRICES_JSON overrides, e.g. {"claude-sonnet-5-5":{"in":3,"out":15,"cacheRead":0.3,"cacheWrite":3.75}} */
const DEFAULT_PRICES = {
  "claude-sonnet-5-5": { in: 3, out: 15, cacheRead: 0.3, cacheWrite: 3.75 },
  "claude-opus-5-5": { in: 15, out: 75, cacheRead: 1.5, cacheWrite: 18.75 }
};
function prices() {
  try { return { ...DEFAULT_PRICES, ...JSON.parse(process.env.CLAUDE_PRICES_JSON || "{}") }; } catch { return DEFAULT_PRICES; }
}
const CZK_PER_USD = Number(process.env.CZK_PER_USD || 23);

function isAdmin(tid) {
  const list = String(process.env.ADMIN_IDS || process.env.FREE_ACCESS_IDS || "").split(",").map(s => s.trim()).filter(Boolean);
  return list.includes(String(tid));
}

/** Adds an estimated price to each cost line and sums them. */
function priced(lines) {
  const P = prices();
  let usd = 0;
  const out = lines.map(l => {
    const p = P[l.model] || Object.values(P)[0];
    const cost = (l.input * p.in + l.output * p.out + l.cacheRead * p.cacheRead + l.cacheWrite * p.cacheWrite) / 1e6;
    usd += cost;
    return { ...l, usd: Math.round(cost * 100) / 100 };
  }).sort((a, b) => b.usd - a.usd);
  return { lines: out, usd: Math.round(usd * 100) / 100, czk: Math.round(usd * CZK_PER_USD) };
}

const ago = days => new Date(Date.now() - days * 86400000).toISOString();

module.exports = async function handler(req, res) {
  try {
    const a = await authed(req, res); if (!a) return;
    if (!isAdmin(a.tid)) return res.status(403).json({ error: "Tahle část patří Nině." });
    const now = new Date().toISOString(), d7 = ago(7), d30 = ago(30);
    const [total, email, new7, new30, active, notes7, letters7, questions7, spreads7, packs30, cost7, cost30] = await Promise.all([
      db.countRows("users", "birth_day=not.is.null"),
      db.countRows("users", "telegram_id=lt.0"),
      db.countRows("users", `created_at=gte.${d7}`),
      db.countRows("users", `created_at=gte.${d30}`),
      db.countRows("subscriptions", `status=eq.active&or=(expires_at.is.null,expires_at.gt.${now})`),
      db.countRows("dny", `note=not.is.null&updated_at=gte.${d7}`),
      db.countRows("dopisy", `created_at=gte.${d7}`),
      db.countRows("messages", `role=eq.user&created_at=gte.${d7}`),
      db.countRows("messages", `kind=eq.spread&created_at=gte.${d7}`),
      db.countRows("balicky", `created_at=gte.${d30}`),
      db.costsSince(d7),
      db.costsSince(d30)
    ]);
    const c7 = priced(cost7), c30 = priced(cost30);
    return res.status(200).json({
      at: now,
      users: { total, email, new7, new30 },
      subs: { active, perUserCzk30: active ? Math.round(c30.czk / active) : 0 },
      week: { questions: questions7, spreads: spreads7, notes: notes7, letters: letters7, packs30 },
      costs: { week: c7, month: c30, czkPerUsd: CZK_PER_USD, estimated: true }
    });
  } catch (e) {
    console.error("admin error", e);
    return res.status(500).json({ error: "Přehled se teď nenačetl." });
  }
};

module.exports.isAdmin = isAdmin;
module.exports.priced = priced;
