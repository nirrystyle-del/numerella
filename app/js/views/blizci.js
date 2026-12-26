/** Blízcí: up to three close people in the subscription (more can be bought), their matrices next to the user's. */
import { S, isActive } from "../state.js";
import { RELATIONS } from "../config.js";
import { energyName } from "../texts.js";
import { symbol, lockBox, backButton, numerella } from "../components.js";
import { parseDate, matrix } from "../numerology.js";
import { esc } from "../util.js";

export const people = () => (S.me.people || []).filter(p => p.name);
export const slots = () => S.me.slots || { total: 3, free: 3, extra: 0, price: "", canBuy: false };

const relationLabel = r => r.charAt(0).toUpperCase() + r.slice(1);

/** Days until a slot may take another birth date, 0 when free. */
function lockedDays(p) {
  if (!p || !p.lockedUntil) return 0;
  const ms = new Date(p.lockedUntil).getTime() - Date.now();
  return ms > 0 ? Math.ceil(ms / 86400000) : 0;
}

export function viewBlizci(t) {
  const back = S.mode === "tg" ? "" : backButton();
  const head = `<div class="part-head"><h1 class="hello">Blízcí</h1><p class="w-sub">Tři lidé, se kterými žijete. Numerella uvidí jejich matici vedle Vaší a pomůže Vám pochopit, co se mezi Vámi děje.</p></div>`;
  if (!isActive()) return back + head + lockBox("Blízcí lidé a rozbor vztahů s nimi jsou v předplatném.");

  if (S.blizciEdit) return back + viewForm(S.blizciEdit, t);
  if (S.blizciOpen) return back + viewPerson(S.blizciOpen, t);

  const all = S.me.people || [], sl = slots();
  const rows = [];
  for (let slot = 1; slot <= sl.total; slot++) {
    const p = all.find(x => x.slot === slot);
    if (p && p.name) {
      const b = parseDate(p.date), pm = b ? matrix(b) : null;
      const shared = pm ? ["E", "A", "B", "C", "D"].filter(k => [t.mx.E, t.mx.A, t.mx.B, t.mx.C, t.mx.D].includes(pm[k])).map(k => pm[k]) : [];
      rows.push(`<button class="bl-row" data-act="blizciOpen" data-slot="${slot}">${pm ? symbol(pm.E, "md") : ""}<div class="bl-t"><b>${esc(p.name)}</b><small>${esc(relationLabel(p.relation))} · ${esc(p.date)}</small>
        ${pm ? `<span class="bl-e">Mise duše ${pm.E}. ${esc(energyName(pm.E))}${shared.length ? ` · společné: ${[...new Set(shared)].join(", ")}` : ""}</span>` : ""}</div></button>`);
    } else {
      const days = lockedDays(p);
      rows.push(`<button class="bl-row bl-empty" data-act="blizciEdit" data-slot="${slot}" ${days ? "disabled" : ""}><span class="bl-plus">+</span><div class="bl-t"><b>${days ? `Volné za ${days} dní` : "Přidat člověka"}</b><small>${days ? "Místo ještě drží předchozí datum" : "Jméno, kdo to je, datum narození"}</small></div></button>`);
    }
  }
  const hint = people().length ? `<p class="note bl-hint">Zeptejte se Numerelly třeba: „${esc(people()[0].name)} a já: proč se pořád hádáme?“</p>` : "";
  return back + head + `<div class="bl-list">${rows.join("")}</div>${slotControls(all, sl)}${hint}`;
}

/** One close person: who they are, what the joint matrix says between you, and where to go from there. */
function viewPerson(slot, t) {
  const p = (S.me.people || []).find(x => x.slot === slot);
  if (!p || !p.name) return viewForm(slot, t);
  const b = parseDate(p.date), pm = b ? matrix(b) : null;
  const st = S.pary[slot] || {};
  const zones = (st.zones || []).map(z => `<div class="pz"><span class="pz-n">${z.n}</span><div><b>${esc(z.label)}</b><small>${esc(z.name || energyName(z.n))}</small></div></div>`).join("");
  const body = st.loading ? `<div class="loading nm-loading">${numerella("zamysleni", "ld-fig")}<span>Numerella se dívá na Vás dva…</span></div>`
    : st.error ? `<p class="err">${esc(st.error)}</p><div class="row center"><button class="btn ghost" data-act="paryLoad" data-slot="${slot}">Zkusit znovu</button></div>`
    : st.text ? `<div class="pary-text">${st.text.split(/\n{2,}/).map(x => `<p>${esc(x.trim())}</p>`).join("")}</div>` : "";
  const q = `${p.name} a já: co se mezi námi teď děje?`;
  return `<div class="bl-person"><div class="part-head"><h1 class="hello">${esc(p.name)}</h1><p class="w-sub">${esc(relationLabel(p.relation))} · ${esc(p.date)}${pm ? ` · mise duše ${pm.E}. ${esc(energyName(pm.E))}` : ""}</p></div>
    <div class="lbl pary-lbl">Co je mezi Vámi</div>
    ${zones ? `<div class="pz-row">${zones}</div>` : ""}
    ${body}
    <div class="ideas pary-ideas"><button class="idea" data-act="askAbout" data-ask="${esc(q)}">Zeptat se Numerelly na Vás dva</button></div>
    <p class="note pary-more">Tohle je pohled na jedno místo mezi Vámi. Celý Rozbor vztahů ze společné matice dělá Nina ručně. <button class="linkish inline" data-act="relReading">Rozbor vztahů ›</button></p>
    <button class="linkish bl-edit" data-act="blizciEdit" data-slot="${slot}">Upravit jméno nebo datum ›</button></div>`;
}

/** Add or drop a monthly place; both ask once before the card on file is touched. */
function slotControls(all, sl) {
  if (!sl.canBuy) return "";
  const price = sl.price ? ` · ${esc(sl.price)}` : "";
  if (S.slotAsk === "add") return `<div class="card bl-ask"><p>Další místo pro blízkého člověka${sl.price ? ` za ${esc(sl.price)}` : ""} navíc k předplatnému. Zrušit ho můžete kdykoliv.</p>
    <div class="row center"><button class="btn solid" data-act="slotConfirm" data-kind="slot">Přidat</button><button class="linkish" data-act="slotCancel">Zpět</button></div><span id="bmsg" class="note" aria-live="polite"></span></div>`;
  if (S.slotAsk === "remove") return `<div class="card bl-ask"><p>Poslední přidané místo zrušíme a od příštího měsíce ho už neplatíte.</p>
    <div class="row center"><button class="btn solid" data-act="slotConfirm" data-kind="slot_remove">Zrušit místo</button><button class="linkish" data-act="slotCancel">Zpět</button></div><span id="bmsg" class="note" aria-live="polite"></span></div>`;
  const top = all.find(x => x.slot === sl.total);
  const canRemove = (sl.extra || 0) > 0 && !(top && top.name);
  return `<button class="linkish" data-act="slotAsk" data-kind="add">Další místo${price} ›</button>` +
    (canRemove ? `<button class="linkish bl-drop" data-act="slotAsk" data-kind="remove">Zrušit poslední místo ›</button>` : "");
}

function viewForm(slot) {
  const p = (S.me.people || []).find(x => x.slot === slot) || {};
  const days = lockedDays(p);
  return `<div class="part-head"><h1 class="hello">${p.name ? esc(p.name) : "Nový člověk"}</h1>${p.name && days ? `<p class="note">Datum narození půjde změnit za ${days} dní. Jméno a vztah můžete upravit hned.</p>` : ""}</div>
    <div class="card">
      <label for="bn">Jméno</label><input type="text" id="bn" maxlength="40" value="${esc(p.name || "")}" placeholder="Jak mu říkáte">
      <label>Kdo to pro Vás je</label>
      <div class="an-choices bl-rel">${RELATIONS.map(r => `<button class="idea an-choice ${r === (p.relation || "") ? "on" : ""}" data-rel="${r}" aria-pressed="${r === (p.relation || "")}">${esc(relationLabel(r))}</button>`).join("")}</div>
      <label for="bd">Datum narození (DD.MM.RRRR)</label><input type="text" id="bd" inputmode="numeric" placeholder="03.05.1965" value="${esc(p.date || "")}" ${p.name && days ? "readonly" : ""}>
      <div class="row center"><button class="btn solid" data-act="blizciSave" data-slot="${slot}">Uložit</button>${p.name ? `<button class="linkish" data-act="blizciRemove" data-slot="${slot}">Odebrat</button>` : ""}</div>
      <span id="bmsg" class="note" aria-live="polite"></span>
    </div>`;
}

/** Chips with the saved people, used by the Vztahy spread and the chat. */
export function peopleChips(act) {
  const list = people();
  if (!list.length) return "";
  return `<div class="bl-chips">${list.map(p => `<button class="idea" data-act="${act}" data-date="${esc(p.date)}" data-name="${esc(p.name)}">${esc(p.name)}</button>`).join("")}</div>`;
}

export const relationOf = relationLabel;
