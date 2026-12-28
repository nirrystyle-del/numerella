// Já → Darovat Numerellu: buy a gift code (1 or 3 months), see the codes you bought, redeem a code you got.
import { S } from "../state.js";
import { esc } from "../util.js";
import { backButton } from "../components.js";

export function viewDar() {
  const d = S.dar || {};
  const back = S.mode === "tg" ? "" : backButton();
  const head = `<div class="part-head"><h1 class="hello">Darovat Numerellu</h1><p class="w-sub">Měsíce Numerelly pro někoho, na kom Vám záleží</p></div>`;
  if (d.loading) return `${back}${head}<p class="note">Načítám…</p>`;
  if (d.error && !d.options) return `${back}${head}<p class="err">${esc(d.error)}</p><div class="row center"><button class="btn ghost" data-act="darLoad">Zkusit znovu</button></div>`;
  const cur = S.darCur || "czk";
  const opts = (d.options || []).map(o => `<button class="plan ${S.darMonths === o.months ? "on" : ""}" data-act="darPick" data-months="${o.months}"><b>${esc(o.label)}</b><span>${esc(cur === "eur" ? o.eur : o.czk)}</span></button>`).join("");
  const bought = (d.bought || []).length ? `<div class="lbl" style="margin-top:22px">Vaše dárky</div>${d.bought.map(g => `<div class="gift-row"><code>${esc(g.code)}</code><span>${g.months === 1 ? "1 měsíc" : `${g.months} měsíce`}${g.redeemed ? " · uplatněno" : ""}</span>${g.redeemed ? "" : `<button class="linkish" data-act="darCopy" data-code="${esc(g.code)}">Zkopírovat</button>`}</div>`).join("")}
    <p class="note">Kód pošlete, komu chcete. Uplatní ho v Numerelle v části Já → Mám dárkový kód, měsíce se mu přičtou k tomu, co už má.</p>` : "";
  const redeemed = S.darRedeemed ? `<p class="note" style="font-style:normal;color:var(--champagne)">${esc(S.darRedeemed)}</p>` : "";
  return `${back}${head}
    <p class="part-body">Zaplatíte jednou, dostanete kód a ten pošlete dál. Obdarovaný si ho zadá v aplikaci a Numerella je jeho na zvolenou dobu, bez karty a bez obnovování.</p>
    <div class="seg dar-seg"><button class="${cur === "czk" ? "on" : ""}" data-act="darCur" data-cur="czk">Kč</button><button class="${cur === "eur" ? "on" : ""}" data-act="darCur" data-cur="eur">€</button></div>
    <div class="plans">${opts}</div>
    <div class="row center"><button class="btn" data-act="darBuy" ${S.darMonths ? "" : "disabled"}>Koupit dárkový kód</button></div>
    ${d.error ? `<p class="err">${esc(d.error)}</p>` : ""}
    ${bought}
    <div class="lbl" style="margin-top:26px">Mám dárkový kód</div>
    <div class="dar-redeem"><input type="text" id="darCode" placeholder="NUMA-XXXX-XXXX" autocapitalize="characters" autocomplete="off" spellcheck="false"><button class="btn ghost" data-act="darRedeem">Uplatnit</button></div>
    ${redeemed}`;
}
