/** Fixed settings and copy of the app. Spread definitions mirror backend/lib/spreads.js. */

export const PRICE = "290 Kč / 12 €";
export const DEEP_READING_URL = "https://www.maticeosudu.cz/rozbor";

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

/** Nina's day pictures per energy, e.g. {7: ["art/7.jpg"], 9: ["art/9.jpg", "art/9_2.jpg"]}.
    Until a picture exists the golden symbol is shown; pictures and symbol rotate by date. */
export const DAY_ART = {};

/** Decks for the 3- and 5-card spreads: Nina's 22 energies, or the whole tarot of 78 cards. */
export const DECKS = [["energie", "Energie"], ["tarot", "Celý tarot"]];

export const SPREADS = {
  jedna: {
    n: 1, title: "Odpověď", intro: "Jedna otázka, jedna karta. Rychlá odpověď na to, co Vás dnes zaměstnává.",
    pos: [["odpoved", "Odpověď"]]
  },
  tri: {
    n: 3, title: "Situace", decks: true, intro: "Karty ukážou, co se děje, co Vám brání a kam jít dál.",
    pos: [["situace", "Situace"], ["prekazka", "Co brání"], ["rada", "Rada"]]
  },
  vz: {
    n: 3, title: "Vztahy", decks: true, intro: "Karty ukážou Vás, partnera a to, co je mezi Vámi.",
    pos: [["ja", "Já"], ["partner", "Partner"], ["mezi_nami", "Mezi námi"]]
  },
  kriz: {
    n: 5, title: "Kříž", decks: true, intro: "Hlubší pohled na jednu věc: co se děje, co brání, co zatím nevidíte, rada a kam to vede.",
    pos: [["situace", "Situace"], ["prekazka", "Co brání"], ["skryte", "Co je skryté"], ["rada", "Rada"], ["vysledek", "Kam to vede"]]
  },
  volba: {
    n: 5, title: "Rozhodnutí", decks: true, intro: "Stojíte mezi dvěma možnostmi. Pojmenujte je a karty ukážou obě cesty.",
    pos: [["kde_stojim", "Kde stojím"], ["cesta_a", "Cesta A"], ["kam_a", "Kam vede A"], ["cesta_b", "Cesta B"], ["kam_b", "Kam vede B"]]
  },
  matice: {
    n: 5, title: "Moje matice", matrix: true,
    intro: "Každá karta padne na jeden bod Vaší matice a ukáže, co se ve Vaší otázce děje s Vaší misí, vyšším já, talentem, penězi a karmou.",
    pos: [["E", "Mise duše"], ["A", "Vyšší já"], ["B", "Talent"], ["C", "Finanční karma"], ["D", "Hlavní karma"]]
  }
};
/** Spread picker: number of cards, label, spread types. */
export const SPREAD_GROUPS = [[1, "1 karta", ["jedna"]], [3, "3 karty", ["tri", "vz"]], [5, "5 karet", ["kriz", "volba", "matice"]]];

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
  dopis: "Milá Lucie,\n\ntady bude každou neděli večer Váš osobní dopis: co jsem ve Vašem týdnu zahlédla, co stojí za pozornost a které dny příštího týdne budou Vaše. V této ukázce ho ještě nepíšu.\n\nNumerella"
};
