// Nina's library for Numerella: the texts of her paid readings, read through her own generators
// (lib/gen, unchanged copies). For one question we pick the shelves that fit the topic and the
// person's matrix, trim them to a budget, and hand them to Numerella as the base of her answer.
// She takes one precise thought and one step from them, never the whole reading (system prompt).
// Static requires on purpose: Vercel traces them into the function bundle.
const matrixCalc = require("./gen/matrix/calculations/matrixCalculations");
const rodCalc = require("./gen/rod/calculations/matrixCalculations");
const vztahCalc = require("./gen/vztah/calculations/matrixCalculations");
const MATRIX = {
  karmicTails: require("./gen/matrix/data/karmicTails"), lifeScenario: require("./gen/matrix/data/lifeScenario"),
  communication: require("./gen/matrix/data/communication"), personalQualities: require("./gen/matrix/data/personalQualities"),
  talents: require("./gen/matrix/data/talents"), purpose: require("./gen/matrix/data/purpose"),
  financialChannel: require("./gen/matrix/data/financialChannel"), financialFlow: require("./gen/matrix/data/financialFlow"),
  relationshipChannel: require("./gen/matrix/data/relationshipChannel"), idealPartner: require("./gen/matrix/data/idealPartner"),
  sexualityProgram: require("./gen/matrix/data/sexualityProgram"), lifeGuide: require("./gen/matrix/data/lifeGuide"),
  health: require("./gen/matrix/data/health"), programs: require("./gen/matrix/data/programs")
};
const ROD = {
  hlavniUkolyPredku: require("./gen/rod/data/hlavniUkolyPredku"), zashtVuciRodicum: require("./gen/rod/data/zashtVuciRodicum"),
  rodoveProgramyProMuze: require("./gen/rod/data/rodoveProgramyProMuze"), rodoveProgramyProZenu: require("./gen/rod/data/rodoveProgramyProZenu"),
  rodoveTalenty: require("./gen/rod/data/rodoveTalenty"), deti: require("./gen/rod/data/deti")
};
const M = f => MATRIX[f];
const R = f => ROD[f];
const relTexts = require("./gen/vztah/data/relationshipTexts");
const samePair = require("./gen/vztah/data/relationshipTexts/samePair");

const strip = h => String(h || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const clean = t => String(t || "").replace(/\*\*/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
const cut = (t, max) => { t = clean(t); return t.length > max ? t.slice(0, max).replace(/\s\S*$/, "") + " …" : t; };
const dateStr = p => `${String(p.birth_day).padStart(2, "0")}.${String(p.birth_month).padStart(2, "0")}.${p.birth_year}`;
const genderOf = p => (p.sex === "m" ? "male" : "female");

/* ---------- the personal shelves ---------- */

/** Every shelf of one person's reading as plain text sections: { id, title, text, energies } */
function personalShelves(profile) {
  const date = dateStr(profile), g = genderOf(profile);
  const m = matrixCalc.calculateMatrix(date);
  const rm = rodCalc.calculateMatrix(date);
  const out = [];
  const add = (id, title, text, extra = {}) => { text = clean(text); if (text) out.push({ id, title, text, ...extra }); };

  try { const kt = M("karmicTails").findKarmicTail(m); if (kt && kt.item) add("karmicky_ocas", `Karmický ocas: ${kt.item.title}`, kt.item.text, { key: kt.key }); } catch (e) { warn("karmicTails", e); }
  try { const ls = M("lifeScenario").findLifeScenario(m); if (ls && ls.item) add("scenar", `Životní scénář: ${ls.item.title}`, ls.item.text, { key: ls.key }); } catch (e) { warn("lifeScenario", e); }
  try { for (const c of M("communication").findCommunication(m, g) || []) add("komunikace", c.title, c.text, { energy: c.energy }); } catch (e) { warn("communication", e); }
  try { for (const q of M("personalQualities").findPersonalQualities(m, g) || []) for (const it of q.items || []) add("vlastnosti", `${q.title} (${q.energy})`, it.text, { energy: q.energy }); } catch (e) { warn("personalQualities", e); }
  try { for (const t of M("talents").findTalents(m) || []) add("talenty", `${t.label} (${t.energy})`, t.text, { energy: t.energy }); } catch (e) { warn("talents", e); }
  try { for (const p of M("purpose").getPurposeItems(m, g) || []) { const v = (p.variants || []).find(x => x.gender === g) || (p.variants || [])[0]; if (v) add("poslani", `${p.label} (${p.energy})`, v.text, { energy: p.energy }); } } catch (e) { warn("purpose", e); }
  try { for (const f of M("financialChannel").getFinancialChannelItems(m, g) || []) add("penize", `${f.label} (${f.energy})`, f.text, { energy: f.energy }); } catch (e) { warn("financialChannel", e); }
  try { add("penize_tok", "Finanční tok", strip(M("financialFlow").renderFinancialFlowHTML(m)).replace(/^Finanční tok\s*/, "")); } catch (e) { warn("financialFlow", e); }
  try { add("vztahovy_kanal", "Vztahový kanál", strip(M("relationshipChannel").renderRelationshipChannelHTML(m, g)).replace(/^Vztahový kanál\s*/, "")); } catch (e) { warn("relationshipChannel", e); }
  try {
    const ip = M("idealPartner").buildIdealPartnerData(m, g);
    if (ip) add("partner", `Ideální partner (energie ${(ip.energies || []).join(", ")})`, `Plus: ${(ip.plusParts || []).join(" ")}\nMínus: ${(ip.minusParts || []).join(" ")}\n${ip.harmonyText || ""}`);
  } catch (e) { warn("idealPartner", e); }
  try { const s = M("sexualityProgram").findSexualityProgram(m); if (s && s.item) add("sexualita", `Program sexuality: ${s.item.title}`, s.item.text, { key: s.key }); } catch (e) { warn("sexualityProgram", e); }
  try { for (const l of M("lifeGuide").getLifeGuideItems(m) || []) add("pruvodce", `${l.label} (${l.energy})`, l.text, { energy: l.energy }); } catch (e) { warn("lifeGuide", e); }
  try { add("zdravi", "Zdraví (mapa čaker)", strip(M("health").renderHealthHTML(m)).replace(/^Zdraví\s*/, "")); } catch (e) { warn("health", e); }

  // programs: deduplicated by key, names always, texts on demand
  let programs = [];
  try {
    const seen = new Set();
    for (const p of M("programs").findPrograms(m) || []) { if (seen.has(p.key)) continue; seen.add(p.key); programs.push({ key: p.key, name: p.name, text: clean(p.text) }); }
  } catch (e) { warn("programs", e); }

  // the rod: tasks, resentment, rod programs, talents, children
  try { const t = R("hlavniUkolyPredku").findAncestralTasks(rm, rodCalc.reduceNumber) || {}; for (const line of ["female", "male"]) for (const x of t[line] || []) add("rod_ukoly", `Hlavní úkol od předků, ${line === "female" ? "matčina" : "otcova"} linie (${x.energy})`, x.text, { energy: x.energy }); } catch (e) { warn("hlavniUkolyPredku", e); }
  try { for (const x of R("zashtVuciRodicum").findParentsResentment(rm) || []) add("rod_krivda", `Zášť vůči rodičům (${x.energy})`, x.text, { energy: x.energy }); } catch (e) { warn("zashtVuciRodicum", e); }
  try {
    const rp = (g === "male" ? R("rodoveProgramyProMuze").findAncestralProgramsMan(rm) : R("rodoveProgramyProZenu").findAncestralProgramsWoman(rm)) || {};
    for (const line of ["male", "female"]) for (const x of rp[line] || []) add("rod_programy", `Rodový program, ${line === "male" ? "mužská" : "ženská"} linie (${x.energy})`, x.text, { energy: x.energy });
  } catch (e) { warn("rodovePrograms", e); }
  try { const t = R("rodoveTalenty").findAncestralTalents(rm) || {}; for (const line of ["maternal", "paternal"]) for (const x of t[line] || []) add("rod_talenty", `Rodový talent, ${line === "maternal" ? "matčina" : "otcova"} linie (${x.energy})`, x.text, { energy: x.energy }); } catch (e) { warn("rodoveTalenty", e); }
  try { for (const x of R("deti").findChildren(rm) || []) add("deti", `Vy a děti (${x.energy})`, x.text, { energy: x.energy }); } catch (e) { warn("deti", e); }

  return { shelves: out, programs, matrix: m };
}

/* ---------- a pair: the person and one close person ---------- */

const PAIR_KEYS = ["meetingReason", "relationshipProblems", "comfortZone", "breakupTrigger", "harmonicAdvice", "relationshipRules", "karmicEnergies", "attraction", "missing", "negativeRelationshipFinance", "adaptation", "resource", "publicExpression"];
const PAIR_TITLES = {
  meetingReason: "Proč jste se potkali", relationshipProblems: "Problémy ve vztahu", comfortZone: "Zóna komfortu", breakupTrigger: "Co může vztah rozbít",
  harmonicAdvice: "Rada pro harmonii", relationshipRules: "Pravidla vztahu", karmicEnergies: "Karmické energie páru", attraction: "Přitažlivost",
  missing: "Co ve vztahu chybí", negativeRelationshipFinance: "Peníze ve vztahu v mínusu", adaptation: "Jak se k sobě přizpůsobit", resource: "Zdroj páru", publicExpression: "Jak působíte navenek"
};

function lookup(key, energy, gender) {
  const dict = relTexts[key]; if (!dict || !dict.entries) return "";
  if (typeof gender === "string" && gender.startsWith("same-")) {
    const own = samePair[key] && samePair[key][gender.slice(5)] && samePair[key][gender.slice(5)][energy];
    if (own) return own;
    const base = dict.entries[energy]; return (base && (base.common || base.woman || base.man)) || "";
  }
  const item = dict.entries[energy]; return (item && (item[gender] || item.common)) || "";
}

/** Shelves for the person and one close person (a partner, a parent, a friend). */
function pairShelves(profile, person) {
  const c = vztahCalc.calculateCompatibility(dateStr(profile), dateStr(person));
  const z = c.zones || {}, out = [];
  const g = profile.sex === "m" ? "man" : "woman";
  const add = (key, energies) => {
    const list = (Array.isArray(energies) ? energies : [energies]).filter(Boolean);
    const seen = new Set();
    for (const e of list) {
      const n = typeof e === "object" ? e : Number(e); if (seen.has(n)) continue; seen.add(n);
      const text = clean(lookup(key, n, g)); if (text) out.push({ id: "par_" + key, title: `${PAIR_TITLES[key] || key} (${n})`, text, energy: n });
    }
  };
  for (const key of PAIR_KEYS) {
    const v = z[key]; if (v == null) continue;
    if (key === "karmicEnergies") add(key, v.energies); else if (key === "attraction" || key === "missing") add(key, [v[g]]); else add(key, v);
  }
  return { shelves: out, pair: c };
}

/* ---------- picking what fits the question ---------- */

const TOPICS = [
  { id: "penize", words: ["peníz", "penez", "finan", "plat", "dluh", "hypot", "práce", "prace", "pracov", "kariér", "karier", "podnik", "byznys", "business", "výděl", "vydel", "bohat", "chud", "koup", "prodej", "úspěch", "uspech", "firma", "zákaz", "klient"], shelves: ["penize", "penize_tok", "poslani", "talenty"] },
  { id: "vztahy", words: ["vztah", "partner", "muž", "muz", "žen", "zen", "lásk", "lask", "manžel", "manzel", "přítel", "pritel", "rozchod", "rozvod", "sex", "intim", "randě", "rande", "zamilov", "žárl", "zarl", "nevěr", "never", "svatb", "samot", "sám", "sama", "ex "], shelves: ["vztahovy_kanal", "partner", "sexualita", "komunikace"] },
  { id: "rod", words: ["rod", "máma", "mámu", "mámě", "mámou", "mamk", "mama", "matk", "mamin", "křivd", "krivd", "předk", "predk", "táta", "tata", "otec", "otc", "tatín", "rodič", "rodic", "babič", "babic", "děd", "ded", "dít", "dit", "dcer", "syn", "sourozen", "bratr", "sestr", "rodin"], shelves: ["rod_ukoly", "rod_krivda", "rod_programy", "rod_talenty", "deti"] },
  { id: "poslani", words: ["smysl", "poslán", "poslan", "účel", "ucel", "misi", "cest", "směr", "smer", "talent", "seberealiz", "co mám dělat", "kam", "povolán", "povolan"], shelves: ["poslani", "talenty", "pruvodce"] },
  { id: "zdravi", words: ["zdrav", "nemoc", "tělo", "telo", "únav", "unav", "spán", "span", "bolest", "energi", "vyhoř", "vyhor", "stres", "úzkost", "uzkost", "panik", "strach"], shelves: ["zdravi", "vlastnosti", "pruvodce"] },
  { id: "ja", words: ["sebe", "sebevěd", "seboved", "hodnot", "nevěřím", "neverim", "nezvlád", "nezvlad", "proč", "proc", "pořád", "porad", "opakuj", "stále", "stale", "zase", "vzorec", "scénář", "scenar", "karm"], shelves: ["scenar", "karmicky_ocas", "vlastnosti", "komunikace"] }
];
const DEFAULT_SHELVES = ["scenar", "karmicky_ocas", "vlastnosti", "poslani"];

const norm = s => String(s || "").toLowerCase();
function topicsOf(question) {
  const q = norm(question);
  return TOPICS.filter(t => t.words.some(w => q.includes(w))).map(t => t.id);
}

/** Programs whose text shares the most words with the question (simple overlap), the first `n`. */
function programsFor(question, programs, n = 2) {
  const words = [...new Set(norm(question).split(/[^a-záčďéěíňóřšťúůýž]+/i).filter(w => w.length > 3))];
  if (!words.length || !programs.length) return programs.slice(0, 0);
  const scored = programs.map(p => ({ p, score: words.reduce((s, w) => s + (norm(p.text).includes(w) ? 1 : 0), 0) }))
    .filter(x => x.score > 0).sort((a, b) => b.score - a.score);
  return scored.slice(0, n).map(x => x.p);
}

/**
 * The knowledge block for one question: the shelves of the matching topics (or the default ones),
 * the programs that fit, and always a short index of what the reading holds, within `budget` chars.
 */
function select({ profile, question = "", person = null, budget = 9000 }) {
  const personal = personalShelves(profile);
  const topics = topicsOf(question);
  const wanted = topics.length ? [...new Set(topics.flatMap(id => TOPICS.find(t => t.id === id).shelves))] : DEFAULT_SHELVES;
  let shelves = wanted.flatMap(id => personal.shelves.filter(s => s.id === id)).slice(0, 10);
  if (person) {
    try { shelves = [...pairShelves(profile, person).shelves.filter(s => ["par_meetingReason", "par_relationshipProblems", "par_comfortZone", "par_harmonicAdvice", "par_breakupTrigger", "par_missing"].includes(s.id)), ...shelves]; } catch (e) { warn("pair", e); }
  }
  const programs = programsFor(question, personal.programs, 2);

  const index = [
    `Programy v matici (${personal.programs.length}): ${personal.programs.map(p => p.name).join("; ") || "žádné"}`,
    ...personal.shelves.filter(s => ["karmicky_ocas", "scenar", "sexualita"].includes(s.id)).map(s => s.title)
  ].join("\n");

  const perShelf = Math.max(900, Math.floor((budget - index.length - 400) / Math.max(1, shelves.length + programs.length)));
  const parts = [];
  let used = index.length;
  for (const s of shelves) { const t = `### ${s.title}\n${cut(s.text, perShelf)}`; if (used + t.length > budget) break; parts.push(t); used += t.length; }
  for (const p of programs) { const t = `### Program ${p.name} (${p.key})\n${cut(p.text, perShelf)}`; if (used + t.length > budget) break; parts.push(t); used += t.length; }

  return { topics, text: `## Co Nina v rozboru této osoby vidí (jen pro Tebe, necituj a nečti celé)\n${index}\n\n${parts.join("\n\n")}`, shelves: shelves.map(s => s.id), programs: programs.map(p => p.key) };
}

function warn(where, e) { console.warn(`library ${where}: ${e && e.message}`); }

module.exports = { personalShelves, pairShelves, select, topicsOf, programsFor, TOPICS };
