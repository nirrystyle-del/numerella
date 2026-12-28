/** What the buttons do (data-act="name" calls actions.name(button)). */
import { S, store, limits, limitTotal, profile, isActive, live } from "./state.js";
import { SPREADS, DEEP_READING_URL, REL_READING_URL, BOT_LINK, DEMO, LIVE_HOST } from "./config.js";
import { $, esc, paras, busy } from "./util.js";
import { api, apiOpen, apiStream, loadMe } from "./api.js";
import * as voice from "./voice.js";
import { tarotText, minorText, isMinor, cardName, cardSrc, dayLines, today } from "./texts.js";
import { accordion } from "./components.js";
import { parseDate, formatDate } from "./numerology.js";
import { haptic, showBack, openLink, alert, shareToStory, downloadFile, shareLink } from "./telegram.js";
import { chatLog, saveChat, packLine } from "./views/dnes.js";
import { koloValues } from "./views/kolo.js";
import { QUESTIONS, answers as anketaAnswers, nextUnanswered } from "./views/anketa.js";
import { energyName } from "./texts.js";
import { spreadsLeftText } from "./views/karty.js";
import { render } from "./render.js";
import { markSeen, resetSeen } from "./intro.js";

const val = id => ($(id) || {}).value || "";
/** On the live address the sign-in talks to the server; in the demo any six digits open the app. */
const realLogin = () => Boolean(LIVE_HOST) && location.hostname.endsWith(LIVE_HOST) && !new URLSearchParams(location.search).has("demo");
/** True when the screen was re-rendered since `gen` was taken: the old elements are gone. */
const stale = gen => gen !== S.gen;
const toTop = () => { window.scrollTo({ top: 0 }); const h = document.querySelector("#screen h1"); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } };

export const syncBack = () => showBack(Boolean(S.sub || S.pay || S.anketa));
/** Remember the open place (tab, sub-page, period) so a reopened app returns there. */
export const savePos = () => store.set("pos", { tab: S.tab, sub: S.sub, per: S.per, at: Date.now() });

/** Open a sub-page of the current tab. */
export function openPart(key) {
  haptic("light");
  S.sub = key; S.blizciEdit = null; S.blizciOpen = null; S.slotAsk = null; render(); toTop(); syncBack(); savePos();
}

/** Switch the bottom tab. */
export function openTab(tab) {
  S.tab = tab; S.sub = null; S.pay = false; S.anketa = false; S.slotAsk = null; syncBack();
  store.set("tab", tab); render(); toTop(); savePos();
  haptic("sel");
}

/** Message shown inside the page when Telegram's own alert is not available. */
export function showError(text) {
  alert(text, msg => $("screen").insertAdjacentHTML("afterbegin", `<p class="err">${esc(msg)}</p>`));
}

/** The line under the fan on Dnes: loaded once per day for subscribers, written into #spoj when it arrives. */
export async function loadSpojeni(t) {
  const el = $("spoj");
  if (!el || !isActive()) return;
  const cached = S.spoj;
  if (cached && cached.key === t.key) { el.textContent = cached.text; el.classList.remove("wait"); return; }
  const gen = S.gen;
  try {
    const r = live() ? await api("/api/spojeni") : await new Promise(res => setTimeout(() => res({ text: DEMO.spojeni }), 500));
    S.spoj = { key: t.key, text: r.text };
    if (stale(gen)) return;
    const now = $("spoj"); if (now) { now.textContent = r.text; now.classList.remove("wait"); }
  } catch {
    const now = $("spoj"); if (now && !stale(gen)) now.remove();   // the fan stays, the line simply does not show today
  }
}

export const actions = {
  back() {
    if (S.pay) { S.pay = false; render(); syncBack(); return; }
    if (S.blizciEdit) { S.blizciEdit = null; render(); toTop(); return; }
    if (S.blizciOpen) { S.blizciOpen = null; render(); toTop(); return; }
    if (S.anketa) { if (S.anketaAt != null) S.anketaAt = null; else S.anketa = false; render(); toTop(); syncBack(); return; }
    S.sub = null; render(); toTop(); syncBack(); savePos();
  },

  startOnboarding() { S.onboarding = "form"; render(); },
  finishReveal() { S.reveal = false; S.tab = "dnes"; render(); toTop(); },
  paywall() { S.pay = true; render(); toTop(); syncBack(); },
  openProfile() { S.sub = "profil"; render(); toTop(); syncBack(); savePos(); },
  /* ----- gifts ----- */
  openDar() { S.sub = "dar"; S.darRedeemed = ""; render(); toTop(); syncBack(); savePos(); if (!S.dar || !S.dar.options) actions.darLoad(); },
  async darLoad() {
    S.dar = { loading: true }; render();
    try { S.dar = live() ? await api("/api/dar", { action: "list" }) : DEMO.dar; if (!S.darMonths && S.dar.options) S.darMonths = (S.dar.options.find(o => o.months === 3) || S.dar.options[0]).months; }
    catch (e) { S.dar = { error: e.message }; }
    if (S.sub === "dar") render();
  },
  darPick(btn) { S.darMonths = Number(btn.dataset.months); haptic("sel"); render(); },
  darCur(btn) { S.darCur = btn.dataset.cur === "eur" ? "eur" : "czk"; render(); },
  async darBuy(btn) {
    if (!live()) { showError("V ukázce se dárek nekupuje. V aplikaci Vás tlačítko zavede k platbě a kód pak najdete tady."); return; }
    busy(btn, true);
    try { openLink((await api("/api/checkout", { kind: "gift", months: S.darMonths, currency: S.darCur })).url); } catch (e) { showError(e.message); }
    busy(btn, false);
  },
  async darCopy(btn) {
    try { await navigator.clipboard.writeText(btn.dataset.code); btn.textContent = "Zkopírováno"; haptic("ok"); } catch { showError(`Kód: ${btn.dataset.code}`); }
  },
  async darRedeem(btn) {
    const inp = $("darCode"); const code = inp ? inp.value.trim() : "";
    if (!code) { if (inp) inp.focus(); return; }
    busy(btn, true);
    try {
      let r;
      if (live()) { r = await api("/api/dar", { action: "redeem", code }); await loadMe(); }
      else { await new Promise(res => setTimeout(res, 500)); r = { ok: true, months: 1 }; }
      S.darRedeemed = `Hotovo, ${r.months === 1 ? "měsíc" : `${r.months} měsíce`} Numerelly jsou Vaše.`;
      haptic("ok"); render(); toTop();
    } catch (e) { busy(btn, false); showError(e.message); }
  },

  /* ----- my data ----- */
  async exportData(btn) {
    if (!live()) { S.exportMsg = "V ukázce není co stahovat. V aplikaci dostanete soubor se vším, co o Vás Numerella má."; render(); return; }
    busy(btn, true); S.exportMsg = "";
    try {
      const r = await api("/api/export", {});
      if (r.sent) S.exportMsg = "Soubor jsem Vám poslala do chatu s botem.";
      else {
        const blob = new Blob([JSON.stringify(r.data, null, 2)], { type: "application/json" });
        const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `numerella-udaje-${new Date().toISOString().slice(0, 10)}.json`; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
        S.exportMsg = "Soubor se stahuje.";
      }
    } catch (e) { S.exportMsg = e.message; }
    render();
  },

  openSprava() { S.sub = "sprava"; render(); toTop(); syncBack(); actions.spravaLoad(); },
  async spravaLoad() {
    S.sprava = { loading: true }; render();
    try { S.sprava = live() ? await api("/api/admin", {}) : DEMO.sprava; }
    catch (e) { S.sprava = { error: e.message }; }
    if (S.sub === "sprava") render();
  },
  /** A card of the fan on Dnes: year or month opens the Měsíc tab on that period. */
  openPeriod(btn) { S.per = btn.dataset.period === "y" ? "y" : "m"; openTab("obdobi"); },
  deepReading() { openLink(DEEP_READING_URL); },

  /* ----- večer, cesta, dopis ----- */
  openVecer() { S.tab = "dnes"; openPart("vecer"); },
  openBlizci() { openPart("blizci"); },
  openKolo() { S.tab = "ja"; openPart("kolo"); },
  openVzkazy() { openPart("vzkazy"); },
  /* ----- Anketa pro blízké ----- */
  async vzkazCreate(btn) {
    const label = val("vzLabel").trim(); S.vzkazLabel = label;
    if (!label) { $("vzMsg").textContent = "Napište, pro koho odkaz je."; return; }
    busy(btn, true);
    try {
      let rows;
      if (live()) rows = (await api("/api/vzkaz", { action: "create", label })).rows;
      else { const id = Date.now(); rows = [{ id, label, created_at: new Date().toISOString(), answered_at: null, hidden: false, url: `${location.origin}${location.pathname.replace(/[^/]*$/, "")}vzkaz.html?demo=1&t=ukazka${id}`, answers: null, date: null }, ...(S.me.vzkazy || [])]; store.set("demo-vzkazy", rows); }
      S.me.vzkazy = rows; S.vzkazLabel = ""; haptic("ok"); render(); toTop();
    } catch (e) { busy(btn, false); $("vzMsg").textContent = e.message; }
  },
  async vzkazCopy(btn) {
    try { await navigator.clipboard.writeText(btn.dataset.url); btn.textContent = "Zkopírováno"; haptic("ok"); } catch { showError(btn.dataset.url); }
  },
  vzkazShare(btn) {
    const name = (profile() || {}).name || "";
    const text = `Ahoj, pracuju na sobě s aplikací Numerella a chtěl(a) bych od tebe pár slov o sobě. Zabere to pět minut, odpovědi uvidím jen já${name ? ` (${name})` : ""}.`;
    if (!shareLink(btn.dataset.url, text)) actions.vzkazCopy(btn);
  },
  async vzkazMod(action, id) {
    if (live()) S.me.vzkazy = (await api("/api/vzkaz", { action, id })).rows;
    else { S.me.vzkazy = action === "delete" ? (S.me.vzkazy || []).filter(v => v.id !== id) : (S.me.vzkazy || []).map(v => v.id === id ? { ...v, hidden: action === "hide" } : v); store.set("demo-vzkazy", S.me.vzkazy); }
    render();
  },
  vzkazHide(btn) { actions.vzkazMod("hide", Number(btn.dataset.id)).catch(e => showError(e.message)); },
  vzkazShow(btn) { actions.vzkazMod("show", Number(btn.dataset.id)).catch(e => showError(e.message)); },
  vzkazDelete(btn) { actions.vzkazMod("delete", Number(btn.dataset.id)).catch(e => showError(e.message)); },
  vzkazHard(btn) { S.vzkazHard = Number(btn.dataset.id); render(); },
  openCesta() { openPart("cesta"); },
  openDopis() { S.dopis = null; openPart("dopis"); actions.dopisCheck(); },
  vecerEdit() { S.vecerEditing = true; render(); setTimeout(() => $("veNote")?.focus(), 50); },
  async vecerSave(btn) {
    const box = $("veNote"), note = box.value.trim(), t = today(), gen = S.gen;
    if (!note) { box.focus(); return; }
    busy(btn, true, "Ukládám…");
    try {
      const r = live() ? await api("/api/vecer", { note })
        : { day: t.key, energy: t.dE, note, reply: DEMO.vecer };
      const list = (S.me.days || []).filter(d => d.day !== r.day);
      S.me.days = [{ day: r.day, energy: r.energy, note: r.note, reply: r.reply }, ...list];
      if (!live()) store.set("demo-days", S.me.days.slice(0, 60));
      S.vecerEditing = false;
      haptic("ok");
      if (stale(gen)) return;
      render(); toTop();
    } catch (e) {
      if (stale(gen)) return;
      busy(btn, false);
      $("veRes").innerHTML = `<p class="err">${esc(e.message)}</p>`;
    }
  },
  async dopisCheck() {
    if (!live()) {
      const key = S.me.letterWeek || "2026-W44";
      if (!(S.me.letters || []).some(l => l.week_key === key)) S.me.letters = [{ week_key: key, text: DEMO.dopis, created_at: new Date().toISOString() }, ...(S.me.letters || [])];
      S.dopis = S.me.letters[0]; render(); return;
    }
    const gen = S.gen;
    S.dopis = { loading: true }; render();
    try {
      const r = await api("/api/dopis");
      S.me.letters = r.letters || S.me.letters;
      S.dopis = r.ready ? r.letter : null;
    } catch (e) { S.dopis = null; if (!stale(gen)) showError(e.message); }
    if (S.sub === "dopis") render();
  },
  dopisOpen(btn) { S.dopis = (S.me.letters || []).find(l => l.week_key === btn.dataset.week) || null; render(); toTop(); },
  mosaicShow(btn) {
    const n = Number(btn.dataset.n), lived = (S.me.days || []).filter(d => Number(d.energy) === n);
    const cap = $("moCap");
    if (!cap) return;
    cap.innerHTML = `<b>${n}. ${esc(energyName(n))}</b>` + (lived.length ? `<span class="zo">${lived.length === 1 ? "Prožito jednou" : `Prožito ${lived.length}×`}${lived.find(d => d.note) ? `: „${esc(lived.find(d => d.note).note)}“` : ""}</span>` : `<span class="zo">Tahle energie na Vás ještě čeká.</span>`);
  },

  /* ----- blízcí ----- */
  blizciEdit(btn) { S.blizciEdit = Number(btn.dataset.slot); render(); toTop(); },
  /** The person page: who they are and what the joint matrix says between you. */
  blizciOpen(btn) { haptic("light"); S.blizciOpen = Number(btn.dataset.slot); S.blizciEdit = null; render(); toTop(); actions.paryLoad(btn); },
  async paryLoad(btn) {
    const slot = Number(btn.dataset.slot);
    if (S.pary[slot] && (S.pary[slot].text || S.pary[slot].loading)) return;
    S.pary[slot] = { loading: true }; render();
    try {
      if (live()) { const r = await api("/api/pary", { slot }); S.pary[slot] = { text: r.text, zones: r.zones || [] }; }
      else { await new Promise(r => setTimeout(r, 700)); S.pary[slot] = { text: DEMO.pary, zones: DEMO.paryZones }; }
    } catch (e) { S.pary[slot] = { error: e.message }; }
    if (S.blizciOpen === slot) render();
  },
  /** "Zeptat se Numerelly na …": the chat opens with the question ready to edit. */
  askAbout(btn) {
    openTab("numerella");
    const q = $("q"); if (q) { q.value = btn.dataset.ask || ""; q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
  },
  relReading() { openLink(REL_READING_URL); },

  /* ----- voice input: tap to record, tap to stop, the text lands in the composer ----- */
  async voice(btn) {
    const q = $("q"); if (!q) return;
    if (voice.recording()) {
      btn.classList.remove("rec"); btn.setAttribute("aria-label", "Nadiktovat"); btn.disabled = true; q.placeholder = "Přepisuji…";
      try {
        const r = await voice.stop();
        if (!r) { q.placeholder = "Napište Numerelle…"; btn.disabled = false; return; }
        if (r.seconds < 1) { q.placeholder = "Napište Numerelle…"; btn.disabled = false; return; }
        let text = "";
        if (live()) { const res = await api("/api/prepis", { audio: await voice.toBase64(r.blob), mime: r.mime }); text = res.text || ""; }
        else { await new Promise(res => setTimeout(res, 900)); text = "Co mi dnes chce říct moje energie o práci?"; }
        q.value = (q.value ? q.value.trimEnd() + " " : "") + text; q.focus();
        q.setSelectionRange(q.value.length, q.value.length); q.dispatchEvent(new Event("input"));
        q.placeholder = text ? "Napište Numerelle…" : "Nic jsem nezachytila, zkuste to znovu";
      } catch (e) { q.placeholder = e.message || "Nahrávku se nepodařilo přepsat"; }
      btn.disabled = false; haptic("light");
      return;
    }
    if (!voice.supported()) { q.placeholder = "Tenhle prohlížeč neumí nahrávat, napište prosím."; return; }
    try {
      await voice.start({
        onTick: s => { q.placeholder = `Nahrávám ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}…`; },
        onLimit: () => actions.voice(btn)
      });
      btn.classList.add("rec"); btn.setAttribute("aria-label", "Zastavit nahrávání"); q.placeholder = "Nahrávám…"; haptic("light");
    } catch { q.placeholder = "Bez přístupu k mikrofonu to nejde, napište prosím."; }
  },
  async blizciSave(btn) {
    const slot = Number(btn.dataset.slot), name = $("bn").value.trim(), date = $("bd").value.trim();
    const relation = (document.querySelector("[data-rel].on") || {}).dataset?.rel || "";
    const msg = $("bmsg");
    if (!name) { msg.textContent = "Napište prosím jméno."; return; }
    if (!relation) { msg.textContent = "Vyberte prosím, kdo to pro Vás je."; return; }
    const parsed = parseDate(date);
    if (!parsed) { msg.textContent = "Zadejte datum ve tvaru DD.MM.RRRR, například 03.05.1965."; return; }
    busy(btn, true);
    try {
      if (live()) { const r = await api("/api/blizci", { action: "save", slot, name, relation, date: formatDate(parsed) }); S.me.people = r.people; S.me.slots = { ...S.me.slots, total: r.slots }; }
      else {
        const list = (S.me.people || []).filter(p => p.slot !== slot);
        S.me.people = [...list, { slot, name, relation, date: formatDate(parsed), lockedUntil: new Date(Date.now() + 30 * 86400000).toISOString() }].sort((a, b) => a.slot - b.slot);
        store.set("demo-people", S.me.people);
      }
      S.blizciEdit = null; delete S.pary[slot]; haptic("ok"); render(); toTop();
      if (S.blizciOpen === slot) actions.paryLoad(btn);
    } catch (e) { busy(btn, false); msg.textContent = e.message; }
  },
  async blizciRemove(btn) {
    const slot = Number(btn.dataset.slot);
    busy(btn, true);
    try {
      if (live()) { const r = await api("/api/blizci", { action: "remove", slot }); S.me.people = r.people; }
      else { S.me.people = (S.me.people || []).map(p => (p.slot === slot ? { ...p, name: "", relation: "jiný", date: "" } : p)); store.set("demo-people", S.me.people); }
      S.blizciEdit = null; S.blizciOpen = null; delete S.pary[slot]; render(); toTop();
    } catch (e) { busy(btn, false); $("bmsg").textContent = e.message; }
  },
  slotAsk(btn) { S.slotAsk = btn.dataset.kind; render(); },
  slotCancel() { S.slotAsk = null; render(); },
  async slotConfirm(btn) {
    const kind = btn.dataset.kind;
    if (!live()) {
      const extra = Math.max(0, (S.me.slots.extra || 0) + (kind === "slot" ? 1 : -1));
      S.me.slots = { ...S.me.slots, extra, total: S.me.slots.free + extra }; S.slotAsk = null; render(); return;
    }
    busy(btn, true);
    try {
      const r = await api("/api/checkout", { kind });
      S.me.slots = { ...S.me.slots, total: r.slots, extra: r.extra }; S.slotAsk = null; haptic("ok"); render();
    } catch (e) { busy(btn, false); const m = $("bmsg"); if (m) m.textContent = e.message; else showError(e.message); }
  },
  pickPerson(btn) { const f = $("pdob"); if (f) { f.value = btn.dataset.date; haptic("sel"); } },

  /* ----- questionnaire "O mně" ----- */
  anketaOpen() { S.anketa = true; S.anketaAt = null; render(); toTop(); syncBack(); },
  anketaStart() { S.anketaAt = nextUnanswered(); render(); toTop(); focusAnswer(); },
  anketaList() { S.anketaAt = "list"; render(); toTop(); },
  anketaGo(btn) { S.anketaAt = Number(btn.dataset.i); render(); toTop(); focusAnswer(); },
  anketaPrev() { if (typeof S.anketaAt === "number" && S.anketaAt > 0) { S.anketaAt--; render(); toTop(); focusAnswer(); } },
  anketaSkip() { stepAnketa(); },
  async anketaNext() {
    const box = $("anAnswer"), q = QUESTIONS[S.anketaAt];
    const value = box ? box.value.trim() : "";
    await saveAnswer(q.id, value);
    stepAnketa();
  },
  async anketaChoose(btn) {
    const q = QUESTIONS[S.anketaAt];
    haptic("sel");
    await saveAnswer(q.id, btn.dataset.v);
    stepAnketa();
  },

  /* ----- chat ----- */
  async ask(btn) {
    const box = $("q"), question = box.value.trim();
    if (!question) { box.focus(); return; }
    const t = today(), gen = S.gen;
    box.value = "";
    document.querySelector(".ideas")?.remove();
    $("ans").insertAdjacentHTML("beforebegin", `<div class="msg-u">${esc(question)}</div>`);
    $("ans").innerHTML = `<div class="msg-n typing"><i></i><i></i><i></i></div>`;
    busy(btn, true, "…");
    try {
      const dayLeft = limits().questionsLeft ?? limitTotal("questions"), pk = (S.me && S.me.pack) || {};
      // the answer is written into the bubble as it arrives from the server (demo: word by word from the sample)
      let text = "";
      const show = piece => {
        if (stale(gen)) return;
        text += piece;
        const a = $("ans"); if (!a) return;
        if (!a.querySelector(".stream")) a.innerHTML = `<div class="msg-n stream"></div>`;
        a.querySelector(".stream").innerHTML = paras(text) + `<i class="caret"></i>`;
      };
      let r;
      if (live()) { const fin = await apiStream("/api/guide", { question }, show); r = { ...fin, answer: text.trim() }; }
      else {
        const words = DEMO.answer.split(" ");
        for (let i = 0; i < words.length; i++) { show((i ? " " : "") + words[i]); await new Promise(res => setTimeout(res, 28)); if (stale(gen)) return; }
        r = { answer: DEMO.answer, left: Math.max(0, dayLeft - 1), packLeft: dayLeft > 0 ? (pk.left || 0) : Math.max(0, (pk.left || 0) - 1) };
      }
      saveChat(t, [...chatLog(t), { q: question, a: r.answer }]);
      S.me.limits = { ...limits(), questionsLeft: r.left };
      if (S.me.pack) S.me.pack = { ...S.me.pack, left: r.packLeft || 0 };
      if (stale(gen)) return;   // the person left the chat; the answer waits in the log
      $("ans").outerHTML = `<div class="msg-n">${paras(r.answer)}</div><div id="ans"></div>`;
      haptic("ok");
      $("qLeft").textContent = `${r.left} ze ${limitTotal("questions")} dnes`;
      if ($("packBox")) $("packBox").innerHTML = packLine();
      busy(btn, false);
      if (r.left <= 0 && !(r.packLeft > 0)) { btn.disabled = true; box.disabled = true; box.placeholder = "Další otázky zítra"; }
    } catch (e) {
      if (stale(gen)) return;
      busy(btn, false);
      $("ans").innerHTML = `<p class="err">${esc(e.message)}</p>`;
      if (e.status === 429) { btn.disabled = true; if ($("packBox")) $("packBox").innerHTML = packLine(); }
    }
  },
  /** One-off purchase of a pack of extra questions (Stripe Checkout, credited by the webhook). */
  async packBuy(btn) {
    if (!live()) { showError("V ukázce se balíček nekupuje. V aplikaci Vás tlačítko zavede k platbě."); return; }
    busy(btn, true);
    try { openLink((await api("/api/checkout", { kind: "pack" })).url); } catch (e) { showError(e.message); }
    busy(btn, false);
  },

  /* ----- sharing the energy of the day ----- */
  shareOpen(btn) {
    const sheet = $("shareSheet");
    sheet.hidden = !sheet.hidden;
    if (!sheet.hidden) setTimeout(() => sheet.scrollIntoView({ block: "nearest", behavior: "smooth" }), 50);
    btn.setAttribute("aria-expanded", String(!sheet.hidden));
    haptic("light");
  },
  shareStory() {
    const t = today(), lines = dayLines(t.dE, t.key);
    const text = `${t.dE}. ${energyName(t.dE)}: ${lines ? lines.tema : ""}`.slice(0, 200);
    if (shareToStory(storyImage(t.dE), text, BOT_LINK)) haptic("ok"); else actions.shareSave();
  },
  shareSave() {
    const n = today().dE;
    downloadFile(storyImage(n), `energie-dne-${n}.jpg`);
  },

  /* ----- spreads ----- */
  async draw(btn) {
    haptic("medium");
    busy(btn, true, "Míchám karty…");
    const table = $("spread"), gen = S.gen;
    $("spRes").innerHTML = "";
    table.querySelectorAll(".tcard").forEach(el => { el.classList.remove("flip"); el.querySelector(".f").innerHTML = ""; });
    table.classList.add("shuffle");
    try {
      const r = live()
        ? await api("/api/spread", { type: S.spread, question: val("spQ"), partnerDob: val("pdob"), optA: val("optA"), optB: val("optB") })
        : demoSpread();
      if (r.kind === "single") S.me.limits = { ...limits(), singleLeft: r.left };
      else S.me.limits = { ...limits(), spreadsLeft: r.left };
      if (stale(gen)) return;
      table.classList.remove("shuffle");
      r.cards.forEach((c, i) => {
        const el = $("tc" + i);
        el.querySelector(".f").innerHTML = `<img src="${cardSrc(c.card)}" alt="${esc(cardName(c.card))}">`;
        setTimeout(() => { el.classList.add("flip"); haptic("light"); }, 350 * i);
      });
      setTimeout(() => {
        if (stale(gen)) return;
        $("spRes").innerHTML = `<div class="card"><h2 class="sec-title">Výklad Numerelly</h2><div class="reading">${paras(r.reading)}</div></div>` +
          accordion(r.cards.map(c => {
            if (isMinor(c.card)) { const m = minorText(c.card); return [`${esc(c.positionLabel)}: ${esc(m.name || c.card)}`, paras(`${m.suit || ""}, ${m.element || ""}. ${m.obecne || ""}`)]; }
            const n = Number(c.card), tt = tarotText(n);
            return [`${esc(c.positionLabel)}: ${n}. ${esc(tt.name || energyName(n))}`, paras((tt.pozice || {})[String(c.position)] || tt.obecne || "")];
          }));
        $("spLeft").textContent = r.kind === "single" ? "Další karta zítra" : spreadsLeftText(r.left);
        if (r.left > 0) { busy(btn, false); btn.textContent = r.kind === "single" ? "Vytáhnout kartu" : "Další rozklad"; }
        else btn.textContent = "Rozklad je hotový";
      }, 1300);
    } catch (e) {
      if (stale(gen)) return;
      table.classList.remove("shuffle");
      busy(btn, false);
      $("spRes").innerHTML = `<p class="err">${esc(e.message)}</p>`;
      if (e.status === 429) btn.disabled = true;
    }
  },

  /* ----- wheel of balance ----- */
  async kolo(btn) {
    const values = koloValues(), gen = S.gen;
    busy(btn, true, "Numerella čte Vaše kolo…");
    try {
      const r = live() ? await api("/api/kolo", { values }) : { comment: DEMO.kolo };
      S.me.kolo = { monthKey: today().key.slice(0, 7), values, comment: r.comment };
      store.remove("kolo-draft");
      if (stale(gen)) return;
      $("koloRes").innerHTML = r.comment ? `<div class="answer reading">${paras(r.comment)}</div>` : "";
      busy(btn, false);
      btn.textContent = "Uloženo";
    } catch (e) {
      if (stale(gen)) return;
      busy(btn, false);
      $("koloRes").innerHTML = `<p class="err">${esc(e.message)}</p>`;
    }
  },

  /* ----- profile and subscription ----- */
  async saveProfile(btn) {
    const name = $("pn").value.trim(), date = $("pd").value.trim();
    const sex = (document.querySelector("[data-sex].on") || {}).dataset?.sex || "z";
    const notify = $("pnotify") ? $("pnotify").checked : true;
    const parsed = parseDate(date);
    if (!parsed) { $("pmsg").textContent = "Zadejte datum ve tvaru DD.MM.RRRR, například 14.09.1992."; return; }
    const dateText = formatDate(parsed);
    const firstRun = !profile();
    busy(btn, true);
    try {
      if (live()) S.me.profile = (await api("/api/profile", { name, date: dateText, sex, notify })).profile;
      else { S.me.profile = { name, date: dateText, sex, notify }; store.set("demo-profile", S.me.profile); }
      if (firstRun) { S.onboarding = null; S.reveal = true; }
      render(); toTop();
      const msg = $("pmsg"); if (msg) msg.textContent = "Uloženo.";
    } catch (e) {
      busy(btn, false);
      $("pmsg").textContent = e.message;
    }
  },
  pickPlan(btn) { S.plan = btn.dataset.plan; store.set("plan", S.plan); render(); },
  async checkout(btn) {
    if (!live()) { showError("V ukázce se předplatné neaktivuje. V aplikaci Vás tlačítko zavede k platbě."); return; }
    busy(btn, true);
    try { openLink((await api("/api/checkout", { plan: S.plan })).url); } catch (e) { showError(e.message); }
    busy(btn, false);
  },
  /* ----- the offer before cancelling ----- */
  async stayOffer() {
    S.stay = { loading: true }; render();
    try {
      S.stay = live() ? await api("/api/zustat", { action: "offer" }) : { eligible: true, percent: 50, periods: 3, left: 2 };
    } catch (e) { S.stay = { eligible: false }; }
    render();
  },
  async stayAccept(btn) {
    busy(btn, true);
    try {
      S.stay = live() ? await api("/api/zustat", { action: "accept" }) : { accepted: true, percent: S.stay.percent, periods: 3 };
      haptic("ok");
    } catch (e) { showError(e.message); }
    render();
  },
  stayCancel() { S.stay = { eligible: false }; render(); },
  stayClose() { S.stay = null; render(); },
  async portal(btn) {
    busy(btn, true);
    try { openLink((await api("/api/customer-portal")).url); } catch (e) { showError(e.message); }
    busy(btn, false);
  },
  openChat() { openTab("numerella"); },
  openObdobi() { openTab("obdobi"); },
  /* ----- Numerella's introductions and the first week ----- */
  introOk(btn) { markSeen(btn.dataset.key); haptic("light"); render(); },
  journeySkip(btn) { markSeen("j:" + btn.dataset.key); render(); },
  journeyGo(btn) {
    markSeen("j:" + btn.dataset.key);
    const go = btn.dataset.go;
    if (go === "openTab") openTab(btn.dataset.arg); else if (typeof actions[go] === "function") actions[go](btn); else render();
  },
  introReset() { resetSeen(); haptic("ok"); openTab("dnes"); },
  /* ----- e-mail account (outside Telegram) ----- */
  async loginStart(btn) {
    const L = S.login || (S.login = { step: "email", email: "" });
    const email = btn.dataset.again ? L.email : val("lemail").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { L.msg = "Zkontrolujte prosím e-mailovou adresu."; L.err = true; render(); return; }
    busy(btn, true);
    try {
      if (realLogin()) await apiOpen("/api/ucet", { action: "start", email });
      S.login = { step: "code", email, msg: btn.dataset.again ? "Nový kód je na cestě." : "" };
      haptic("ok");
    } catch (e) { L.msg = e.message; L.err = true; }
    render();
    const box = $("lcode"); if (box) box.focus({ preventScroll: true });
  },
  async loginVerify(btn) {
    const L = S.login, code = val("lcode").replace(/\D/g, "");
    if (code.length !== 6) { L.msg = "Kód má šest číslic."; L.err = true; render(); return; }
    busy(btn, true);
    try {
      const session = realLogin() ? (await apiOpen("/api/ucet", { action: "verify", email: L.email, code })).session : "demo";
      store.set("session", session);
      haptic("ok");
      location.replace(location.pathname + (realLogin() ? "" : "?login=1"));
    } catch (e) { L.msg = e.message; L.err = true; render(); }
  },
  loginBack() { S.login = { step: "email", email: (S.login && S.login.email) || "" }; render(); },
  logout() { store.remove("session"); location.replace(location.pathname + location.search); },
  deleteAsk() { S.delAsk = true; render(); },
  deleteCancel() { S.delAsk = null; render(); },
  async deleteAccount(btn) {
    busy(btn, true);
    try {
      if (live()) await api("/api/ucet", { action: "delete" });
      ["session", "demo-profile", "demo-anketa", "demo-people", "demo-days", "demo-vzkazy", "tab", "pos"].forEach(k => store.remove(k));
      haptic("ok");
      location.replace(location.pathname + (live() ? "" : "?new=1"));
    } catch (e) { showError(e.message); busy(btn, false); }
  }
};

const storyImage = n => new URL(`share/${n}.jpg`, location.href).href;

/** Store one answer: on the server in Telegram, on the device in the demo. Silent on failure, the answer stays on screen. */
async function saveAnswer(id, value) {
  const current = anketaAnswers();
  if ((current[id] || "") === value) return;
  if (live()) {
    try { S.me.anketa = (await api("/api/anketa", { answers: { [id]: value } })).answers; }
    catch (e) { showError(e.message); }
  } else {
    const next = { ...current }; if (value) next[id] = value; else delete next[id];
    store.set("demo-anketa", next);
  }
}
function stepAnketa() {
  const i = S.anketaAt;
  S.anketaAt = i >= QUESTIONS.length - 1 ? null : i + 1;
  render(); toTop();
  if (S.anketaAt === null) haptic("ok"); else focusAnswer();
}
const focusAnswer = () => { const box = $("anAnswer"); if (box && S.mode !== "tg") box.focus({ preventScroll: true }); };

/** Cards drawn in the browser for the demo (in Telegram the server draws them). */
function demoSpread() {
  const sp = SPREADS[S.spread], single = sp.n === 1;
  const minors = sp.deck === "tarot" ? ["hole", "pohary", "mece", "pentakly"].flatMap(s => Array.from({ length: 14 }, (_, i) => `${s}_${String(i + 1).padStart(2, "0")}`)) : [];
  const deck = [...Array.from({ length: 22 }, (_, i) => i + 1), ...minors].sort(() => Math.random() - .5);
  return {
    cards: SPREADS[S.spread].pos.map(([position, positionLabel], i) => ({ card: deck[i], position, positionLabel })),
    reading: DEMO.reading, left: single ? 0 : 2, kind: single ? "single" : "spread"
  };
}
