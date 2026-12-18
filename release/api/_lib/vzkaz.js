// Anketa pro blízké: the questions, the public shape of a link, and the text block for Numerella.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const DATA = path.join(__dirname, "..", "_data");
let cache = null;
const data = () => cache || (cache = JSON.parse(fs.readFileSync(path.join(DATA, "vzkaz.json"), "utf8")));
const QUESTIONS = () => data().otazky;

const MAX_LINKS_OPEN = 10;       // unanswered links at once
const MAX_ANSWER = 600;          // chars per answer
const MAX_LABEL = 40;

const newToken = () => crypto.randomBytes(18).toString("base64url");
const firstName = s => String(s || "").trim().split(/\s+/)[0] || "";
const FORMS = {
  z: { na: "na ni", "3p": "jí", "7p": "ní", sam: "sama", mel: "měla", mohl: "mohla", byl: "byla", cela: "celá ona", pozadal: "Požádala" },
  m: { na: "na něj", "3p": "mu", "7p": "ním", sam: "sám", mel: "měl", mohl: "mohl", byl: "byl", cela: "celý on", pozadal: "Požádal" }
};
/** Fill the placeholders with the person's first name and the word forms of their sex. */
function fill(t, name, sex) {
  const f = FORMS[sex === "m" ? "m" : "z"];
  return String(t || "").replace(/\{(\w+)\}/g, (m, k) => k === "jmeno" ? (name || "tento člověk") : (f[k] != null ? f[k] : m));
}

/** Clean answers coming from the public page: known ids only, trimmed, capped. */
function cleanAnswers(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  for (const qn of QUESTIONS()) {
    const v = raw[qn.id];
    if (typeof v !== "string") continue;
    const t = v.replace(/\s+/g, " ").trim().slice(0, MAX_ANSWER);
    if (t) out[qn.id] = t;
  }
  return out;
}
const cleanLabel = s => String(s || "").replace(/\s+/g, " ").trim().slice(0, MAX_LABEL);

/** What the app shows: the link rows with answers (hidden ones keep only id, label and hidden). */
function rowsOut(rows, appUrl) {
  return rows.map(r => ({
    id: r.id, label: r.label, created_at: r.created_at, answered_at: r.answered_at || null, hidden: Boolean(r.hidden),
    url: r.answered_at ? null : `${appUrl}/vzkaz.html?t=${encodeURIComponent(r.token)}`,
    answers: r.answered_at && !r.hidden ? (r.answers || {}) : null,
    date: r.birth_day ? `${String(r.birth_day).padStart(2, "0")}.${String(r.birth_month).padStart(2, "0")}.${r.birth_year}` : null
  }));
}

/** The block Numerella reads: who wrote what, hidden ones left out, within a budget. */
function contextBlock(rows, budget = 1800, name = "", sex = "z") {
  const answered = (rows || []).filter(r => r.answered_at && !r.hidden && r.answers && Object.keys(r.answers).length);
  if (!answered.length) return "";
  const byId = Object.fromEntries(QUESTIONS().map(qn => [qn.id, qn]));
  const lines = [];
  let used = 0;
  for (const r of answered) {
    const parts = Object.entries(r.answers).filter(([id]) => byId[id]).map(([id, v]) => `${fill(byId[id].q, name, sex).replace(/\?$/, "")}: ${v}`);
    const line = `- ${r.label}: ${parts.join(" | ")}`;
    if (used + line.length > budget) break;
    lines.push(line); used += line.length;
  }
  return lines.join("\n");
}

module.exports = { data, QUESTIONS, MAX_LINKS_OPEN, newToken, firstName, fill, FORMS, cleanAnswers, cleanLabel, rowsOut, contextBlock };
