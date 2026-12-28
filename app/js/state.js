/** App state and the small per-device storage (Telegram webview localStorage). */
import { LIMITS } from "./config.js";

/** localStorage wrapper: never throws (private mode, blocked storage). */
export const store = {
  get(key, fallback) {
    try { const v = localStorage.getItem("nm-" + key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem("nm-" + key, JSON.stringify(value)); } catch { /* storage unavailable */ }
  },
  remove(key) {
    try { localStorage.removeItem("nm-" + key); } catch { /* storage unavailable */ }
  }
};

const savedTab = store.get("tab", "dnes");
// where the person was when the app closed: back there within half an hour, otherwise Dnes
const savedPos = store.get("pos", null);
const recent = savedPos && Date.now() - (savedPos.at || 0) < 30 * 60 * 1000 ? savedPos : null;

/**
 * mode     "tg" inside Telegram, "web" signed in by e-mail outside Telegram, "demo" in a normal browser
 * session  the e-mail session token (web mode), sent instead of initData
 * login    the sign-in screen: null | { step: "email" | "code", email, msg }
 * me       server data: user, profile, access, limits, kolo
 * tab      dnes | obdobi | rozklad | matice | kolo
 * sub      open sub-page of the current tab (e.g. "penize", "profil")
 * per      "m" month or "y" year on the Měsíc tab
 * spread   chosen spread type
 * onboarding  null | "form"; reveal: show the soul-mission reveal; pay: show the paywall
 */
export const S = {
  mode: "demo",
  initData: "",
  session: store.get("session", ""),
  login: null,
  me: null,
  tab: recent ? recent.tab : (savedTab === "kolo" ? "ja" : savedTab),
  sub: recent ? recent.sub : null,
  per: recent && recent.per ? recent.per : "m",
  spread: store.get("spread", "tri"),
  onboarding: null,
  reveal: false,
  pay: false,
  anketa: false,   // the questionnaire "O mně" is open
  anketaAt: null,  // null = intro, "list" = all answers, number = question index
  blizciEdit: null, // slot being edited on the Blízcí page
  blizciOpen: null, // slot whose person page ("Co je mezi Vámi") is open
  pary: {},         // slot -> { loading } | { text, zones } | { error }
  sprava: null,     // Nina's overview (views/sprava.js)
  dar: null, darMonths: null, darCur: "czk", darRedeemed: "", // gifts (views/dar.js)
  exportMsg: "",
  slotAsk: null,    // "add" | "remove": confirmation before a monthly slot changes
  dopis: null,      // {loading} or the letter being shown
  vecerEditing: false,
  spoj: null,
  plan: store.get("plan", "m3"),   // chosen subscription length on the paywall
  stay: null,
  vzkazHard: null,  // id of the message whose harder answers are open
  vzkazLabel: "",       // the offer before cancelling: null | {loading} | {eligible, percent, periods} | {accepted, percent}       // {key, text}: today's line "ve spojení s rokem a měsícem", loaded once
  gen: 0          // bumped on every render; async actions use it to notice that their screen is gone
};

/** True when the data comes from the server (Telegram or e-mail sign-in); false in the demo. */
export const live = () => S.mode !== "demo";

export const profile = () => S.me && S.me.profile;
export const isActive = () => Boolean(S.me && S.me.access && S.me.access.active);
export const limits = () => (S.me && S.me.limits) || {};
/** Total allowed per period, as the server reports it (falls back to the app's defaults). */
export const limitTotal = kind => Number(limits()[kind]) || LIMITS[kind];
