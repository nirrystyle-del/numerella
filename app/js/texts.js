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
/** A minor arcana card by id ("pohary_01"); {} for the 22 energies. */
export const minorText = id => (C.minor && C.minor.karty && C.minor.karty[id]) || {};
export const isMinor = id => typeof id === "string" && !/^\d+$/.test(id);
/** Name of any card: energy number or minor id. */
export const cardName = id => (isMinor(id) ? minorText(id).name || id : `${id}. ${tarotText(Number(id)).name || energyName(Number(id))}`);
export const cardSrc = id => `cards/${id}.jpg`;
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

/** Word forms for the questionnaire for close people: the person's first name and their sex decide the placeholders. */
const VZKAZ_FORMS = {
  z: { na: "na ni", "3p": "jí", "7p": "ní", sam: "sama", mel: "měla", mohl: "mohla", byl: "byla", cela: "celá ona", pozadal: "Požádala" },
  m: { na: "na něj", "3p": "mu", "7p": "ním", sam: "sám", mel: "měl", mohl: "mohl", byl: "byl", cela: "celý on", pozadal: "Požádal" }
};
export function vzkazFill(t, name, sex) {
  const f = VZKAZ_FORMS[sex === "m" ? "m" : "z"];
  return String(t || "").replace(/\{(\w+)\}/g, (m, k) => k === "jmeno" ? (name || "tento člověk") : (f[k] != null ? f[k] : m));
}
