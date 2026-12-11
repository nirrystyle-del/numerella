// Offline test: fake Supabase + fake Claude, real Telegram signature check and real knowledge.
const crypto = require("crypto");
const assert = require("assert");
process.env.TELEGRAM_BOT_TOKEN = "123:TEST";
process.env.SUPABASE_URL = "https://sb.test";
process.env.SUPABASE_SERVICE_ROLE_KEY = "srv";
process.env.ANTHROPIC_API_KEY = "sk-test";

function sign(user, token = process.env.TELEGRAM_BOT_TOKEN, authDate = Math.floor(Date.now() / 1000)) {
  const p = new URLSearchParams({ auth_date: String(authDate), query_id: "q1", user: JSON.stringify(user) });
  const dcs = [...p.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join("\n");
  const secret = crypto.createHmac("sha256", "WebAppData").update(token).digest();
  p.set("hash", crypto.createHmac("sha256", secret).update(dcs).digest("hex"));
  return p.toString();
}

process.env.STRIPE_SECRET_KEY = "sk_stripe_test";
process.env.STRIPE_PRICE_ID = "price_test";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_test";
process.env.APP_URL = "https://numerella.test";
process.env.CRON_SECRET = "cron-secret";

const state = {
  usage: {}, messages: [], active: true, claudeCalls: [],
  users: { 42: { telegram_id: 42, display_name: "Lucie", birth_day: 14, birth_month: 9, birth_year: 1992, sex: "z" } },
  subs: {}, kolo: {}, stripeCalls: [], tgCalls: [], tgFail: {}, sbCalls: []
};
const eqv = (u, k) => { const v = u.searchParams.get(k); return v && v.startsWith("eq.") ? v.slice(3) : null; };
global.fetch = async (url, opt = {}) => {
  const ok = (body, status = 200) => ({ ok: status < 400, status, json: async () => body, text: async () => JSON.stringify(body) });
  const method = opt.method || "GET";
  if (url.startsWith("https://api.anthropic.com")) {
    const body = JSON.parse(opt.body); state.claudeCalls.push(body);
    return ok({ content: [{ type: "text", text: "Milá Lucie, dnešní energie — testovací odpověď." }] });
  }
  if (url.startsWith("https://api.stripe.com")) {
    const p = new URL(url).pathname.replace("/v1/", "");
    const params = opt.body ? Object.fromEntries(new URLSearchParams(String(opt.body))) : {};
    state.stripeCalls.push({ path: p, method, params, auth: opt.headers.Authorization });
    if (p === "checkout/sessions") return ok({ id: "cs_1", url: "https://checkout.stripe.test/cs_1" });
    if (p === "billing_portal/sessions") return ok({ url: "https://billing.stripe.test/" + params.customer });
    if (p.startsWith("subscriptions/")) return ok({ id: p.split("/")[1], status: "active", customer: "cus_77", current_period_end: 1893456000, metadata: { telegram_id: "77" } });
    return ok({ error: { message: "nope" } }, 404);
  }
  if (url.startsWith("https://api.telegram.org")) {
    const b = JSON.parse(opt.body); state.tgCalls.push({ at: Date.now(), body: b });
    const f = state.tgFail[b.chat_id];
    if (f) return ok({ ok: false, error_code: f, description: "Forbidden: bot was blocked by the user" }, f);
    return ok({ ok: true, result: { message_id: 1 } });
  }
  const u = new URL(url); const table = u.pathname.split("/").pop();
  state.sbCalls.push({ table, method, url, body: opt.body });
  const tid = eqv(u, "telegram_id");
  if (table === "subscriptions") {
    if (method === "PATCH") {
      const b = JSON.parse(opt.body);
      if (!state.subs[tid]) return ok([]);
      state.subs[tid] = { ...state.subs[tid], ...b }; return ok([state.subs[tid]]);
    }
    if (method === "POST") { const b = JSON.parse(opt.body); state.subs[b.telegram_id] = b; return ok([b], 201); }
    if (state.subs[tid]) return ok([state.subs[tid]]);
    return ok(state.active ? [{ status: "active", expires_at: new Date(Date.now() + 864e5).toISOString() }] : []);
  }
  if (table === "users") {
    if (method === "POST") {
      const b = JSON.parse(opt.body); const ignore = (opt.headers.Prefer || "").includes("ignore-duplicates");
      if (!(ignore && state.users[b.telegram_id])) state.users[b.telegram_id] = { ...(state.users[b.telegram_id] || {}), ...b };
      return ok([state.users[b.telegram_id]], 201);
    }
    if (method === "PATCH") { const b = JSON.parse(opt.body); if (state.users[tid]) Object.assign(state.users[tid], b); return ok(null, 204); }
    if (tid) return ok(state.users[tid] ? [state.users[tid]] : []);
    // cron list query
    const limit = +u.searchParams.get("limit"), offset = +u.searchParams.get("offset");
    const rows = Object.values(state.users).filter(x => x.birth_day && x.birth_month && x.notify !== false).sort((a, b) => a.telegram_id - b.telegram_id);
    return ok(rows.slice(offset, offset + limit));
  }
  if (table === "kolo") {
    const mk = eqv(u, "month_key");
    if (method === "POST") { const b = JSON.parse(opt.body); const k = b.telegram_id + "|" + b.month_key; state.kolo[k] = { ...(state.kolo[k] || {}), ...b }; return ok(null, 201); }
    if (method === "PATCH") { Object.assign(state.kolo[tid + "|" + mk], JSON.parse(opt.body)); return ok(null, 204); }
    const rows = Object.values(state.kolo).filter(r => String(r.telegram_id) === tid && (!mk || r.month_key === mk)).sort((a, b) => b.month_key.localeCompare(a.month_key));
    return ok(rows);
  }
  if (table === "usage") {
    if (method === "POST") { const b = JSON.parse(opt.body); state.usage[b.kind + b.period_key] = b.count; return ok(null, 201); }
    const kind = u.searchParams.get("kind").slice(3), pk = u.searchParams.get("period_key").slice(3);
    const c = state.usage[kind + pk]; return ok(c ? [{ count: c }] : []);
  }
  if (table === "messages") {
    if (method === "POST") { state.messages.push(JSON.parse(opt.body)); return ok(null, 201); }
    return ok(state.messages.slice(-6).reverse().map(m => ({ ...m, created_at: "" })));
  }
  throw new Error("unexpected fetch " + url);
};

function fakeRes(resolve) {
  return {
    code: 200,
    status(c) { this.code = c; return this; },
    json(b) { resolve({ code: this.code, body: b }); },
    send(b) { resolve({ code: this.code, body: b }); }
  };
}
function call(handler, body) {
  return new Promise((resolve, reject) => {
    Promise.resolve(handler({ method: "POST", body, headers: {} }, fakeRes(resolve))).catch(reject);
  });
}
function callReq(handler, req) {
  return new Promise((resolve, reject) => {
    Promise.resolve(handler(req, fakeRes(resolve))).catch(reject);
  });
}

(async () => {
  const { verifyInitData } = require("../lib/telegram");
  const good = sign({ id: 42, first_name: "Lucie" });
  assert.equal(verifyInitData(good, process.env.TELEGRAM_BOT_TOKEN).id, 42);
  assert.equal(verifyInitData(good.replace("Lucie", "Hacker"), process.env.TELEGRAM_BOT_TOKEN), null, "tampered data must fail");
  assert.equal(verifyInitData(sign({ id: 42 }, "999:OTHER"), process.env.TELEGRAM_BOT_TOKEN), null, "wrong bot must fail");
  assert.equal(verifyInitData(sign({ id: 42 }, undefined, 1000), process.env.TELEGRAM_BOT_TOKEN), null, "old data must fail");
  console.log("telegram verification ok");

  const { buildContext } = require("../lib/knowledge");
  const ctx = buildContext({ profile: { display_name: "Lucie", birth_day: 14, birth_month: 9, birth_year: 1992, sex: "z" } });
  assert.equal(ctx.mx.E, 7); assert.equal(ctx.mx.A, 14); assert.equal(ctx.mx.B, 9);
  console.log("matrix ok", ctx.mx, "forecast", ctx.fc, "context chars", ctx.text.length);

  const guide = require("../api/guide");
  let r = await call(guide, { initData: "bad", question: "x" }); assert.equal(r.code, 401);
  for (let i = 0; i < 3; i++) { r = await call(guide, { initData: good, question: "Mám změnit práci?" }); assert.equal(r.code, 200, JSON.stringify(r)); }
  assert.ok(!/[—–]/.test(r.body.answer), "dash must be removed"); assert.equal(r.body.left, 0);
  r = await call(guide, { initData: good, question: "Ještě jedna?" }); assert.equal(r.code, 429);
  const sys = state.claudeCalls[0].system[0];
  assert.equal(sys.cache_control.type, "ephemeral"); assert.equal(state.claudeCalls[0].model, "claude-sonnet-5-5");
  assert.equal(state.claudeCalls[2].messages[0].role, "user");
  console.log("guide ok: 3 answers, 4th blocked, system prompt cached, answer:", r.code, state.messages.length, "messages stored");

  state.active = false; r = await call(guide, { initData: good, question: "x" }); assert.equal(r.code, 402); state.active = true;
  console.log("no subscription blocked ok");

  const spread = require("../api/spread");
  for (let i = 0; i < 3; i++) { r = await call(spread, { initData: good, type: i ? "tri" : "vz", partnerDob: "03.05.1985" }); assert.equal(r.code, 200, JSON.stringify(r)); }
  assert.equal(new Set(r.body.cards.map(c => c.card)).size, 3);
  r = await call(spread, { initData: good, type: "tri" }); assert.equal(r.code, 429);
  const last = state.claudeCalls[state.claudeCalls.length - 1];
  assert.equal(last.model, "claude-opus-5-5"); assert.ok(last.messages[0].content.includes("Vytažené karty"));
  const vz = state.claudeCalls[state.claudeCalls.length - 3]; assert.ok(vz.messages[0].content.includes("Partner: střed"));
  console.log("spread ok: 3 readings, 4th blocked, partner matrix included, opus used");

  // ---------- me ----------
  const me = require("../api/me");
  r = await call(me, { initData: "bad" }); assert.equal(r.code, 401);
  state.usage = {};
  r = await call(me, { initData: good }); assert.equal(r.code, 200, JSON.stringify(r));
  assert.deepEqual(r.body.user, { id: 42, first_name: "Lucie" });
  assert.deepEqual(r.body.profile, { name: "Lucie", date: "14.09.1992", sex: "z", notify: true, birthdateChangedAt: null });
  assert.equal(r.body.access.active, true); assert.equal(r.body.access.managed, false);
  assert.deepEqual(r.body.limits, { questionsLeft: 3, spreadsLeft: 3 }); assert.equal(r.body.kolo, null);
  assert.equal(state.users[42].telegram_first_name, "Lucie", "missing first_name filled in");
  const newbie = sign({ id: 501, first_name: "Jana", username: "jana_cz" });
  r = await call(me, { initData: newbie }); assert.equal(r.code, 200);
  assert.equal(r.body.profile, null);
  assert.equal(state.users[501].telegram_username, "jana_cz"); assert.equal(state.users[501].birth_day, undefined);
  console.log("me ok: with profile, without profile, users row created");

  // ---------- profile ----------
  const profileApi = require("../api/profile");
  const pBase = { initData: newbie, name: "Jana", sex: "z", notify: true };
  for (const bad of ["31.02.1990", "1.2.1990", "12.13.1990", "01.01.1899", `01.01.${new Date().getFullYear() + 1}`, ""]) {
    r = await call(profileApi, { ...pBase, date: bad }); assert.equal(r.code, 400, bad + " " + JSON.stringify(r));
    assert.ok(!/[—–]/.test(r.body.error));
  }
  r = await call(profileApi, { ...pBase, date: "01.01.1990", name: "x".repeat(61) }); assert.equal(r.code, 400);
  r = await call(profileApi, { ...pBase, date: "01.01.1990", sex: "x" }); assert.equal(r.code, 400);
  r = await call(profileApi, { ...pBase, date: "29.02.1988" }); assert.equal(r.code, 200, JSON.stringify(r));
  assert.equal(r.body.profile.date, "29.02.1988");
  assert.equal(state.users[501].birthdate_changed_at, undefined, "first entry does not start the lock");
  r = await call(profileApi, { ...pBase, date: "01.03.1988" }); assert.equal(r.code, 200, "first change allowed");
  assert.ok(state.users[501].birthdate_changed_at);
  r = await call(profileApi, { ...pBase, date: "02.03.1988" }); assert.equal(r.code, 409);
  assert.ok(/30 dní/.test(r.body.error) && r.body.daysLeft === 30, r.body.error);
  r = await call(profileApi, { ...pBase, date: "01.03.1988", name: "Jana Nová", sex: "z", notify: false }); assert.equal(r.code, 200, "name/notify change always allowed");
  assert.equal(r.body.profile.name, "Jana Nová"); assert.equal(r.body.profile.notify, false);
  state.users[501].birthdate_changed_at = new Date(Date.now() - 27.5 * 864e5).toISOString();
  r = await call(profileApi, { ...pBase, date: "02.03.1988" }); assert.equal(r.code, 409); assert.equal(r.body.daysLeft, 3);
  assert.ok(r.body.error.includes("3 dny"), r.body.error);
  state.users[501].birthdate_changed_at = new Date(Date.now() - 31 * 864e5).toISOString();
  r = await call(profileApi, { ...pBase, date: "02.03.1988" }); assert.equal(r.code, 200, "allowed after 30 days");
  assert.equal(r.body.profile.date, "02.03.1988");
  assert.ok(Date.now() - new Date(state.users[501].birthdate_changed_at).getTime() < 5000);
  console.log("profile ok: invalid dates 400, change blocked 409 with days left, allowed after 30 days");

  // ---------- kolo ----------
  const kolo = require("../api/kolo");
  const vals = { prace: 70, penize: 40, vztahy: 85, zdravi: 60 };
  state.active = false; r = await call(kolo, { initData: good, values: vals }); assert.equal(r.code, 402); state.active = true;
  r = await call(kolo, { initData: good, values: { prace: 140 } }); assert.equal(r.code, 400);
  const before = state.claudeCalls.length;
  r = await call(kolo, { initData: good, values: vals }); assert.equal(r.code, 200, JSON.stringify(r));
  assert.equal(r.body.saved, true); assert.ok(r.body.comment && !/[—–]/.test(r.body.comment));
  assert.equal(state.claudeCalls.length, before + 1);
  const kc = state.claudeCalls[state.claudeCalls.length - 1];
  assert.equal(kc.model, "claude-sonnet-5-5"); assert.equal(kc.max_tokens, 700);
  assert.ok(kc.messages[0].content.includes("Kolo rovnováhy (0 až 100 %): prace 70 %"));
  assert.ok(kc.messages[0].content.endsWith("Okomentuj kolo rovnováhy podle pravidel pro kolo."));
  const firstComment = r.body.comment;
  r = await call(kolo, { initData: good, values: { ...vals, penize: 55 } }); assert.equal(r.code, 200);
  assert.equal(state.claudeCalls.length, before + 1, "Claude called once per month");
  assert.equal(r.body.comment, firstComment);
  const mk = require("../lib/dates").pragueParts().monthKey;
  assert.equal(state.kolo["42|" + mk].values.penize, 55, "values updated");
  r = await call(me, { initData: good }); assert.equal(r.body.kolo.monthKey, mk); assert.equal(r.body.kolo.values.penize, 55);
  console.log("kolo ok: 402 without access, one Claude call per month, stored comment reused");

  // ---------- checkout ----------
  const checkout = require("../api/checkout");
  r = await call(checkout, { initData: "bad" }); assert.equal(r.code, 401);
  r = await call(checkout, { initData: good, telegram_id: 999, metadata: { telegram_id: 999 } }); assert.equal(r.code, 200, JSON.stringify(r));
  assert.equal(r.body.url, "https://checkout.stripe.test/cs_1");
  const co = state.stripeCalls[state.stripeCalls.length - 1];
  assert.equal(co.params["metadata[telegram_id]"], "42"); assert.equal(co.params["subscription_data[metadata][telegram_id]"], "42");
  assert.equal(co.params.mode, "subscription"); assert.equal(co.params["line_items[0][price]"], "price_test");
  assert.equal(co.params.success_url, "https://numerella.test?payment=success"); assert.equal(co.auth, "Bearer sk_stripe_test");
  console.log("checkout ok: metadata uses verified id 42, body id 999 ignored");

  // ---------- customer portal ----------
  const portal = require("../api/customer-portal");
  state.subs["999"] = { telegram_id: "999", status: "active", stripe_customer_id: "cus_victim" };
  r = await call(portal, { initData: good, telegram_id: 999 }); assert.equal(r.code, 404, "42 has no customer, victim not used");
  state.subs["42"] = { telegram_id: "42", status: "active", expires_at: new Date(Date.now() + 864e5).toISOString(), stripe_customer_id: "cus_42" };
  r = await call(portal, { initData: good, telegram_id: 999 }); assert.equal(r.code, 200);
  assert.equal(r.body.url, "https://billing.stripe.test/cus_42");
  r = await call(me, { initData: good }); assert.equal(r.body.access.managed, true);
  console.log("customer portal ok: uses verified id only");

  // ---------- stripe webhook ----------
  const { Readable } = require("stream");
  const webhook = require("../api/stripe-webhook");
  assert.deepEqual(webhook.config, { api: { bodyParser: false } });
  const stripeSig = (raw, t = Math.floor(Date.now() / 1000), secret = "whsec_test") =>
    `t=${t},v1=${crypto.createHmac("sha256", secret).update(`${t}.${raw}`).digest("hex")}`;
  const hookReq = (raw, sig) => Object.assign(Readable.from([Buffer.from(raw)]), { method: "POST", headers: { "stripe-signature": sig } });
  const evt = JSON.stringify({ id: "evt_1", type: "checkout.session.completed", data: { object: { id: "cs_1", subscription: "sub_77" } } });
  r = await callReq(webhook, hookReq(evt, stripeSig(evt))); assert.equal(r.code, 200, JSON.stringify(r));
  assert.equal(state.subs["77"].status, "active"); assert.equal(state.subs["77"].stripe_customer_id, "cus_77");
  assert.equal(state.subs["77"].expires_at, new Date(1893456000 * 1000).toISOString());
  const tampered = evt.replace("sub_77", "sub_66");
  r = await callReq(webhook, hookReq(tampered, stripeSig(evt))); assert.equal(r.code, 400, "tampered body");
  const oldT = Math.floor(Date.now() / 1000) - 301;
  r = await callReq(webhook, hookReq(evt, stripeSig(evt, oldT))); assert.equal(r.code, 400, "old timestamp");
  r = await callReq(webhook, hookReq(evt, stripeSig(evt, undefined, "whsec_other"))); assert.equal(r.code, 400, "wrong secret");
  r = await callReq(webhook, hookReq(evt, "")); assert.equal(r.code, 400, "missing header");
  const del = JSON.stringify({ type: "customer.subscription.deleted", data: { object: { id: "sub_77", status: "canceled", customer: "cus_77", metadata: { telegram_id: "77" } } } });
  r = await callReq(webhook, hookReq(del, stripeSig(del))); assert.equal(r.code, 200);
  assert.equal(state.subs["77"].status, "canceled");
  console.log("stripe webhook ok: valid 200, tampered/old/wrong secret 400, cancel mapped");

  // ---------- cron morning ----------
  const cron = require("../api/cron-morning");
  r = await callReq(cron, { method: "GET", headers: {} }); assert.equal(r.code, 401);
  r = await callReq(cron, { method: "GET", headers: { authorization: "Bearer wrong" } }); assert.equal(r.code, 401);
  state.users = {
    42: { telegram_id: 42, display_name: "Lucie", birth_day: 14, birth_month: 9, birth_year: 1992, sex: "z" },
    43: { telegram_id: 43, display_name: "Petr", birth_day: 3, birth_month: 5, birth_year: 1985, sex: "m", notify: true },
    44: { telegram_id: 44, display_name: "Eva", birth_day: 1, birth_month: 1, birth_year: 1990, sex: "z", notify: false },
    45: { telegram_id: 45, display_name: "Nová" }
  };
  state.tgCalls = [];
  r = await callReq(cron, { method: "GET", headers: { authorization: "Bearer cron-secret" } });
  assert.equal(r.code, 200, JSON.stringify(r)); assert.deepEqual(r.body, { sent: 2, failed: 0, disabled: 0 });
  assert.deepEqual(state.tgCalls.map(c => c.body.chat_id).sort(), [42, 43]);
  const { forecast, data: kdata } = require("../lib/knowledge");
  const { pragueDate, pragueParts } = require("../lib/dates");
  const e42 = forecast(14, 9, pragueDate()).day;
  const m42 = state.tgCalls.find(c => c.body.chat_id === 42).body;
  assert.equal(m42.photo, `https://numerella.test/symbols/gold/${e42}.png`);
  assert.ok(m42.caption.startsWith(`<b>Energie dne: ${e42}. ${kdata().names[String(e42)]}</b>\n\n`), m42.caption);
  assert.equal(m42.parse_mode, "HTML");
  assert.deepEqual(m42.reply_markup, { inline_keyboard: [[{ text: "Otevřít Numerellu", web_app: { url: "https://numerella.test" } }]] });
  const dm = require("../data/day_messages.json"), dmm = require("../data/day_messages_m.json");
  assert.ok(dm[String(e42)].some(t => m42.caption.endsWith(t)), "message from day_messages.json");
  const pick = cron.pickMessage;
  assert.equal(pick(5, "z", 42, "2026-10-18"), pick(5, "z", 42, "2026-10-18"), "deterministic");
  assert.ok(dmm["3"].includes(pick(3, "m", 43, "2026-10-18")), "men's text for 3");
  assert.ok(dm["3"].includes(pick(3, "z", 43, "2026-10-18")), "women's text for 3");
  assert.ok(dm["7"].includes(pick(7, "m", 43, "2026-10-18")), "men use default for other energies");
  // 403: blocked bot disables notify
  state.tgFail[43] = 403; state.tgCalls = [];
  r = await callReq(cron, { method: "GET", headers: { authorization: "Bearer cron-secret" } });
  assert.deepEqual(r.body, { sent: 1, failed: 0, disabled: 1 }); assert.equal(state.users[43].notify, false);
  delete state.tgFail[43];
  // throttling + paging: 1050 users, check max 20 per second without crashing
  for (let i = 1000; i < 2050; i++) state.users[i] = { telegram_id: i, display_name: "U" + i, birth_day: (i % 28) + 1, birth_month: (i % 12) + 1, sex: i % 2 ? "m" : "z" };
  state.tgFail[1500] = 500;
  const fastSleep = global.setTimeout; let virtual = 0; const realNow = Date.now;
  // virtual clock so the test runs instantly
  Date.now = () => realNow() + virtual;
  global.setTimeout = (fn, ms) => { virtual += ms || 0; return fastSleep(fn, 0); };
  state.tgCalls = [];
  try {
    r = await callReq(cron, { method: "GET", headers: { authorization: "Bearer cron-secret" } });
  } finally { global.setTimeout = fastSleep; Date.now = realNow; }
  assert.equal(r.code, 200, JSON.stringify(r));
  assert.deepEqual(r.body, { sent: 1050, failed: 1, disabled: 0 });
  const times = state.tgCalls.map(c => c.at);
  for (let i = 20; i < times.length; i++) assert.ok(times[i] - times[i - 20] >= 999, "max 20 per second at " + i);
  const pages = state.sbCalls.filter(c => c.table === "users" && c.method === "GET" && c.url.includes("offset="));
  assert.ok(pages.some(c => c.url.includes("offset=1000")), "paged 1000 at a time");
  console.log("cron morning ok: 401 without secret, 2 users sent, 403 disables notify, 1051 users throttled at 20/s, paging");

  console.log("ALL TESTS PASSED");
})().catch(e => { console.error("FAILED", e); process.exit(1); });
