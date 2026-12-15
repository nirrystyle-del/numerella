/** Event wiring for the controls of the screen that was just drawn. */
import { S, store } from "./state.js";
import { SPREAD_GROUPS, MONTHS_GEN } from "./config.js";
import { $, esc, localDateKey } from "./util.js";
import { ZONE_OF_POINT, energyName, keywords, dayText, pick, today } from "./texts.js";
import { symbol, wheel } from "./components.js";
import { dayEnergy } from "./numerology.js";
import { haptic } from "./telegram.js";
import { spheres, koloValues, lowTips } from "./views/kolo.js";
import { actions, openPart } from "./actions.js";
import { render } from "./render.js";

const all = sel => document.querySelectorAll(sel);

export function bind() {
  all("[data-act]").forEach(b => { b.onclick = () => actions[b.dataset.act](b); });
  all("[data-part]").forEach(b => { b.onclick = () => openPart(b.dataset.part); });
  all("[data-opart]").forEach(b => { b.onclick = () => openPart(b.dataset.opart); });
  all("[data-per]").forEach(b => { b.onclick = () => { S.per = b.dataset.per; S.sub = null; render(); }; });
  all("[data-sp]").forEach(b => { b.onclick = () => chooseSpread(b.dataset.sp); });
  all("[data-deck]").forEach(b => { b.onclick = () => { S.deck = b.dataset.deck; store.set("deck", S.deck); render(); }; });
  all("[data-spn]").forEach(b => { b.onclick = () => chooseSpread(SPREAD_GROUPS.find(g => g[0] === Number(b.dataset.spn))[2][0]); });
  all("[data-rel]").forEach(b => { b.onclick = () => all("[data-rel]").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", String(x === b)); }); });
  all("[data-sex]").forEach(b => { b.onclick = () => all("[data-sex]").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", String(x === b)); }); });
  all(".idea[data-q]").forEach(b => { b.onclick = () => { $("q").value = b.dataset.q; actions.ask(document.querySelector(".send")); }; });
  all(".mxwrap .pt").forEach(bindMatrixPoint);
  all(".cal button").forEach(b => { b.onclick = () => showCalendarDay(b); });
  all("input[data-k]").forEach(r => { r.oninput = () => moveSlider(r); });

  const box = $("q");
  if (box && box.closest(".composer")) box.oninput = () => { box.style.height = "auto"; box.style.height = Math.min(box.scrollHeight, 140) + "px"; };
}

function chooseSpread(type) { S.spread = type; store.set("spread", type); render(); }

/** Tapping a number in the matrix shows the zone, the energy and what the zone means. */
function bindMatrixPoint(p) {
  const show = () => {
    const n = Number(p.dataset.n), zone = ZONE_OF_POINT[p.dataset.pt], kw = keywords(n, 3).join(", ");
    p.closest(".mxwrap").querySelector(".mxcap").innerHTML =
      (zone ? `<span class="zn">${esc(zone.nazev)}</span>` : "") + `<b>${n}. ${esc(energyName(n))}</b>` +
      (zone ? `<span class="zo">${esc(zone.o)}</span>` : kw ? "<br>" + esc(kw) : "");
  };
  p.onclick = show;
  p.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); show(); } };
}

function showCalendarDay(btn) {
  const t = today(), d = Number(btn.dataset.day), e = dayEnergy(d, t.mE), text = dayText(e);
  all(".cal button").forEach(x => x.classList.remove("sel"));
  btn.classList.add("sel");
  const key = localDateKey(new Date(t.now.getFullYear(), t.now.getMonth(), d));
  $("calInfo").innerHTML = `<div class="row" style="margin-top:8px">${symbol(e, "sm")}<b>${d}. ${MONTHS_GEN[t.now.getMonth()]} · ${e}. ${esc(text.name || "")}</b></div>` +
    `<p style="margin:6px 0 0;font-style:normal;color:var(--ink)">${esc(pick(text.poselstvi, key + "pos"))}</p>`;
}

function moveSlider(r) {
  if (Number(r.value) % 25 === 0) haptic("sel");
  const values = koloValues();
  values[r.dataset.k] = Number(r.value);
  store.set("kolo-draft", values);
  S.me.kolo = { ...(S.me.kolo || {}), values };
  $("o-" + r.dataset.k).textContent = r.value + " %";
  $("wheel").innerHTML = wheel(spheres(), values);
  $("koloTip").innerHTML = lowTips(values);
}

