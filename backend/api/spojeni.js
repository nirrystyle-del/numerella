// POST /api/spojeni  { initData }
// The line under the fan of three cards on Dnes: how today's energy sits inside the person's year
// and month. Written by Numerella once per calendar day and triple (year, month, day) and shared
// by everyone with that triple, so a thousand people cost a few hundred short calls a day at most.
// Subscribers only (the fan itself is free, this line is the paid part).
const { authed } = require("../lib/telegram");
const db = require("../lib/supabase");
const { ask, MODELS } = require("../lib/claude");
const { data, forecast } = require("../lib/knowledge");
const { pragueParts, pragueDate } = require("../lib/dates");

const name = n => `${n}. ${data().names[String(n)] || ""}`;

/** Nina's text for one energy, cut short: this line is shared, so no personal data and the women's text as the base. */
function shortText(n, max = 700) {
  const e = data().energies[String(n)] || {};
  let t = (e.women || "").replace(/\s+/g, " ").trim();
  if (t.length > max) t = t.slice(0, max).replace(/\s\S*$/, "") + " …";
  const b = e.book || {};
  return `### ${name(n)}\n${t}\nPlusy: ${(b.plus || []).slice(0, 4).join("; ")}\nMínusy: ${(b.minus || []).slice(0, 4).join("; ")}`;
}

function prompt(fc) {
  return `## Energie dnešního dne pro tuto skupinu lidí
Osobní rok: ${name(fc.year)}
Osobní měsíc: ${name(fc.month)}
Energie dne: ${name(fc.day)}

## Ninina znalost energií (pouze pro Tebe, necituj)
${[fc.year, fc.month, fc.day].map(n => shortText(n)).join("\n\n")}

## Úkol
Napiš dvě věty pro obrazovku Dnes: jak dnešní energie dne zní uvnitř osobního roku a osobního měsíce této osoby. První věta začíná slovy „Ve spojení s Vaším rokem ${fc.year} a měsícem ${fc.month}“ a říká, co dnes tyto tři energie dohromady dělají. Druhá věta dává jeden konkrétní krok nebo jedno dovolení na dnešek. Nejvýš 45 slov celkem. Oslovení Vy, přítomný čas, bez tvarů, které prozrazují rod (žádné „udělala jste“), bez pomlček, bez výčtů, bez slova „energie“ víc než jednou. Text čte žena i muž.`;
}

module.exports = async function handler(req, res) {
  try {
    const a = await authed(req, res); if (!a) return;
    const { tid } = a;
    const profile = await db.getProfile(tid);
    if (!profile || !profile.birth_day) return res.status(400).json({ error: "Nejdříve si prosím vyplňte profil." });
    if (!(await db.hasActiveAccess(tid))) return res.status(402).json({ error: "Tato část je v předplatném." });

    const now = new Date();
    const fc = forecast(Number(profile.birth_day), Number(profile.birth_month), pragueDate(now));
    const key = `${pragueParts(now).iso}|${fc.year}|${fc.month}|${fc.day}`;
    let text = await db.getSpojeni(key);
    if (!text) {
      text = await ask({
        system: data().system,
        messages: [{ role: "user", content: prompt(fc) }],
        model: MODELS.spojeni || MODELS.vecer, log: { tid, kind: "spojeni" },
        maxTokens: 220
      });
      await db.saveSpojeni(key, text);
    }
    return res.status(200).json({ key, year: fc.year, month: fc.month, day: fc.day, text });
  } catch (e) {
    console.error("spojeni error", e);
    return res.status(500).json({ error: "Spojení dne se teď nepodařilo načíst. Zkuste to prosím za chvíli." });
  }
};
