// The questionnaire "O mně": questions come from data/anketa.json (same file the app shows),
// answers are stored as { questionId: text } and handed to Numerella as a block about the person.
const fs = require("fs");
const path = require("path");

const MAX_ANSWER = 400;
let cache = null;

function questions() {
  if (cache) return cache;
  const raw = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "_data", "anketa.json"), "utf8"));
  cache = [];
  for (const part of raw.casti || []) for (const qn of part.otazky || []) cache.push({ id: qn.id, q: qn.q, part: part.nazev, typ: qn.typ, moznosti: qn.moznosti || null });
  return cache;
}
const byId = () => Object.fromEntries(questions().map(x => [x.id, x]));

/** Men and women see the same question with {|a}-style endings; the context gets the neutral text. */
const neutral = s => String(s).replace(/\{([^|}]*)\|([^}]*)\}/g, (m, a) => a);

/** Validates incoming { id: value }: unknown ids are dropped, long answers cut, empty values delete. */
function cleanAnswers(input) {
  const known = byId(), out = {}, drop = [];
  if (!input || typeof input !== "object" || Array.isArray(input)) return { out, drop };
  for (const [id, raw] of Object.entries(input)) {
    if (!known[id]) continue;
    const v = String(raw == null ? "" : raw).replace(/\s+/g, " ").trim().slice(0, MAX_ANSWER);
    if (!v) drop.push(id); else out[id] = v;
  }
  return { out, drop };
}

/** Merge saved + incoming answers. */
function merge(saved, input) {
  const { out, drop } = cleanAnswers(input);
  const next = { ...(saved || {}) };
  for (const id of drop) delete next[id];
  return { ...next, ...out };
}

/** The block for Numerella's context; null when nothing is answered. */
function contextBlock(answers) {
  if (!answers || !Object.keys(answers).length) return null;
  const lines = [];
  let part = null;
  for (const qn of questions()) {
    const v = answers[qn.id];
    if (!v) continue;
    if (qn.part !== part) { part = qn.part; lines.push(`[${part}]`); }
    lines.push(`${neutral(qn.q)} ${v}`);
  }
  return lines.join("\n");
}

const answered = answers => Object.keys(answers || {}).filter(id => byId()[id]).length;

module.exports = { questions, cleanAnswers, merge, contextBlock, answered, MAX_ANSWER };
