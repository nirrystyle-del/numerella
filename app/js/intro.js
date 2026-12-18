/**
 * Numerella introduces each screen on the first visit and, during the first week, shows one part of the app a day.
 * Texts: content/intro.json. What was seen is kept on the device (store "seen").
 */
import { S, store } from "./state.js";
import { AVATAR } from "./components.js";
import { esc } from "./util.js";

const C = () => (window.NM_CONTENT && window.NM_CONTENT.intro) || { screens: {}, journey: [] };
const seen = () => store.get("seen", {});
export const markSeen = key => { const s = seen(); s[key] = 1; store.set("seen", s); };
export const resetSeen = () => store.remove("seen");

/** Which screen is on: a page under a tab, the wheel, the questionnaire, or the tab itself. Day parts and chat get nothing. */
export function introKey() {
  if (S.pay || S.reveal || S.login) return null;
  if (S.anketa) return "anketa";
  if (["vecer", "cesta"].includes(S.sub)) return S.sub;
  if (S.sub) return null;
  return S.tab === "dnes" ? null : S.tab;   // Dnes places its own card below the day (views/dnes.js)
}

/** The card at the top of a screen on its first visit. */
export function introCard(key) {
  const c = key && C().screens[key];
  if (!c || seen()[key]) return "";
  return `<div class="intro" role="note">${AVATAR}<div class="intro-b"><p>${esc(c.text)}</p><button class="linkish" data-act="introOk" data-key="${key}">Rozumím ›</button></div></div>`;
}

/** Day N of the first week: one part of the app to try today. days = lived days so far (today included). */
export function journeyCard(daysLived) {
  const n = Math.max(1, daysLived);
  const step = (C().journey || []).find(x => x.day === n);
  if (!step || seen()["j:" + step.key]) return "";
  const go = step.act ? `<button class="btn ghost" data-act="journeyGo" data-key="${step.key}" data-go="${step.act}" data-arg="${step.arg || ""}">Podívat se</button>` : "";
  return `<div class="journey"><div class="lbl">${n}. den s Numerellou</div><h2>${esc(step.title)}</h2><p>${esc(step.text)}</p><div class="row">${go}<button class="linkish" data-act="journeySkip" data-key="${step.key}">${step.act ? "Až jindy ›" : "Rozumím ›"}</button></div></div>`;
}
