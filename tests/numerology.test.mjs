// The app's formulas (app/js/numerology.js) and the server's copy (backend/lib/knowledge.js) against
// Nina's own generator (knowledge/matrixCalculations.js) for every date from 1940 to 2025.
import { createRequire } from "module";
import assert from "assert";
import { matrix, parseDate, formatDate } from "../app/js/numerology.js";
const require = createRequire(import.meta.url);
const gen = require("../knowledge/matrixCalculations.js");
const server = require("../backend/lib/knowledge.js");

const KEYS = ["A", "B", "C", "D", "E", "A1", "B1", "C1", "D1", "A2", "B2", "C2", "D2", "F", "P", "Y", "X", "F1", "F2", "P1", "P2", "Y1", "Y2", "X1", "X2", "L", "M", "R"];
let n = 0;
for (let y = 1940; y <= 2025; y++) for (let m = 1; m <= 12; m++) for (let d = 1; d <= 31; d++) {
  const b = parseDate(`${d}.${m}.${y}`);
  if (!b) continue;
  const ours = matrix(b), theirs = gen.calculateMatrix(formatDate(b)), srv = server.matrix(b.d, b.m, b.y);
  for (const k of KEYS) {
    assert.equal(ours[k], theirs[k], `${formatDate(b)} ${k}: app ${ours[k]} vs generator ${theirs[k]}`);
    assert.equal(srv[k], theirs[k], `${formatDate(b)} ${k}: server ${srv[k]} vs generator ${theirs[k]}`);
  }
  n++;
}
assert.equal(parseDate("31.02.1990"), null); assert.equal(parseDate("1.2.1990").d, 1);
console.log(`numerology ok: ${n} dates, ${KEYS.length} points each, app and server match Nina's generator`);
