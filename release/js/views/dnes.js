/** Dnes: energy of the day, its parts (money, love, state, matrix) and the chat with Numerella. */
import { S, isActive, limits, limitTotal, profile, store } from "../state.js";
import { DAY_PARTS, DAY_PART_TITLES, CHAT_IDEAS } from "../config.js";
import { dayText, dayLines, pick, energyName, zonesWith, hostText } from "../texts.js";
import { AVATAR, ICONS, lockBox, backButton, matrixChart, symbol } from "../components.js";
import { dayLook } from "../art.js";
import { esc, paras, airy } from "../util.js";
import { QUESTIONS, answeredCount } from "./anketa.js";
import { dnesTeasers } from "./cesta.js";
import { people } from "./blizci.js";
import { days } from "./cesta.js";
import { journeyCard, introCard } from "../intro.js";

export function viewDnes(t) {
  const d = t.dE, text = dayText(d);
  if (S.sub) return viewDayPart(S.sub, t, d, text);
  const lines = dayLines(d, t.key);
  const message = lines ? lines.tema : pick(text.poselstvi, t.key + "pos");
  const lock = isActive() ? "" : ' <span class="lk">🔒</span>';
  const dots = `<div class="dots" role="group" aria-label="Části dne">` +
    DAY_PARTS.map(([k, label]) => `<button class="dot" data-part="${k}" id="p-${k}"><i></i>${label}${lock}</button>`).join("") + `</div>`;
  const ask = isActive() ? `<button class="ask-quiet" data-act="openChat">Zeptat se Numerelly</button>` : "";
  // the first look at today: the number rises, the fan unfolds (once per day on this device)
  const fresh = store.get("dayseen") !== t.key; if (fresh) store.set("dayseen", t.key);
  const share = `<button class="share-q" data-act="shareOpen" aria-expanded="false" aria-controls="shareSheet">Sdílet energii dne</button><div class="share-sheet" id="shareSheet" hidden>
      <button class="idea" data-act="shareStory">Do příběhu v Telegramu</button><button class="idea" data-act="shareSave">Uložit obrázek pro Instagram</button></div>`;
  return `<div class="dayb${fresh ? " fresh" : ""}"><div class="num">${d}</div><div class="nm">${esc(text.name)}</div><p class="t">${esc(message)}</p>${fan(t)}${dots}${introCard("dnes")}${journeyCard(days().length)}${anketaCard("dnes")}${dnesTeasers(t)}${ask}${share}</div>` +
    (isActive() ? "" : `<div style="margin-top:34px">${lockBox("Části dne podle Vaší matice a rozhovor s Numerellou jsou v předplatném.")}</div>`);
}

/** The Numerella tab: the conversation as a screen of its own. */
export function viewChatScreen(t) {
  return `<div class="part-page chat-page"><div class="part-head chat-head">${AVATAR}<h1 class="hello">Numerella</h1></div>${isActive() ? viewChat(t) : lockBox("Rozhovor s Numerellou je v předplatném. Zná Vaši matici, dnešní energii i to, co jí o sobě řeknete.")}</div>`;
}

/** Until the questionnaire is done, Dnes carries a visible invitation; in the chat it stays small. */
function anketaCard(where) {
  const done = answeredCount(), total = QUESTIONS.length;
  if (done >= total || (where === "chat" && done >= 10)) return "";
  if (where === "chat") return `<button class="linkish an-teaser" data-act="anketaOpen">${done === 0 ? "Řekněte mi o sobě víc, budu mluvit přesněji" : `O mně: ${done} z ${total}`} ›</button>`;
  return `<button class="ja-card dnes-an" data-act="anketaOpen"><span class="ja-t">${done === 0 ? "Numerella Vás chce poznat" : "Dokončete, prosím, O mně"}</span><span class="ja-s">${done === 0 ? `${total} otázek, asi 10 minut. Budu pak mluvit přesněji.` : `${done} z ${total} otázek, zbytek kdykoli.`}</span></button>`;
}

/** Three cards: the person's year and month (golden symbols) behind, the day in front. Year and month open the Měsíc tab. */
function fan(t) {
  const look = dayLook(t.dE);
  const day = look.img ? `<img class="fpic" src="${look.img}" alt="">` : symbol(t.dE, "fsym");
  const card = (per, n, label) => `<button class="fcard ${per}" data-act="openPeriod" data-period="${per}" aria-label="${label} ${n}">${symbol(n, "fsym")}<span class="flbl">${label}</span><b>${n}</b></button>`;
  const line = isActive() ? `<p class="spoj wait" id="spoj" aria-live="polite">Ve spojení s Vaším rokem ${t.yE} a měsícem ${t.mE}…</p>` : "";
  return `<div class="fan" aria-label="Rok, měsíc a den">${card("y", t.yE, "Rok")}${card("m", t.mE, "Měsíc")}<div class="fcard d" aria-hidden="true">${day}<span class="flbl">Dnes</span><b>${t.dE}</b></div></div>${line}`;
}

/** Where today's energy stands in the user's matrix, zone by zone. */
export function todayZones(t) {
  const zones = zonesWith(t.mx, t.dE);
  if (!zones.length) return `<p class="part-body zone-host">${esc(hostText())}</p>`;
  return `<div class="zones">${zones.map(z => `<div class="zone"><div class="lbl">${t.dE} ${esc(z.kde)}</div><p class="part-body">${esc(z.dnes)}</p></div>`).join("")}</div>`;
}

function viewDayPart(k, t, d, text) {
  const back = S.mode === "tg" ? "" : backButton("Zpět na Dnes");
  const head = k === "ask"
    ? `<div class="part-head chat-head">${AVATAR}<h1 class="hello">Numerella</h1></div>`
    : `<div class="part-head"><span class="pico">${ICONS[k] || ""}</span><h1 class="hello">${DAY_PART_TITLES[k]}</h1></div>`;
  if (!isActive() && k !== "ask") return back + `<div class="part-page">${head}${lockBox("Tato část dne je v předplatném.")}</div>`;

  switch (k) {
    // short pages sit in the middle of the screen, like a message
    case "penize": return back + `<div class="part-page">${head}<div class="part-body">${airy(pick(text.penize, t.key + "p"))}</div></div>`;
    case "laska": return back + `<div class="part-page">${head}<div class="part-body">${airy(pick(text.vztahy, t.key + "v"))}</div></div>`;
    case "stav": return back + head + viewState(t, d, text);
    case "matice": return back + head + matrixChart(t.mx, { highlight: d, caption: "Zlatě svítí místa, kde dnešní energie stojí ve Vaší matici." }) + todayZones(t);
    case "ask": return back + head + viewChat(t);
    default: return back + head;
  }
}

function viewState(t, d, text) {
  const practice = pick(text.praxe, t.key + "praxe"), lines = dayLines(d, t.key);
  const block = (label, body) => `<div class="card"><div class="lbl">${label}</div><p class="part-body" style="margin:4px 0 0">${esc(body)}</p></div>`;
  return (lines ? block("Pozor na", lines.pozor) + block("Krok dne", lines.krok) : "") +
    `<div class="part-body">${airy(pick(text.telo, t.key + "t"))}</div>
      <p class="day-msg">${esc(pick(text.afirmace, t.key + "af"))}</p>
      ${practice ? `<div class="card"><div class="lbl">Praxe dne</div><h3 class="praxe-t">${esc(practice.nazev)}</h3><div class="part-body">${airy(practice.text)}</div></div>` : ""}`;
}

/* ---------- chat with Numerella ---------- */
export const chatLog = t => store.get("chat-" + t.key, []);
export const saveChat = (t, log) => store.set("chat-" + t.key, log.slice(-10));

/** The pack of extra questions: the line under the counter, and the offer once the day's questions are gone. */
export function packLine() {
  const pk = (S.me && S.me.pack) || {};
  const left = limits().questionsLeft ?? limitTotal("questions");
  if (pk.left > 0) return `<div class="counter pack-line">a ${pk.left} navíc z balíčku${pk.until ? ` do ${new Date(pk.until).toLocaleDateString("cs-CZ")}` : ""}</div>`;
  if (left <= 0 && pk.canBuy) return `<div class="pack-offer"><p>Dnešní tři otázky jsou pryč. Když toho máte na srdci víc, přidám Vám ${pk.questions || 15} otázek na ${pk.days || 30} dní za ${esc(pk.price || "")}. Čerpají se až po těch denních.</p><button class="btn ghost" data-act="packBuy">Přidat ${pk.questions || 15} otázek ›</button></div>`;
  return "";
}

function viewChat(t) {
  const p = profile(), log = chatLog(t);
  const pk = (S.me && S.me.pack) || {};
  const left = (limits().questionsLeft ?? limitTotal("questions")) + (pk.left > 0 ? 1 : 0);   // the pack keeps the composer open
  const hello = `Dobrý den${p.name ? ", " + esc(p.name) : ""}. Znám Vaši matici i dnešní energii ${t.dE}. ${esc(energyName(t.dE))}. Napište mi, co řešíte.`;
  const off = left <= 0 ? "disabled" : "";
  return `<div class="chat" id="chat"><div class="msg-n">${hello}</div>
    ${log.map(m => `<div class="msg-u">${esc(m.q)}</div><div class="msg-n">${paras(m.a)}</div>`).join("")}
    <div id="ans" aria-live="polite"></div></div>
    ${log.length ? "" : `<div class="ideas">${[...CHAT_IDEAS, ...people().slice(0, 2).map(p => `${p.name} a já: co se mezi námi děje?`)].map(q => `<button class="idea" data-q="${esc(q)}">${esc(q)}</button>`).join("")}</div>`}
    ${anketaCard("chat")}
    <div class="composer"><textarea id="q" maxlength="1500" rows="1" placeholder="${left > 0 ? "Napište Numerelle…" : "Další otázky zítra"}" ${off}></textarea><button class="send" data-act="ask" aria-label="Odeslat" ${off}>↑</button></div>
    <div class="counter" id="qLeft" style="text-align:center">${limits().questionsLeft ?? limitTotal("questions")} ze ${limitTotal("questions")} dnes</div><div id="packBox">${packLine()}</div>`;
}
