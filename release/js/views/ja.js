/** Já: everything personal in one place, as cards with their state. Nothing hides behind small links. */
import { S, isActive, profile } from "../state.js";
import { PRICE } from "../config.js";
import { esc } from "../util.js";
import { QUESTIONS, answeredCount } from "./anketa.js";
import { people, slots } from "./blizci.js";
import { days, letters, todayEntry } from "./cesta.js";
import { received, vzkazy } from "./vzkazy.js";
import { viewKolo } from "./kolo.js";
import { viewProfile } from "./matice.js";
import { viewSprava } from "./sprava.js";
import { viewDar } from "./dar.js";

/** One card: title, a line that says where the person stands, a lock when the part is paid and not yet open. */
function card(act, title, state, { locked = false, data = "" } = {}) {
  return `<button class="ja-card ${locked ? "locked" : ""}" data-act="${act}" ${data}>
    <span class="ja-t">${esc(title)}</span><span class="ja-s">${esc(state)}</span>${locked ? '<span class="lk" aria-label="v předplatném">🔒</span>' : ""}</button>`;
}

export function viewJa(t) {
  if (S.sub === "kolo") return viewKolo(t);
  if (S.sub === "profil") return viewProfile();
  if (S.sub === "sprava") return viewSprava();
  if (S.sub === "dar") return viewDar();
  const p = profile() || {}, paid = isActive();
  const done = answeredCount(), total = QUESTIONS.length;
  const entry = todayEntry(t), lived = days().filter(d => d.note).length, mail = letters().length;
  const k = S.me.kolo, koloState = k && k.monthKey === t.key.slice(0, 7) ? "Tento měsíc ohodnoceno" : k && k.values ? "Čas na nové hodnocení" : "Zatím bez hodnocení";
  const sl = slots();

  return `<h1 class="hello">${esc(p.name ? p.name : "Já")}</h1>
  <p class="w-sub ja-sub">Všechno, co je tady jen Vaše.</p>
  <div class="ja-grid">
    ${card("anketaOpen", "O mně", done === 0 ? `${total} otázek, asi 10 minut` : done === total ? "Vyplněno, můžete upravit" : `${done} z ${total} otázek`)}
    ${card("openBlizci", "Blízcí", people().length ? `${people().length} ${people().length === 1 ? "člověk" : people().length < 5 ? "lidé" : "lidí"} · ${sl.total} ${sl.total < 5 ? "místa" : "míst"}` : "Přidejte až 3 blízké", { locked: !paid })}
    ${card("openCesta", "Moje cesta", entry && entry.note ? "Dnešní zápis je uložený" : lived ? `${lived} ${lived === 1 ? "zápis" : lived < 5 ? "zápisy" : "zápisů"}` : "Večer: Jak Vám dnes bylo?", { locked: !paid })}
    ${card("openDopis", "Nedělní dopisy", mail ? `${mail} ${mail === 1 ? "dopis" : mail < 5 ? "dopisy" : "dopisů"}` : "První přijde v neděli večer", { locked: !paid })}
    ${card("openKolo", "Kolo rovnováhy", koloState, { locked: !paid })}
    ${card("openVzkazy", "Anketa pro blízké", received().length ? `${received().length} ${received().length === 1 ? "vzkaz" : received().length < 5 ? "vzkazy" : "vzkazů"} o Vás` : vzkazy().length ? "Odkaz čeká na odpověď" : "Co o Vás vidí blízcí", { locked: !paid })}
    ${card("openObdobi", "Měsíc a rok", `Měsíc ${t.mE} · rok ${t.yE}`)}
    ${card("openProfile", "Profil a předplatné", paid ? "Předplatné je aktivní" : `${PRICE} měsíčně`)}
    ${card("openDar", "Darovat Numerellu", "Kód na měsíce pro někoho blízkého")}
    ${S.me && S.me.user && S.me.user.admin ? card("openSprava", "Správa", "Lidé, předplatné, náklady") : ""}
  </div>`;
}
