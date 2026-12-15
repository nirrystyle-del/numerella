/** "O mně": 50 questions about the person, one per screen. Answers go to the server and into Numerella's context. */
import { S, profile, store } from "../state.js";
import { C } from "../texts.js";
import { OCTA, backButton } from "../components.js";
import { esc } from "../util.js";

const A = C.anketa || { casti: [], uvod: "", hotovo: "" };

/** Flat list of questions with their part. */
export const QUESTIONS = A.casti.flatMap(part => part.otazky.map(q => ({ ...q, part: part.nazev })));
const byId = Object.fromEntries(QUESTIONS.map(q => [q.id, q]));

/** "{m|z}" markers -> the form for the person's sex. */
const gendered = text => String(text).replace(/\{([^|}]*)\|([^}]*)\}/g, (_, m, z) => (profile().sex === "m" ? m : z));
export const choiceLabel = gendered;

export const answers = () => (S.mode === "tg" ? (S.me.anketa || {}) : store.get("demo-anketa", {}));
export const answeredCount = () => QUESTIONS.filter(q => answers()[q.id]).length;

/** Index of the first unanswered question, or 0 when everything is answered. */
export function nextUnanswered() {
  const a = answers();
  const i = QUESTIONS.findIndex(q => !a[q.id]);
  return i < 0 ? 0 : i;
}

export function viewAnketa() {
  const total = QUESTIONS.length, done = answeredCount();
  const back = S.mode === "tg" ? "" : backButton();

  if (S.anketaAt == null) {
    // intro / overview
    const all = done === total;
    return back + `<div class="an-intro">${OCTA}<h1 class="hello">O mně</h1>
      <p class="w-sub">${esc(all ? A.hotovo : A.uvod)}</p>
      <div class="an-progress"><i style="width:${Math.round(done / total * 100)}%"></i></div>
      <div class="counter">${done} z ${total}</div>
      <button class="btn solid" data-act="anketaStart">${done === 0 ? "Začít" : all ? "Projít znovu" : "Pokračovat"}</button>
      ${done ? `<button class="linkish" data-act="anketaList">Moje odpovědi ›</button>` : ""}</div>`;
  }

  if (S.anketaAt === "list") {
    const a = answers();
    return back + `<div class="an-list"><h1 class="hello">Moje odpovědi</h1>` +
      A.casti.map(part => `<div class="lbl an-part">${esc(part.nazev)}</div>` + part.otazky.map(q =>
        `<button class="an-row" data-act="anketaGo" data-i="${QUESTIONS.findIndex(x => x.id === q.id)}"><span class="an-q">${esc(gendered(q.q))}</span><span class="an-a">${a[q.id] ? esc(a[q.id]) : "…"}</span></button>`).join("")).join("") +
      `</div>`;
  }

  const i = Math.min(Math.max(0, S.anketaAt), total - 1), q = QUESTIONS[i], value = answers()[q.id] || "";
  const field = q.typ === "volba"
    ? `<div class="an-choices">${q.moznosti.map(o => { const label = gendered(o); return `<button class="idea an-choice ${label === value ? "on" : ""}" data-act="anketaChoose" data-v="${esc(label)}" aria-pressed="${label === value}">${esc(label)}</button>`; }).join("")}</div>`
    : `<textarea id="anAnswer" class="an-text" rows="3" maxlength="300" placeholder="${esc(q.napoveda || "Napište to po svém")}">${esc(value)}</textarea>`;
  return back + `<div class="an-page">
    <div class="an-progress"><i style="width:${Math.round(i / total * 100)}%"></i></div>
    <div class="lbl">${esc(q.part)} · ${i + 1} z ${total}</div>
    <h1 class="an-question">${esc(gendered(q.q))}</h1>
    ${field}
    <div class="an-nav">
      <button class="linkish" data-act="anketaPrev" ${i === 0 ? "disabled" : ""}>‹ Zpět</button>
      ${q.typ === "volba" ? `<button class="linkish" data-act="anketaSkip">Přeskočit ›</button>` : `<button class="btn solid" data-act="anketaNext">${i === total - 1 ? "Hotovo" : "Dál"}</button>`}
    </div>
    ${q.typ === "volba" ? "" : `<button class="linkish an-skip" data-act="anketaSkip">Přeskočit</button>`}
  </div>`;
}

/** Short invitation shown on the Matice tab and in the chat while the questionnaire is not complete. */
export function anketaTeaser(where) {
  const done = answeredCount(), total = QUESTIONS.length;
  if (where === "chat" && done >= 10) return "";
  const text = done === 0 ? "Řekněte mi o sobě víc, budu mluvit přesněji" : done === total ? "O mně: hotovo" : `O mně: ${done} z ${total}`;
  return `<button class="linkish an-teaser" data-act="anketaOpen">${text} ›</button>`;
}

export const questionAt = i => QUESTIONS[i];
export const questionById = id => byId[id];
