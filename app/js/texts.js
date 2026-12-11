/** Access to Nina's texts (window.NM_CONTENT from content.js) and the personal context of today. */
import { S, profile } from "./state.js";
import { parseDate, matrix, forecast, hash } from "./numerology.js";
import { localDateKey } from "./util.js";

export const C = window.NM_CONTENT || {};

export const energyName = n => (C.day && C.day[n] && C.day[n].name) || "";

/** Day texts; men get their own version only for energies 3 and 4. */
export function dayText(n) {
  if (profile().sex === "m" && C.dayM && C.dayM[n]) return C.dayM[n];
  return (C.day && C.day[n]) || {};
}

export const monthText = n => (C.month && C.month[n]) || {};
export const yearText = n => (C.year && C.year[n]) || {};
export const tarotText = n => (C.tarot && C.tarot[n]) || {};
export const keywords = (n, count) => (tarotText(n).klicova_slova || []).slice(0, count);

const personKey = () => (S.me.user ? S.me.user.id : profile().date);

/** Choose one variant per person and salt, stable for the whole day. */
export function pick(variants, salt) {
  if (!Array.isArray(variants) || !variants.length) return "";
  return variants[hash(personKey() + "|" + salt) % variants.length];
}

/** Short day lines {tema, pozor, krok} for energy d. */
export function dayLines(d, dateKey) {
  const v = C.dayShort && C.dayShort[d];
  return v && v.length ? v[hash(personKey() + "|" + dateKey + "short") % v.length] : null;
}

/* Matrix zones (content/positions.json) */
export const ZONES = (C.positions && C.positions.zony) || [];
export const ZONE_OF_POINT = Object.fromEntries(ZONES.flatMap(z => z.body.map(p => [p, z])));
export const zonesWith = (mx, n) => ZONES.filter(z => z.body.some(p => mx[p] === n));
export const hostText = () => (C.positions && C.positions.host) || "";

/** Everything personal about today: birth date, matrix, year/month/day energy, date key. */
export function today() {
  const now = new Date(), birth = parseDate(profile().date), f = forecast(birth, now);
  return { now, birth, mx: matrix(birth), yE: f.year, mE: f.month, dE: f.day, key: localDateKey(now) };
}
