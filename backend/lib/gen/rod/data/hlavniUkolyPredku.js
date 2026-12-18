// ============================================================
// HLAVNÍ ÚKOLY PRO VÁS OD VAŠICH PŘEDKŮ
// Zdroj textů: Новый документ_ОКОНЧАТЕЛЬНЫЙ_FINAL.txt
//
// ŽENSKÁ RODOVÁ LINIE:
// P → X → reduceNumber(P + X) → E1
//
// MUŽSKÁ RODOVÁ LINIE:
// F → Y → reduceNumber(F + Y) → E1
//
// Každá linie obsahuje čtyři pozice.
// ============================================================

const ancestralTaskTexts = {
  "2": {
    energy: 2,
    text: "V rodě se mohly po generace opakovat nepřímá komunikace, tajemství, domněnky, nedůvěra, intriky a řešení konfliktů přes třetí osoby. U části předků se citlivost mohla měnit v pasivitu a dlouhé váhání, takže důležitá rozhodnutí přebírali jiní lidé; jinde se schopnost číst slabiny druhých používala k manipulaci. Rod od Vás očekává otevřenou komunikaci, důvěru ve vlastní vnímání spojenou se schopností ověřovat skutečnost, samostatné rozhodování a návrat diplomacie, která lidi spojuje místo dalšího vytváření napětí."
  },
  "3": {
    energy: 3,
    text: "V rodě se po generace opakovaly problémy s nadměrnou kontrolou, pýchou, neschopností odpouštět a nezdravým rozdělením odpovědnosti mezi muže a ženy. Ženy mohly přebírat mužskou roli, potlačovat partnera a řídit celou rodinu, zatímco muži ustupovali do pasivity, jemnosti a nezodpovědnosti; v ženské části rodu se zároveň mohly opakovat různé zdravotní problémy spojené s ženským zdravím. Rod od Vás očekává ukončení boje o moc, zdravější rozdělení odpovědnosti, schopnost přijímat pomoc a vytváření vztahů, ve kterých síla jednoho člověka nepotlačuje druhého."
  },
  "4": {
    energy: 4,
    text: "V rodě se mohly po generace opakovat problémy s mocí, autoritou a odpovědností. Někteří lidé se snažili řídit rodinu tlakem, agresí a despotismem, vnucovali blízkým vlastní rozhodnutí a nenechávali jim prostor; jinde se objevil opačný pól, kdy jeden člen rodiny převzal téměř všechno a ostatní ustoupili do pasivity. Rod od Vás očekává zdravější zacházení s vlastní silou, schopnost vést bez diktatury, respektovat samostatnost druhých, rozdělovat odpovědnost a vytvářet stabilní vztahy, ve kterých autorita znamená oporu, ne kontrolu."
  },
  "5": {
    energy: 5,
    text: "Po mnoho generací se v rodě mohly objevovat problémy se studiem, předáváním znalostí a schopností jednoduše formulovat vlastní myšlenky. Současně mohlo docházet k odmítání rodinných tradic, porušování dohod, konfliktům mezi příbuznými a sporům, které někdy dospěly až k soudu. Rod od Vás očekává vytvoření zdravého řádu, respekt k dohodám a zákonům, obnovení rodinné kontinuity a předávání toho, co během života pochopíte, dalším lidem bez zbytečného dogmatismu."
  },
  "6": {
    energy: 6,
    text: "V rodě se nepodařilo plně zpracovat přijetí vlastního vzhledu, jedinečnosti a hodnoty bez potřeby potvrzovat ji prostřednictvím partnera nebo materiálního statusu. Velkou váhu mohlo mít to, jak člověk vypadá, co vlastní a jak jeho život působí na okolí, což následně podporovalo podezíravost, nedůvěru, idealizaci vztahů a závislost na názoru druhých. Rod od Vás očekává přijetí vlastních vnitřních i vnějších vlastností, schopnost vidět člověka do hloubky, budovat důvěru a umět se rozhodnout bez nekonečného hledání dokonalejší možnosti."
  },
  "7": {
    energy: 7,
    text: "V předchozích generacích se mohly opakovat pasivita, nedostatek jasného směru, chaotické přecházení od jednoho cíle k druhému a neschopnost udržet dlouhodobou koncentraci. Problémem mohla být také agrese, nepřátelství, odmítání odpovědnosti a způsob dosahování výsledků pomocí tlaku na ostatní nebo bezohledné „chození přes hlavy“. Rod od Vás očekává schopnost skutečně odpočívat a obnovovat sílu, pečovat o tělo a pohybový aparát, zvolit si vlastní směr, dokončovat započaté věci a jít za výsledkem bez ničení lidí kolem sebe."
  },
  "8": {
    energy: 8,
    text: "V rodě se mohlo po generace opakovat odsuzování, boj za vlastní pravdu, dvojí metr, manipulace a neschopnost vidět jednu situaci z více stran. K tomu se přidával pocit viny, pomstychtivost nebo potřeba před ostatními něco dokazovat, kvůli čemuž se stejné konflikty vracely stále znovu. Rod od Vás očekává poctivost vůči sobě i ostatním, schopnost převzít svůj díl odpovědnosti, pracovat s příčinou a následkem a ukončovat konflikty bez pomsty, manipulace a dlouhodobého hledání viníka."
  },
  "9": {
    energy: 9,
    text: "Po několik generací se mohly opakovat samotářství, uzavřenost, strach z konkurence a neochota předávat dál vlastní znalosti. Člověk mohl mnoho vědět, ale zároveň se nad ostatní povyšovat, nedokončovat svoje záměry nebo se stáhnout ve chvíli, kdy přišel složitější úsek cesty; problémem mohly být také dlouhodobé vztahy a skutečná blízkost. Rod od Vás očekává hluboké rozvíjení vlastních schopností, dokončování toho, co začnete, sdílení zkušeností a schopnost pustit druhé lidi blíž, aniž byste se před světem schovávali za svoje znalosti."
  },
  "10": {
    energy: 10,
    text: "V rodě se mohla opakovat lenost, pasivita, odpor ke změnám a dlouhé čekání na to, že život rozhodne sám. Někteří předci neuměli skutečně odpočívat, takže střídali napětí s úplnou nečinností, zatímco jiní se silně opírali o druhé lidi a nepřebírali plnou odpovědnost za vlastní život. Rod od Vás očekává větší důvěru ve vlastní rozhodnutí, schopnost zachytit správný okamžik a jednat, přijímat změny a současně udržovat zdravou rovnováhu mezi aktivitou a odpočinkem."
  },
  "11": {
    energy: 11,
    text: "Po generace se v rodě mohla síla projevovat přes tlak, hrubost, agresi a snahu vnutit druhým vlastní vůli. Cílů se mohlo dosahovat silou, zastrašováním nebo psychickým či fyzickým nátlakem, zatímco opačným extrémem bylo úplné vyčerpání z práce a neschopnost včas zastavit. Rod od Vás očekává vědomé zacházení s vlastní silou, pravidelné uvolňování přebytečné energie, schopnost odpočívat a vedení lidí způsobem, při kterém vedle Vás nemusí nikdo bojovat o právo rozhodovat o vlastním životě."
  },
  "12": {
    energy: 12,
    text: "V předchozích generacích se mohl hluboce zakořenit model oběti, kdy člověk řešil životy všech kolem, ale vlastní problémy nechával bez skutečného řešení. Časem se z pomoci stávala křivda, potřeba být nepostradatelný a očekávání vděčnosti, zatímco vlastní potřeby a přání zůstávaly nejasné nebo úplně potlačené. Rod od Vás očekává osobní hranice, převzetí odpovědnosti za vlastní život, schopnost pomáhat bez vytváření dluhu a poznání toho, co skutečně potřebujete právě Vy."
  },
  "13": {
    energy: 13,
    text: "V rodě se mohla opakovat nezdravá přitažlivost k riziku, podceňování nebezpečí a současně složitý vztah ke smrti, ztrátě a velkým životním změnám. Někteří lidé nedokončovali to, co začali, jiní naopak ničili fungující věci jen proto, aby znovu cítili změnu a intenzitu. Rod od Vás očekává vědomější zacházení se životem, dokončování započatých procesů, schopnost včas pustit to, co už skončilo, a odmítnutí destruktivního adrenalinu, fyzické agrese a nepromyšleného ničení."
  },
  "14": {
    energy: 14,
    text: "Po generace mohl chybět zdravý smysl pro míru. Mohlo se objevovat přejídání, alkohol, jiné závislosti, nezdravé zacházení s penězi, neschopnost doplňovat vlastní vnitřní zdroje a dlouhé držení starých křivd nebo idealizované minulosti. Současně mohl zůstávat nevyužitý tvůrčí potenciál, protože praktické povinnosti vždy dostaly přednost. Rod od Vás očekává umírněnost, zdravější vztah k penězům a vlastnímu tělu, schopnost odpouštět a pustit minulost, stabilitu ve vztazích a skutečný prostor pro vlastní tvorbu."
  },
  "15": {
    energy: 15,
    text: "V rodě se po generace mohly silně projevovat závist, chamtivost, mazanost, žárlivost, nekontrolované vášně a nejrůznější závislosti. Problémem nebyla pouze samotná temnější stránka člověka, ale především neschopnost ji vidět, přijmout a vědomě řídit, takže postupně začala ovládat vztahy i rozhodování. Rod od Vás očekává schopnost vidět vlastní slabiny bez sebeklamu, pracovat se svými touhami, nepoužívat manipulaci a vliv proti druhým, včas zastavovat závislosti a zachovat si schopnost sebeironie."
  },
  "16": {
    energy: 16,
    text: "V předchozích generacích se mohly opakovat chamtivost, přílišná fixace na majetek a status, touha po moci a přesvědčení, že vlastní hodnota stojí hlavně na materiálním úspěchu. Současně se objevovala nestabilita v práci, bydlení nebo vztazích a neschopnost přijmout jiný pohled, dokud nepřišla tvrdá životní změna. Rod od Vás očekává osobní a duchovní růst, vytvoření stabilnějších vztahů, schopnost po ztrátě postavit život znovu a přijetí toho, že skutečná opora nemůže stát pouze na penězích, majetku a kontrole."
  },
  "17": {
    energy: 17,
    text: "V rodě mohl zůstávat velký nevyužitý potenciál, který se nedostal do skutečné realizace kvůli nejistotě, apatii, strachu ukázat se nebo neschopnosti rozpoznat vlastní talent. Druhou krajností byla namyšlenost, pýcha, nezdravé sobectví a přehnané nároky na okolí, kvůli kterým člověk odmítal příležitosti nebo lidi, kteří mu mohli pomoci růst. Rod od Vás očekává větší samostatnost, důvěru ve vlastní schopnosti, rozvoj talentu, ochotu být vidět a schopnost přijímat dobré příležitosti bez strachu i bez pocitu vlastní nadřazenosti."
  },
  "18": {
    energy: 18,
    text: "Po generace se v rodě mohly objevovat deprese, strachy, fóbie a silná tendence utíkat před realitou do fantazií, iluzí, alkoholu, hazardu nebo jiných závislostí. Mohlo docházet k nadměrné fixaci na magii a věštění, k duševním onemocněním, sebeklamu, dvojznačnosti, pomluvám, negativnímu myšlení, apatii a dlouhodobé nečinnosti; u některých lidí se přidával také problém s nadváhou. Rod od Vás očekává schopnost rozeznat realitu od vlastního strachu, nepoužívat fantazii jako únik, řešit závislosti a nasměrovat svoji citlivost, představivost a intuici tak, aby skutečný život rozvíjely místo toho, aby ho nahrazovaly."
  },
  "19": {
    energy: 19,
    text: "V rodě se mohla opakovat nadměrná sebekritika, vnitřní sebezničení, workoholismus, agrese, pýcha, despotismus a strach převzít skutečnou odpovědnost za vlastní sílu. Ostrý jazyk a tlak na okolí komplikovaly dlouhodobé vztahy, zatímco nenaplněná energie mohla postupně přecházet do apatie a depresivních stavů. Rod od Vás očekává širší využití vlastního potenciálu, schopnost rozložit energii mezi více oblastí života, zmírnit tlak na blízké a přestat dokazovat vlastní hodnotu přes výkon, kontrolu a neustálé překonávání sebe sama."
  },
  "20": {
    energy: 20,
    text: "Po generace se mohly v rodině hromadit křivdy, agrese, netrpělivost, pomstychtivost a konflikty mezi příbuznými, které někdy pokračovaly až k soudním sporům nebo úplnému odmítnutí některého člena rodiny. Přidávat se mohla pýcha, nadměrná fixace na materiální věci, sebeobětování a konflikty založené na národnosti, víře nebo přesvědčení. Rod od Vás očekává obnovování přerušených vazeb tam, kde je to možné, schopnost odpouštět bez dalšího živení staré křivdy, respekt k vlastním kořenům a ukončení modelu, ve kterém se člověk při konfliktu jednoduše vyškrtne z rodiny."
  },
  "21": {
    energy: 21,
    text: "V rodě se mohly po generace objevovat omezený pohled na svět, konfliktnost, odmítání odlišnosti a silná citlivost na kritiku, kvůli které bylo obtížné přiznat chybu nebo realisticky posoudit vlastní možnosti. K tomu se mohla přidávat apatie, nedůvěra ve vlastní schopnosti, spěch při dosahování velkých cílů a finanční rozhodnutí, která člověka později připravila o svobodu. Rod od Vás očekává širší pohled na svět, respekt k jiným národům, kulturám, víře a způsobům života, schopnost přiznat vlastní chybu, trpělivě budovat velké výsledky a vyhýbat se životu postavenému na dlouhodobých dluzích."
  },
  "22": {
    energy: 22,
    text: "Mnoho generací mohlo žít ve skutečném nebo vnitřním vězení, které vznikalo přes závislosti, tvrdé životní podmínky, omezené myšlení nebo potřebu potlačovat vůli ostatních. Mohlo docházet ke ztrátě domova, pobytu ve vězení, dlouhodobému připoutání k nemocničnímu prostředí, těžké práci, chaotickému způsobu života a různým formám závislosti, přičemž touha po absolutní svobodě někdy vedla k ještě větší nesvobodě. Rod od Vás očekává samostatnost, schopnost začínat znovu, svobodu bez útěku od odpovědnosti a vytvoření takového života, ve kterém Vás neovládá člověk, návyk, dluh ani vlastní strach z jakéhokoli omezení."
  }
};

const femaleAncestralTaskPositions = ["P", "X", "femaleOuterSum", "E1"];
const maleAncestralTaskPositions = ["F", "Y", "maleOuterSum", "E1"];

function getAncestralTaskTextByEnergy(energy) {
  return ancestralTaskTexts[String(energy)] || null;
}

function prepareAncestralTaskValues(result, reduceNumber) {
  const reducer =
    typeof reduceNumber === "function"
      ? reduceNumber
      : function(num) {
          let value = Number(num);

          while (value > 22) {
            value = String(value)
              .split("")
              .reduce(function(sum, digit) {
                return sum + Number(digit);
              }, 0);
          }

          return value;
        };

  return Object.assign({}, result, {
    femaleOuterSum: reducer(Number(result.P) + Number(result.X)),
    maleOuterSum: reducer(Number(result.F) + Number(result.Y))
  });
}

function collectAncestralTasks(result, positions, line) {
  return positions
    .map(function(position) {
      const energy = result[position];

      if (
        energy === undefined ||
        energy === null ||
        energy === ""
      ) {
        return null;
      }

      const data = getAncestralTaskTextByEnergy(energy);

      return {
        line: line,
        position: position,
        energy: Number(energy),
        text: data ? data.text : ""
      };
    })
    .filter(Boolean);
}

function findAncestralTasks(result, reduceNumber) {
  const prepared = prepareAncestralTaskValues(result, reduceNumber);

  return {
    female: collectAncestralTasks(
      prepared,
      femaleAncestralTaskPositions,
      "female"
    ),

    male: collectAncestralTasks(
      prepared,
      maleAncestralTaskPositions,
      "male"
    )
  };
}

function escapeHtml(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderAncestralTaskItem(item) {
  if (!item || !item.text) return "";

  return (
    '<div class="program-found-item ancestral-task-item ancestral-task-energy-' +
      item.energy +
    '">' +
      '<div class="energy-text">' +
        "<p>" +
          '<span class="energy-marker">(' +
            escapeHtml(item.energy) +
          ")</span> " +
          escapeHtml(item.text) +
        "</p>" +
      "</div>" +
    "</div>"
  );
}

function renderAncestralTaskSection(mainTitle, intro, items, extraClass) {
  const content = (items || [])
    .map(renderAncestralTaskItem)
    .join("");

  return (
    '<section class="ancestral-tasks-print-page ' + extraClass + '">' +
      '<div class="ancestral-tasks-print-inner">' +
        "<h2>" + escapeHtml(mainTitle) + "</h2>" +
        '<div class="ancestral-tasks-intro">' +
          escapeHtml(intro) +
        "</div>" +
        '<div class="ancestral-tasks-list">' +
          content +
        "</div>" +
      "</div>" +
    "</section>"
  );
}

function renderAncestralTasksHTML(tasksOrResult, reduceNumber) {
  const tasks =
    tasksOrResult &&
    Array.isArray(tasksOrResult.female) &&
    Array.isArray(tasksOrResult.male)
      ? tasksOrResult
      : findAncestralTasks(tasksOrResult, reduceNumber);

  const mainTitle = "Hlavní úkoly pro Vás od Vašich předků";

  return (
    '<div class="energy-item programs-card ancestral-tasks-card ancestral-tasks-print-card">' +
      renderAncestralTaskSection(
        mainTitle,
        "V ženské rodové linii se po generace nepodařilo plně zpracovat tyto úkoly:",
        tasks.female,
        "ancestral-tasks-female"
      ) +
      renderAncestralTaskSection(
        mainTitle,
        "V mužské rodové linii se po generace nepodařilo plně zpracovat tyto úkoly:",
        tasks.male,
        "ancestral-tasks-male"
      ) +
    "</div>"
  );
}

module.exports = {
  ancestralTaskTexts,
  getAncestralTaskTextByEnergy,
  findAncestralTasks,
  renderAncestralTasksHTML
};
