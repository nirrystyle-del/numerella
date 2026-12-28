// Já → Správa: Nina's overview of the app. Only for ids the server treats as admin (S.me.user.admin).
import { S } from "../state.js";
import { esc } from "../util.js";
import { backButton } from "../components.js";

const n = v => Number(v || 0).toLocaleString("cs-CZ");
const kindName = { guide: "Numerella (otázky)", spread: "Rozklady", kolo: "Kolo rovnováhy", vecer: "Večer", letter: "Nedělní dopisy", spojeni: "Spojení dne", pary: "Co je mezi Vámi" };

function costTable(c) {
  if (!c || !c.lines.length) return `<p class="note">Zatím žádná volání.</p>`;
  return `<table class="sp-tbl"><thead><tr><th>Část</th><th>Model</th><th>Volání</th><th>Kč</th></tr></thead><tbody>
    ${c.lines.map(l => `<tr><td>${esc(kindName[l.kind] || l.kind)}</td><td>${esc(String(l.model).replace("claude-", ""))}</td><td>${n(l.calls)}</td><td>${n(Math.round(l.usd * (c.czkPerUsd || 23)))}</td></tr>`).join("")}
    </tbody></table>`;
}

export function viewSprava() {
  const a = S.sprava || {};
  const back = S.mode === "tg" ? "" : backButton();
  if (a.loading) return `${back}<div class="part-head"><h1 class="hello">Správa</h1></div><p class="note">Načítám přehled…</p>`;
  if (a.error) return `${back}<div class="part-head"><h1 class="hello">Správa</h1></div><p class="err">${esc(a.error)}</p><div class="row center"><button class="btn ghost" data-act="spravaLoad">Zkusit znovu</button></div>`;
  if (!a.users) return `${back}<div class="part-head"><h1 class="hello">Správa</h1></div>`;
  const c7 = { ...a.costs.week, czkPerUsd: a.costs.czkPerUsd }, c30 = { ...a.costs.month, czkPerUsd: a.costs.czkPerUsd };
  const tile = (v, l) => `<div class="sp-tile"><b>${n(v)}</b><small>${esc(l)}</small></div>`;
  return `${back}<div class="part-head"><h1 class="hello">Správa</h1><p class="w-sub">Stav k ${new Date(a.at).toLocaleString("cs-CZ", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" })}</p></div>
    <div class="lbl">Lidé</div>
    <div class="sp-grid">${tile(a.users.total, "s maticí")}${tile(a.subs.active, "platí")}${tile(a.users.new7, "nových za 7 dní")}${tile(a.users.new30, "nových za 30 dní")}${tile(a.users.email, "přes e-mail")}${tile(a.week.packs30, "balíčků za 30 dní")}</div>
    <div class="lbl">Tento týden</div>
    <div class="sp-grid">${tile(a.week.questions, "otázek Numerelle")}${tile(a.week.spreads, "rozkladů")}${tile(a.week.notes, "večerních zápisů")}${tile(a.week.letters, "nedělních dopisů")}</div>
    <div class="lbl">Claude za 7 dní: ${n(c7.czk)} Kč</div>
    ${costTable(c7)}
    <div class="lbl">Claude za 30 dní: ${n(c30.czk)} Kč${a.subs.active ? ` · ${n(a.subs.perUserCzk30)} Kč na platícího` : ""}</div>
    ${costTable(c30)}
    <p class="note">Ceny jsou odhad z počtu tokenů podle ceníku v nastavení (CLAUDE_PRICES_JSON, kurz ${esc(String(a.costs.czkPerUsd))} Kč/$). Přesnou částku ukazuje console.anthropic.com.</p>
    <div class="row center"><button class="btn ghost" data-act="spravaLoad">Obnovit</button></div>`;
}
