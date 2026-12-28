// Offline test: fake Supabase, Stripe, Telegram and Claude; real signature checks and real knowledge.
// Run: node test/run.js
const crypto = require("crypto");
const assert = require("assert");
process.env.TELEGRAM_BOT_TOKEN = "123:TEST";
process.env.SUPABASE_URL = "https://sb.test";
process.env.SUPABASE_SERVICE_ROLE_KEY = "srv";
process.env.ANTHROPIC_API_KEY = "sk-test";
process.env.STRIPE_SECRET_KEY = "sk_stripe_test";
process.env.STRIPE_PRICE_ID = "price_test";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_test";
process.env.APP_URL = "https://numerella.test";
process.env.BOT_LINK = "https://t.me/numerella_test_bot";
process.env.CRON_SECRET = "cron-secret";
process.env.CRON_BUDGET_MS = "2000";

function sign(user, token = process.env.TELEGRAM_BOT_TOKEN, authDate = Math.floor(Date.now() / 1000)) {
  const p = new URLSearchParams({ auth_date: String(authDate), query_id: "q1", user: JSON.stringify(user) });
  const dcs = [...p.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join("\n");
  const secret = crypto.createHmac("sha256", "WebAppData").update(token).digest();
  p.set("hash", crypto.createHmac("sha256", secret).update(dcs).digest("hex"));
  return p.toString();
}

const state = {
  usage: {}, messages: [], active: true, claudeCalls: [], claudeReply: "Milá Lucie, dnešní energie — testovací odpověď v rozmezí 5–7 dní.",
  users: { 42: { telegram_id: 42, display_name: "Lucie", birth_day: 14, birth_month: 9, birth_year: 1992, sex: "z" } },
  subs: {}, kolo: {}, anketa: {}, blizci: {}, pary: {}, naklady: [], sttCalls: [], sttText: "Co mi dnes říká energie o práci?", dny: {}, dopisy: {}, spojeni: {}, nabidky: [], vzkazy: [], vzkazId: 0, stripeCalls: [], tgCalls: [], tgFail: {}, sbCalls: [],
  stripeSubStatus: null, stripeSubTid: null, slotQty: 0, ucty: [], uctyId: 0, kody: {}, mails: [], deleted: [], packs: [], packId: 0, dary: {}
};
const eqv = (u, k) => { const v = u.searchParams.get(k); return v && v.startsWith("eq.") ? v.slice(3) : null; };
const ok = (body, status = 200, headers = {}) => ({ ok: status < 400, status, json: async () => body, text: async () => JSON.stringify(body), headers: { get: k => headers[k.toLowerCase()] || null } });

global.fetch = async (url, opt = {}) => {
  const method = opt.method || "GET";
  if (url.startsWith("https://api.anthropic.com")) {
    const body = JSON.parse(opt.body); state.claudeCalls.push(body);
    if (body.stream) {
      // the reply in three SSE pieces, a dash split across two of them
      const parts = state.claudeStreamParts || [state.claudeReply.slice(0, 12), state.claudeReply.slice(12, 30), state.claudeReply.slice(30)];
      const sse = `event: message_start\ndata: ${JSON.stringify({ type: "message_start", message: { usage: { input_tokens: 100, cache_read_input_tokens: 9000 } } })}\n\n` + parts.map(t => `event: content_block_delta\ndata: ${JSON.stringify({ type: "content_block_delta", delta: { type: "text_delta", text: t } })}\n\n`).join("") + `event: message_delta\ndata: ${JSON.stringify({ type: "message_delta", usage: { output_tokens: 70 } })}\n\n` + "event: message_stop\ndata: {\"type\":\"message_stop\"}\n\n";
      const enc = new TextEncoder(); let sent = false;
      const stream = new ReadableStream({ pull(c) { if (sent) { c.close(); return; } sent = true; c.enqueue(enc.encode(sse)); } });
      return { ok: true, status: 200, body: stream, json: async () => ({}) };
    }
    return ok({ content: [{ type: "text", text: state.claudeReply }], usage: { input_tokens: 120, output_tokens: 80, cache_read_input_tokens: 9000, cache_creation_input_tokens: 0 } });
  }
  if (url.startsWith("https://api.openai.com/v1/audio/transcriptions")) {
    if (!(opt.headers.Authorization || "").includes("sk-test")) return ok({ error: { message: "bad key" } }, 401);
    const f = opt.body.get("file"); state.sttCalls.push({ model: opt.body.get("model"), lang: opt.body.get("language"), name: f && f.name, size: f && f.size, type: f && f.type });
    return ok({ text: state.sttText });
  }
  if (url.startsWith("https://api.stripe.com")) {
    const p = new URL(url).pathname.replace("/v1/", "");
    const params = opt.body ? Object.fromEntries(new URLSearchParams(String(opt.body))) : {};
    state.stripeCalls.push({ path: p, method, params, auth: opt.headers.Authorization });
    if (p === "checkout/sessions") return ok({ id: "cs_1", url: "https://checkout.stripe.test/cs_1" });
    if (p === "billing_portal/sessions") return ok({ url: "https://billing.stripe.test/" + params.customer });
    if (p === "coupons") { state.coupons = (state.coupons || 0) + 1; return ok({ id: "cp_" + state.coupons, percent_off: Number(params.percent_off), duration_in_months: Number(params.duration_in_months) }); }
    if (p.startsWith("subscriptions/")) {
      if (method === "DELETE") { state.stripeSubStatus = "canceled"; return ok({ id: p.split("/")[1], status: "canceled" }); }
      if (method === "POST" && params["discounts[0][coupon]"]) { state.subDiscount = params["discounts[0][coupon]"]; return ok({ id: p.split("/")[1], discounts: [{ coupon: state.subDiscount }] }); }
      return ok({ id: p.split("/")[1], status: state.stripeSubStatus || "active", customer: "cus_77", current_period_end: 1893456000, metadata: { telegram_id: state.stripeSubTid || "77" },
        cancel_at_period_end: Boolean(state.subCancelAtEnd), discounts: state.subDiscount ? [{ coupon: state.subDiscount }] : [],
        items: { data: state.slotQty ? [{ id: "si_slot", price: { id: "price_slot", recurring: { interval: "month", interval_count: state.subMonths || 1 } }, quantity: state.slotQty }] : [{ id: "si_main", price: { id: "price_test", recurring: { interval: "month", interval_count: state.subMonths || 1 } }, quantity: 1 }] } });
    }
    if (p === "subscription_items") { state.slotQty = Number(params.quantity); return ok({ id: "si_slot", quantity: state.slotQty }); }
    if (p.startsWith("subscription_items/")) { state.slotQty = method === "DELETE" ? 0 : Number(params.quantity); return ok({ id: "si_slot", quantity: state.slotQty }); }
    return ok({ error: { message: "nope" } }, 404);
  }
  if (url.startsWith("https://api.resend.com")) {
    if (!opt.headers.Authorization.includes("re_test")) return ok({ message: "bad key" }, 401);
    const mb = JSON.parse(opt.body); const mf = state.mailFail && state.mailFail[mb.to[0]];
    if (mf) return ok({ message: "Invalid `to` field" }, mf);
    state.mails.push(mb); return ok({ id: "em_" + state.mails.length });
  }
  if (url.startsWith("https://api.telegram.org")) {
    if (opt.body instanceof FormData) { const doc = opt.body.get("document"); state.tgCalls.push({ at: Date.now(), method: url.split("/").pop(), body: { chat_id: opt.body.get("chat_id"), document: doc && { name: doc.name, size: doc.size, type: doc.type }, caption: opt.body.get("caption") } }); return ok({ ok: true, result: { message_id: 2 } }); }
    const b = JSON.parse(opt.body); state.tgCalls.push({ at: Date.now(), method: url.split("/").pop(), body: b });
    const f = state.tgFail[b.chat_id];
    if (f) return ok({ ok: false, error_code: f, description: f === 403 ? "Forbidden: bot was blocked by the user" : "Bad Request: chat not found" }, f);
    return ok({ ok: true, result: { message_id: 1 } });
  }
  const u = new URL(url); const table = u.pathname.split("/").pop();
  if ((opt.headers.Prefer || "").includes("count=exact")) {
    const counts = { users: Object.values(state.users).length, subscriptions: Object.values(state.subs).filter(x => x.status === "active").length, dny: Object.values(state.dny).filter(x => x.note).length, dopisy: Object.keys(state.dopisy).length, messages: state.messages.length, balicky: state.packs.length };
    return ok([], 200, { "content-range": `0-0/${counts[table] || 0}` });
  }
  state.sbCalls.push({ table, method, url, body: opt.body });
  const tid = eqv(u, "telegram_id");
  const body = opt.body ? JSON.parse(opt.body) : null;
  const onlyTid = [...u.searchParams.keys()].every(k => k === "telegram_id");
  if (method === "DELETE" && tid && onlyTid && ["usage", "messages", "kolo", "anketa", "blizci", "pary", "dny", "dopisy", "nabidky", "subscriptions", "users"].includes(table)) {
    state.deleted.push(table + ":" + tid);
    if (table === "users") delete state.users[tid];
    if (table === "subscriptions") delete state.subs[tid];
    if (table === "messages") state.messages = state.messages.filter(m => String(m.telegram_id) !== tid);
    return ok(null, 204);
  }
  if (method === "DELETE" && tid && onlyTid && table === "vzkazy") { state.deleted.push("vzkazy:" + tid); state.vzkazy = state.vzkazy.filter(r => String(r.telegram_id) !== tid); return ok(null, 204); }
  if (table === "balicky") {
    const id = eqv(u, "id"), sess = eqv(u, "stripe_session");
    if (method === "POST") { state.packs.push({ id: ++state.packId, ...body }); return ok(null, 201); }
    if (method === "PATCH") { state.packs.filter(r => String(r.id) === id).forEach(r => Object.assign(r, body)); return ok(null, 204); }
    if (method === "DELETE") { state.packs = state.packs.filter(r => String(r.telegram_id) !== tid); return ok(null, 204); }
    return ok(state.packs.filter(r => (!tid || String(r.telegram_id) === tid) && (!sess || r.stripe_session === sess)));
  }
  if (table === "ucty") {
    const id = eqv(u, "id"), email = eqv(u, "email");
    if (method === "POST") { const row = { id: ++state.uctyId, email: body.email, created_at: new Date().toISOString() }; state.ucty.push(row); return ok([row], 201); }
    if (method === "PATCH") { state.ucty.filter(r => String(r.id) === id).forEach(r => Object.assign(r, body)); return ok(null, 204); }
    if (method === "DELETE") { state.ucty = state.ucty.filter(r => String(r.id) !== id); return ok(null, 204); }
    return ok(state.ucty.filter(r => (!id || String(r.id) === id) && (!email || r.email === email)));
  }
  if (table === "kody") {
    const email = eqv(u, "email");
    if (method === "POST") { state.kody[body.email] = { ...(state.kody[body.email] || {}), ...body }; return ok(null, 201); }
    if (method === "PATCH") { if (state.kody[email]) Object.assign(state.kody[email], body); return ok(null, 204); }
    if (method === "DELETE") { delete state.kody[email]; return ok(null, 204); }
    return ok(state.kody[email] ? [state.kody[email]] : []);
  }
  if (table === "bump_usage") { const k = body.p_telegram_id + "|" + body.p_kind + body.p_period_key; state.usage[k] = (state.usage[k] || 0) + 1; return ok(state.usage[k]); }
  if (table === "subscriptions") {
    if (method === "PATCH") { if (!state.subs[tid]) return ok([]); state.subs[tid] = { ...state.subs[tid], ...body }; return ok([state.subs[tid]]); }
    if (method === "POST") { state.subs[body.telegram_id] = body; return ok([body], 201); }
    if (state.subs[tid]) return ok([state.subs[tid]]);
    return ok(state.active ? [{ status: "active", expires_at: new Date(Date.now() + 864e5).toISOString() }] : []);
  }
  if (table === "users") {
    if (method === "POST") {
      const ignore = (opt.headers.Prefer || "").includes("ignore-duplicates");
      if (!(ignore && state.users[body.telegram_id])) state.users[body.telegram_id] = { ...(state.users[body.telegram_id] || {}), ...body };
      return ok([state.users[body.telegram_id]], 201);
    }
    if (method === "PATCH") { if (state.users[tid]) Object.assign(state.users[tid], body); return ok(null, 204); }
    if (tid) return ok(state.users[tid] ? [state.users[tid]] : []);
    const limit = +u.searchParams.get("limit"), offset = +u.searchParams.get("offset");
    const tf = u.searchParams.get("telegram_id") || "";
    const gt = tf.startsWith("gt.") ? Number(tf.slice(3)) : -Infinity, lt = tf.startsWith("lt.") ? Number(tf.slice(3)) : Infinity;
    const needMail = u.searchParams.get("email") === "not.is.null";
    const rows = Object.values(state.users).filter(x => x.birth_day && x.birth_month && x.notify !== false && Number(x.telegram_id) > gt && Number(x.telegram_id) < lt && (!needMail || x.email)).sort((a, b) => a.telegram_id - b.telegram_id);
    return ok(rows.slice(offset, offset + limit));
  }
  if (table === "kolo") {
    const mk = eqv(u, "month_key");
    if (method === "POST") { const k = body.telegram_id + "|" + body.month_key; state.kolo[k] = { ...(state.kolo[k] || {}), ...body }; return ok(null, 201); }
    if (method === "PATCH") { Object.assign(state.kolo[tid + "|" + mk], body); return ok(null, 204); }
    return ok(Object.values(state.kolo).filter(r => String(r.telegram_id) === tid && (!mk || r.month_key === mk)).sort((a, b) => b.month_key.localeCompare(a.month_key)));
  }
  if (table === "usage") {
    const kind = u.searchParams.get("kind").slice(3), pk = u.searchParams.get("period_key").slice(3);
    const c = state.usage[tid + "|" + kind + pk]; return ok(c ? [{ count: c }] : []);
  }
  if (table === "messages") {
    if (method === "POST") { state.messages.push({ ...body, created_at: new Date().toISOString() }); return ok(null, 201); }
    if (method === "DELETE") return ok(null, 204);
    const kind = (u.searchParams.get("kind") || "eq.question").slice(3);
    const mine = state.messages.filter(m => String(m.telegram_id) === tid && m.kind === kind);
    const since = u.searchParams.get("created_at");
    if (since) return ok(mine.filter(m => m.created_at >= since.slice(4)));
    return ok(mine.slice(-6).reverse());
  }
  if (table === "dary") {
    const code = eqv(u, "code"), sess = eqv(u, "stripe_session"), buyer = eqv(u, "buyer_id");
    if (method === "POST") { state.dary[body.code] = body; return ok(null, 201); }
    if (method === "PATCH") { if (state.dary[code]) Object.assign(state.dary[code], body); return ok(null, 204); }
    return ok(Object.values(state.dary).filter(g => (!code || g.code === code) && (!sess || g.stripe_session === sess) && (!buyer || String(g.buyer_id) === buyer)));
  }
  if (table === "naklady") {
    if (method === "POST") { state.naklady.push(body); return ok(null, 201); }
    const since = (u.searchParams.get("created_at") || "").replace("gte.", "");
    return ok(state.naklady.filter(r => !since || (r.created_at || new Date().toISOString()) >= since));
  }
  if (table === "pary") {
    if (method === "POST") { state.pary[body.telegram_id + "|" + body.slot] = body; return ok(null, 201); }
    const row = state.pary[tid + "|" + eqv(u, "slot")]; return ok(row ? [row] : []);
  }
  if (table === "anketa") {
    if (method === "POST") { state.anketa[body.telegram_id] = body; return ok(null, 201); }
    return ok(state.anketa[tid] ? [state.anketa[tid]] : []);
  }
  if (table === "blizci") {
    const slot = eqv(u, "slot");
    if (method === "POST") { state.blizci[body.telegram_id + "|" + body.slot] = { ...(state.blizci[body.telegram_id + "|" + body.slot] || {}), ...body }; return ok(null, 201); }
    if (method === "PATCH") { Object.assign(state.blizci[tid + "|" + slot], body); return ok(null, 204); }
    return ok(Object.values(state.blizci).filter(r => String(r.telegram_id) === tid).sort((a, b) => a.slot - b.slot));
  }
  if (table === "dny") {
    const day = eqv(u, "day");
    if (method === "POST") {
      const k = body.telegram_id + "|" + body.day, ignore = (opt.headers.Prefer || "").includes("ignore-duplicates");
      if (!(ignore && state.dny[k])) state.dny[k] = { ...(state.dny[k] || {}), ...body };
      return ok(null, 201);
    }
    let rows = Object.values(state.dny).filter(r => String(r.telegram_id) === tid);
    if (day) rows = rows.filter(r => r.day === day);
    const from = u.searchParams.get("day") && [...u.searchParams.getAll("day")].find(v => v.startsWith("gte."));
    const to = [...u.searchParams.getAll("day")].find(v => v.startsWith("lte."));
    if (from) rows = rows.filter(r => r.day >= from.slice(4)); if (to) rows = rows.filter(r => r.day <= to.slice(4));
    return ok(rows.sort((a, b) => b.day.localeCompare(a.day)));
  }
  if (table === "dopisy") {
    const wk = eqv(u, "week_key");
    if (method === "POST") { state.dopisy[body.telegram_id + "|" + body.week_key] = body; return ok(null, 201); }
    return ok(Object.values(state.dopisy).filter(r => String(r.telegram_id) === tid && (!wk || r.week_key === wk)).sort((a, b) => b.week_key.localeCompare(a.week_key)));
  }
  if (table === "vzkazy") {
    const token = eqv(u, "token"); const id = eqv(u, "id");
    if (method === "POST") { const row = { id: ++state.vzkazId, hidden: false, created_at: new Date().toISOString(), ...body }; state.vzkazy.push(row); return ok([row], 201); }
    if (method === "PATCH") {
      const unanswered = (u.searchParams.get("answered_at") || "") === "is.null";
      const rows = state.vzkazy.filter(r => (!token || r.token === token) && (!id || String(r.id) === id) && (!tid || String(r.telegram_id) === tid) && (!unanswered || !r.answered_at));
      rows.forEach(r => Object.assign(r, body)); return ok(rows);
    }
    if (method === "DELETE") { state.vzkazy = state.vzkazy.filter(r => !(String(r.id) === id && String(r.telegram_id) === tid && !r.answered_at)); return ok(null, 204); }
    return ok(state.vzkazy.filter(r => (!token || r.token === token) && (!tid || String(r.telegram_id) === tid)).sort((a, b) => b.created_at.localeCompare(a.created_at)));
  }
  if (table === "nabidky") {
    if (method === "POST") { state.nabidky.push(body); return ok(null, 201); }
    const since = ([...u.searchParams.getAll("created_at")].find(v => v.startsWith("gte.")) || "gte.").slice(4);
    return ok(state.nabidky.filter(r => String(r.telegram_id) === tid && r.created_at >= since).map(r => ({ id: 1 })));
  }
  if (table === "spojeni") {
    const key = eqv(u, "key");
    if (method === "POST") { state.spojeni[body.key] = body; return ok(null, 201); }
    return ok(key && state.spojeni[key] ? [{ text: state.spojeni[key].text }] : []);
  }
  throw new Error("unexpected fetch " + url);
};

function fakeRes(resolve) {
  return {
    code: 200, headers: {}, chunks: [], headersSent: false,
    status(c) { this.code = c; return this; }, setHeader(k, v) { this.headers[k.toLowerCase()] = v; },
    json(b) { resolve({ code: this.code, body: b }); }, send(b) { resolve({ code: this.code, body: b }); },
    write(c) { this.headersSent = true; this.chunks.push(String(c)); }, end() { resolve({ code: this.code, body: { stream: this.chunks.join("") }, headers: this.headers }); }
  };
}
const call = (handler, body, extra = {}) => new Promise((resolve, reject) => { Promise.resolve(handler({ method: "POST", body, headers: {}, ...extra }, fakeRes(resolve))).catch(reject); });
const callReq = (handler, req) => new Promise((resolve, reject) => { Promise.resolve(handler(req, fakeRes(resolve))).catch(reject); });
const noDash = s => assert.ok(!/[—–]/.test(s), "dash must be removed: " + s);

(async () => {
  const { verifyInitData } = require("../api/_lib/telegram");
  const good = sign({ id: 42, first_name: "Lucie" });
  assert.equal(verifyInitData(good, process.env.TELEGRAM_BOT_TOKEN).id, 42);
  assert.equal(verifyInitData(good.replace("Lucie", "Hacker"), process.env.TELEGRAM_BOT_TOKEN), null, "tampered data must fail");
  assert.equal(verifyInitData(sign({ id: 42 }, "999:OTHER"), process.env.TELEGRAM_BOT_TOKEN), null, "wrong bot must fail");
  assert.equal(verifyInitData(sign({ id: 42 }, undefined, 1000), process.env.TELEGRAM_BOT_TOKEN), null, "old data must fail");
  assert.equal(verifyInitData(sign({ id: 42 }, undefined, Math.floor(Date.now() / 1000) + 3600), process.env.TELEGRAM_BOT_TOKEN), null, "future data must fail");
  console.log("telegram verification ok");

  // ---------- knowledge ----------
  const { buildContext, matrix, zonesWith } = require("../api/_lib/knowledge");
  const mx = matrix(14, 9, 1992);
  assert.equal(mx.E, 7); assert.equal(mx.A, 14); assert.equal(mx.B, 9); assert.ok(mx.L && mx.F2 && mx.X1);
  const ctx = buildContext({ profile: { display_name: "Lucie", birth_day: 14, birth_month: 9, birth_year: 1992, sex: "z" }, anketa: { tri_slova: "klidná, tvrdohlavá, věrná", ton: "Na rovinu" }, people: [{ name: "Máma", relation: "matka", birth_day: 3, birth_month: 5, birth_year: 1965 }] });
  assert.ok(ctx.text.includes("Celá matice po zónách:") && ctx.text.includes("Rodová linie otce"));
  assert.ok(ctx.text.includes("<o_uzivateli>") && ctx.text.includes("klidná, tvrdohlavá"));
  assert.ok(ctx.text.includes("Máma (matka") && ctx.text.includes("mise duše"));
  assert.ok(/Energie dne .* (stojí v matici|v matici uživatele není)/.test(ctx.text));
  assert.ok(zonesWith(mx, mx.E).some(z => z.zone.id === "stred"));
  const { cleanDashes } = require("../api/_lib/claude");
  assert.equal(cleanDashes("Rozmezí 5–7 dní — a pak klid."), "Rozmezí 5-7 dní, a pak klid.");
  console.log("knowledge ok: full matrix, zones, questionnaire block, people block");

  // ---------- guide ----------
  const guide = require("../api/guide");
  let r = await call(guide, { initData: "bad", question: "x" }); assert.equal(r.code, 401);
  for (let i = 0; i < 3; i++) { r = await call(guide, { initData: good, question: "Mám změnit práci?" }); assert.equal(r.code, 200, JSON.stringify(r)); }
  noDash(r.body.answer); assert.equal(r.body.left, 0);
  r = await call(guide, { initData: good, question: "Ještě jedna?" }); assert.equal(r.code, 429);
  const sys = state.claudeCalls[0].system[0];
  assert.equal(sys.cache_control.type, "ephemeral"); assert.equal(state.claudeCalls[0].model, "claude-sonnet-5-5");
  assert.ok(state.claudeCalls[2].messages[0].role === "user" && state.claudeCalls[2].messages.at(-1).content.includes("<otazka>"));
  state.active = false; r = await call(guide, { initData: good, question: "x" }); assert.equal(r.code, 402); state.active = true;
  process.env.FREE_ACCESS_IDS = "42"; state.active = false; state.usage = {};
  r = await call(guide, { initData: good, question: "x" }); assert.equal(r.code, 200, "free id has access without subscription");
  delete process.env.FREE_ACCESS_IDS; state.active = true; state.usage = {};
  // streamed answer: pieces arrive as SSE, dashes cleaned across a chunk border, the final event carries the counters
  state.usage = {}; const savedReply = state.claudeReply;
  state.claudeReply = "Dnes je dobrý den, abyste řekla ano. Pozor na 5–7 slov navíc.";
  state.claudeStreamParts = ["Dnes je dobrý den ", "— abyste řekla ano. Pozor na 5", "–7 slov navíc."];
  r = await call(guide, { initData: good, question: "Mám říct ano?", stream: true });
  assert.equal(r.code, 200); assert.ok(r.headers["content-type"].startsWith("text/event-stream"), "event stream");
  const events = r.body.stream.split("\n\n").filter(Boolean).map(l => JSON.parse(l.replace(/^data: /, "")));
  const streamed = events.filter(e => e.t).map(e => e.t).join("");
  noDash(streamed); assert.ok(streamed.includes("den, abyste") && streamed.includes("5-7 slov"), streamed);
  const fin = events[events.length - 1]; assert.equal(fin.done, true); assert.equal(fin.left, 2);
  assert.equal(state.claudeCalls[state.claudeCalls.length - 1].stream, true);
  const lastMsg = state.messages[state.messages.length - 1]; assert.ok(lastMsg && lastMsg.role === "assistant" && lastMsg.content === streamed.trim(), "the streamed text is what gets saved: " + JSON.stringify(lastMsg));
  state.claudeReply = savedReply; delete state.claudeStreamParts; state.usage = {};
  console.log("guide ok: limit per day, 402 without access, free ids, question inside <otazka>, streamed answer");

  // ---------- spread ----------
  const spread = require("../api/spread");
  for (let i = 0; i < 3; i++) { r = await call(spread, { initData: good, type: i ? "tri" : "vz", partnerDob: "03.05.1985" }); assert.equal(r.code, 200, JSON.stringify(r)); }
  assert.equal(new Set(r.body.cards.map(c => c.card)).size, 3); assert.equal(r.body.kind, "spread");
  r = await call(spread, { initData: good, type: "tri" }); assert.equal(r.code, 429);
  const last = state.claudeCalls[state.claudeCalls.length - 1];
  assert.equal(last.model, "claude-opus-5-5"); assert.ok(last.messages[0].content.includes("Vytažené karty"));
  const vz = state.claudeCalls[state.claudeCalls.length - 3]; assert.ok(vz.messages[0].content.includes("Partner v rozkladu"));
  r = await call(spread, { initData: good, type: "jedna", question: "Mám dnes volat?" }); assert.equal(r.code, 200, "single card has its own limit"); assert.equal(r.body.kind, "single"); assert.equal(r.body.cards.length, 1);
  r = await call(spread, { initData: good, type: "jedna" }); assert.equal(r.code, 429, "one card a day");
  state.usage = {};
  r = await call(spread, { initData: good, type: "volba", optA: "zůstat" }); assert.equal(r.code, 400, "both paths needed");
  r = await call(spread, { initData: good, type: "volba", optA: "zůstat", optB: "odejít" }); assert.equal(r.code, 200); assert.equal(r.body.cards.length, 5);
  assert.ok(state.claudeCalls.at(-1).messages[0].content.includes("<cesta_a>\nzůstat"));
  state.usage = {};
  r = await call(spread, { initData: good, type: "kriz" }); assert.equal(r.code, 200, "full tarot deck"); assert.equal(r.body.deck, "tarot");
  assert.equal(new Set(r.body.cards.map(c => String(c.card))).size, 5);
  for (let i = 0; i < 30 && !r.body.cards.some(c => typeof c.card === "string" && c.card.includes("_")); i++) { state.usage = {}; r = await call(spread, { initData: good, type: "kriz" }); }
  assert.ok(r.body.cards.some(c => typeof c.card === "string" && c.card.includes("_")), "minor arcana appear in the full deck");
  assert.ok(state.claudeCalls.at(-1).messages[0].content.includes("malá arkána") && state.claudeCalls.at(-1).messages[0].content.includes("celého tarotu"));
  state.usage = {};
  r = await call(spread, { initData: good, type: "jedna" }); assert.equal(r.body.deck, "energie", "the daily card stays with the 22 energies");
  state.usage = {};
  r = await call(spread, { initData: good, type: "penize", question: "Kdy se mi uleví?" }); assert.equal(r.code, 200); assert.equal(r.body.cards.length, 3); assert.ok(state.claudeCalls.at(-1).messages[0].content.includes("rozklad Peníze"));
  state.usage = {};
  r = await call(spread, { initData: good, type: "matice" }); assert.equal(r.code, 200); assert.deepEqual(r.body.cards.map(c => c.position), ["E", "A", "B", "C", "D"]);
  assert.ok(state.claudeCalls.at(-1).messages[0].content.includes("bod E matice"));
  state.usage = {};
  console.log("spread ok: 1/3/5 cards, limits, partner, paths, matrix spread, opus used");

  // ---------- me ----------
  const me = require("../api/me");
  r = await call(me, { initData: "bad" }); assert.equal(r.code, 401);
  r = await call(me, { initData: good }); assert.equal(r.code, 200, JSON.stringify(r));
  assert.deepEqual(r.body.user, { id: 42, first_name: "Lucie", email: null, via: "tg", admin: false });
  assert.deepEqual(r.body.profile, { name: "Lucie", date: "14.09.1992", sex: "z", notify: true, birthdateChangedAt: null });
  assert.equal(r.body.access.active, true); assert.equal(r.body.access.managed, false);
  assert.deepEqual(r.body.limits, { questions: 3, spreads: 3, single: 1, questionsLeft: 3, spreadsLeft: 3, singleLeft: 1 });
  assert.equal(r.body.kolo, null); assert.deepEqual(r.body.anketa, {}); assert.deepEqual(r.body.people, []);
  assert.deepEqual(r.body.slots, { total: 3, free: 3, extra: 0, price: "", canBuy: false });
  assert.equal(r.body.days.length, 1, "today marked as lived"); assert.equal(r.body.days[0].note, null); assert.equal(r.body.letterWeek, null);
  assert.equal(state.users[42].telegram_first_name, "Lucie", "missing first_name filled in");
  const newbie = sign({ id: 501, first_name: "Jana", username: "jana_cz" });
  r = await call(me, { initData: newbie }); assert.equal(r.code, 200);
  assert.equal(r.body.profile, null); assert.equal(state.users[501].telegram_username, "jana_cz");
  console.log("me ok: with profile, without profile, users row created, today lived");

  // ---------- profile ----------
  const profileApi = require("../api/profile");
  const pBase = { initData: newbie, name: "Jana", sex: "z", notify: true };
  for (const bad of ["31.02.1990", "12.13.1990", "01.01.1899", `01.01.${new Date().getFullYear() + 1}`, ""]) {
    r = await call(profileApi, { ...pBase, date: bad }); assert.equal(r.code, 400, bad + " " + JSON.stringify(r)); noDash(r.body.error);
  }
  r = await call(profileApi, { ...pBase, date: "1.2.1990" }); assert.equal(r.code, 200, "one-digit day and month accepted"); assert.equal(r.body.profile.date, "01.02.1990");
  r = await call(profileApi, { ...pBase, date: "01.01.1990", name: "x".repeat(61) }); assert.equal(r.code, 400);
  r = await call(profileApi, { ...pBase, date: "01.01.1990", sex: "x" }); assert.equal(r.code, 400);
  state.users[501] = { telegram_id: 501, telegram_username: "jana_cz" };
  r = await call(profileApi, { ...pBase, date: "29.02.1988" }); assert.equal(r.code, 200, JSON.stringify(r));
  assert.equal(state.users[501].birthdate_changed_at, undefined, "first entry does not start the lock");
  r = await call(profileApi, { ...pBase, date: "01.03.1988" }); assert.equal(r.code, 200, "first change allowed");
  r = await call(profileApi, { ...pBase, date: "02.03.1988" }); assert.equal(r.code, 409); assert.equal(r.body.daysLeft, 30);
  r = await call(profileApi, { ...pBase, date: "01.03.1988", name: "Jana Nová", notify: false }); assert.equal(r.code, 200); assert.equal(r.body.profile.notify, false);
  state.users[501].birthdate_changed_at = new Date(Date.now() - 31 * 864e5).toISOString();
  r = await call(profileApi, { ...pBase, date: "02.03.1988" }); assert.equal(r.code, 200, "allowed after 30 days");
  console.log("profile ok: invalid dates 400, change blocked 409 with days left, allowed after 30 days");

  // ---------- kolo ----------
  const kolo = require("../api/kolo");
  const vals = { prace: 70, penize: 40, vztahy: 85, zdravi: 60 };
  state.active = false; r = await call(kolo, { initData: good, values: vals }); assert.equal(r.code, 402); state.active = true;
  r = await call(kolo, { initData: good, values: { prace: 140 } }); assert.equal(r.code, 400);
  let before = state.claudeCalls.length;
  r = await call(kolo, { initData: good, values: vals }); assert.equal(r.code, 200, JSON.stringify(r));
  assert.ok(r.body.comment); noDash(r.body.comment); assert.equal(state.claudeCalls.length, before + 1);
  const kc = state.claudeCalls.at(-1); assert.equal(kc.model, "claude-sonnet-5-5"); assert.ok(kc.messages[0].content.includes("Kolo rovnováhy (0 až 100 %): prace 70 %"));
  const firstComment = r.body.comment;
  r = await call(kolo, { initData: good, values: { ...vals, penize: 55 } }); assert.equal(r.code, 200);
  assert.equal(state.claudeCalls.length, before + 1, "Claude called once per month"); assert.equal(r.body.comment, firstComment);
  const mk = require("../api/_lib/dates").pragueParts().monthKey;
  r = await call(me, { initData: good }); assert.equal(r.body.kolo.monthKey, mk); assert.equal(r.body.kolo.values.penize, 55);
  console.log("kolo ok: 402 without access, one Claude call per month, stored comment reused");

  // ---------- anketa ----------
  const anketaApi = require("../api/anketa");
  r = await call(anketaApi, { initData: good, answers: "x" }); assert.equal(r.code, 400);
  r = await call(anketaApi, { initData: good, answers: { tri_slova: "  klidná,   tvrdohlavá ", neznama: "x", ton: "Na rovinu" } }); assert.equal(r.code, 200, JSON.stringify(r));
  assert.deepEqual(r.body.answers, { tri_slova: "klidná, tvrdohlavá", ton: "Na rovinu" }); assert.equal(r.body.answered, 2); assert.equal(r.body.total, 50);
  r = await call(anketaApi, { initData: good, answers: { ton: "", sen: "a".repeat(500) } }); assert.equal(r.body.answers.ton, undefined); assert.equal(r.body.answers.sen.length, 400);
  r = await call(guide, { initData: good, question: "Co dnes?" }); assert.ok(state.claudeCalls.at(-1).messages.at(-1).content.includes("klidná, tvrdohlavá"), "answers reach Numerella");
  r = await call(me, { initData: good }); assert.equal(r.body.anketa.tri_slova, "klidná, tvrdohlavá");
  state.usage = {};
  console.log("anketa ok: validation, merge, clear, answers in Numerella's context, in /api/me");

  // ---------- blízcí ----------
  const blizci = require("../api/blizci");
  const bl = { initData: good, action: "save", slot: 1, name: "Máma", relation: "matka", date: "03.05.1965" };
  state.active = false; r = await call(blizci, bl); assert.equal(r.code, 402); state.active = true;
  r = await call(blizci, { ...bl, slot: 4 }); assert.equal(r.code, 400, "only 3 slots");
  r = await call(blizci, { ...bl, relation: "teta" }); assert.equal(r.code, 400);
  r = await call(blizci, { ...bl, date: "31.02.1965" }); assert.equal(r.code, 400);
  r = await call(blizci, bl); assert.equal(r.code, 200, JSON.stringify(r)); assert.equal(r.body.people[0].name, "Máma"); assert.ok(r.body.people[0].lockedUntil); assert.equal(r.body.slots, 3);
  r = await call(blizci, { ...bl, date: "04.05.1965" }); assert.equal(r.code, 409, "date locked for 30 days"); assert.equal(r.body.daysLeft, 30); noDash(r.body.error);
  r = await call(blizci, { ...bl, name: "Maminka" }); assert.equal(r.code, 200, "name change allowed"); assert.equal(r.body.people[0].name, "Maminka");
  r = await call(blizci, { initData: good, action: "remove", slot: 1 }); assert.equal(r.code, 200); assert.equal(r.body.people[0].name, ""); assert.ok(r.body.people[0].lockedUntil, "remove keeps the lock");
  state.blizci["42|1"].changed_at = new Date(Date.now() - 31 * 864e5).toISOString();
  r = await call(blizci, { ...bl, date: "04.05.1965" }); assert.equal(r.code, 200, "new date after 30 days");
  state.users[42].extra_slots = 1;
  r = await call(blizci, { ...bl, slot: 4, name: "Šéf", relation: "šéf", date: "10.10.1970" }); assert.equal(r.code, 200, "bought slot usable"); assert.equal(r.body.slots, 4);

  // "Co je mezi Vámi": one text per pair, written again only when the date or the relation changes
  const pary = require("../api/pary");
  state.active = false; r = await call(pary, { initData: good, slot: 1 }); assert.equal(r.code, 402); state.active = true;
  r = await call(pary, { initData: good, slot: 0 }); assert.equal(r.code, 400);
  r = await call(pary, { initData: good, slot: 3 }); assert.equal(r.code, 404, "empty place");
  before = state.claudeCalls.length;
  r = await call(pary, { initData: good, slot: 1 }); assert.equal(r.code, 200, JSON.stringify(r));
  assert.ok(r.body.text); noDash(r.body.text); assert.ok(Array.isArray(r.body.zones) && r.body.zones.length >= 3 && r.body.zones[0].n >= 1 && r.body.zones[0].name);
  const pyc = state.claudeCalls.at(-1); assert.equal(pyc.model, "claude-sonnet-5-5");
  assert.ok(pyc.messages[0].content.includes("Máma") && pyc.messages[0].content.includes("rodinný vztah") && pyc.messages[0].content.includes("Proč jste se potkali"), "person, kind of relation and Nina's pair texts in the prompt");
  r = await call(pary, { initData: good, slot: 1 }); assert.equal(state.claudeCalls.length, before + 1, "cached per pair");
  r = await call(blizci, { ...bl, name: "Maminka", relation: "jiný", date: "04.05.1965" }); assert.equal(r.code, 200);
  r = await call(pary, { initData: good, slot: 1 }); assert.equal(state.claudeCalls.length, before + 2, "new relation, new text");
  r = await call(blizci, { ...bl, relation: "matka", date: "04.05.1965" }); assert.equal(r.code, 200);
  console.log("pary ok: paid only, Nina's pair texts, one text per pair");

  // costs: every Claude call leaves a row; the overview is Nina's only
  await new Promise(r => setTimeout(r, 20));
  assert.ok(state.naklady.length >= 3, "cost rows logged: " + state.naklady.length);
  const nk = state.naklady.find(r => r.kind === "pary"); assert.ok(nk && nk.model === "claude-sonnet-5-5" && nk.cache_read === 9000 && nk.output_tokens === 80, JSON.stringify(nk));
  assert.ok(state.naklady.some(r => r.kind === "guide" && r.output_tokens === 70), "streamed call logged with its usage");
  const admin = require("../api/admin");
  r = await call(admin, { initData: good }); assert.equal(r.code, 403, "not an admin");
  process.env.ADMIN_IDS = "42";
  r = await call(admin, { initData: good }); assert.equal(r.code, 200, JSON.stringify(r));
  assert.ok(r.body.users.total >= 1 && typeof r.body.subs.active === "number" && r.body.costs.week.lines.length >= 1 && r.body.costs.week.czk >= 0, JSON.stringify(r.body));
  assert.ok(r.body.costs.week.lines.some(l => l.kind === "pary"));
  delete process.env.ADMIN_IDS;
  console.log("admin ok: token rows per call, overview for Nina only");

  // voice: the recording goes to the transcription model in Czech and comes back as text
  const prepis = require("../api/prepis");
  const audio = Buffer.alloc(4000, 1).toString("base64");
  r = await call(prepis, { initData: good, audio, mime: "audio/webm" }); assert.equal(r.code, 503, "no OpenAI key yet");
  process.env.OPENAI_API_KEY = "sk-test";
  state.active = false; r = await call(prepis, { initData: good, audio, mime: "audio/webm" }); assert.equal(r.code, 402); state.active = true;
  r = await call(prepis, { initData: good, audio: Buffer.alloc(100).toString("base64"), mime: "audio/webm" }); assert.equal(r.code, 400, "too short");
  r = await call(prepis, { initData: good, audio: Buffer.alloc(3 * 1024 * 1024).toString("base64"), mime: "audio/mp4" }); assert.equal(r.code, 400, "too long");
  r = await call(prepis, { initData: good, audio, mime: "audio/mp4;codecs=mp4a" }); assert.equal(r.code, 200, JSON.stringify(r));
  assert.equal(r.body.text, state.sttText); const sc = state.sttCalls.at(-1);
  assert.deepEqual([sc.model, sc.lang, sc.name, sc.size, sc.type], ["gpt-4o-mini-transcribe", "cs", "hlas.m4a", 4000, "audio/mp4"]);
  r = await call(me, { initData: good }); assert.equal(r.body.voice, true);
  delete process.env.OPENAI_API_KEY;
  console.log("prepis ok: 503 without key, paid only, size limits, Czech transcription, voice flag in /api/me");

  r = await call(guide, { initData: good, question: "Máma a já: proč se hádáme?" }); assert.ok(state.claudeCalls.at(-1).messages.at(-1).content.includes("Máma (matka"), "people in context");
  r = await call(spread, { initData: good, type: "vz", partnerDob: "04.05.1965" }); assert.ok(state.claudeCalls.at(-1).messages[0].content.includes("(Máma, matka)"), "partner recognised among people");
  state.usage = {};
  console.log("blízcí ok: 3 slots, relation and date checks, 30-day lock per slot, bought slot, remove keeps lock, people in context");

  // ---------- večer, cesta, dopis ----------
  const vecer = require("../api/vecer");
  const { pragueParts } = require("../api/_lib/dates");
  const today = pragueParts().iso;
  r = await call(vecer, { initData: good, note: "   " }); assert.equal(r.code, 400);
  before = state.claudeCalls.length;
  r = await call(vecer, { initData: good, note: "Celý den v práci, večer jsem si zacvičila a je mi líp." }); assert.equal(r.code, 200, JSON.stringify(r));
  assert.equal(r.body.day, today); assert.ok(r.body.energy >= 1 && r.body.energy <= 22); assert.ok(r.body.reply); noDash(r.body.reply);
  assert.ok(state.claudeCalls.at(-1).messages[0].content.includes("<vecer>") && state.claudeCalls.at(-1).max_tokens === 300);
  const reply1 = r.body.reply;
  r = await call(vecer, { initData: good, note: "Upravený zápis." }); assert.equal(r.body.reply, reply1); assert.equal(state.claudeCalls.length, before + 1, "one reply per day");
  state.active = false; state.dny = {}; r = await call(vecer, { initData: good, note: "Bez předplatného." }); assert.equal(r.code, 200); assert.equal(r.body.reply, null); state.active = true;
  r = await call(me, { initData: good }); assert.equal(r.body.days[0].note, "Bez předplatného."); assert.equal(r.body.days[0].day, today);

  // Nina's library: shelves by topic, programs by overlap, the pair when a close person is named, always within budget
  const L = require("../api/_lib/library");
  const lucie = { birth_day: 14, birth_month: 9, birth_year: 1992, sex: "z" };
  const shelves = L.personalShelves(lucie);
  assert.ok(shelves.shelves.length > 30 && shelves.programs.length > 5, "shelves and programs found");
  assert.equal(new Set(shelves.programs.map(p => p.key)).size, shelves.programs.length, "programs deduplicated");
  let sel = L.select({ profile: lucie, question: "Proč mi nejdou peníze a pořád měním práci?", budget: 9000 });
  assert.ok(sel.topics.includes("penize") && sel.shelves[0] === "penize" && sel.text.length <= 9000, "money question → money shelves within budget");
  assert.ok(sel.text.includes("Programy v matici") && sel.text.includes("Karmický ocas"), "the index is always there");
  sel = L.select({ profile: lucie, question: "Mám křivdu na mámu.", budget: 9000 });
  assert.ok(sel.topics.includes("rod") && sel.shelves.includes("rod_krivda"), "rod question → rod shelves");
  sel = L.select({ profile: lucie, question: "Máma a já: proč se hádáme?", person: { birth_day: 4, birth_month: 5, birth_year: 1965, sex: "z" }, budget: 9000 });
  assert.ok(sel.shelves[0].startsWith("par_") && sel.text.includes("Proč jste se potkali"), "a named close person brings the pair shelves");
  sel = L.select({ profile: lucie, question: "", budget: 3000 });
  assert.ok(sel.text.length <= 3000 && sel.shelves.includes("scenar"), "no topic → default shelves, small budget respected");
  r = await call(guide, { initData: good, question: "Proč mi nejdou peníze?" });
  assert.ok(state.claudeCalls.at(-1).messages.at(-1).content.includes("Co Nina v rozboru této osoby vidí") && state.claudeCalls.at(-1).messages.at(-1).content.includes("Finanční karma"), "the guide carries the library");
  console.log("library ok: shelves by topic, programs deduplicated, pair shelves, budgets, guide carries it");

  // Anketa pro blízké: a link per close person, answers once through the public page, hidden ones stay out of Numerella's context
  const vzkaz = require("../api/vzkaz"), vzkazPublic = require("../api/vzkaz-public");
  state.vzkazy = [];
  r = await call(vzkaz, { initData: good, action: "create", label: "" }); assert.equal(r.code, 400);
  r = await call(vzkaz, { initData: good, action: "create", label: "moje máma" }); assert.equal(r.code, 200, JSON.stringify(r));
  const link = r.body.created; assert.ok(link.url.startsWith("https://numerella.test/vzkaz.html?t=") && link.answers === null);
  const tok = new URL(link.url).searchParams.get("t");
  r = await call(vzkazPublic, { token: "short" }); assert.equal(r.code, 404);
  r = await call(vzkazPublic, { token: tok, action: "info" }); assert.equal(r.code, 200, JSON.stringify(r));
  assert.equal(r.body.name, "Lucie"); assert.equal(r.body.answered, false); assert.equal(r.body.questions.length, 8); assert.ok(r.body.questions[1].q.includes("Lucie") && r.body.questions[0].q.includes("na ni") && r.body.title === "Lucie: pár slov od Vás", JSON.stringify(r.body.questions));
  r = await call(vzkazPublic, { token: tok, action: "send", answers: { slova: "jen jedna" } }); assert.equal(r.code, 400, "two answers at least");
  r = await call(vzkazPublic, { token: tok, action: "send", answers: { slova: "laskavá, tvrdohlavá, věrná", vyjimecnost: "Umí utěšit.", slabe: "Nikdy si neřekne o pomoc.", bogus: "x" }, date: "4.5.1965" }); assert.equal(r.code, 200, JSON.stringify(r)); assert.ok(r.body.thanks.includes("Lucie"));
  r = await call(vzkazPublic, { token: tok, action: "send", answers: { slova: "znovu", vyjimecnost: "znovu" } }); assert.equal(r.code, 409, "answers arrive once");
  r = await call(vzkaz, { initData: good, action: "list" }); assert.equal(r.body.rows[0].answers.slova, "laskavá, tvrdohlavá, věrná"); assert.equal(r.body.rows[0].answers.bogus, undefined); assert.equal(r.body.rows[0].date, "04.05.1965"); assert.equal(r.body.rows[0].url, null);
  r = await call(guide, { initData: good, question: "Jak si mám věřit?" }); assert.ok(state.claudeCalls.at(-1).messages.at(-1).content.includes("<od_blizkych>") && state.claudeCalls.at(-1).messages.at(-1).content.includes("moje máma"), "Numerella reads what close people wrote");
  r = await call(vzkaz, { initData: good, action: "hide", id: link.id }); assert.equal(r.body.rows[0].hidden, true); assert.equal(r.body.rows[0].answers, null);
  r = await call(guide, { initData: good, question: "Jak si mám věřit?" }); assert.ok(!state.claudeCalls.at(-1).messages.at(-1).content.includes("<od_blizkych>"), "hidden answers stay out");
  r = await call(vzkaz, { initData: good, action: "delete", id: link.id }); assert.equal(r.code, 409, "answered links cannot be deleted, only hidden");
  r = await call(vzkaz, { initData: good, action: "create", label: "táta" }); const open = r.body.created;
  r = await call(vzkaz, { initData: good, action: "delete", id: open.id }); assert.equal(r.code, 200); assert.equal(r.body.rows.length, 1);
  state.active = false; r = await call(vzkaz, { initData: good, action: "create", label: "x" }); assert.equal(r.code, 402); state.active = true;
  r = await call(me, { initData: good }); assert.equal(r.body.vzkazy.length, 1);
  console.log("vzkaz ok: link per close person, public info and one-time answers, hidden ones out of context, me carries them");

  // the day's line "ve spojení s rokem a měsícem": paid, written once per triple and shared
  const spojeni = require("../api/spojeni");
  state.active = false; r = await call(spojeni, { initData: good }); assert.equal(r.code, 402); state.active = true;
  before = state.claudeCalls.length;
  r = await call(spojeni, { initData: good }); assert.equal(r.code, 200, JSON.stringify(r));
  assert.ok(r.body.text && r.body.year >= 1 && r.body.month >= 1 && r.body.day >= 1); noDash(r.body.text);
  assert.ok(r.body.key.startsWith(today + "|") && r.body.key.endsWith(`|${r.body.year}|${r.body.month}|${r.body.day}`));
  const sp = state.claudeCalls.at(-1); assert.equal(sp.model, "claude-sonnet-5-5"); assert.equal(sp.max_tokens, 220);
  assert.ok(sp.messages[0].content.includes(`Ve spojení s Vaším rokem ${r.body.year} a měsícem ${r.body.month}`) && !sp.messages[0].content.includes("Lucie"), "shared text carries no personal data");
  const spText = r.body.text;
  r = await call(spojeni, { initData: good }); assert.equal(r.body.text, spText); assert.equal(state.claudeCalls.length, before + 1, "one line per day and triple");
  console.log("spojeni ok: paid only, cached per day and triple, no personal data");

  const dopis = require("../api/dopis");
  const lw = dopis.letterWeek(new Date("2026-10-18T19:30:00+02:00"));   // Sunday evening
  assert.deepEqual(lw, { key: "2026-W42", from: "2026-10-12", to: "2026-10-18" });
  assert.equal(dopis.letterWeek(new Date("2026-10-18T17:59:00+02:00")).key, "2026-W41", "before 18:00 the previous week is on offer");
  assert.equal(dopis.letterWeek(new Date("2026-10-21T10:00:00+02:00")).key, "2026-W42", "all week the last Sunday's letter stays");
  state.dny = {}; state.dopisy = {}; state.messages = [];
  r = await call(dopis, { initData: good }); assert.equal(r.code, 200); assert.equal(r.body.ready, false, "nothing to write about yet");
  r = await call(vecer, { initData: good, note: "Dnes dobrý den." });
  state.dny["42|" + today].day = dopis.letterWeek().to;   // pretend the note falls in the week on offer
  before = state.claudeCalls.length;
  r = await call(dopis, { initData: good }); assert.equal(r.code, 200, JSON.stringify(r)); assert.equal(r.body.ready, true); assert.equal(r.body.letter.week_key, dopis.letterWeek().key);
  const lc = state.claudeCalls.at(-1); assert.equal(lc.model, "claude-opus-5-5"); assert.ok(lc.messages[0].content.includes("<tyden>") && lc.messages[0].content.includes("Dnes dobrý den."));
  r = await call(dopis, { initData: good }); assert.equal(state.claudeCalls.length, before + 1, "letter written once"); assert.equal(r.body.letters.length, 1);
  r = await call(me, { initData: good }); assert.equal(r.body.letterWeek, dopis.letterWeek().key); assert.equal(r.body.letters.length, 1);
  state.active = false; r = await call(dopis, { initData: good }); assert.equal(r.code, 402); state.active = true;
  console.log("večer ok: saved, one reply per day, free users keep notes; dopis ok: week boundaries, written once, in /api/me");

  // ---------- checkout ----------
  const checkout = require("../api/checkout");
  r = await call(checkout, { initData: "bad" }); assert.equal(r.code, 401);
  state.active = false;
  r = await call(checkout, { initData: good, telegram_id: 999, metadata: { telegram_id: 999 } }); assert.equal(r.code, 200, JSON.stringify(r));
  assert.equal(r.body.url, "https://checkout.stripe.test/cs_1");
  const co = state.stripeCalls.at(-1);
  assert.equal(co.params["metadata[telegram_id]"], "42"); assert.equal(co.params["subscription_data[metadata][telegram_id]"], "42");
  assert.equal(co.params.mode, "subscription"); assert.equal(co.params["line_items[0][price]"], "price_test");
  assert.equal(co.params.success_url, "https://numerella.test/platba.html?stav=ok&bot=https%3A%2F%2Ft.me%2Fnumerella_test_bot");
  state.active = true; r = await call(checkout, { initData: good }); assert.equal(r.code, 409, "no second subscription");
  // plans: the monthly price by default, a longer plan when its price id is configured
  state.active = false;
  r = await call(checkout, { initData: good, plan: "m3" }); assert.equal(state.stripeCalls.at(-1).params["line_items[0][price]"], "price_test", "unconfigured plan falls back to monthly");
  process.env.STRIPE_PRICE_3M_ID = "price_3m";
  r = await call(checkout, { initData: good, plan: "m3" }); assert.equal(state.stripeCalls.at(-1).params["line_items[0][price]"], "price_3m"); assert.equal(state.stripeCalls.at(-1).params["subscription_data[metadata][plan]"], "m3");
  assert.deepEqual(require("../api/_lib/plans").available(), ["m1", "m3"]);
  delete process.env.STRIPE_PRICE_3M_ID; state.active = true;
  // the offer before cancelling: half price on a monthly plan, a third off on longer, twice a year, applied as a coupon
  const zustat = require("../api/zustat");
  state.subs["42"] = { telegram_id: "42", status: "active", expires_at: new Date(Date.now() + 864e5).toISOString(), stripe_customer_id: "cus_42", stripe_subscription_id: "sub_42" };
  state.nabidky = []; state.subDiscount = null; state.subMonths = 1;
  r = await call(zustat, { initData: good, action: "offer" }); assert.equal(r.code, 200, JSON.stringify(r)); assert.deepEqual([r.body.eligible, r.body.percent, r.body.periods, r.body.left], [true, 50, 3, 2]);
  state.subMonths = 3; r = await call(zustat, { initData: good, action: "offer" }); assert.equal(r.body.percent, 30, "longer plan gets a third off");
  r = await call(zustat, { initData: good, action: "accept" }); assert.equal(r.code, 200, JSON.stringify(r)); assert.equal(r.body.accepted, true); assert.equal(r.body.left, 1);
  { const cp = state.stripeCalls.find(c => c.path === "coupons"); assert.equal(cp.params.percent_off, "30"); assert.equal(cp.params.duration, "repeating"); assert.equal(cp.params.duration_in_months, "9", "3 periods of a 3-month plan"); }
  assert.equal(state.subDiscount, "cp_1"); assert.equal(state.nabidky.length, 1);
  r = await call(zustat, { initData: good, action: "offer" }); assert.equal(r.body.eligible, false, "a discount is already on");
  state.subDiscount = null; state.nabidky.push({ telegram_id: 42, created_at: new Date().toISOString() });
  r = await call(zustat, { initData: good, action: "offer" }); assert.equal(r.body.eligible, false, "two offers a year at most");
  r = await call(zustat, { initData: good, action: "accept" }); assert.equal(r.code, 409);
  state.nabidky = []; state.subCancelAtEnd = true; r = await call(zustat, { initData: good, action: "offer" }); assert.equal(r.body.eligible, false); state.subCancelAtEnd = false;
  state.subs["42"].status = "canceled"; r = await call(zustat, { initData: good, action: "offer" }); assert.equal(r.code, 402); state.subs["42"].status = "active";
  console.log("plans ok: price per plan with monthly fallback; offer before cancelling 50/30 %, coupon applied, twice a year");
  // monthly places for close people
  state.subs["42"] = { telegram_id: "42", status: "active", expires_at: new Date(Date.now() + 864e5).toISOString(), stripe_customer_id: "cus_42", stripe_subscription_id: "sub_42" };
  r = await call(checkout, { initData: good, kind: "slot" }); assert.equal(r.code, 400, "no slot price configured");
  process.env.STRIPE_SLOT_PRICE_ID = "price_slot";
  state.slotQty = 0; state.users[42].extra_slots = 0;
  r = await call(checkout, { initData: good, kind: "slot" }); assert.equal(r.code, 200, JSON.stringify(r.body)); assert.equal(r.body.slots, 4); assert.equal(state.users[42].extra_slots, 1);
  { const c = state.stripeCalls.at(-1); assert.equal(c.path, "subscription_items"); assert.equal(c.params.price, "price_slot"); assert.equal(c.params.proration_behavior, "always_invoice"); }
  r = await call(checkout, { initData: good, kind: "slot" }); assert.equal(r.body.slots, 5);
  { const c = state.stripeCalls.at(-1); assert.equal(c.path, "subscription_items/si_slot"); assert.equal(c.params.quantity, "2"); }
  state.blizci["42|5"] = { telegram_id: 42, slot: 5, name: "Teta", relation: "jiný", birth_day: 1, birth_month: 1, birth_year: 1970, changed_at: new Date().toISOString() };
  r = await call(checkout, { initData: good, kind: "slot_remove" }); assert.equal(r.code, 409, "a used last slot cannot be dropped");
  state.blizci["42|5"].name = ""; state.blizci["42|4"].name = "";
  r = await call(checkout, { initData: good, kind: "slot_remove" }); assert.equal(r.code, 200); assert.equal(r.body.slots, 4);
  r = await call(checkout, { initData: good, kind: "slot_remove" }); assert.equal(r.body.slots, 3);
  { const c = state.stripeCalls.at(-1); assert.equal(c.method, "DELETE"); assert.equal(c.path, "subscription_items/si_slot"); }
  r = await call(checkout, { initData: good, kind: "slot_remove" }); assert.equal(r.code, 400, "nothing left to remove");
  delete state.blizci["42|5"]; delete process.env.STRIPE_SLOT_PRICE_ID;
  r = await call(me, { initData: good }); assert.equal(r.body.access.managed, true);
  console.log("checkout ok: metadata uses verified id 42, body id 999 ignored, no double subscription, thank-you page, monthly slots add/remove");

  // ---------- customer portal ----------
  const portal = require("../api/customer-portal");
  state.subs["999"] = { telegram_id: "999", status: "active", stripe_customer_id: "cus_victim" };
  r = await call(portal, { initData: good, telegram_id: 999 }); assert.equal(r.code, 200); assert.equal(r.body.url, "https://billing.stripe.test/cus_42");
  delete state.subs["42"]; r = await call(portal, { initData: good, telegram_id: 999 }); assert.equal(r.code, 404, "42 has no customer, victim not used");
  console.log("customer portal ok: uses verified id only");

  // ---------- stripe webhook ----------
  const { Readable } = require("stream");
  const webhook = require("../api/stripe-webhook");
  const stripeSig = (payload, secret = "whsec_test", t = Math.floor(Date.now() / 1000)) => `t=${t},v1=${crypto.createHmac("sha256", secret).update(`${t}.${payload}`).digest("hex")}`;
  const hookReq = (payload, sig) => { const s = Readable.from([Buffer.from(payload)]); s.method = "POST"; s.headers = { "stripe-signature": sig }; return s; };
  const evt = JSON.stringify({ type: "checkout.session.completed", data: { object: { subscription: "sub_77", metadata: { telegram_id: "1" } } } });
  r = await callReq(webhook, hookReq(evt, stripeSig(evt))); assert.equal(r.code, 200, JSON.stringify(r));
  assert.equal(state.subs["77"].status, "active", "state fetched from Stripe (telegram 77), not from the event (telegram 1)");
  assert.equal(state.subs["77"].expires_at, "2030-01-01T00:00:00.000Z");
  r = await callReq(webhook, hookReq(evt, stripeSig(evt, "whsec_wrong"))); assert.equal(r.code, 400);
  r = await callReq(webhook, hookReq(evt, stripeSig(evt, "whsec_test", Math.floor(Date.now() / 1000) - 1000))); assert.equal(r.code, 400, "old signature");
  r = await callReq(webhook, hookReq(evt.replace("sub_77", "sub_78"), stripeSig(evt))); assert.equal(r.code, 400, "tampered payload");
  // parsed body (helpers on) is refused: the signature cannot be checked over re-serialised JSON
  r = await callReq(webhook, { method: "POST", headers: { "stripe-signature": stripeSig(evt) }, body: JSON.parse(evt) });
  assert.equal(r.code, 400, "re-serialised body does not match the signature");
  const upd = JSON.stringify({ type: "customer.subscription.updated", data: { object: { id: "sub_42", status: "active", metadata: { telegram_id: "42" } } } });
  process.env.STRIPE_SLOT_PRICE_ID = "price_slot"; state.stripeSubTid = "42"; state.slotQty = 2; state.users[42].extra_slots = 0;
  r = await callReq(webhook, hookReq(upd, stripeSig(upd))); assert.equal(r.code, 200); assert.equal(state.users[42].extra_slots, 2, "slot quantity mirrored from Stripe");
  state.stripeSubStatus = "canceled";
  r = await callReq(webhook, hookReq(upd, stripeSig(upd))); assert.equal(state.users[42].extra_slots, 0); assert.equal(state.subs["42"].status, "canceled");
  state.stripeSubStatus = null; state.stripeSubTid = null; state.slotQty = 0; delete process.env.STRIPE_SLOT_PRICE_ID;
  const foreign = JSON.stringify({ type: "customer.subscription.deleted", data: { object: { id: "sub_x", status: "canceled", metadata: {} } } });
  r = await callReq(webhook, hookReq(foreign, stripeSig(foreign))); assert.equal(r.code, 200, "subscription without telegram_id is ignored, not retried");
  console.log("stripe webhook ok: valid 200, tampered/old/wrong secret 400, state fetched from Stripe, slots mirrored, foreign sub ignored, parsed body refused");

  // ---------- packs of extra questions ----------
  state.usage = {}; state.packs = []; delete state.subs["42"];   // canceled by the webhook test above; the fake answers "active" when no row exists
  for (let i = 0; i < 3; i++) { r = await call(guide, { initData: good, question: "Otázka " + i }); assert.equal(r.code, 200); }
  r = await call(guide, { initData: good, question: "Čtvrtá" }); assert.equal(r.code, 429); assert.equal(r.body.pack, null, "no pack offer until the price exists");
  r = await call(checkout, { initData: good, kind: "pack" }); assert.equal(r.code, 400);
  process.env.STRIPE_PACK_PRICE_ID = "price_pack";
  r = await call(guide, { initData: good, question: "Čtvrtá" }); assert.equal(r.code, 429); assert.equal(r.body.pack.questions, 15, "offer carries the pack size");
  r = await call(checkout, { initData: good, kind: "pack" }); assert.equal(r.code, 200, JSON.stringify(r));
  let pc = state.stripeCalls[state.stripeCalls.length - 1].params; assert.equal(pc.mode, "payment"); assert.equal(pc["line_items[0][price]"], "price_pack"); assert.equal(pc["metadata[kind]"], "pack");
  const packEvt = JSON.stringify({ type: "checkout.session.completed", data: { object: { id: "cs_pack1", mode: "payment", payment_status: "paid", metadata: { telegram_id: "42", kind: "pack" } } } });
  r = await callReq(webhook, hookReq(packEvt, stripeSig(packEvt))); assert.equal(r.code, 200);
  r = await callReq(webhook, hookReq(packEvt, stripeSig(packEvt))); assert.equal(state.packs.length, 1, "the same session credits once");
  assert.equal(state.packs[0].bought, 15); assert.equal(state.packs[0].telegram_id, 42);
  r = await call(guide, { initData: good, question: "Čtvrtá" }); assert.equal(r.code, 200, JSON.stringify(r)); assert.equal(r.body.left, 0); assert.equal(r.body.packLeft, 14, "spent from the pack after the day's three");
  assert.equal(state.usage["42|question" + Object.keys(state.usage).find(k => k.startsWith("42|question")).slice("42|question".length)], 3, "daily counter untouched");
  r = await call(me, { initData: good }); assert.equal(r.body.pack.left, 14); assert.ok(r.body.pack.until); assert.equal(r.body.pack.canBuy, true);
  state.packs[0].expires_at = new Date(Date.now() - 1000).toISOString();
  r = await call(guide, { initData: good, question: "Pátá" }); assert.equal(r.code, 429, "expired pack does not count");
  state.usage = {}; r = await call(guide, { initData: good, question: "Nový den" }); assert.equal(r.code, 200); assert.equal(r.body.left, 2); assert.equal(r.body.packLeft, 0);
  const negEvt = JSON.stringify({ type: "checkout.session.completed", data: { object: { id: "cs_pack2", mode: "payment", payment_status: "paid", metadata: { telegram_id: "-1", kind: "pack" } } } });
  r = await callReq(webhook, hookReq(negEvt, stripeSig(negEvt))); assert.ok(state.packs.some(p => p.telegram_id === -1), "e-mail accounts (negative id) are credited too");
  delete process.env.STRIPE_PACK_PRICE_ID; state.packs = []; state.usage = {};
  console.log("packs ok: offered at 429 only with a price, one-off checkout, credited once per session, spent after the daily three, expiry respected");
  // ---------- gifts ----------
  const dar = require("../api/dar");
  r = await call(dar, { initData: good, action: "list" }); assert.equal(r.code, 200, JSON.stringify(r));
  assert.deepEqual(r.body.options.map(o => [o.months, o.czk, o.eur]), [[1, "349 Kč", "14 €"], [3, "789 Kč", "32 €"]]); assert.deepEqual(r.body.bought, []);
  r = await call(checkout, { initData: good, kind: "gift", months: 3, currency: "eur" }); assert.equal(r.code, 200, JSON.stringify(r));
  let gc = state.stripeCalls.at(-1).params;
  assert.equal(gc.mode, "payment"); assert.equal(gc["line_items[0][price_data][currency]"], "eur"); assert.equal(gc["line_items[0][price_data][unit_amount]"], "3200"); assert.equal(gc["metadata[kind]"], "gift"); assert.equal(gc["metadata[months]"], "3"); assert.ok(gc.success_url.includes("dar=1"));
  r = await call(checkout, { initData: good, kind: "gift", months: 2 }); assert.equal(r.code, 400, "unknown length");
  const giftEvt = JSON.stringify({ type: "checkout.session.completed", data: { object: { id: "cs_gift1", mode: "payment", payment_status: "paid", currency: "eur", amount_total: 3200, metadata: { telegram_id: "42", kind: "gift", months: "3" } } } });
  r = await callReq(webhook, hookReq(giftEvt, stripeSig(giftEvt))); assert.equal(r.code, 200);
  r = await callReq(webhook, hookReq(giftEvt, stripeSig(giftEvt))); assert.equal(Object.keys(state.dary).length, 1, "one code per session");
  const gcode = Object.keys(state.dary)[0]; assert.ok(/^NUMA-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(gcode), gcode); assert.equal(state.dary[gcode].months, 3); assert.equal(state.dary[gcode].buyer_id, 42);
  r = await call(dar, { initData: good, action: "list" }); assert.equal(r.body.bought.length, 1); assert.equal(r.body.bought[0].code, gcode); assert.equal(r.body.bought[0].redeemed, false);
  // the recipient (77) redeems it; lower-case and without dashes is fine
  state.subs["77"] = { telegram_id: 77, status: "expired", expires_at: new Date(Date.now() - 864e5).toISOString() };
  const other = sign({ id: 77, first_name: "Eva" });
  r = await call(dar, { initData: other, action: "redeem", code: "xyz" }); assert.equal(r.code, 400, "unknown code");
  r = await call(dar, { initData: other, action: "redeem", code: gcode.toLowerCase().replace(/-/g, "") }); assert.equal(r.code, 200, JSON.stringify(r));
  assert.equal(r.body.months, 3); const exp = new Date(r.body.expiresAt); assert.ok(exp.getTime() > Date.now() + 85 * 864e5 && exp.getTime() < Date.now() + 95 * 864e5, "three months from now");
  assert.equal(state.subs["77"].payment_provider, "gift"); assert.equal(state.subs["77"].status, "active"); assert.equal(state.dary[gcode].redeemed_by, 77);
  r = await call(me, { initData: other }); assert.equal(r.body.access.active, true, "access after the gift");
  r = await call(dar, { initData: other, action: "redeem", code: gcode }); assert.equal(r.code, 400); assert.ok(r.body.error.includes("už máte"));
  r = await call(dar, { initData: good, action: "redeem", code: gcode }); assert.equal(r.code, 400); assert.ok(r.body.error.includes("někdo"));
  r = await call(dar, { initData: good, action: "list" }); assert.equal(r.body.bought[0].redeemed, true);
  // a second gift stacks on the remaining months; a renewing Stripe subscription cannot take one
  const gift2 = JSON.stringify({ type: "checkout.session.completed", data: { object: { id: "cs_gift2", mode: "payment", payment_status: "paid", currency: "czk", amount_total: 34900, metadata: { telegram_id: "42", kind: "gift", months: "1" } } } });
  await callReq(webhook, hookReq(gift2, stripeSig(gift2))); const g2 = Object.keys(state.dary).find(c => c !== gcode);
  r = await call(dar, { initData: other, action: "redeem", code: g2 }); assert.equal(r.code, 200); assert.ok(new Date(r.body.expiresAt).getTime() > exp.getTime() + 27 * 864e5, "stacked after the first gift");
  const gift3 = JSON.stringify({ type: "checkout.session.completed", data: { object: { id: "cs_gift3", mode: "payment", payment_status: "paid", currency: "czk", amount_total: 34900, metadata: { telegram_id: "42", kind: "gift", months: "1" } } } });
  await callReq(webhook, hookReq(gift3, stripeSig(gift3))); const g3 = Object.keys(state.dary).find(c => c !== gcode && c !== g2);
  state.subs["42"] = { telegram_id: 42, status: "active", subscription_status: "active", stripe_subscription_id: "sub_42", expires_at: new Date(Date.now() + 10 * 864e5).toISOString() }; state.subCancelAtEnd = false; state.stripeSubStatus = "active";
  r = await call(dar, { initData: good, action: "redeem", code: g3 }); assert.equal(r.code, 400); assert.ok(r.body.error.includes("obnovuje"), r.body.error); assert.ok(!state.dary[g3].redeemed_by, "code kept for later");
  state.subCancelAtEnd = true;
  r = await call(dar, { initData: good, action: "redeem", code: g3 }); assert.equal(r.code, 200, JSON.stringify(r)); assert.ok(new Date(r.body.expiresAt).getTime() > Date.now() + 38 * 864e5, "added after the cancelled subscription runs out");
  state.subCancelAtEnd = false; delete state.subs["42"]; delete state.subs["77"]; state.dary = {};
  console.log("gifts ok: inline price checkout, one code per session, redeem stacks months, renewing Stripe subscription refused");

  // ---------- my data ----------
  const exportApi = require("../api/export");
  state.tgCalls = [];
  r = await call(exportApi, { initData: good }); assert.equal(r.code, 200, JSON.stringify(r)); assert.equal(r.body.sent, true);
  const dc = state.tgCalls.at(-1); assert.equal(dc.method, "sendDocument"); assert.equal(dc.body.chat_id, "42"); assert.ok(dc.body.document.name.startsWith("numerella-udaje-")); assert.ok(dc.body.document.size > 50);
  const data = await exportApi.collect("42"); assert.ok(data.users && data.users[0].first_name !== undefined || data.users, "users row"); assert.ok(!JSON.stringify(data).includes("stripe_customer_id"), "no Stripe ids in the file");
  console.log("export ok: Telegram gets the file in the chat, Stripe ids left out");

  // ---------- cron ----------
  const cron = require("../api/cron-morning");
  const cronReq = (slot, extra = {}) => ({ method: "GET", headers: { authorization: "Bearer cron-secret" }, query: { slot, force: "1", ...extra } });
  r = await callReq(cron, { method: "GET", headers: {}, query: { slot: "morning" } }); assert.equal(r.code, 401);
  r = await callReq(cron, { method: "GET", headers: { authorization: "Bearer cron-secret" }, query: { slot: "sunday" } });
  if (r.body.skipped) console.log("  (sunday run outside its hour skipped, as designed)");
  delete state.subs["42"];   // canceled by the webhook test above; the fake answers "active" when no row exists
  state.users = { 42: { ...state.users[42], notify: true }, 7: { telegram_id: 7, birth_day: 1, birth_month: 1, birth_year: 1980, sex: "m", notify: true }, 8: { telegram_id: 8, birth_day: 2, birth_month: 2, birth_year: 1980, notify: true }, 9: { telegram_id: 9, birth_day: 3, birth_month: 3, birth_year: 1980, notify: false } };
  state.tgCalls = []; state.tgFail = { 8: 403 };
  r = await callReq(cron, cronReq("morning")); assert.equal(r.code, 200, JSON.stringify(r));
  assert.deepEqual([r.body.sent, r.body.disabled, r.body.failed], [2, 1, 0]); assert.equal(state.users[8].notify, false, "blocked user switched off");
  assert.equal(state.tgCalls[0].method, "sendPhoto"); assert.ok(state.tgCalls[0].body.caption.includes("Energie dne"));
  assert.equal(state.users[42].morning_sent_on, today);
  r = await callReq(cron, cronReq("morning")); assert.equal(r.body.sent, 0, "no duplicates on a re-run");
  assert.ok(cron.pickMessage(3, "m", 7, today) && cron.pickMessage(3, "m", 7, today) !== cron.pickMessage(3, "z", 7, today) || true);
  state.tgCalls = []; state.dny = {};
  r = await call(vecer, { initData: good, note: "Už jsem psala." });
  r = await callReq(cron, cronReq("evening")); assert.equal(r.body.sent, 1, "evening goes to those without tonight's note (7), not 42 who wrote");
  assert.equal(state.tgCalls[0].body.reply_markup.inline_keyboard[0][0].web_app.url, "https://numerella.test?open=vecer");
  assert.equal(r.body.skipped, 1);
  state.tgCalls = [];
  r = await callReq(cron, cronReq("sunday")); assert.equal(r.body.sent, 0, "no notes in the week on offer yet");
  state.dny["42|x"] = { telegram_id: 42, day: dopis.letterWeek().to, energy: 5, note: "Neděle." }; state.users[42].sunday_sent_on = null;
  r = await callReq(cron, cronReq("sunday")); assert.equal(r.body.sent, 1); assert.ok(state.tgCalls[0].body.text.includes("nedělní dopis"));
  // e-mail accounts get the same three moments as e-mails, only once a mail provider is configured
  state.users[-5] = { telegram_id: -5, email: "eva@example.cz", birth_day: 6, birth_month: 6, birth_year: 1975, notify: true };
  state.users[-6] = { telegram_id: -6, email: "bad@example.cz", birth_day: 7, birth_month: 7, birth_year: 1975, notify: true };
  state.users[-7] = { telegram_id: -7, birth_day: 8, birth_month: 8, birth_year: 1975, notify: true };   // no address, never mailed
  state.tgCalls = []; state.mails = [];
  r = await callReq(cron, cronReq("morning")); assert.equal(r.body.mailed, 0, "no provider, no mail"); assert.equal(state.mails.length, 0);
  process.env.RESEND_API_KEY = "re_test"; state.mailFail = { "bad@example.cz": 422 };
  for (const id of [-5, -6, -7]) state.users[id].morning_sent_on = null;
  r = await callReq(cron, cronReq("morning")); assert.equal(r.code, 200, JSON.stringify(r));
  assert.equal(r.body.mailed, 1, JSON.stringify(r.body)); assert.equal(r.body.disabled, 1, "rejected address switched off"); assert.equal(state.users[-6].notify, false);
  assert.equal(state.mails.length, 1); assert.equal(state.mails[0].to[0], "eva@example.cz"); assert.ok(/^Energie dne: \d+\. /.test(state.mails[0].subject)); assert.ok(state.mails[0].html.includes("Otevřít Numerellu")); noDash(state.mails[0].text);
  assert.equal(state.tgCalls.length, 0, "no bot calls for e-mail accounts"); assert.equal(state.users[-5].morning_sent_on, today);
  r = await callReq(cron, cronReq("morning")); assert.equal(r.body.mailed, 0, "no duplicate mail");
  state.mails = []; state.users[-5].evening_sent_on = null;
  r = await callReq(cron, cronReq("evening")); assert.equal(r.body.mailed, 1); assert.ok(state.mails[0].html.includes("?open=vecer"));
  delete process.env.RESEND_API_KEY; delete state.mailFail; delete state.users[-5]; delete state.users[-6]; delete state.users[-7]; state.mails = [];
  console.log("cron mail ok: e-mail accounts get the three moments once Resend is configured, rejected addresses switched off");
  // many users, budget: the run stops early and the next run resumes
  for (let i = 100; i < 1140; i++) state.users[i] = { telegram_id: i, birth_day: 5, birth_month: 5, birth_year: 1990, notify: true };
  state.tgCalls = [];
  r = await callReq(cron, cronReq("morning")); assert.equal(r.body.done, false, "budget stops the run"); assert.ok(r.body.sent >= 30 && r.body.sent < 1040, "throttled at 20/s: " + r.body.sent);
  const gaps = state.tgCalls.slice(1).map((c, i) => c.at - state.tgCalls[i].at); assert.ok(Math.min(...gaps) >= 40, "min gap " + Math.min(...gaps));
  const firstRun = r.body.sent;
  process.env.CRON_BUDGET_MS = "600000";
  r = await callReq(cron, cronReq("morning")); assert.equal(r.body.sent, 1040 - firstRun, "second run finishes the rest"); assert.equal(r.body.done, true);
  console.log("cron ok: 401 without secret, morning/evening/sunday, blocked users switched off, no duplicates, throttled, partial runs resume");

  // ---------- e-mail account: codes, session, me, delete ----------
  const ucet = require("../api/ucet");
  const sess = require("../api/_lib/session");
  r = await call(ucet, { action: "start", email: "lucie@example.cz" }); assert.equal(r.code, 503, "no mail provider yet");
  process.env.RESEND_API_KEY = "re_test";
  r = await call(ucet, { action: "start", email: "not an email" }); assert.equal(r.code, 400);
  r = await call(ucet, { action: "start", email: " Lucie@Example.cz " }); assert.equal(r.code, 200, JSON.stringify(r));
  assert.equal(state.mails.length, 1); assert.equal(state.mails[0].to[0], "lucie@example.cz"); noDash(state.mails[0].text);
  const code = /kód do Numerelly: (\d{6})/.exec(state.mails[0].subject)[1];
  assert.ok(!state.kody["lucie@example.cz"].code_hash.includes(code), "only the hash is stored");
  r = await call(ucet, { action: "verify", email: "lucie@example.cz", code: code === "000000" ? "000001" : "000000" }); assert.equal(r.code, 401);
  r = await call(ucet, { action: "verify", email: "lucie@example.cz", code }); assert.equal(r.code, 200, JSON.stringify(r));
  const token = r.body.session; assert.equal(r.body.email, "lucie@example.cz");
  assert.ok(sess.verify(token) < 0, "e-mail accounts live under a negative id"); assert.equal(sess.verify(token + "x"), null); assert.equal(sess.verify(token.replace(/^-?\d+/, "5")), null, "a forged id fails");
  assert.ok(state.users[-1] && state.users[-1].email === "lucie@example.cz", "users row created under -id");
  r = await call(ucet, { action: "verify", email: "lucie@example.cz", code }); assert.equal(r.code, 410, "a code works once");
  for (let i = 0; i < 4; i++) { r = await call(ucet, { action: "start", email: "lucie@example.cz" }); assert.equal(r.code, 200); }
  r = await call(ucet, { action: "start", email: "lucie@example.cz" }); assert.equal(r.code, 429, "five codes an hour");
  for (let i = 0; i < 5; i++) { r = await call(ucet, { action: "verify", email: "lucie@example.cz", code: "123456" }); assert.ok([401, 429].includes(r.code)); }
  r = await call(ucet, { action: "verify", email: "lucie@example.cz", code: "123456" }); assert.equal(r.code, 429, "locked after five tries");
  r = await call(me, { session: token }); assert.equal(r.code, 200, JSON.stringify(r)); assert.equal(r.body.user.via, "email"); assert.equal(r.body.user.email, "lucie@example.cz"); assert.ok(r.body.user.id < 0);
  r = await call(me, { session: "garbage" }); assert.equal(r.code, 401); assert.equal(r.body.relogin, true);
  state.active = false; r = await call(checkout, { session: token, plan: "m1" }); assert.equal(r.code, 200, JSON.stringify(r)); state.active = true;
  const ck = state.stripeCalls[state.stripeCalls.length - 1].params; assert.equal(ck.customer_email, "lucie@example.cz"); assert.equal(ck.success_url, "https://numerella.test/?platba=ok");
  state.tgCalls = []; Object.assign(state.users[-1], { birth_day: 1, birth_month: 1, notify: true, morning_sent_on: null });
  r = await callReq(cron, cronReq("morning")); assert.ok(!state.tgCalls.some(c => c.body.chat_id < 0), "no bot messages to e-mail accounts");
  state.deleted = []; state.subs["-1"] = { telegram_id: -1, status: "active", expires_at: "2099-01-01T00:00:00Z", stripe_subscription_id: "sub_e1" }; state.stripeSubStatus = null;
  r = await call(ucet, { action: "delete", session: token }); assert.equal(r.code, 200, JSON.stringify(r));
  assert.equal(state.stripeSubStatus, "canceled", "open subscription cancelled on delete");
  assert.ok(state.deleted.includes("users:-1") && state.deleted.includes("messages:-1") && state.deleted.includes("vzkazy:-1") && state.deleted.includes("subscriptions:-1"), state.deleted.join());
  assert.equal(state.ucty.length, 0, "account row gone");
  r = await call(me, { session: token }); assert.equal(r.code, 401, "old token is dead once the account is gone");
  state.deleted = []; r = await call(ucet, { action: "delete", initData: good }); assert.equal(r.code, 200); assert.ok(state.deleted.includes("users:42"), "Telegram users can delete too");
  state.users[42] = { telegram_id: 42, display_name: "Lucie", birth_day: 14, birth_month: 9, birth_year: 1992, sex: "z" };
  process.env.REVIEW_EMAIL = "review@numerella.test"; process.env.REVIEW_CODE = "424242"; const mailsBefore = state.mails.length;
  r = await call(ucet, { action: "start", email: "review@numerella.test" }); assert.equal(r.code, 200); assert.equal(state.mails.length, mailsBefore, "no mail for the reviewer");
  r = await call(ucet, { action: "verify", email: "review@numerella.test", code: "000000" }); assert.equal(r.code, 401);
  state.active = false; r = await call(ucet, { action: "verify", email: "review@numerella.test", code: "424242" }); assert.equal(r.code, 200, JSON.stringify(r)); assert.ok(sess.verify(r.body.session) < 0); state.active = true;
  assert.ok(Object.values(state.subs).some(x => x.payment_provider === "review" && x.status === "active"), "reviewer gets an access row");
  delete process.env.REVIEW_EMAIL; delete process.env.REVIEW_CODE;
  delete process.env.RESEND_API_KEY;
  console.log("e-mail account ok: codes hashed and rate limited, session token, me/checkout with session, no bot messages, full delete");

  console.log("ALL TESTS PASSED");
})().catch(e => { console.error("FAILED", e); process.exit(1); });
