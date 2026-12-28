/**
 * Numerella Mini App entry point.
 * Nina's texts come from content.js; everything personal or paid goes through the server (/api/*)
 * with Telegram initData, so the browser never writes to the database.
 */
import { S, store, profile } from "./state.js";
import { DEMO_PROFILE, LIMITS, LIVE_HOST } from "./config.js";
import { $, esc, localDateKey } from "./util.js";
import { setup, inTelegram, tg, viewportHeights } from "./telegram.js";
import { loadMe } from "./api.js";
import { OCTA } from "./components.js";
import { actions, openTab, syncBack } from "./actions.js";
import { render } from "./render.js";

/* Hide the bottom bar while the keyboard is open, so the chat box stays visible. */
function checkKeyboard() {
  const { visible, stable } = viewportHeights();
  const el = document.activeElement;
  const typing = el && /INPUT|TEXTAREA/.test(el.tagName) && el.type !== "range";
  document.body.classList.toggle("kb", Boolean(typing) && visible < stable * 0.8);
}

function listen() {
  document.querySelectorAll(".tab").forEach(b => { b.onclick = () => openTab(b.dataset.t); });
  window.visualViewport?.addEventListener("resize", checkKeyboard);
  document.addEventListener("focusin", e => {
    checkKeyboard();
    if (e.target.closest?.(".composer")) setTimeout(() => e.target.scrollIntoView({ block: "center", behavior: "smooth" }), 300);
  });
  document.addEventListener("focusout", () => setTimeout(() => document.body.classList.remove("kb"), 100));
  window.addEventListener("offline", () => document.body.classList.add("offline"));
  window.addEventListener("online", () => document.body.classList.remove("offline"));
}

/** Chat history is kept per day on the device; drop the days that are gone. */
function cleanOldChats() {
  const today = "nm-chat-" + localDateKey();
  try {
    Object.keys(localStorage).filter(k => k.startsWith("nm-chat-") && k !== today).forEach(k => localStorage.removeItem(k));
  } catch { /* storage unavailable */ }
}

function showFatal(message) {
  $("screen").innerHTML = `<div class="loading">${OCTA}<p class="err" style="text-align:center;max-width:28ch">${esc(message)}</p><button class="btn" onclick="location.reload()">Zkusit znovu</button></div>`;
}

/** Opened in a normal browser on the live address without a session: the sign-in screen (e-mail code). */
function showLogin() {
  S.login = { step: "email", email: "" };
  S.me = null;
  render();
}

/** Demo outside Telegram. ?new=1 starts with the welcome screen, ?free=1 shows the app without a subscription. */
function startDemo() {
  const q = new URLSearchParams(location.search);
  if (q.has("new")) { store.remove("demo-profile"); store.remove("demo-anketa"); }
  S.mode = "demo";
  S.me = {
    user: q.has("admin") ? { id: 0, first_name: "Nina", admin: true } : null,
    profile: q.has("new") ? null : store.get("demo-profile", DEMO_PROFILE),
    access: { active: !q.has("free"), managed: !q.has("free") },
    pack: { left: 0, until: null, questions: 15, days: 30, price: "50 Kč / 2 €", canBuy: true },
    plans: ["m1", "m3", "m6", "m12"],
    vzkazy: q.has("new") ? [] : store.get("demo-vzkazy", [{ id: 1, label: "moje máma", created_at: "2026-12-10T10:00:00Z", answered_at: "2026-12-12T18:30:00Z", hidden: false, url: null, date: "04.05.1965",
      answers: { slova: "Laskavá, tvrdohlavá, věrná.", vyjimecnost: "Umíš utěšit člověka jednou větou a vůbec o tom nevíš. Lidé ti volají, když je jim zle, a ty to bereš jako samozřejmost.", casteji: "Psát. A říkat nahlas, co chceš, dřív než to v sobě dva týdny nosíš.", slabe: "Nikdy si neřekneš o pomoc. Radši to táhneš sama, dokud nepadneš.", vzpominka: "Jak jsi v šesti letech rozdala svoje bonbony celé třídě a pak brečela, že ti žádný nezbyl. A druhý den to udělala znovu.", prani: "Aby ses letos jednou rozhodla pro sebe dřív než pro ostatní." } }]),
    limits: { questionsLeft: LIMITS.questions, spreadsLeft: LIMITS.spreads, singleLeft: LIMITS.single },
    kolo: null,
    people: q.has("new") ? [] : store.get("demo-people", []),
    slots: { total: 3, free: 3, extra: 0, price: "90 Kč měsíčně", canBuy: true },
    days: q.has("new") ? [] : store.get("demo-days", []),
    letters: [],
    letterWeek: new Date().getDay() === 0 && new Date().getHours() >= 18 ? "2026-W44" : null
  };
  if (q.has("new")) { store.remove("demo-people"); store.remove("demo-days"); store.remove("demo-vzkazy"); }
}

async function boot() {
  listen();
  const q = new URLSearchParams(location.search);
  const onLive = LIVE_HOST && location.hostname.endsWith(LIVE_HOST) && !q.has("demo");
  if (inTelegram()) {
    S.mode = "tg";
    S.initData = tg.initData;
    setup({ onBack: () => actions.back(), onViewport: checkKeyboard });
    try { await loadMe(); } catch (e) { showFatal(e.message); return; }
  } else if (S.session && (onLive || q.has("login"))) {
    // signed in by e-mail (App Store, Google Play, web); ?login=1 shows this path in the demo with a fake session
    S.mode = onLive ? "web" : "demo";
    if (onLive) { try { await loadMe(); } catch (e) { if (e.status !== 401) showFatal(e.message); return; } }
    else { startDemo(); S.me.user = { id: -1, first_name: "", email: "lucie@example.cz", via: "email" }; }
  } else if (onLive || q.has("login")) {
    showLogin();
    return;
  } else {
    startDemo();
  }
  render();
  // the Telegram back button and the Sunday letter when the app reopens on a remembered sub-page (state.js)
  if (S.sub || S.pay) syncBack();
  if (S.sub === "dopis" && profile()) actions.dopisCheck();
  cleanOldChats();
  // outside Telegram the web version installs on the phone and opens offline (sw.js); Telegram's webview gets none of this
  if (!inTelegram() && "serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => null);
  // back from Stripe Checkout outside Telegram
  if (q.get("platba") === "ok" && q.get("dar")) { S.tab = "ja"; S.sub = "dar"; S.dar = null; render(); actions.darLoad(); $("screen").insertAdjacentHTML("afterbegin", `<p class="note" style="text-align:center;font-style:normal;color:var(--champagne)">Děkuji, dárek je zaplacený. Kód se objeví níže během chvilky, pak ho stačí poslat dál.</p>`); }
  else if (q.get("platba") === "ok") $("screen").insertAdjacentHTML("afterbegin", `<p class="note" style="text-align:center;font-style:normal;color:var(--champagne)">Děkuji, platba proběhla. Numerella už na Vás čeká s celým dnem.</p>`);
  // opened from a Telegram message: ?open=vecer | dopis (also as the start parameter of a direct link)
  const open = new URLSearchParams(location.search).get("open") || (tg && tg.initDataUnsafe && tg.initDataUnsafe.start_param) || "";
  if (open === "vecer" && profile()) actions.openVecer();
  if (open === "dopis" && profile()) actions.openDopis();
}

boot();
