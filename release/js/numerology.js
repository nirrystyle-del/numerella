/**
 * Nina's numerology formulas. Pure functions, no DOM, also used by the unit tests.
 * Matrix: same as her generator (knowledge/matrixCalculations.js).
 * Forecast (year / month / day energy): same as her "Roční prognóza" generator.
 */

const digitSum = n => String(n).split("").reduce((sum, d) => sum + Number(d), 0);

/** Matrix reduction: sum the digits until the number is 22 or less. */
export function reduce(n) {
  while (n > 22) n = digitSum(n);
  return n;
}

/** Forecast reduction: above 22 take the digit sum; a sum above 22 wraps by 22. */
export function reduceForecast(n) {
  if (n <= 22) return n;
  const s = digitSum(n);
  if (s === 22) return 22;
  return s > 22 ? s - 22 : s;
}

/** "14.09.1992" -> {d: 14, m: 9, y: 1992}; null when the format is wrong or the day does not exist. */
export function parseDate(text) {
  const m = String(text || "").trim().match(/^(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4})$/);
  if (!m) return null;
  const d = Number(m[1]), mo = Number(m[2]), y = Number(m[3]);
  const t = new Date(Date.UTC(y, mo - 1, d));
  if (y < 1900 || t.getUTCFullYear() !== y || t.getUTCMonth() !== mo - 1 || t.getUTCDate() !== d) return null;
  return { d, m: mo, y };
}

/** {d, m, y} -> "14.09.1992". */
export const formatDate = ({ d, m, y }) => `${String(d).padStart(2, "0")}.${String(m).padStart(2, "0")}.${y}`;

/** All points of the Matrix of Destiny for a birth date {d, m, y}. */
export function matrix({ d, m, y }) {
  const A = reduce(d), B = m, C = reduce(digitSum(y));
  const D = reduce(A + B + C), E = reduce(A + B + C + D);
  const A1 = reduce(A + E), B1 = reduce(B + E), C1 = reduce(C + E), D1 = reduce(D + E);
  const A2 = reduce(A + A1), B2 = reduce(B + B1), C2 = reduce(C + C1), D2 = reduce(D1 + D);
  const F = reduce(A + B), P = reduce(C + B), Y = reduce(C + D), X = reduce(A + D);
  const L = reduce(D1 + C1), R = reduce(D1 + L), M = reduce(L + C1);
  const E1 = reduce(F + P + X + Y);
  const F1 = reduce(F + E1), F2 = reduce(F + F1), P1 = reduce(P + E1), P2 = reduce(P + P1);
  const Y1 = reduce(Y + E1), Y2 = reduce(Y + Y1), X1 = reduce(X + E1), X2 = reduce(X + X1);
  return { A, B, C, D, E, A1, B1, C1, D1, A2, B2, C2, D2, F, P, Y, X, F1, F2, P1, P2, Y1, Y2, X1, X2, L, M, R };
}

/** Personal year, month and day energy for a birth date on a given day. */
export function forecast(birth, now = new Date()) {
  const year = reduceForecast(birth.d + birth.m + digitSum(now.getFullYear()));
  const month = reduceForecast(year + now.getMonth() + 1);
  const day = reduceForecast(now.getDate() + month);
  return { year, month, day };
}

/** Energy of any day of the current month, given the month energy. */
export const dayEnergy = (dayOfMonth, monthEnergy) => reduceForecast(dayOfMonth + monthEnergy);

/** Stable small hash used to choose a text variant per person and day. */
export function hash(text) {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = ((h << 5) - h + text.charCodeAt(i)) | 0;
  return Math.abs(h);
}
