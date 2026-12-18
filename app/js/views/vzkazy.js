/** Anketa pro blízké inside the app: make a link for someone close, see what they wrote, hide what hurts. */
import { S, isActive, profile } from "../state.js";
import { C, vzkazFill } from "../texts.js";
import { esc, paras } from "../util.js";
import { backButton, lockBox } from "../components.js";

export const vzkazy = () => S.me.vzkazy || [];
export const received = () => vzkazy().filter(v => v.answered_at);
const QUESTIONS = () => (C.vzkaz && C.vzkaz.otazky) || [];
const questionText = id => { const q = QUESTIONS().find(x => x.id === id), p = profile() || {}; return q ? vzkazFill(q.q, (p.name || "").split(/\s+/)[0], p.sex) : id; };
const isHard = id => Boolean((QUESTIONS().find(x => x.id === id) || {}).tezke);
const when = iso => new Date(iso).toLocaleDateString("cs-CZ");

function answerCard(v) {
  if (v.hidden) return `<div class="card vz-card hidden"><div class="vz-head"><b>${esc(v.label)}</b><span class="note">${when(v.answered_at)}</span></div><p class="note">Skryto.</p><button class="linkish" data-act="vzkazShow" data-id="${v.id}">Zobrazit znovu ›</button></div>`;
  const a = v.answers || {};
  const easy = Object.entries(a).filter(([id]) => !isHard(id)), hard = Object.entries(a).filter(([id]) => isHard(id));
  const open = S.vzkazHard === v.id;
  const block = ([id, text]) => `<div class="vz-a"><div class="lbl">${esc(questionText(id))}</div>${paras(text)}</div>`;
  return `<div class="card vz-card"><div class="vz-head"><b>${esc(v.label)}</b><span class="note">${when(v.answered_at)}</span></div>
    ${easy.map(block).join("")}
    ${hard.length ? (open ? `<div class="vz-hardbox">${hard.map(block).join("")}</div>` : `<button class="linkish" data-act="vzkazHard" data-id="${v.id}">Chcete si přečíst i to těžší? ›</button>`) : ""}
    ${v.date ? `<p class="note">Nechal(a) Vám i datum narození, ${esc(v.date)}, můžete si tohoto člověka přidat mezi Blízké.</p>` : ""}
    <button class="linkish vz-hide" data-act="vzkazHide" data-id="${v.id}">Skrýt tento vzkaz</button></div>`;
}

function linkRow(v) {
  return `<div class="vz-link"><div><b>${esc(v.label)}</b><span class="note"> · čeká na odpověď od ${when(v.created_at)}</span></div>
    <div class="vz-link-b"><button class="linkish" data-act="vzkazCopy" data-url="${esc(v.url)}">Zkopírovat odkaz</button><button class="linkish" data-act="vzkazShare" data-url="${esc(v.url)}" data-label="${esc(v.label)}">Poslat</button><button class="linkish" data-act="vzkazDelete" data-id="${v.id}">Smazat</button></div></div>`;
}

export function viewVzkazy() {
  const back = S.mode === "tg" ? "" : backButton();
  const head = `<div class="part-head"><h1 class="hello">Anketa pro blízké</h1></div>`;
  if (!isActive()) return back + head + `<p class="w-sub">Pošlete blízkému člověku odkaz a on Vám napíše pár slov o Vás: co na Vás vidí, co podceňujete, co Vám přeje. Numerella to bude mít na paměti.</p>` + lockBox("Anketa pro blízké je v předplatném.");
  const pending = vzkazy().filter(v => !v.answered_at), got = received();
  return back + head + `
    <p class="w-sub">Jako anketa ze školy, kterou jste si posílali mezi sebou. Pošlete odkaz někomu, kdo Vás zná, a dostanete pár slov o sobě jeho očima. Vidíte je jen Vy.</p>
    <div class="card vz-new"><label for="vzLabel">Pro koho odkaz je</label>
      <input type="text" id="vzLabel" maxlength="40" placeholder="moje máma, můj přítel, kamarádka Petra" value="${esc(S.vzkazLabel || "")}">
      <button class="btn" data-act="vzkazCreate">Vytvořit odkaz</button><span id="vzMsg" class="note" aria-live="polite"></span></div>
    ${pending.length ? `<h2 class="sec-title">Čekají na odpověď</h2>${pending.map(linkRow).join("")}` : ""}
    ${got.length ? `<h2 class="sec-title">Co o Vás napsali</h2>${got.map(answerCard).join("")}` : `<p class="note" style="margin-top:18px">Zatím žádná odpověď. Až někdo odpoví, objeví se tady a Numerella o tom bude vědět.</p>`}`;
}
