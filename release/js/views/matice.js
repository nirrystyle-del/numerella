/** Matice: the full matrix with zones, today's energy in it, the five main points, profile and subscription. */
import { S, isActive, profile } from "../state.js";
import { MAIN_POINTS, PRICE } from "../config.js";
import { energyName } from "../texts.js";
import { symbol, matrixChart, backButton, planPicker } from "../components.js";
import { todayZones } from "./dnes.js";
import { anketaTeaser } from "./anketa.js";
import { people } from "./blizci.js";
import { accountCard } from "./login.js";
import { esc } from "../util.js";

export function viewMatice(t) {
  if (S.sub === "profil") return (S.mode === "tg" ? "" : backButton()) + viewProfile();
  const p = profile();
  const points = MAIN_POINTS.map(([k, label]) => {
    const n = t.mx[k];
    return `<div class="it ${k === "E" ? "center" : ""}">${symbol(n, "md")}<div class="t"><small>${label}</small><b>${n}. ${esc(energyName(n))}</b></div></div>`;
  }).join("");
  return `<div class="mx-head"><span class="mx-name">${esc(p.name || "")}</span><span class="mx-date">${esc(p.date)}</span></div>
  ${matrixChart(t.mx, { highlight: t.dE, caption: "Klepněte na číslo a uvidíte, co ta zóna znamená." })}
  <div class="mx-today"><div class="lbl">Dnešní ${t.dE} ve Vaší matici</div>${todayZones(t)}</div>
  <div class="mx">${points}</div>
  <div class="mx-links">
    <button class="linkish" data-part="blizci">Blízcí${people().length ? ` · ${people().length}` : ""} ›</button>
    <button class="linkish" data-part="cesta">Moje cesta ›</button>
    ${anketaTeaser("matice")}
    <button class="linkish" data-act="openProfile">Profil a předplatné ›</button>
  </div>`;
}

function subscriptionCard() {
  const a = S.me.access || {};
  if (isActive() && a.free) return `<div class="card"><span class="price">Doživotní přístup</span><span class="note" style="font-style:normal">Numerella je pro Vás zdarma.</span></div>`;
  if (isActive()) return `<div class="card"><span class="price">Přístup aktivní</span>` +
    (a.expiresAt ? `<span class="note" style="font-style:normal">Další platba ${new Date(a.expiresAt).toLocaleDateString("cs-CZ")}</span>` : "") +
    (a.managed ? `<button class="btn ghost" data-act="portal">Správa předplatného</button><button class="linkish" data-act="stayOffer">Zrušit předplatné ›</button>` : "") + `</div>` + stayCard();
  const picker = planPicker();
  return `<div class="card">${picker || `<span class="price">${PRICE} <span style="font-size:1rem;color:var(--muted)">/ měsíc</span></span>`}<ul class="plain"><li>Rozhovor s Numerellou podle Vaší matice, 3 otázky denně</li><li>Každý den jedna karta a 3 větší rozklady týdně</li><li>Osobní výklad každého dne, měsíce a roku</li><li>Kolo rovnováhy s rozborem Numerelly</li></ul><button class="btn" data-act="checkout">Aktivovat přístup</button></div>`;
}

/** Before cancelling: Numerella's offer of a lower price for the next periods, when the person may still have one. */
function stayCard() {
  const o = S.stay;
  if (!o) return "";
  if (o.loading) return `<div class="card stay"><p class="part-body">Moment, podívám se, co pro Vás mohu udělat…</p></div>`;
  if (o.accepted) return `<div class="card stay"><div class="lbl">Zůstáváte</div><p class="part-body">Děkuji, že zůstáváte. Následující ${o.periods === 1 ? "období" : o.periods + " období"} platíte o ${o.percent} % méně, nic dalšího dělat nemusíte.</p></div>`;
  if (!o.eligible) return `<div class="card stay"><p class="part-body">Rozumím. Předplatné zrušíte ve správě předplatného, přístup Vám zůstane do konce zaplaceného období. Kdykoli se budete chtít vrátit, Vaše cesta tu na Vás počká.</p><button class="btn ghost" data-act="portal">Otevřít správu předplatného</button><button class="linkish" data-act="stayClose">Zpět</button></div>`;
  return `<div class="card stay"><div class="lbl">Než odejdete</div><p class="part-body">Mrzí mě, že odcházíte. Jestli je to otázka peněz, mohu Vám nabídnout následující ${o.periods} období o ${o.percent} % levněji, bez dalších podmínek. Vaše zápisy, dopisy i cesta zůstanou, jak jsou.</p>
    <button class="btn solid" data-act="stayAccept">Zůstanu o ${o.percent} % levněji</button><button class="linkish" data-act="stayCancel">Přesto zrušit ›</button></div>`;
}

export function viewProfile() {
  const demoReset = S.mode === "demo" ? `<a class="linkish" href="?new=1">Ukázka od začátku ›</a>` : "";
  const help = `<button class="linkish" data-act="introReset">Ukázat průvodce aplikací znovu ›</button>`;
  const legal = `<p class="login-legal"><a href="podminky.html" target="_blank" rel="noopener">Podmínky</a> · <a href="soukromi.html" target="_blank" rel="noopener">Ochrana soukromí</a></p>`;
  return `<h2 class="sec-title">Předplatné</h2>${subscriptionCard()}<h2 class="sec-title">Profil</h2>${profileForm(profile(), false)}${accountCard()}${help}${demoReset}${legal}`;
}

/** Name, birth date and sex. first = onboarding variant. */
export function profileForm(p, first) {
  return `<div class="card">${first ? `<p class="note" style="margin:0;text-align:center">Datum půjde změnit jen jednou za 30 dní.</p>` : ""}
   <label for="pn">Jméno</label><input type="text" id="pn" maxlength="60" value="${esc(p.name || "")}" autocomplete="given-name">
   <label for="pd">Datum narození (DD.MM.RRRR)</label><input type="text" id="pd" inputmode="numeric" placeholder="14.09.1992" value="${esc(p.date || "")}">
   <div class="seg" role="group" aria-label="Pohlaví"><button data-sex="z" class="${p.sex !== "m" ? "on" : ""}" aria-pressed="${p.sex !== "m"}">Žena</button><button data-sex="m" class="${p.sex === "m" ? "on" : ""}" aria-pressed="${p.sex === "m"}">Muž</button></div>
   ${first ? "" : `<label class="switch"><input type="checkbox" id="pnotify" ${p.notify !== false ? "checked" : ""}> ${S.mode === "web" ? "Zprávy od Numerelly e-mailem: ráno energie dne, večer otázka, v neděli dopis" : "Zprávy od Numerelly: ráno energie dne, večer otázka, v neděli dopis"}</label>`}
   <button class="btn ${first ? "solid" : "ghost"}" data-act="saveProfile">${first ? "Spočítat moji matici" : "Uložit profil"}</button><span id="pmsg" class="note" aria-live="polite"></span></div>`;
}
