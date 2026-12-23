/** Draws the current screen and wires its controls. */
import { S, profile } from "./state.js";
import { dayLook } from "./art.js";
import { loadSpojeni } from "./actions.js";
import { $ } from "./util.js";
import { today } from "./texts.js";
import { backButton } from "./components.js";
import { parseDate } from "./numerology.js";
import { viewDnes, viewChatScreen } from "./views/dnes.js";
import { viewObdobi } from "./views/obdobi.js";
import { viewKarty } from "./views/karty.js";
import { viewMatice } from "./views/matice.js";
import { viewJa } from "./views/ja.js";
import { viewVzkazy } from "./views/vzkazy.js";
import { viewWelcome, viewReveal, viewPay } from "./views/start.js";
import { viewLogin } from "./views/login.js";
import { viewAnketa } from "./views/anketa.js";
import { viewBlizci } from "./views/blizci.js";
import { viewVecer, viewCesta, viewDopis } from "./views/cesta.js";
import { bind } from "./bind.js";
import { introKey, introCard } from "./intro.js";

const VIEWS = { dnes: viewDnes, obdobi: viewObdobi, rozklad: viewKarty, matice: viewMatice, ja: viewJa, numerella: viewChatScreen };
/** The tab lit for a view: Měsíc lives under Dnes since the bar has five places. */
const TAB_OF = { obdobi: "dnes" };
let lastRoute = null;

export function render() {
  const screen = $("screen"), tabs = $("tabs");
  S.gen++;
  document.querySelector(".hero-bg")?.remove();

  // outside Telegram without a session: sign in by e-mail first
  if (S.login) { tabs.hidden = true; screen.innerHTML = viewLogin(); return bind(); }
  // no profile, or a date the app cannot read: start with the welcome screen
  if (!profile() || !parseDate(profile().date)) { if (S.me) S.me.profile = null; tabs.hidden = true; screen.innerHTML = viewWelcome(); return bind(); }
  const t = today();
  if (S.reveal) { tabs.hidden = true; screen.innerHTML = viewReveal(t); return bind(); }

  tabs.hidden = false;
  if (S.pay) { screen.innerHTML = (S.mode === "tg" ? "" : backButton()) + viewPay(); return bind(); }
  // Numerella's introduction of a screen on its first visit (intro.js)
  const intro = introCard(introKey());
  if (S.anketa) { screen.innerHTML = intro + viewAnketa(); enter(screen); return bind(); }
  // pages reachable from several tabs
  const PAGES = { vecer: viewVecer, cesta: viewCesta, dopis: viewDopis, blizci: viewBlizci, vzkazy: viewVzkazy };
  if (PAGES[S.sub]) { screen.innerHTML = intro + PAGES[S.sub](t); enter(screen); return bind(); }

  if (!VIEWS[S.tab]) S.tab = "dnes";
  const lit = TAB_OF[S.tab] || S.tab;
  document.querySelectorAll(".tab").forEach(b => { const on = b.dataset.t === lit; b.classList.toggle("on", on); if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  screen.innerHTML = intro + VIEWS[S.tab](t);
  if (S.tab === "dnes" && !S.sub) { drawDayHero(t.dE); loadSpojeni(t); }
  enter(screen);
  bind();
}

/** One short entrance when the place changes: tabs fade up, nested pages slide in from the right. Re-renders of the same place stay still. */
function enter(screen) {
  const route = `${S.tab}|${S.sub || ""}|${S.anketa ? "a" : ""}|${S.pay ? "p" : ""}`;
  if (route === lastRoute) return;
  const nested = Boolean(S.sub || S.anketa);
  lastRoute = route;
  screen.classList.remove("enter", "enter-sub");
  void screen.offsetWidth;
  screen.classList.add(nested ? "enter-sub" : "enter");
}

/* The picture of the day behind the Dnes screen (art.js picks it). */
function drawDayHero(n) {
  const look = dayLook(n), hero = document.createElement("div");
  hero.setAttribute("aria-hidden", "true");
  hero.className = "hero-bg look-" + look.kind;
  if (look.img) {
    hero.style.backgroundImage = `url(${look.img})`;
    const im = new Image();
    im.onload = () => hero.classList.add("loaded");
    im.src = look.img;
    if (im.complete) hero.classList.add("loaded");
  } else hero.classList.add("loaded");
  if (look.kind === "sym") hero.innerHTML = `<img class="hero-sym" src="symbols/svg/${n}.svg" alt="">`;
  $("app").prepend(hero);
}
