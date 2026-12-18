/** Reusable pieces of markup: matrix chart, wheel, calendar, icons, paywall teaser. */
import { MAIN_POINTS, MONTHS_GEN, WEEKDAYS_SHORT, PLANS } from "./config.js";
import { S } from "./state.js";
import { ZONE_OF_POINT } from "./texts.js";
import { dayEnergy } from "./numerology.js";
import { esc } from "./util.js";

/** Nina's golden symbol of energy n. */
export const symbol = (n, cls = "") => `<img class="sym ${cls}" src="symbols/svg/${n}.svg" alt="" aria-hidden="true">`;

/** Numerella herself: a pose ("pozdrav", "zamysleni", "radost", "podpora", "tajemstvi", "predpoved", "hlavni") or her avatar. */
export const numerella = (pose = "hlavni", cls = "") => `<img class="nm-fig ${cls}" src="numerella/${pose}.png" alt="Numerella" width="640" height="960">`;
export const AVATAR = `<img class="nm-ava" src="numerella/avatar.jpg" alt="Numerella" width="512" height="512">`;

/** The octagram mark of Numerella. */
export const OCTA = `<svg class="octa" viewBox="0 0 200 200" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1"><rect x="45" y="45" width="110" height="110"/><rect x="45" y="45" width="110" height="110" transform="rotate(45 100 100)"/><circle cx="100" cy="100" r="34" stroke-dasharray="2 5"/><line x1="22" y1="100" x2="178" y2="100"/><line x1="100" y1="22" x2="100" y2="178"/></g><g fill="currentColor"><circle cx="100" cy="100" r="5"/><circle cx="22" cy="100" r="3"/><circle cx="178" cy="100" r="3"/><circle cx="100" cy="22" r="3"/><circle cx="100" cy="178" r="3"/></g></svg>`;

export const ICONS = {
  penize: '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="11" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="16" cy="16" r="7.5" fill="none" stroke="currentColor" stroke-width=".9" opacity=".6"/><path d="M16 10.5v11M13 13.2c0-1.3 1.3-2 3-2s3 .8 3 2-1.3 1.7-3 2-3 .8-3 2.1 1.3 2 3 2 3-.8 3-2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>',
  laska: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 26s-9.5-5.6-9.5-12.1A5.1 5.1 0 0 1 16 11a5.1 5.1 0 0 1 9.5 2.9C25.5 20.4 16 26 16 26z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
  stav: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M20.5 6.5a10 10 0 1 0 5 15.3A8 8 0 0 1 20.5 6.5z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M23 9.5l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z" fill="currentColor"/></svg>',
  matice: '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="8" y="8" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="8" y="8" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.3" transform="rotate(45 16 16)"/><circle cx="16" cy="16" r="2.6" fill="currentColor"/></svg>'
};

/** Quiet teaser for paid content; the button opens the paywall. */
export const lockBox = text =>
  `<div class="lockq"><span class="lk-ic">✦</span><p>${text}</p><button class="btn" data-act="paywall">Odemknout</button></div>`;

/** Back arrow for the demo; inside Telegram its own back button is used. */
export const backButton = (label = "Zpět") => `<button class="back" data-act="back" aria-label="${label}">‹</button>`;

/** Collapsible list [[title, bodyHtml], ...]. */
export const accordion = items => `<div class="acc">` + items.filter(Boolean).map(([title, body]) =>
  `<details><summary><span class="st">✦</span><span>${title}</span><span class="ch">›</span></summary><div class="body">${body}</div></details>`).join("") + `</div>`;

/* ---------- Matrix of Destiny chart ----------
   Straight square A (left) B (top) C (right) D (bottom), diagonal square F P Y X, centre E,
   inner points of each line, and the love-money channel L M R. */
const MAIN = new Set(MAIN_POINTS.map(([k]) => k));
const CHANNEL = new Set(["L", "M", "R"]);

export function matrixChart(mx, { highlight, caption = "Klepněte na číslo v matici." } = {}) {
  const cx = 180, cy = 180, R = 146, k = R * Math.SQRT1_2;
  const at = (dx, dy, f) => [cx + dx * f, cy + dy * f];
  const P = {
    A: at(-R, 0, 1), B: at(0, -R, 1), C: at(R, 0, 1), D: at(0, R, 1),
    F: at(-k, -k, 1), P: at(k, -k, 1), Y: at(k, k, 1), X: at(-k, k, 1),
    A2: at(-R, 0, .7), B2: at(0, -R, .7), C2: at(R, 0, .7), D2: at(0, R, .7),
    A1: at(-R, 0, .43), B1: at(0, -R, .43), C1: at(R, 0, .43), D1: at(0, R, .43),
    F2: at(-k, -k, .75), P2: at(k, -k, .75), Y2: at(k, k, .75), X2: at(-k, k, .75),
    F1: at(-k, -k, .3), P1: at(k, -k, .3), Y1: at(k, k, .3), X1: at(-k, k, .3),
    L: at(k, k, .5), M: [cx + k * .5 + 26, cy + k * .5 - 26], R: [cx + k * .5 - 26, cy + k * .5 + 26], E: [cx, cy]
  };
  const line = (p, q) => `<line x1="${P[p][0]}" y1="${P[p][1]}" x2="${P[q][0]}" y2="${P[q][1]}" stroke="var(--line)" stroke-width="1.2"/>`;
  const square = pts => `<polygon points="${pts.map(p => P[p].join(",")).join(" ")}" fill="none" stroke="var(--gold-lo)" stroke-width="1.4"/>`;

  let g = square(["A", "B", "C", "D"]) + square(["F", "P", "Y", "X"]);
  g += line("A", "C") + line("B", "D") + line("F", "Y") + line("P", "X") + line("M", "R");
  g += `<circle cx="${cx}" cy="${cy}" r="${R * .43}" fill="none" stroke="var(--line)" stroke-dasharray="2 5"/>`;

  for (const [key, [x, y]] of Object.entries(P)) {
    const n = mx[key], main = MAIN.has(key), small = CHANNEL.has(key), glow = highlight && n === highlight;
    const r = key === "E" ? 25 : main ? 21 : small ? 11 : key.length === 1 ? 17 : 13;
    const fill = key === "E" ? "var(--crimson)" : main ? "var(--wine)" : "var(--panel2)";
    const stroke = glow ? "var(--gold-hi)" : main ? "var(--gold)" : "var(--gold-lo)";
    const size = key === "E" ? 22 : main ? 19 : small ? 11 : 13;
    const label = (ZONE_OF_POINT[key] || {}).nazev || "Bod matice";
    g += `<g class="pt" tabindex="0" role="button" data-pt="${key}" data-n="${n}" aria-label="${label}: ${n}">` +
      `<circle class="hit" cx="${x}" cy="${y}" r="${Math.max(r + 4, 16)}"/>` +
      (glow ? `<circle cx="${x}" cy="${y}" r="${r + 6}" fill="none" stroke="var(--gold-hi)" stroke-opacity=".45" stroke-width="2"/>` : "") +
      `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${main || glow ? 1.8 : 1.2}"/>` +
      `<text x="${x}" y="${y}" fill="${main ? "var(--gold-hi)" : "var(--ink)"}" font-family="Marcellus, Georgia, serif" font-weight="400" font-size="${size}" text-anchor="middle" dominant-baseline="central">${n}</text></g>`;
  }
  return `<div class="mxwrap"><svg viewBox="0 0 360 360" role="group" aria-label="Vaše matice osudu">${g}</svg><div class="mxcap" aria-live="polite">${caption}</div></div>`;
}

/* ---------- Wheel of balance (radar of 8 spheres, values 0..100) ---------- */
export function wheel(spheres, values) {
  const N = spheres.length, cx = 165, cy = 165, R = 112;
  const angle = i => -Math.PI / 2 + i * 2 * Math.PI / N;
  const pt = (i, f) => (cx + Math.cos(angle(i)) * R * f).toFixed(1) + "," + (cy + Math.sin(angle(i)) * R * f).toFixed(1);
  let g = "";
  for (const f of [.25, .5, .75, 1]) g += `<polygon points="${spheres.map((_, i) => pt(i, f)).join(" ")}" fill="none" stroke="var(--line)"/>`;
  spheres.forEach((s, i) => {
    const [ex, ey] = pt(i, 1).split(","), lx = cx + Math.cos(angle(i)) * (R + 26), ly = cy + Math.sin(angle(i)) * (R + 26);
    g += `<line x1="${cx}" y1="${cy}" x2="${ex}" y2="${ey}" stroke="var(--line)"/>` +
      `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" fill="var(--muted)" font-size="11" text-anchor="middle" dominant-baseline="middle" font-family="Jost, sans-serif">${esc(s.nazev)}</text>`;
  });
  const shape = spheres.map((s, i) => pt(i, (values[s.id] ?? 50) / 100)).join(" ");
  return `<svg viewBox="-40 -6 410 342" role="img" aria-label="Kolo rovnováhy">${g}<polygon points="${shape}" fill="rgba(126,32,68,.5)" stroke="var(--gold)" stroke-width="2"/></svg>`;
}

/* ---------- Month calendar with the energy of every day ---------- */
export function calendar(t) {
  const y = t.now.getFullYear(), mi = t.now.getMonth();
  const days = new Date(y, mi + 1, 0).getDate(), first = (new Date(y, mi, 1).getDay() + 6) % 7;
  let h = `<div class="cal">` + WEEKDAYS_SHORT.map(x => `<span class="h">${x}</span>`).join("") + `<span></span>`.repeat(first);
  for (let d = 1; d <= days; d++) {
    const e = dayEnergy(d, t.mE);
    h += `<button data-day="${d}" class="${d === t.now.getDate() ? "today" : ""}" aria-label="${d}. ${MONTHS_GEN[mi]}, energie ${e}"><span class="d">${d}</span><span class="e">${e}</span></button>`;
  }
  return h + `</div><div id="calInfo" class="note">Klepněte na den a uvidíte jeho energii.</div>`;
}

/** The four subscription lengths; only the ones the server has a price for (S.me.plans) are shown, the 3-month one is marked. */
export function planPicker() {
  const have = (S.me && S.me.plans) || ["m1"];
  const plans = PLANS.filter(p => have.includes(p.id));
  if (plans.length <= 1) return "";
  if (!plans.some(p => p.id === S.plan)) S.plan = (plans.find(p => p.pick) || plans[0]).id;
  return `<div class="plans" role="radiogroup" aria-label="Délka předplatného">${plans.map(p => `
    <button class="plan ${p.id === S.plan ? "on" : ""}" role="radio" aria-checked="${p.id === S.plan}" data-act="pickPlan" data-plan="${p.id}">
      ${p.pick ? '<span class="plan-tag">Nejoblíbenější</span>' : ""}
      <span class="plan-l">${p.label}</span><span class="plan-p">${p.price} <small>/ ${p.eur}</small></span>
      <span class="plan-m">${p.perMonth}${p.off ? ` · sleva ${p.off} %` : ""}</span></button>`).join("")}</div>`;
}
