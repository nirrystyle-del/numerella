/** Draws the current screen and wires its controls. */
import { S, profile } from "./state.js";
import { DAY_ART } from "./config.js";
import { $ } from "./util.js";
import { today } from "./texts.js";
import { backButton } from "./components.js";
import { parseDate } from "./numerology.js";
import { viewDnes } from "./views/dnes.js";
import { viewObdobi } from "./views/obdobi.js";
import { viewKarty } from "./views/karty.js";
import { viewMatice } from "./views/matice.js";
import { viewKolo } from "./views/kolo.js";
import { viewWelcome, viewReveal, viewPay } from "./views/start.js";
import { viewAnketa } from "./views/anketa.js";
import { viewBlizci } from "./views/blizci.js";
import { viewVecer, viewCesta, viewDopis } from "./views/cesta.js";
import { bind } from "./bind.js";

const VIEWS = { dnes: viewDnes, obdobi: viewObdobi, rozklad: viewKarty, matice: viewMatice, kolo: viewKolo };

export function render() {
  const screen = $("screen"), tabs = $("tabs");
  S.gen++;
  document.querySelector(".hero-bg")?.remove();

  // no profile, or a date the app cannot read: start with the welcome screen
  if (!profile() || !parseDate(profile().date)) { if (S.me) S.me.profile = null; tabs.hidden = true; screen.innerHTML = viewWelcome(); return bind(); }
  const t = today();
  if (S.reveal) { tabs.hidden = true; screen.innerHTML = viewReveal(t); return bind(); }

  tabs.hidden = false;
  if (S.pay) { screen.innerHTML = (S.mode === "tg" ? "" : backButton()) + viewPay(); return bind(); }
  if (S.anketa) { screen.innerHTML = viewAnketa(); return bind(); }
  // pages reachable from several tabs
  const PAGES = { vecer: viewVecer, cesta: viewCesta, dopis: viewDopis, blizci: viewBlizci };
  if (PAGES[S.sub]) { screen.innerHTML = PAGES[S.sub](t); return bind(); }

  if (!VIEWS[S.tab]) S.tab = "dnes";
  document.querySelectorAll(".tab").forEach(b => { const on = b.dataset.t === S.tab; b.classList.toggle("on", on); if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  screen.innerHTML = VIEWS[S.tab](t);
  if (S.tab === "dnes" && !S.sub) drawDayHero(t.dE);
  bind();
}

/* The picture of the day behind the Dnes screen: Nina's day pictures and her symbol rotate by date. */
function dayLook(n) {
  const looks = [{ kind: "sym" }];
  (DAY_ART[n] || []).forEach(src => looks.push({ kind: "pic", img: src }, { kind: "pic", img: src }));
  const dayNumber = Math.round(new Date().setHours(0, 0, 0, 0) / 86400000);
  return looks[(dayNumber * 7 + n * 13) % looks.length];
}

function drawDayHero(n) {
  const look = dayLook(n), hero = document.createElement("div");
  hero.setAttribute("aria-hidden", "true");
  hero.className = "hero-bg look-" + look.kind;
  if (look.img) hero.style.backgroundImage = `url(${look.img})`;
  if (look.kind === "sym") hero.innerHTML = `<img class="hero-sym" src="symbols/svg/${n}.svg" alt="">`;
  $("app").prepend(hero);
}
