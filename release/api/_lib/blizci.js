// Close people: three places in the subscription, more as a monthly add-on (lib/slots.js).
// A place keeps its birth date for LOCK_DAYS after it was set, so people cannot be rotated
// through one place to read everyone around them.
const { parseBirthDate, formatDate, dny } = require("./dates");

const FREE_SLOTS = Number(process.env.FREE_PEOPLE_SLOTS || 3);
const LOCK_DAYS = 30;
const DAY_MS = 86400000;
/** Mirrors app/js/config.js RELATIONS. */
const RELATIONS = ["partner", "partnerka", "manžel", "manželka", "matka", "otec", "syn", "dcera", "sestra", "bratr", "kamarád", "kamarádka", "kolega", "kolegyně", "šéf", "šéfová", "bývalý partner", "bývalá partnerka", "jiný"];

const slotCount = userRow => FREE_SLOTS + Math.max(0, Number((userRow && userRow.extra_slots) || 0));

/** Validates name, relation and date; returns { ok, error } or { ok, person }. */
function cleanPerson({ name, relation, date }, now = new Date()) {
  const nm = String(name == null ? "" : name).replace(/\s+/g, " ").trim();
  if (!nm) return { ok: false, error: "Napište prosím jméno." };
  if (nm.length > 40) return { ok: false, error: "Jméno může mít nejvýše 40 znaků." };
  const rel = String(relation || "").trim();
  if (!RELATIONS.includes(rel)) return { ok: false, error: "Vyberte prosím, kdo to pro Vás je." };
  const b = parseBirthDate(date, now);
  if (b.error === "format") return { ok: false, error: "Zadejte datum narození ve tvaru DD.MM.RRRR, například 03.05.1965." };
  if (b.error === "year") return { ok: false, error: `Rok narození musí být mezi 1900 a ${b.maxYear}.` };
  if (b.error) return { ok: false, error: "Takové datum v kalendáři neexistuje. Zkontrolujte ho prosím." };
  return { ok: true, person: { name: nm, relation: rel, birth_day: b.d, birth_month: b.m, birth_year: b.y } };
}

/** Days until the place may take another birth date; 0 when free. */
function lockDaysLeft(row, now = Date.now()) {
  if (!row || !row.changed_at || !row.birth_day) return 0;
  const elapsed = now - new Date(row.changed_at).getTime();
  return elapsed >= LOCK_DAYS * DAY_MS ? 0 : Math.max(1, Math.ceil((LOCK_DAYS * DAY_MS - elapsed) / DAY_MS));
}
const sameDate = (row, p) => row && Number(row.birth_day) === p.birth_day && Number(row.birth_month) === p.birth_month && Number(row.birth_year) === p.birth_year;
const lockMessage = left => `Datum narození na tomhle místě půjde změnit za ${dny(left)}. Jméno a vztah můžete upravit hned.`;

/** Rows as the app receives them. */
function peopleOut(rows, now = Date.now()) {
  return (rows || []).map(r => {
    const left = lockDaysLeft(r, now);
    return {
      slot: Number(r.slot),
      name: r.name || "",
      relation: r.relation || "jiný",
      date: r.birth_day ? formatDate(r.birth_day, r.birth_month, r.birth_year) : "",
      lockedUntil: left ? new Date(new Date(r.changed_at).getTime() + LOCK_DAYS * DAY_MS).toISOString() : null
    };
  });
}

module.exports = { FREE_SLOTS, LOCK_DAYS, RELATIONS, slotCount, cleanPerson, lockDaysLeft, sameDate, lockMessage, peopleOut };
