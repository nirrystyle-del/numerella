/** Karty: spreads of 1, 3 or 5 of Nina's cards. Cards are drawn on the server. */
import { S, isActive, limits, limitTotal } from "../state.js";
import { SPREADS, SPREAD_ORDER } from "../config.js";
import { lockBox } from "../components.js";
import { peopleChips } from "./blizci.js";

const CARD_BACK = `<span class="b"><img src="cards/back.jpg" alt=""></span>`;

export const spreadsLeftText = left => `${left} ze ${limitTotal("spreads")} tento týden`;

export function viewKarty(t) {
  if (!SPREADS[S.spread]) S.spread = "tri";
  const sp = SPREADS[S.spread], single = sp.n === 1;
  if (!isActive()) return `<div class="spread n3">${[0, 1, 2].map(() => `<div><div class="tcard">${CARD_BACK}</div></div>`).join("")}</div>` +
    lockBox("Rozklady z karet Matice osudu jsou v předplatném: každý den jedna karta a každý týden 3 větší rozklady.");

  const L = limits(), left = single ? (L.singleLeft ?? limitTotal("single")) : (L.spreadsLeft ?? limitTotal("spreads"));
  const mx = sp.matrix ? t.mx : null;
  const posLabel = ([key, label]) => (mx ? `${label}<b>${mx[key]}</b>` : label);
  const counter = single ? (left > 0 ? "" : "Další karta zítra") : spreadsLeftText(left);

  const deckNote = sp.deck === "tarot" ? "celý tarot, 78 karet" : "karty Matice osudu";
  return `<div class="sp-pick" role="group" aria-label="Rozklad">${SPREAD_ORDER.map(k => `<button class="idea sp-chip ${k === S.spread ? "on" : ""}" data-sp="${k}" aria-pressed="${k === S.spread}">${SPREADS[k].title}</button>`).join("")}</div>
   <div class="lbl sp-meta">${sp.n === 1 ? "1 karta" : `${sp.n} karty`} · ${deckNote}</div>
   <p class="sp-intro">${sp.intro}</p>
   <textarea id="spQ" maxlength="600" placeholder="Vaše otázka${single ? "" : " (nepovinné)"}"></textarea>
   ${S.spread === "vz" ? peopleChips("pickPerson") + `<input type="text" id="pdob" inputmode="numeric" placeholder="Datum narození partnera (nepovinné), DD.MM.RRRR">` : ""}
   ${S.spread === "volba" ? `<input type="text" id="optA" maxlength="120" placeholder="Cesta A, např. zůstat v práci"><input type="text" id="optB" maxlength="120" placeholder="Cesta B, např. začít podnikat">` : ""}
   <div class="spread n${sp.n}" id="spread">${sp.pos.map((p, i) => `<div><div class="tcard" id="tc${i}">${CARD_BACK}<span class="f"></span></div><div class="pos">${posLabel(p)}</div></div>`).join("")}</div>
   <div class="row"><button class="btn" data-act="draw" ${left <= 0 ? "disabled" : ""}>${single ? "Vytáhnout kartu" : "Vytáhnout karty"}</button><span class="counter" id="spLeft">${counter}</span></div>
   <div id="spRes"></div>`;
}
