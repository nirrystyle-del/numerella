/** Měsíc: personal month and year in the same quiet layout as Dnes, details on sub-pages. */
import { S, isActive } from "../state.js";
import { MONTHS } from "../config.js";
import { monthText, yearText, pick, energyName } from "../texts.js";
import { lockBox, backButton, calendar } from "../components.js";
import { esc, paras } from "../util.js";

function parts(t, isMonth) {
  const m = monthText(t.mE), y = yearText(t.yE), mi = t.now.getMonth();
  if (isMonth) return [
    ["penize", "Peníze", () => paras(pick(m.penize, mi + "mp"))],
    ["vztahy", "Vztahy", () => paras(pick(m.vztahy, mi + "mv"))],
    ["telo", "Tělo", () => paras(pick(m.telo, mi + "mt"))],
    ["kalendar", "Kalendář", () => calendar(t)],
    ["cely", "Celý výklad", () => paras(pick(m.hlavni, mi + "mh")) + (m.zamer ? `<p class="day-msg">${esc(pick(m.zamer, "mz"))}</p>` : "")]
  ];
  return [
    ["penize", "Peníze", () => paras(y.penize || "")],
    ["vztahy", "Vztahy", () => paras(y.vztahy || "")],
    ["telo", "Tělo", () => paras(y.telo || "")],
    ["ukoly", "Úkoly roku", () => (y.lekce ? `<ul class="plain">${y.lekce.map(l => `<li>${esc(l)}</li>`).join("")}</ul>` : "")],
    ["cely", "Celý výklad", () => paras(y.hlavni || "")]
  ];
}

export function viewObdobi(t) {
  const isMonth = S.per !== "y";
  const n = isMonth ? t.mE : t.yE, text = isMonth ? monthText(t.mE) : yearText(t.yE);
  const label = isMonth ? `Energie měsíce · ${MONTHS[t.now.getMonth()]}` : `Osobní rok ${t.now.getFullYear()}`;
  const message = isMonth ? pick(text.poselstvi, t.now.getMonth() + "mp") : (text.kratce || "");
  const list = parts(t, isMonth);

  if (S.sub && isActive()) {
    const [key, title, body] = list.find(x => x[0] === S.sub) || list[0];
    const long = key === "cely" || key === "kalendar";
    return (S.mode === "tg" ? "" : backButton()) +
      `<div class="${long ? "" : "part-page"}"><div class="part-head"><div class="lbl">${label}</div><h1 class="hello">${title}</h1></div><div class="part-body ${long ? "long" : ""}">${body()}</div></div>`;
  }

  const seg = `<div class="seg per" role="group" aria-label="Období"><button data-per="m" class="${isMonth ? "on" : ""}" aria-pressed="${isMonth}">Měsíc</button><button data-per="y" class="${isMonth ? "" : "on"}" aria-pressed="${!isMonth}">Rok</button></div>`;
  const head = `<div class="per-b"><div class="lbl">${label}</div><img class="per-sym" src="symbols/svg/${n}.svg" alt=""><div class="num">${n}</div><div class="nm">${esc(text.name || energyName(n))}</div>${message ? `<p class="t">${esc(message)}</p>` : ""}`;
  if (!isActive()) return seg + head + `</div>` + lockBox("Výklad měsíce a roku, kalendář energií na každý den a Vaše úkoly roku jsou v předplatném.");

  const dots = `<div class="dots wrap">${list.filter(p => p[0] !== "cely").map(([k, l]) => `<button class="dot" data-opart="${k}"><i></i>${l}</button>`).join("")}</div>` +
    `<button class="linkish" data-opart="cely">Celý výklad ${isMonth ? "měsíce" : "roku"} ›</button>`;
  const deep = isMonth ? "" : `<button class="linkish" data-act="deepReading">Vaše životní období v hlubokém rozboru ›</button>`;
  return seg + head + dots + deep + `</div>`;
}
