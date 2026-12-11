/** Kolo rovnováhy: why to track it, the wheel with 8 sliders, Numerella's monthly comment. */
import { S, isActive, store } from "../state.js";
import { C } from "../texts.js";
import { wheel, lockBox } from "../components.js";
import { esc, paras } from "../util.js";

export const spheres = () => (C.kolo && C.kolo.spheres) || [];

/** Current values: what is being edited on this device, else the last saved wheel, else 50 %. */
export function koloValues() {
  const saved = store.get("kolo-draft", null) || (S.me.kolo && S.me.kolo.values) || {};
  return Object.fromEntries(spheres().map(s => [s.id, saved[s.id] ?? 50]));
}

/** Advice for every sphere under 40 %. */
export function lowTips(values) {
  const low = spheres().filter(s => values[s.id] < 40);
  if (!low.length) return `<p class="note">Posuňte jezdce podle toho, jak to u Vás opravdu je.</p>`;
  return low.map(s => `<p><b>${esc(s.nazev)}:</b> ${esc(s.nizka)}</p>`).join("");
}

export function viewKolo(t) {
  const K = C.kolo || {};
  const head = `<h1 class="hello kolo-t">Kolo rovnováhy</h1><div class="kolo-why">${(K.proc || []).map(p => `<p>${esc(p)}</p>`).join("")}</div>`;
  if (!isActive()) return head + lockBox("Kolo rovnováhy s rozborem Numerelly je v předplatném. Jednou za měsíc uvidíte, kam Vám odtéká energie.");
  const values = koloValues(), savedThisMonth = S.me.kolo && S.me.kolo.monthKey === t.key.slice(0, 7);
  const sliders = spheres().map(s => `<div class="sl"><label for="k-${s.id}">${esc(s.nazev)}</label><output id="o-${s.id}" for="k-${s.id}">${values[s.id]} %</output><input type="range" min="0" max="100" step="5" id="k-${s.id}" data-k="${s.id}" value="${values[s.id]}"></div>`).join("");
  return head + `<div class="wheel-wrap" id="wheel">${wheel(spheres(), values)}</div>
    <details class="more"><summary>Jak kolo vyplnit</summary><div class="read">${paras(K.intro || "")}</div></details>
    ${sliders}
    <div id="koloTip">${lowTips(values)}</div>
    <div class="row center"><button class="btn" data-act="kolo">${savedThisMonth ? "Uložit znovu" : "Uložit kolo tohoto měsíce"}</button></div>
    <div id="koloRes" aria-live="polite">${S.me.kolo && S.me.kolo.comment ? `<div class="answer reading">${paras(S.me.kolo.comment)}</div>` : ""}</div>`;
}
