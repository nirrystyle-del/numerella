// Calendar helpers in Nina's time zone (Europe/Prague), independent of the server clock zone.
function pragueParts(now = new Date()) {
  const s = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Prague", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  const [y, m, d] = s.split("-").map(Number);
  return { y, m, d, iso: s, monthKey: s.slice(0, 7) };
}

// A Date whose local getters (getFullYear, getMonth, getDate) return the Prague calendar day,
// so knowledge.forecast() computes the energy of the day Nina's clients are living in.
function pragueDate(now = new Date()) {
  const { y, m, d } = pragueParts(now);
  return new Date(y, m - 1, d, 12, 0, 0);
}

function formatDate(d, m, y) {
  return `${String(d).padStart(2, "0")}.${String(m).padStart(2, "0")}.${y}`;
}

// "DD.MM.RRRR" -> {d, m, y} or an error code.
function parseBirthDate(str, now = new Date()) {
  const p = String(str || "").trim().match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  if (!p) return { error: "format" };
  const d = +p[1], m = +p[2], y = +p[3];
  const maxYear = pragueParts(now).y;
  if (y < 1900 || y > maxYear) return { error: "year", maxYear };
  const t = new Date(Date.UTC(y, m - 1, d));
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) return { error: "invalid" };
  return { d, m, y };
}

// Czech plural for days: 1 den, 2 až 4 dny, 5 a více dní.
function dny(n) {
  if (n === 1) return "1 den";
  if (n >= 2 && n <= 4) return `${n} dny`;
  return `${n} dní`;
}

module.exports = { pragueParts, pragueDate, formatDate, parseBirthDate, dny };
