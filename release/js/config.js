/** Fixed settings and copy of the app. Spread definitions mirror backend/lib/spreads.js. */

export const PRICE = "349 Kč / 14 €";
/** Subscription lengths as shown in the app (Stripe charges what its price says). The 3-month plan is the one we point at. */
export const PLANS = [
  { id: "m1", months: 1, label: "1 měsíc", price: "349 Kč", eur: "14 €", perMonth: "349 Kč měsíčně", off: 0 },
  { id: "m3", months: 3, label: "3 měsíce", price: "789 Kč", eur: "32 €", perMonth: "263 Kč měsíčně", off: 25, pick: true },
  { id: "m6", months: 6, label: "6 měsíců", price: "1 469 Kč", eur: "59 €", perMonth: "245 Kč měsíčně", off: 30 },
  { id: "m12", months: 12, label: "12 měsíců", price: "2 490 Kč", eur: "99 €", perMonth: "208 Kč měsíčně", off: 40 }
];
export const DEEP_READING_URL = "https://www.maticeosudu.cz/rozbor";
export const REL_READING_URL = "https://www.maticeosudu.cz/balicky";

/** Bot link for the story widget (shown to Telegram Premium users). Fill in at launch, e.g. "https://t.me/numerella_bot". */
export const BOT_LINK = "https://t.me/maticeosudu_bot";

/** Host of the live app (e.g. "vercel.app" or "numerella.cz"): opened there outside Telegram, the page
    says "open in Telegram" instead of the demo. Empty = demo everywhere. ?demo=1 always shows the demo. */
export const LIVE_HOST = "vercel.app";

/** Brand background, also used for Telegram's own header and bottom bar. */
export const BG_COLOR = "#0b0407";

export const MONTHS = ["leden", "únor", "březen", "duben", "květen", "červen", "červenec", "srpen", "září", "říjen", "listopad", "prosinec"];
export const MONTHS_GEN = ["ledna", "února", "března", "dubna", "května", "června", "července", "srpna", "září", "října", "listopadu", "prosince"];
export const WEEKDAYS_SHORT = ["po", "út", "st", "čt", "pá", "so", "ne"];

/** Five main points of the matrix with Nina's names. */
export const MAIN_POINTS = [
  ["E", "Mise duše"], ["A", "Vyšší já"], ["B", "Talent"], ["C", "Finanční karma"], ["D", "Hlavní karma minulého života"]
];

/** Parts of the day reachable from the Dnes screen. */
export const DAY_PARTS = [["penize", "Peníze"], ["laska", "Láska"], ["stav", "Stav"], ["matice", "Matice"]];
export const DAY_PART_TITLES = { penize: "Peníze", laska: "Láska a vztahy", stav: "Váš stav", matice: "Matice" };

/** Nina's day pictures: five per energy in each world. "cel" (bordeaux and gold) is the energy itself, whole;
    the suits colour it by situation: "pentakly" (malachite, money and body), "mece" (ice blue, caution and clear head),
    "hole" (fire, desire) and "pohary" (turquoise, feelings). Files art/<world>/<n>.jpg, <n>_2.jpg … <n>_5.jpg. */
export const ART_WORLDS = ["cel", "pentakly", "mece", "hole", "pohary"];
const artSet = world => Object.fromEntries(Array.from({ length: 22 }, (_, i) => {
  const n = i + 1;
  return [n, [`art/${world}/${n}.jpg`, ...[2, 3, 4, 5].map(k => `art/${world}/${n}_${k}.jpg`)]];
}));
/** Pictures shown behind the Dnes screen today: the whole-energy world; pictures and the golden symbol rotate by date. */
export const DAY_ART = artSet("cel");
/** All worlds by name, for the suit layer once Nina's suit texts exist. */
export const DAY_ART_WORLDS = Object.fromEntries(ART_WORLDS.map(w => [w, artSet(w)]));

/** Spreads in the order they are offered. deck "energie" = Nina's 22 energies on the matrix, "tarot" = the whole deck of 78. */
export const SPREADS = {
  jedna: {
    n: 1, deck: "energie", title: "Karta dne", intro: "Jedna karta, jedna energie na dnešek. Rychlá odpověď na to, co Vás dnes zaměstnává.",
    pos: [["odpoved", "Odpověď"]]
  },
  matice: {
    n: 5, deck: "energie", title: "Moje matice", matrix: true,
    intro: "Každá karta padne na jeden bod Vaší matice a ukáže, co se ve Vaší otázce děje s Vaší misí, vyšším já, talentem, penězi a karmou.",
    pos: [["E", "Mise duše"], ["A", "Vyšší já"], ["B", "Talent"], ["C", "Finanční karma"], ["D", "Hlavní karma"]]
  },
  tri: {
    n: 3, deck: "tarot", title: "Situace", intro: "Tři karty tarotu: co se děje, co Vám brání a kam jít dál.",
    pos: [["situace", "Situace"], ["prekazka", "Co brání"], ["rada", "Rada"]]
  },
  vz: {
    n: 3, deck: "tarot", title: "Vztahy", intro: "Tři karty: Vy, ten druhý a to, co je mezi Vámi.",
    pos: [["ja", "Já"], ["partner", "Partner"], ["mezi_nami", "Mezi námi"]]
  },
  penize: {
    n: 3, deck: "tarot", title: "Peníze", intro: "Tři karty o penězích: kde teď stojí, co je brzdí a jaký krok je na řadě.",
    pos: [["stav", "Kde stojí"], ["brzda", "Co je brzdí"], ["krok", "Krok"]]
  },
  volba: {
    n: 5, deck: "tarot", title: "Rozhodnutí", intro: "Stojíte mezi dvěma možnostmi. Pojmenujte je a karty ukážou obě cesty.",
    pos: [["kde_stojim", "Kde stojím"], ["cesta_a", "Cesta A"], ["kam_a", "Kam vede A"], ["cesta_b", "Cesta B"], ["kam_b", "Kam vede B"]]
  },
  kriz: {
    n: 5, deck: "tarot", title: "Tarot", intro: "Velký rozklad z celého tarotu: co se děje, co brání, co zatím nevidíte, rada a kam to vede.",
    pos: [["situace", "Situace"], ["prekazka", "Co brání"], ["skryte", "Co je skryté"], ["rada", "Rada"], ["vysledek", "Kam to vede"]]
  }
};
export const SPREAD_ORDER = ["jedna", "matice", "tri", "vz", "penize", "volba", "kriz"];

export const LIMITS = { questions: 3, spreads: 3, single: 1 };

/** Who a close person is; mirrors backend/lib/blizci.js. */
export const RELATIONS = ["partner", "partnerka", "manžel", "manželka", "matka", "otec", "syn", "dcera", "sestra", "bratr", "kamarád", "kamarádka", "kolega", "kolegyně", "šéf", "šéfová", "bývalý partner", "bývalá partnerka", "jiný"];

export const CHAT_IDEAS = ["Na co si mám dnes dát pozor?", "Jak mi dnes půjdou peníze?", "Co mám dnes udělat pro svůj vztah?"];

export const PAY_ITEMS = [
  ["Numerella", "Ptejte se na cokoliv, co řešíte. Odpovídá podle Vaší matice, 3 otázky denně."],
  ["Karty", "Každý den jedna karta a 3 velké rozklady týdně, včetně rozkladu Moje matice."],
  ["Váš den", "Peníze, láska a stav na každý den, spojené s tím, kde energie stojí ve Vaší matici."],
  ["Kolo rovnováhy", "Jednou měsíčně uvidíte, kam Vám odtéká energie, a Numerella Vám řekne, co s tím."]
];

/** Profile used by the demo outside Telegram. */
export const DEMO_PROFILE = { name: "Lucie", date: "14.09.1992", sex: "z", notify: true };

/** Demo replies outside Telegram (the real ones come from the server). */
export const DEMO = {
  answer: "Tady Vám v aplikaci odpovím osobně, podle Vaší matice a dnešní energie. V této ukázce ještě neodpovídám.",
  reading: "V ukázce Numerella výklad nepíše. Otevřete aplikaci v Telegramu.",
  kolo: "V ukázce Numerella kolo nekomentuje.",
  vecer: "Tady Vám k dnešnímu zápisu napíšu dvě věty. V této ukázce ještě mlčím.",
  dar: { options: [{ months: 1, label: "1 měsíc", czk: "349 Kč", eur: "14 €" }, { months: 3, label: "3 měsíce", czk: "789 Kč", eur: "32 €" }], bought: [{ code: "NUMA-K7PM-3RWQ", months: 3, redeemed: false }] },
  sprava: { at: "2026-12-28T12:00:00Z", users: { total: 212, email: 14, new7: 19, new30: 61 }, subs: { active: 87, perUserCzk30: 31 }, week: { questions: 412, spreads: 96, notes: 338, letters: 54, packs30: 9 },
    costs: { czkPerUsd: 23, estimated: true, week: { usd: 29.4, czk: 676, lines: [{ kind: "guide", model: "claude-sonnet-5-5", calls: 412, usd: 11.2 }, { kind: "spread", model: "claude-opus-5-5", calls: 96, usd: 9.8 }, { kind: "letter", model: "claude-opus-5-5", calls: 54, usd: 4.1 }, { kind: "vecer", model: "claude-sonnet-5-5", calls: 338, usd: 3.3 }, { kind: "kolo", model: "claude-sonnet-5-5", calls: 21, usd: 1 }] },
      month: { usd: 117, czk: 2691, lines: [{ kind: "guide", model: "claude-sonnet-5-5", calls: 1630, usd: 44 }, { kind: "spread", model: "claude-opus-5-5", calls: 380, usd: 39 }, { kind: "letter", model: "claude-opus-5-5", calls: 210, usd: 16 }, { kind: "vecer", model: "claude-sonnet-5-5", calls: 1290, usd: 13 }, { kind: "kolo", model: "claude-sonnet-5-5", calls: 80, usd: 5 }] } } },
  paryZones: [{ key: "setkani", label: "Proč jste se potkali", n: 17, name: "Hvězda" }, { key: "komfort", label: "Kde je Vám spolu dobře", n: 12, name: "Viselec" }, { key: "chybi", label: "Co Vám v tom chybí", n: 5, name: "Hierofant" }, { key: "rada", label: "Co vztah drží", n: 5, name: "Hierofant" }],
  pary: "Tady Vám o Vás dvou napíšu tři odstavce ze společné matice: co Vás svedlo dohromady, kde to mezi Vámi drhne a jeden krok na tento týden. V ukázce se na Vás dva ještě nedívám.",
  spojeni: "Ve spojení s Vaším rokem a měsícem Vám tady každé ráno řeknu, co dnešní den dělá uvnitř Vašeho období. V ukázce tuto větu ještě nepíšu.",
  dopis: "Milá Lucie,\n\ntady bude každou neděli večer Váš osobní dopis: co jsem ve Vašem týdnu zahlédla, co stojí za pozornost a které dny příštího týdne budou Vaše. V této ukázce ho ještě nepíšu.\n\nNumerella"
};
