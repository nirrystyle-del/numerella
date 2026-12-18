/** First run (welcome, birth date, soul-mission reveal) and the paywall. */
import { S } from "../state.js";
import { PAY_ITEMS, PRICE, PLANS } from "../config.js";
import { energyName, keywords } from "../texts.js";
import { OCTA, numerella, planPicker } from "../components.js";
import { profileForm } from "./matice.js";
import { esc } from "../util.js";

export function viewWelcome() {
  if (S.onboarding !== "form") return `<div class="welcome">${numerella("pozdrav", "w-fig")}
    <h1 class="w-title">Numerella</h1>
    <p class="w-sub">Váš kapesní numerolog podle Matice osudu</p>
    <ul class="w-list"><li>Každé ráno energie dne podle Vaší matice</li><li>Karty Matice osudu na Vaše otázky</li><li>Numerella, která zná Vaši matici a odpoví Vám osobně</li></ul>
    <button class="btn" data-act="startOnboarding">Začít</button></div>`;
  const name = (S.me.user && S.me.user.first_name) || "";
  return `<div class="welcome form">${OCTA}<p class="w-sub">Všechno počítám z Vašeho data narození. Zadejte ho prosím přesně.</p></div>` + profileForm({ name }, true);
}

export function viewReveal(t) {
  const E = t.mx.E, kw = keywords(E, 3).join(" · ");
  return `<div class="reveal">${numerella("predpoved", "rv-fig")}<div class="lbl">Vaše mise duše</div><img class="rv-sym" src="symbols/svg/${E}.svg" alt="">
    <div class="num">${E}</div><div class="nm">${esc(energyName(E))}</div>${kw ? `<p class="rv-kw">${esc(kw)}</p>` : ""}
    <p class="rv-t">Tahle energie stojí ve středu Vaší matice. Každý den Vám ukážu, jak se s ní potkává energie dne.</p>
    <button class="btn" data-act="finishReveal">Otevřít můj den</button></div>`;
}

const payLabel = () => { const p = PLANS.find(x => x.id === S.plan); return p && (S.me && S.me.plans || []).length > 1 ? `Aktivovat na ${p.label.replace(/^1 /, "")}` : "Aktivovat přístup"; };

export function viewPay() {
  return `<div class="pay">${numerella("radost", "pay-fig")}<h1 class="w-title">Numerella celá</h1>
    <div class="pay-list">${PAY_ITEMS.map(([title, text]) => `<div class="pi"><div class="lbl">${title}</div><p>${text}</p></div>`).join("")}</div>
    ${planPicker() || `<div class="pay-price">${PRICE.replace(" / ", " <span>/</span> ")}<small>měsíčně</small></div>`}
    <button class="btn solid" data-act="checkout">${payLabel()}</button>
    <p class="pay-note">Zrušit můžete kdykoliv jedním klepnutím. Energie dne a poselství zůstávají zdarma.</p></div>`;
}
