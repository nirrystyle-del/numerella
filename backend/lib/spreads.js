// Spread definitions; mirrors app/js/config.js SPREADS. Positions: [key, label shown to the person].
const SPREADS = {
  jedna: { n: 1, title: "Odpověď", pos: [["odpoved", "Odpověď"]],
    task: "Vylož jednu kartu jako odpověď na otázku uživatele podle pravidel pro rozklady, stručněji: 90 až 150 slov." },
  tri: { n: 3, title: "Situace", decks: true, pos: [["situace", "Situace"], ["prekazka", "Co brání"], ["rada", "Rada"]],
    task: "Vylož rozklad 3 karty (Situace, Co brání, Rada) podle pravidel pro rozklady." },
  vz: { n: 3, title: "Vztahy", decks: true, pos: [["ja", "Já"], ["partner", "Partner"], ["mezi_nami", "Mezi námi"]], partner: true,
    task: "Vylož rozklad Vztahy (Já, Partner, Mezi námi) podle pravidel pro rozklady. Pokud máš matici partnera, propoj obě matice." },
  kriz: { n: 5, title: "Kříž", decks: true, pos: [["situace", "Situace"], ["prekazka", "Co brání"], ["skryte", "Co je skryté"], ["rada", "Rada"], ["vysledek", "Kam to vede"]],
    task: "Vylož rozklad Kříž (Situace, Co brání, Co je skryté, Rada, Kam to vede) podle pravidel pro rozklady; délka 220 až 320 slov." },
  volba: { n: 5, title: "Rozhodnutí", decks: true, pos: [["kde_stojim", "Kde stojím"], ["cesta_a", "Cesta A"], ["kam_a", "Kam vede A"], ["cesta_b", "Cesta B"], ["kam_b", "Kam vede B"]], options: true,
    task: "Vylož rozklad Rozhodnutí: kde uživatel stojí, co nese cesta A a kam vede, co nese cesta B a kam vede. Obě cesty pojmenuj slovy uživatele. Neříkej, kterou má zvolit; ukaž, co která cesta po něm chce. Délka 220 až 320 slov." },
  matice: { n: 5, title: "Moje matice", matrix: true, pos: [["E", "Mise duše"], ["A", "Vyšší já"], ["B", "Talent"], ["C", "Finanční karma"], ["D", "Hlavní karma"]],
    task: "Vylož rozklad Moje matice: každá karta padla na jeden z pěti hlavních bodů matice uživatele (u každé pozice je uvedena i energie, která v matici na tom bodě stojí). Propoj kartu s energií bodu a s otázkou uživatele. Délka 220 až 320 slov." }
};

const isSpread = type => Object.prototype.hasOwnProperty.call(SPREADS, type);

/** The 56 minor arcana ids: "hole_01" … "pentakly_14" (images app/cards/<id>.jpg, texts data/minor.json). */
const MINOR_IDS = ["hole", "pohary", "mece", "pentakly"].flatMap(s => Array.from({ length: 14 }, (_, i) => `${s}_${String(i + 1).padStart(2, "0")}`));
const isMinor = id => typeof id === "string" && MINOR_IDS.includes(id);

module.exports = { SPREADS, isSpread, MINOR_IDS, isMinor };
