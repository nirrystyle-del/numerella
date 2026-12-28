// Server-side Supabase access with the service role key (never sent to the browser).
// Tables: users, subscriptions (from the site), usage, messages, kolo, anketa, blizci, dny, dopisy (sql/).
const { periodKey } = require("./dates");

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

const q = v => encodeURIComponent(String(v));
const upsert = (table, conflict, body) => sb(`${table}?on_conflict=${conflict}`, {
  method: "POST", headers: { Prefer: "resolution=merge-duplicates" }, body: JSON.stringify(body)
});

/* ---------- users, access ---------- */
async function getProfile(telegramId) {
  const rows = await sb(`users?telegram_id=eq.${q(telegramId)}&select=*`);
  return rows && rows[0] ? rows[0] : null;
}
const patchUser = (telegramId, patch) => sb(`users?telegram_id=eq.${q(telegramId)}`, { method: "PATCH", body: JSON.stringify(patch) });

async function getSubscription(telegramId) {
  const rows = await sb(`subscriptions?telegram_id=eq.${q(telegramId)}&select=*`);
  return rows && rows[0] ? rows[0] : null;
}
function isActive(row) {
  if (!row || row.status !== "active") return false;
  return !row.expires_at || new Date(row.expires_at).getTime() > Date.now();
}
/** Telegram ids with access without paying (Nina, testers): env FREE_ACCESS_IDS="123,456". */
function isFree(telegramId) {
  return String(process.env.FREE_ACCESS_IDS || "").split(",").map(s => s.trim()).filter(Boolean).includes(String(telegramId));
}
async function hasActiveAccess(telegramId) {
  return isFree(telegramId) || isActive(await getSubscription(telegramId));
}

/* ---------- usage counters ---------- */
async function getUsage(telegramId, kind, now = new Date()) {
  const key = periodKey(kind, now);
  const rows = await sb(`usage?telegram_id=eq.${q(telegramId)}&kind=eq.${kind}&period_key=eq.${key}&select=count`);
  return rows && rows[0] ? rows[0].count : 0;
}
/** Atomic +1 through the bump_usage function (sql/003), so two parallel requests cannot share one slot. */
async function bumpUsage(telegramId, kind, now = new Date()) {
  const r = await sb("rpc/bump_usage", {
    method: "POST",
    body: JSON.stringify({ p_telegram_id: Number(telegramId), p_kind: kind, p_period_key: periodKey(kind, now) })
  });
  return Number(typeof r === "number" ? r : (r && (r.count ?? r.bump_usage)) || 0);
}

/* ---------- conversation memory ---------- */
async function recentMessages(telegramId, limit = 8, kind = "question") {
  const rows = await sb(`messages?telegram_id=eq.${q(telegramId)}&kind=eq.${kind}&select=role,content,created_at&order=created_at.desc&limit=${limit}`);
  return (rows || []).reverse();
}
async function messagesSince(telegramId, fromIso, kind = "question", limit = 40) {
  const rows = await sb(`messages?telegram_id=eq.${q(telegramId)}&kind=eq.${kind}&created_at=gte.${q(fromIso)}&select=role,content,created_at&order=created_at.asc&limit=${limit}`);
  return rows || [];
}
async function saveMessage(telegramId, role, content, kind = "question") {
  await sb("messages", { method: "POST", body: JSON.stringify({ telegram_id: Number(telegramId), role, content, kind }) });
}
/** Memory is short: anything older than `days` goes. */
async function purgeOldMessages(telegramId, days = 60) {
  const before = new Date(Date.now() - days * 86400000).toISOString();
  await sb(`messages?telegram_id=eq.${q(telegramId)}&created_at=lt.${q(before)}`, { method: "DELETE" });
}

/* ---------- questionnaire ---------- */
async function getAnketa(telegramId) {
  const rows = await sb(`anketa?telegram_id=eq.${q(telegramId)}&select=answers,updated_at`);
  return rows && rows[0] && rows[0].answers ? rows[0].answers : {};
}
const saveAnketa = (telegramId, answers) => upsert("anketa", "telegram_id", { telegram_id: Number(telegramId), answers, updated_at: new Date().toISOString() });

/* ---------- close people ---------- */
async function getPeople(telegramId) {
  const rows = await sb(`blizci?telegram_id=eq.${q(telegramId)}&select=*&order=slot.asc`);
  return rows || [];
}
const savePerson = (telegramId, row) => upsert("blizci", "telegram_id,slot", { telegram_id: Number(telegramId), ...row });
const patchPerson = (telegramId, slot, patch) => sb(`blizci?telegram_id=eq.${q(telegramId)}&slot=eq.${Number(slot)}`, { method: "PATCH", body: JSON.stringify(patch) });

/* ---------- days (evening notes) ---------- */
async function getDays(telegramId, limit = 400) {
  const rows = await sb(`dny?telegram_id=eq.${q(telegramId)}&select=day,energy,note,reply&order=day.desc&limit=${limit}`);
  return rows || [];
}
async function getDay(telegramId, day) {
  const rows = await sb(`dny?telegram_id=eq.${q(telegramId)}&day=eq.${q(day)}&select=*`);
  return rows && rows[0] ? rows[0] : null;
}
async function getDaysBetween(telegramId, from, to) {
  const rows = await sb(`dny?telegram_id=eq.${q(telegramId)}&day=gte.${q(from)}&day=lte.${q(to)}&select=day,energy,note,reply&order=day.asc`);
  return rows || [];
}
/** The person opened the app today: the day counts as lived with its energy (mosaic), nothing else changes. */
const touchDay = (telegramId, day, energy) => sb("dny?on_conflict=telegram_id,day", {
  method: "POST", headers: { Prefer: "resolution=ignore-duplicates" },
  body: JSON.stringify({ telegram_id: Number(telegramId), day, energy })
});
const saveDay = (telegramId, row) => upsert("dny", "telegram_id,day", { telegram_id: Number(telegramId), ...row });

/* ---------- Sunday letters ---------- */
async function getLetters(telegramId, limit = 30) {
  const rows = await sb(`dopisy?telegram_id=eq.${q(telegramId)}&select=week_key,text,created_at&order=week_key.desc&limit=${limit}`);
  return rows || [];
}
async function getLetter(telegramId, weekKey) {
  const rows = await sb(`dopisy?telegram_id=eq.${q(telegramId)}&week_key=eq.${q(weekKey)}&select=week_key,text,created_at`);
  return rows && rows[0] ? rows[0] : null;
}
const saveLetter = (telegramId, weekKey, text) => upsert("dopisy", "telegram_id,week_key", { telegram_id: Number(telegramId), week_key: weekKey, text, created_at: new Date().toISOString() });

/* ---------- the day's line "ve spojení s rokem a měsícem", shared per triple of energies ---------- */
async function getSpojeni(key) {
  const rows = await sb(`spojeni?key=eq.${q(key)}&select=text`);
  return rows && rows[0] ? rows[0].text : null;
}
const saveSpojeni = (key, text) => upsert("spojeni", "key", { key, text, created_at: new Date().toISOString() });

/* ---------- gifts (sql/014) ---------- */
async function getGift(code) { const r = await sb(`dary?code=eq.${encodeURIComponent(code)}&select=*`); return r && r[0] ? r[0] : null; }
async function getGiftBySession(sessionId) { const r = await sb(`dary?stripe_session=eq.${encodeURIComponent(sessionId)}&select=code`); return r && r[0] ? r[0] : null; }
const addGift = row => sb("dary", { method: "POST", body: JSON.stringify(row), headers: { Prefer: "return=minimal" } });
const updateGift = (code, patch) => sb(`dary?code=eq.${encodeURIComponent(code)}`, { method: "PATCH", body: JSON.stringify(patch), headers: { Prefer: "return=minimal" } });
/** Gifts a person bought, newest first, with whether each was redeemed. */
const giftsBought = tid => sb(`dary?buyer_id=eq.${q(tid)}&select=code,months,redeemed_at,created_at&order=created_at.desc&limit=20`);

/* ---------- costs: one row per Claude call (sql/013) ---------- */
const logCost = row => sb("naklady", { method: "POST", body: JSON.stringify(row), headers: { Prefer: "return=minimal" } });
/** Token counts since `sinceIso`, summed per kind and model. */
async function costsSince(sinceIso) {
  const rows = await sb(`naklady?created_at=gte.${encodeURIComponent(sinceIso)}&select=kind,model,input_tokens,cache_read,cache_write,output_tokens&limit=20000`);
  const out = {};
  for (const r of rows || []) {
    const k = `${r.kind}|${r.model}`;
    const o = out[k] || (out[k] = { kind: r.kind, model: r.model, calls: 0, input: 0, cacheRead: 0, cacheWrite: 0, output: 0 });
    o.calls++; o.input += Number(r.input_tokens || 0); o.cacheRead += Number(r.cache_read || 0); o.cacheWrite += Number(r.cache_write || 0); o.output += Number(r.output_tokens || 0);
  }
  return Object.values(out);
}
/** How many rows a table has that match `filter` (PostgREST count header, no rows transferred). */
async function countRows(table, filter = "") {
  const { url, key } = cfg();
  const r = await fetch(`${url}/rest/v1/${table}?select=telegram_id${filter ? "&" + filter : ""}&limit=1`, {
    headers: { apikey: key, Authorization: `Bearer ${key}`, Prefer: "count=exact", "Range-Unit": "items", Range: "0-0" }
  });
  const cr = r.headers.get("content-range") || "";
  const m = /\/(\d+)$/.exec(cr);
  return m ? Number(m[1]) : 0;
}

/* ---------- "Co je mezi Vámi": one text per close person (sql/012) ---------- */
async function getPara(telegramId, slot) {
  const rows = await sb(`pary?telegram_id=eq.${q(telegramId)}&slot=eq.${Number(slot)}&select=pair_key,text,zones`);
  return rows && rows[0] ? rows[0] : null;
}
const savePara = (telegramId, slot, row) => upsert("pary", "telegram_id,slot", { telegram_id: Number(telegramId), slot: Number(slot), ...row, created_at: new Date().toISOString() });

/* ---------- offers before cancelling ---------- */
async function countOffers(telegramId, sinceIso) {
  const rows = await sb(`nabidky?telegram_id=eq.${q(telegramId)}&created_at=gte.${q(sinceIso)}&select=id`);
  return (rows || []).length;
}
const saveOffer = (telegramId, row) => sb("nabidky", { method: "POST", body: JSON.stringify({ telegram_id: Number(telegramId), ...row, created_at: new Date().toISOString() }) });

/* ---------- Anketa pro blízké (vzkazy) ---------- */
const VZKAZ_COLS = "id,token,label,created_at,answered_at,answers,birth_day,birth_month,birth_year,hidden";
async function getVzkazy(telegramId) {
  const rows = await sb(`vzkazy?telegram_id=eq.${q(telegramId)}&select=${VZKAZ_COLS}&order=created_at.desc&limit=60`);
  return rows || [];
}
async function getVzkazByToken(token) {
  const rows = await sb(`vzkazy?token=eq.${q(token)}&select=telegram_id,${VZKAZ_COLS}`);
  return rows && rows[0] ? rows[0] : null;
}
async function createVzkaz(telegramId, token, label) {
  const rows = await sb("vzkazy", { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify({ telegram_id: Number(telegramId), token, label }) });
  return rows && rows[0] ? rows[0] : { token, label };
}
const patchVzkaz = (id, telegramId, patch) => sb(`vzkazy?id=eq.${q(id)}&telegram_id=eq.${q(telegramId)}`, { method: "PATCH", body: JSON.stringify(patch) });
/** Answers arrive once: the row must still be unanswered. */
async function answerVzkaz(token, patch) {
  const rows = await sb(`vzkazy?token=eq.${q(token)}&answered_at=is.null`, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify(patch) });
  return Boolean(rows && rows.length);
}
const deleteVzkaz = (id, telegramId) => sb(`vzkazy?id=eq.${q(id)}&telegram_id=eq.${q(telegramId)}&answered_at=is.null`, { method: "DELETE" });

/* ---------- e-mail accounts (sql/010): ucty + kody; their data sits under telegram_id = -ucty.id ---------- */
async function getAccount(id) {
  const rows = await sb(`ucty?id=eq.${q(id)}&select=id,email,created_at`);
  return rows && rows[0] ? rows[0] : null;
}
async function getAccountByEmail(email) {
  const rows = await sb(`ucty?email=eq.${q(email)}&select=id,email,created_at`);
  return rows && rows[0] ? rows[0] : null;
}
async function createAccount(email) {
  const rows = await sb("ucty", { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify({ email }) });
  return rows && rows[0] ? rows[0] : null;
}
const touchAccount = id => sb(`ucty?id=eq.${q(id)}`, { method: "PATCH", body: JSON.stringify({ last_login_at: new Date().toISOString() }) });
const deleteAccount = id => sb(`ucty?id=eq.${q(id)}`, { method: "DELETE" });
async function getCode(email) {
  const rows = await sb(`kody?email=eq.${q(email)}&select=*`);
  return rows && rows[0] ? rows[0] : null;
}
const saveCode = row => upsert("kody", "email", row);
const patchCode = (email, patch) => sb(`kody?email=eq.${q(email)}`, { method: "PATCH", body: JSON.stringify(patch) });
const deleteCode = email => sb(`kody?email=eq.${q(email)}`, { method: "DELETE" });

/** Everything a person left behind, table by table. The subscriptions row goes last. */
const USER_TABLES = ["usage", "messages", "kolo", "anketa", "blizci", "pary", "dny", "dopisy", "nabidky", "vzkazy", "balicky", "subscriptions", "users"];
async function deleteUserData(telegramId) {
  for (const t of USER_TABLES) await sb(`${t}?telegram_id=eq.${q(telegramId)}`, { method: "DELETE" });
}

/* ---------- packs of extra questions (sql/011) ---------- */
const getPacks = tid => sb(`balicky?telegram_id=eq.${q(tid)}&select=id,bought,used,expires_at`).then(r => r || []);
async function getPackBySession(sessionId) {
  const rows = await sb(`balicky?stripe_session=eq.${q(sessionId)}&select=id`);
  return rows && rows[0] ? rows[0] : null;
}
const addPack = row => sb("balicky", { method: "POST", body: JSON.stringify(row) });
const patchPack = (id, patch) => sb(`balicky?id=eq.${q(id)}`, { method: "PATCH", body: JSON.stringify(patch) });

module.exports = {
  getPacks, getPackBySession, addPack, patchPack,
  getAccount, getAccountByEmail, createAccount, touchAccount, deleteAccount, getCode, saveCode, patchCode, deleteCode, deleteUserData,
  sb, q, upsert, getProfile, patchUser, getSubscription, isActive, isFree, hasActiveAccess,
  getUsage, bumpUsage, recentMessages, messagesSince, saveMessage, purgeOldMessages,
  getAnketa, saveAnketa, getPeople, savePerson, patchPerson,
  getDays, getDay, getDaysBetween, touchDay, saveDay, getLetters, getLetter, saveLetter,
  getSpojeni, saveSpojeni, getPara, savePara, getGift, getGiftBySession, addGift, updateGift, giftsBought, logCost, costsSince, countRows, countOffers, saveOffer,
  getVzkazy, getVzkazByToken, createVzkaz, patchVzkaz, answerVzkaz, deleteVzkaz
};
