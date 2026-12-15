// Calendar helpers in Nina's time zone (Europe/Prague), independent of the server clock zone.
const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Prague", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false });

/** { y, m, d, h, min, iso: "2026-10-18", monthKey: "2026-10", weekday: 0..6 (Sunday 0) } in Prague. */
function pragueParts(now = new Date()) {
  const p = {};
  for (const part of fmt.formatToParts(now)) p[part.type] = part.value;
  const y = +p.year, m = +p.month, d = +p.day, h = +p.hour % 24, min = +p.minute;
  const iso = `${p.year}-${p.month}-${p.day}`;
  return { y, m, d, h, min, iso, monthKey: iso.slice(0, 7), weekday: new Date(Date.UTC(y, m - 1, d)).getUTCDay() };
}

/** A Date whose local getters (getFullYear, getMonth, getDate) return the Prague calendar day,
    so knowledge.forecast() computes the energy of the day Nina's clients are living in. */
function pragueDate(now = new Date()) {
  const { y, m, d } = pragueParts(now);
  return new Date(y, m - 1, d, 12, 0, 0);
}

/** Prague offset from UTC in hours (1 in winter, 2 in summer). */
function pragueOffsetHours(now = new Date()) {
  const { y, m, d, h, min } = pragueParts(now);
  const asUtc = Date.UTC(y, m - 1, d, h, min);
  const truncated = Math.floor(now.getTime() / 60000) * 60000;
  return Math.round((asUtc - truncated) / 3600000);
}

/** ISO week key "2026-W42" of a Prague calendar day. */
function isoWeekKey(y, m, d) {
  const t = new Date(Date.UTC(y, m - 1, d));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const yearStart = Date.UTC(t.getUTCFullYear(), 0, 1);
  const week = Math.ceil(((t - yearStart) / 86400000 + 1) / 7);
  return `${t.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

/** Monday and Sunday (Prague ISO dates) of the week that holds the given day. */
function weekBounds(y, m, d) {
  const t = new Date(Date.UTC(y, m - 1, d));
  const day = t.getUTCDay() || 7;
  const mon = new Date(t); mon.setUTCDate(t.getUTCDate() - day + 1);
  const sun = new Date(mon); sun.setUTCDate(mon.getUTCDate() + 6);
  const iso = x => x.toISOString().slice(0, 10);
  return { from: iso(mon), to: iso(sun) };
}

/** Usage period key: a Prague day for daily limits, an ISO week for weekly ones. */
function periodKey(kind, now = new Date()) {
  const { y, m, d, iso } = pragueParts(now);
  return kind === "spread" ? isoWeekKey(y, m, d) : iso;
}

function formatDate(d, m, y) {
  return `${String(d).padStart(2, "0")}.${String(m).padStart(2, "0")}.${y}`;
}

/** "DD.MM.RRRR" (one- or two-digit day and month accepted) -> {d, m, y} or an error code. */
function parseBirthDate(str, now = new Date()) {
  const p = String(str || "").trim().match(/^(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4})$/);
  if (!p) return { error: "format" };
  const d = +p[1], m = +p[2], y = +p[3];
  const maxYear = pragueParts(now).y;
  if (y < 1900 || y > maxYear) return { error: "year", maxYear };
  const t = new Date(Date.UTC(y, m - 1, d));
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) return { error: "invalid" };
  return { d, m, y };
}

/** Czech plural for days: 1 den, 2 až 4 dny, 5 a více dní. */
function dny(n) {
  if (n === 1) return "1 den";
  if (n >= 2 && n <= 4) return `${n} dny`;
  return `${n} dní`;
}

module.exports = { pragueParts, pragueDate, pragueOffsetHours, isoWeekKey, weekBounds, periodKey, formatDate, parseBirthDate, dny };
