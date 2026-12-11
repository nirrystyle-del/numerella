// Builds the context Numerella receives: the user's matrix, today's energies and Nina's own
// texts for the energies that matter for this question. Data files live in ../data
// (copied there by build_backend.py from the content base).
const fs = require("fs");
const path = require("path");
const DATA = path.join(__dirname, "..", "data");

let cache = null;
function data() {
  if (cache) return cache;
  const read = f => JSON.parse(fs.readFileSync(path.join(DATA, f), "utf8"));
  cache = {
    system: fs.readFileSync(path.join(DATA, "numerella_system_cs.md"), "utf8"),
    energies: read("energies.json").energies,   // Nina's women's/men's texts + book
    tarot: read("tarot.json"),                   // card meanings by position
    names: read("names.json")
  };
  return cache;
}

/* Nina's formulas (same as matrixCalculations.js and her Roční prognóza generator) */
function red(n) { while (n > 22) n = String(n).split("").reduce((a, d) => a + +d, 0); return n; }
function reduceE(n) { if (n <= 22) return n; const s = String(n).split("").reduce((a, d) => a + +d, 0); if (s === 22) return 22; return s > 22 ? s - 22 : s; }
function matrix(d, m, y) {
  const A = red(d), B = m, C = red(String(y).split("").reduce((a, x) => a + +x, 0));
  const D = red(A + B + C), E = red(A + B + C + D);
  return { A, B, C, D, E };
}
function forecast(d, m, now = new Date()) {
  const ys = String(now.getFullYear()).split("").reduce((a, x) => a + +x, 0);
  const year = reduceE(d + m + ys);
  const month = reduceE(year + now.getMonth() + 1);
  const day = reduceE(now.getDate() + month);
  return { day, month, year };
}

function energyText(n, sex, max = 2600) {
  const e = data().energies[String(n)] || {};
  let t = (sex === "m" && e.men) ? e.men : (e.women || "");
  t = t.replace(/\n{3,}/g, "\n\n").trim();
  if (t.length > max) t = t.slice(0, max).replace(/\s\S*$/, "") + " …";
  const b = e.book || {};
  const plus = (b.plus || []).slice(0, 6).join("; "), minus = (b.minus || []).slice(0, 6).join("; ");
  return `### Energie ${n}. ${e.name || ""}\n${t}\nPlusy: ${plus}\nMínusy: ${minus}`;
}

function buildContext({ profile, extraEnergies = [], cards = null, kolo = null, partnerDob = null }) {
  const [d, m, y] = [profile.birth_day, profile.birth_month, profile.birth_year].map(Number);
  const mx = matrix(d, m, y), fc = forecast(d, m);
  const N = data().names;
  const nm = n => `${n}. ${N[String(n)] || ""}`;
  const lines = [
    `Jméno: ${profile.display_name || "neuvedeno"}`,
    `Pohlaví: ${profile.sex === "m" ? "muž" : "žena"}`,
    `Datum narození: ${d}. ${m}. ${y}`,
    `Matice: střed ${nm(mx.E)}, den narození ${nm(mx.A)}, talent (měsíc) ${nm(mx.B)}, rok ${nm(mx.C)}, spodní bod ${nm(mx.D)}`,
    `Dnes: energie dne ${nm(fc.day)}, osobní měsíc ${nm(fc.month)}, osobní rok ${nm(fc.year)}`
  ];
  let partner = null;
  if (partnerDob) {
    const p = String(partnerDob).match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
    if (p) { partner = matrix(+p[1], +p[2], +p[3]); lines.push(`Partner: střed ${nm(partner.E)}, den ${nm(partner.A)}, talent ${nm(partner.B)}`); }
  }
  if (cards) {
    lines.push("Vytažené karty:");
    for (const c of cards) {
      const t = (data().tarot[String(c.card)] || {});
      lines.push(`- ${c.positionLabel}: ${nm(c.card)}. Základ výkladu: ${(t.pozice || {})[c.position] || t.obecne || ""}`);
    }
  }
  if (kolo) lines.push("Kolo rovnováhy (0 až 100 %): " + Object.entries(kolo).map(([k, v]) => `${k} ${v} %`).join(", "));

  const want = new Set([mx.E, fc.day, mx.A, mx.B, ...extraEnergies]);
  if (cards) cards.forEach(c => want.add(Number(c.card)));
  if (partner) want.add(partner.E);
  const knowledge = [...want].filter(Boolean).slice(0, 7).map(n => energyText(n, profile.sex)).join("\n\n");

  return { mx, fc, text: `## Údaje o uživateli\n${lines.join("\n")}\n\n## Ninina znalost energií (pouze pro Tebe, necituj)\n${knowledge}` };
}

module.exports = { data, matrix, forecast, buildContext };
