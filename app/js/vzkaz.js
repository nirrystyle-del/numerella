/** The public page of Anketa pro blízké: a close person answers a few questions about the one who sent the link.
    No Telegram, no account; only the token from the link. Standalone, shares the app's styles. */
import { esc } from "./util.js";
import { vzkazFill } from "./texts.js";

const screen = document.getElementById("screen");
const token = new URLSearchParams(location.search).get("t") || "";
const DEMO = location.search.includes("demo=1");

async function post(body) {
  if (DEMO) return demo(body);
  const r = await fetch("/api/vzkaz-public", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, ...body }) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || "Něco se nepovedlo. Zkuste to prosím za chvíli.");
  return data;
}

/** Outside Telegram and without a server the page shows itself with sample texts (content.js loaded on demand). */
const loadContent = () => window.NM_CONTENT ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement("script"); s.src = "content.js"; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
async function demo(body) {
  await loadContent();
  const d = window.NM_CONTENT.vzkaz;
  const fill = t => vzkazFill(t, "Lucie", "z");
  if (body.action === "send") return { sent: true, thanks: fill(d.podekovani), bot: "https://t.me/maticeosudu_bot" };
  return { name: "Lucie", label: "moje máma", answered: false, title: fill(d.titul), intro: fill(d.uvod), optional: fill(d.volitelne), dateNote: fill(d.datum), bot: "https://t.me/maticeosudu_bot",
    questions: d.otazky.map(q => ({ id: q.id, q: fill(q.q), typ: q.typ, tezke: Boolean(q.tezke) })) };
}

const numerella = `<img class="nm-fig vz-fig" src="numerella/pozdrav.png" alt="Numerella" width="640" height="960">`;
const footer = bot => bot ? `<p class="vz-foot">Numerella je aplikace Niny Zakharové. <a href="${esc(bot)}">Vyzkoušet ji můžete tady ›</a></p>` : "";

function fail(message) {
  screen.innerHTML = `<div class="vz-wrap">${numerella}<h1 class="w-title">Tenhle odkaz neplatí</h1><p class="w-sub">${esc(message)}</p></div>`;
}

function form(info) {
  const q = (qn, i) => `<div class="vz-q"><label for="q-${qn.id}"><span class="lbl">${i + 1}${qn.tezke ? " · dobrovolné" : ""}</span>${esc(qn.q)}</label>
    ${qn.typ === "kratke" ? `<input type="text" id="q-${qn.id}" data-q="${qn.id}" maxlength="120" autocomplete="off">` : `<textarea id="q-${qn.id}" data-q="${qn.id}" maxlength="600" rows="3"></textarea>`}</div>`;
  const easy = info.questions.filter(x => !x.tezke), hard = info.questions.filter(x => x.tezke);
  screen.innerHTML = `<div class="vz-wrap">${numerella}
    <div class="lbl">Pro ${esc(info.name || "blízkého člověka")} · ${esc(info.label)}</div>
    <h1 class="w-title">${esc(info.title || "Pár slov od Vás")}</h1>
    <p class="w-sub">${esc(info.intro)}</p>
    <form id="f" class="vz-form">
      ${easy.map((qn) => q(qn, info.questions.indexOf(qn))).join("")}
      <div class="vz-hard"><p class="note">${esc(info.optional)}</p>${hard.map((qn) => q(qn, info.questions.indexOf(qn))).join("")}</div>
      <div class="vz-q"><label for="date"><span class="lbl">Datum narození</span>${esc(info.dateNote)}</label><input type="text" id="date" inputmode="numeric" placeholder="DD.MM.RRRR" autocomplete="off"></div>
      <p class="err" id="err" hidden></p>
      <button class="btn solid" type="submit" id="send">Odeslat</button>
    </form>${footer(info.bot)}</div>`;
  document.getElementById("f").onsubmit = async e => {
    e.preventDefault();
    const answers = {};
    screen.querySelectorAll("[data-q]").forEach(el => { if (el.value.trim()) answers[el.dataset.q] = el.value.trim(); });
    const err = document.getElementById("err"), btn = document.getElementById("send");
    if (Object.keys(answers).length < 2) { err.textContent = "Napište prosím aspoň dvě odpovědi."; err.hidden = false; return; }
    btn.disabled = true; err.hidden = true;
    try {
      const r = await post({ action: "send", answers, date: document.getElementById("date").value.trim() });
      screen.innerHTML = `<div class="vz-wrap"><img class="nm-fig vz-fig" src="numerella/radost.png" alt="Numerella" width="640" height="960"><h1 class="w-title">Odesláno</h1><p class="w-sub">${esc(r.thanks)}</p>${footer(r.bot)}</div>`;
      window.scrollTo(0, 0);
    } catch (ex) { err.textContent = ex.message; err.hidden = false; btn.disabled = false; }
  };
}

(async () => {
  if (!token && !DEMO) return fail("V adrese chybí klíč. Požádejte prosím o nový odkaz.");
  try {
    const info = await post({ action: "info" });
    if (info.answered) {
      screen.innerHTML = `<div class="vz-wrap">${numerella}<h1 class="w-title">Už dorazilo</h1><p class="w-sub">Na tenhle odkaz už odpovědi přišly, děkujeme. ${esc(info.name || "")} si je přečte v aplikaci.</p>${footer(info.bot)}</div>`;
      return;
    }
    form(info);
  } catch (e) { fail(e.message); }
})();
