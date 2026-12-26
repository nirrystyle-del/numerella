/** Večer (the evening line), Moje cesta (the person's days), Nedělní dopis (the Sunday letter) and the energy mosaic. */
import { S, isActive } from "../state.js";
import { energyName } from "../texts.js";
import { symbol, AVATAR, numerella, lockBox, backButton } from "../components.js";
import { esc, paras } from "../util.js";

export const days = () => S.me.days || [];
export const letters = () => S.me.letters || [];
export const todayEntry = t => days().find(d => d.day === t.key) || null;

/** Evening starts at 18:00 on the phone; before that Dnes shows nothing about it. */
export const isEvening = t => t.now.getHours() >= 18;

const MONTHS_GEN = ["ledna", "února", "března", "dubna", "května", "června", "července", "srpna", "září", "října", "listopadu", "prosince"];
const WEEKDAYS = ["neděle", "pondělí", "úterý", "středa", "čtvrtek", "pátek", "sobota"];
const dateLabel = iso => { const d = new Date(iso + "T12:00:00"); return `${WEEKDAYS[d.getDay()]} ${d.getDate()}. ${MONTHS_GEN[d.getMonth()]}`; };

/* ---------- Večer ---------- */
export function viewVecer(t) {
  const back = S.mode === "tg" ? "" : backButton("Zpět na Dnes");
  const entry = todayEntry(t), done = entry && entry.note && !S.vecerEditing;
  return back + `<div class="ve-page">
    <div class="lbl">${esc(dateLabel(t.key))} · energie ${t.dE}</div>
    ${symbol(t.dE, "md")}
    <h1 class="an-question">Jak Vám dnes bylo?</h1>
    ${done
      ? `<p class="ve-note">„${esc(entry.note)}“</p>
         ${entry.reply ? `<div class="msg-n ve-reply">${paras(entry.reply)}</div>` : (isActive() ? "" : `<p class="note">S předplatným Vám k zápisu něco řeknu.</p>`)}
         <button class="linkish" data-act="vecerEdit">Upravit zápis ›</button>`
      : `<textarea id="veNote" class="an-text" rows="2" maxlength="400" placeholder="Jedna věta stačí">${esc((entry && entry.note) || "")}</textarea>
         <button class="btn solid" data-act="vecerSave">Uložit</button>
         <div id="veRes"></div>`}
    <button class="linkish" data-act="openCesta">Moje cesta ›</button>
  </div>`;
}

/* ---------- Moje cesta ---------- */
export function viewCesta(t) {
  const back = S.mode === "tg" ? "" : backButton();
  const list = days().filter(d => d.note || d.reply);
  const lived = new Set(days().map(d => Number(d.energy)));
  const mosaic = `<div class="mosaic" role="group" aria-label="Prožité energie">${Array.from({ length: 22 }, (_, i) => i + 1).map(n =>
    `<button class="mo ${lived.has(n) ? "on" : ""}" data-act="mosaicShow" data-n="${n}" aria-label="${n}. ${esc(energyName(n))}${lived.has(n) ? ", prožito" : ""}">${symbol(n)}</button>`).join("")}</div>
    <div class="counter">${lived.size} z 22 energií prožito s Numerellou</div><div class="mxcap mo-cap" id="moCap"></div>`;
  const letterTeaser = letters().length ? `<button class="linkish" data-act="openDopis">Nedělní dopisy ›</button>` : "";
  // today's line from here too: write it in the evening, read it once it is there
  const te = todayEntry(t);
  const todayBtn = te && te.note ? `<button class="linkish" data-act="openVecer">Dnešní zápis ›</button>`
    : isEvening(t) ? `<button class="btn ghost ce-today" data-act="openVecer">Zapsat dnešní večer</button>` : `<p class="counter">Večer se tu sejdeme: jedna věta o tom, jak Vám dnes bylo.</p>`;
  const rows = list.length
    ? list.map(d => `<div class="ce-day"><div class="ce-head">${symbol(d.energy, "sm")}<span class="lbl">${esc(dateLabel(d.day))} · ${d.energy}. ${esc(energyName(d.energy))}</span></div>
        ${d.note ? `<p class="ce-note">„${esc(d.note)}“</p>` : ""}${d.reply ? `<p class="ce-reply">${esc(d.reply)}</p>` : ""}</div>`).join("")
    : `<p class="w-sub ce-empty">Každý večer jedna věta o tom, jak Vám bylo. Za měsíc tu uvidíte sami sebe.</p>`;
  return back + `<div class="part-head"><h1 class="hello">Moje cesta</h1></div>${mosaic}${todayBtn}${letterTeaser}<div class="ce-list">${rows}</div>`;
}

/* ---------- Nedělní dopis ---------- */
export function viewDopis() {
  const back = S.mode === "tg" ? "" : backButton();
  const head = `<div class="part-head chat-head">${AVATAR}<h1 class="hello">Nedělní dopis</h1></div>`;
  if (!isActive()) return back + head + lockBox("Nedělní dopis od Numerelly je v předplatném: každou neděli večer pár osobních řádků o Vašem týdnu.");
  const current = S.dopis;
  if (current && current.loading) return back + head + `<div class="loading nm-loading">${numerella("zamysleni", "ld-fig")}<span>Numerella píše…</span></div>`;
  const all = letters();
  const open = current && current.text ? current : all[0];
  if (!open) return back + head + `<p class="w-sub" style="text-align:center">První dopis přijde v neděli večer. Do té doby si večer pište, ať má Numerella z čeho vycházet.</p><button class="btn solid" data-act="dopisCheck">Zkusit teď</button>`;
  const others = all.filter(l => l.week_key !== open.week_key);
  return back + head + `<div class="dopis"><div class="lbl">Týden ${esc(open.week_key.replace(/^\d+-W/, ""))}</div><div class="dopis-text">${paras(open.text)}</div></div>` +
    (others.length ? `<div class="lbl" style="margin-top:20px">Starší dopisy</div>` + others.map(l => `<button class="linkish" data-act="dopisOpen" data-week="${esc(l.week_key)}">Týden ${esc(l.week_key.replace(/^\d+-W/, ""))} ›</button>`).join("") : "");
}

/** Quiet lines on Dnes: the evening question after 18:00, the Sunday letter when it is ready. */
export function dnesTeasers(t) {
  const out = [];
  const entry = todayEntry(t);
  // the invitations (evening line, a letter waiting) live in the one card under the day; here only what is already there
  if (entry && entry.note) out.push(`<button class="linkish an-teaser" data-act="openVecer">Dnešní zápis ›</button>`);
  if (S.me.letterWeek && isActive() && letters().some(l => l.week_key === S.me.letterWeek)) out.push(`<button class="linkish an-teaser" data-act="openDopis">Nedělní dopis ›</button>`);
  return out.join("");
}
