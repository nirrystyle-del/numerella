// POST /api/pary  { initData | session, slot }
// "Co je mezi Vámi": Numerella's short text about the person and one close person, written from
// Nina's relationship texts for their joint matrix. One text per pair, kept in `pary`; it is
// written again only when the place gets another birth date or relation. Subscribers only.
const { authed } = require("./_lib/telegram");
const db = require("./_lib/supabase");
const { ask, MODELS } = require("./_lib/claude");
const { data } = require("./_lib/knowledge");
const { pairShelves } = require("./_lib/library");

const WOMEN = new Set(["partnerka", "manželka", "matka", "dcera", "sestra", "kamarádka", "kolegyně", "šéfová", "bývalá partnerka"]);
const MEN = new Set(["partner", "manžel", "otec", "syn", "bratr", "kamarád", "kolega", "šéf", "bývalý partner"]);
const ROMANTIC = new Set(["partner", "partnerka", "manžel", "manželka", "bývalý partner", "bývalá partnerka"]);
const FAMILY = new Set(["matka", "otec", "syn", "dcera", "sestra", "bratr"]);

const dateOf = p => `${String(p.birth_day).padStart(2, "0")}.${String(p.birth_month).padStart(2, "0")}.${p.birth_year}`;
const pairKey = (profile, person) => `${dateOf(profile)}|${profile.sex || "z"}|${dateOf(person)}|${person.relation || ""}`;

/** Nina's text for one shelf, cut short so the prompt stays small. */
function cut(text, max = 900) {
  const t = String(text || "").replace(/\s+/g, " ").trim();
  return t.length > max ? t.slice(0, max).replace(/\s\S*$/, "") + " …" : t;
}

/** The few numbers of the joint matrix the screen shows, with names. */
function zonesOf(pair, profile) {
  const z = pair.zones || {}, g = profile.sex === "m" ? "man" : "woman";
  const first = v => Array.isArray(v) ? v[0] : v;
  const out = [];
  const add = (key, label, n) => { if (n) out.push({ key, label, n: Number(n), name: data().names[String(n)] || "" }); };
  add("setkani", "Proč jste se potkali", first(z.meetingReason));
  add("komfort", "Kde je Vám spolu dobře", first(z.comfortZone));
  add("chybi", "Co Vám v tom chybí", z.missing && z.missing[g]);
  add("rada", "Co vztah drží", first(z.harmonicAdvice));
  return out;
}

function kindOf(relation) {
  if (ROMANTIC.has(relation)) return "partnerský vztah";
  if (FAMILY.has(relation)) return "rodinný vztah";
  if (["kamarád", "kamarádka"].includes(relation)) return "přátelství";
  if (["kolega", "kolegyně", "šéf", "šéfová"].includes(relation)) return "pracovní vztah";
  return "vztah";
}

function prompt(profile, person, shelves) {
  const rel = person.relation || "jiný";
  const sex = WOMEN.has(rel) ? "žena" : MEN.has(rel) ? "muž" : "neznámé pohlaví, pište bez tvarů, které prozrazují rod";
  const userSex = profile.sex === "m" ? "muž" : "žena";
  const pick = ["par_meetingReason", "par_comfortZone", "par_missing", "par_harmonicAdvice", "par_breakupTrigger"];
  const seen = new Set();
  const lib = shelves.filter(s => pick.includes(s.id) && !seen.has(s.id) && seen.add(s.id)).map(s => `### ${s.title}\n${cut(s.text)}`).join("\n\n");
  return `## Dvojice
Uživatel: ${profile.name || "bez jména"}, ${userSex}, narozen(a) ${dateOf(profile)}.
Blízký člověk: ${person.name}, pro uživatele „${rel}“ (${kindOf(rel)}), ${sex}, narozen(a) ${dateOf(person)}.

## Nininy texty ke společné matici této dvojice (pouze pro Tebe, necituj doslova)
${lib}

## Úkol
Napište text „Co je mezi Vámi“ pro obrazovku o tomto člověku. Tři krátké odstavce, dohromady nejvýš 150 slov, bez nadpisů a odrážek:
1. Co Vás dva svedlo dohromady a co je mezi Vámi dobré (z energie setkání a zóny komfortu). Jedna přesná myšlenka.
2. Kde to mezi Vámi drhne a proč, řečeno s respektem k oběma (z toho, co uživateli chybí, nebo z toho, co může vztah rozbít). Žádné nálepky, žádná rada odejít nebo zůstat.
3. Jeden konkrétní krok na tento týden pro uživatele, ne pro druhého člověka.
Oslovujte uživatele Vy, o druhém člověku mluvte jménem. Přizpůsobte jazyk druhu vztahu: u rodiče, dítěte, kolegy nebo kamaráda žádná slova o partnerství, lásce ani přitažlivosti. Bez pomlček, bez výčtů, bez slova „energie“ víc než jednou, bez čísel energií. Nenabízejte rozbor ani nic k prodeji, to má obrazovka pod textem.`;
}

module.exports = async function handler(req, res) {
  try {
    const a = await authed(req, res); if (!a) return;
    const { tid } = a;
    const slot = Number(a.body.slot);
    if (!Number.isInteger(slot) || slot < 1 || slot > 50) return res.status(400).json({ error: "Neplatné místo." });
    if (!(await db.hasActiveAccess(tid))) return res.status(402).json({ error: "Blízcí lidé jsou součástí předplatného." });
    const [profile, people] = await Promise.all([db.getProfile(tid), db.getPeople(tid)]);
    if (!profile || !profile.birth_day) return res.status(400).json({ error: "Nejdříve si prosím vyplňte profil." });
    const person = people.find(p => Number(p.slot) === slot && p.name && p.birth_day);
    if (!person) return res.status(404).json({ error: "Na tomto místě zatím nikdo není." });

    const key = pairKey(profile, person);
    const stored = await db.getPara(tid, slot);
    if (stored && stored.pair_key === key && stored.text) return res.status(200).json({ text: stored.text, zones: stored.zones || [] });

    const { shelves, pair } = pairShelves(profile, person);
    const zones = zonesOf(pair, profile);
    const text = await ask({
      system: data().system,
      messages: [{ role: "user", content: prompt(profile, person, shelves) }],
      model: MODELS.spojeni, log: { tid, kind: "pary" },
      maxTokens: 600
    });
    await db.savePara(tid, slot, { pair_key: key, text, zones });
    return res.status(200).json({ text, zones });
  } catch (e) {
    console.error("pary error", e);
    return res.status(500).json({ error: "Numerella se teď na Vás dva nedokázala podívat. Zkuste to prosím za chvíli." });
  }
};
