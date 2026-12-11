// Server-side Supabase access with the service role key (never sent to the browser).
function cfg() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  return { url, key };
}

async function sb(path, opt = {}) {
  const { url, key } = cfg();
  const r = await fetch(`${url}/rest/v1/${path}`, {
    ...opt,
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...(opt.headers || {}) }
  });
  if (!r.ok) throw new Error(`Supabase ${r.status}: ${await r.text()}`);
  if (r.status === 204) return null;
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

async function getProfile(telegramId) {
  const rows = await sb(`users?telegram_id=eq.${encodeURIComponent(telegramId)}&select=*`);
  return rows && rows[0] ? rows[0] : null;
}

async function getSubscription(telegramId) {
  const rows = await sb(`subscriptions?telegram_id=eq.${encodeURIComponent(telegramId)}&select=*`);
  return rows && rows[0] ? rows[0] : null;
}

function isActive(row) {
  if (!row || row.status !== "active") return false;
  return !row.expires_at || new Date(row.expires_at).getTime() > Date.now();
}

async function hasActiveAccess(telegramId) {
  return isActive(await getSubscription(telegramId));
}

// Usage counters: kind = "question" (per day) or "spread" (per ISO week).
function periodKey(kind, now = new Date()) {
  if (kind === "question") return now.toISOString().slice(0, 10);
  const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

async function getUsage(telegramId, kind) {
  const key = periodKey(kind);
  const rows = await sb(`usage?telegram_id=eq.${encodeURIComponent(telegramId)}&kind=eq.${kind}&period_key=eq.${key}&select=count`);
  return rows && rows[0] ? rows[0].count : 0;
}

async function addUsage(telegramId, kind) {
  const key = periodKey(kind);
  const current = await getUsage(telegramId, kind);
  await sb("usage?on_conflict=telegram_id,kind,period_key", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates" },
    body: JSON.stringify({ telegram_id: Number(telegramId), kind, period_key: key, count: current + 1 })
  });
  return current + 1;
}

async function recentMessages(telegramId, limit = 8) {
  const rows = await sb(`messages?telegram_id=eq.${encodeURIComponent(telegramId)}&select=role,content,created_at&order=created_at.desc&limit=${limit}`);
  return (rows || []).reverse();
}

async function saveMessage(telegramId, role, content, kind = "question") {
  await sb("messages", { method: "POST", body: JSON.stringify({ telegram_id: Number(telegramId), role, content, kind }) });
}

module.exports = { sb, getProfile, getSubscription, isActive, hasActiveAccess, getUsage, addUsage, recentMessages, saveMessage, periodKey };
