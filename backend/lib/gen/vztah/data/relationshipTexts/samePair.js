// =====================================================================
// TEXTY PRO STEJNOPOHLAVNÍ PÁRY (Typ páru: "Dva muži" / "Dvě ženy")
//
// Používá se JEN ve dvou zónách vztahového rozboru:
//   attraction = Co se partnerovi/partnerce líbí a proč si ho/ji vybral/a
//   missing    = Co partner/partnerka ve vztahu neprojevuje
//
// Klasický pár (žena + muž) tyto texty nikdy nepoužívá, tam zůstává vše
// beze změny (attraction.js, missing.js).
//
// men   = dva muži. Energie 5–22 berou původní společné texty (jsou psané
//         v mužském rodě "partner"), proto jsou tady jen 1–4.
// women = dvě ženy. Všech 22 energií v ženském rodě.
// Pokud pro energii text chybí, použije se původní společný text.
// =====================================================================

module.exports = {
  attraction: {
    men: {
      "1": `Tohoto partnera si vybíráte hlavně pro jeho pohotovost, bystrou hlavu a schopnost pustit se do věcí hned, bez dlouhého váhání. Líbí se Vám, že umí mluvit, má nápady, rychle se zorientuje a dokáže Vás něčím zaujmout už v prvním rozhovoru. Vedle něj máte pocit, že se pořád něco děje a že život nestojí na místě.

Časem na něm můžete nejvíc oceňovat jeho iniciativu a šikovnost. Když je potřeba něco začít, domluvit nebo vymyslet, je to často právě on, kdo udělá první krok. Přitahuje Vás, že se s ním nenudíte a že umí proměnit obyčejný den v malé dobrodružství.`,

      "2": `Tohoto partnera si vybíráte hlavně pro jeho klid, vnímavost a schopnost naslouchat. Nemusí být středem pozornosti, ale když promluví, má jeho slovo váhu. Vedle něj cítíte, že Vás vnímá i beze slov a že Vám rozumí víc, než dává najevo.

Časem na něm můžete nejvíc oceňovat jeho intuici a diskrétnost. Můžete mu svěřit i věci, o kterých byste jinde mlčel, protože víte, že je nezneužije. Vedle něj se můžete uvolnit a přestat hrát roli toho, kdo všechno zvládá sám. Přitahuje Vás jeho tichá síla a pocit, že v jeho přítomnosti se můžete zastavit a nadechnout.`,

      "3": `Tohoto partnera si vybíráte hlavně pro jeho péči, velkorysost a schopnost vytvořit vedle Vás pocit bezpečí a domova. Trojka dobře vnímá potřeby druhého, všímá si krásy, vkusu a drobných detailů, takže vedle něj se cítíte skutečně viděný. Líbí se Vám, když má svůj směr, umí vydělávat, dokáže se postarat o společné zázemí a v důležitých chvílích se o něj můžete opravdu opřít.

Postupem času na něm můžete nejvíc oceňovat, že Vám dovolí být uvolněnější a nemusíte vedle něj neustále organizovat celý svět. Velmi přitažlivá může být jeho romantičnost, tvořivost a schopnost vytvořit příjemný domov, a přitom Vám ponechat prostor pro vlastní realizaci, tvorbu a peníze. Pro trojku je blízkost, domov a pocit, že vedle sebe má skutečného partnera, velmi důležitý, a právě tuto oddanost společnému životu na něm můžete oceňovat nejvíc.`,

      "4": `Tohoto partnera si vybíráte hlavně pro jeho vnitřní pevnost, rozhodnost a schopnost nést odpovědnost, aniž byste mu museli všechno připomínat. Je to člověk, kterého můžete respektovat a který se neztratí ve chvíli, kdy přijdou peníze, práce, rodinné problémy nebo důležité rozhodnutí. Přitahuje Vás, že ví, co chce, umí jednat a nemusíte ho neustále tlačit dopředu.

Časem můžete nejvíc oceňovat právě jeho spolehlivost a schopnost stát si za svým, a přitom s Vámi nebojovat o moc v každé maličkosti. Čtyřka dokáže převzít vedení, řešit praktické a finanční otázky a vytvořit pevné zázemí, takže vedle něj nemusíte automaticky přecházet do režimu kontroly. Právě takový partner Vám může dát velmi vzácný pocit, že konečně nemusíte být jediný, kdo všechno drží pohromadě.`
    },

    women: {
      "1": `Tuto partnerku si vybíráte hlavně pro její živost, pohotovost a schopnost pustit se do věcí hned, bez dlouhého váhání. Líbí se Vám, že umí mluvit, má jiskru, rychle reaguje a dokáže Vás něčím zaujmout už v prvním rozhovoru. Vedle ní máte pocit, že se pořád něco děje a že život nestojí na místě.

Časem na ní můžete nejvíc oceňovat její iniciativu, šikovnost a odvahu začínat nové věci. Dokáže Vás nadchnout pro plán, který byste sama dlouho odkládala, a umí Vás povzbudit, když se zaseknete. Přitahuje Vás, že se s ní nenudíte a že vedle ní se věci konečně dávají do pohybu.`,

      "2": `Tuto partnerku si vybíráte hlavně pro její jemnost, intuici a zvláštní klid, který kolem sebe vytváří. Nemusí všechno říkat nahlas, a přesto přesně vycítí, co se ve Vás děje. Má v sobě určité tajemství, a právě to Vás k ní přitahuje.

Časem na ní můžete nejvíc oceňovat, že Vás umí vyslechnout a nehodnotí Vás. Můžete jí svěřit i věci, o kterých byste jinde mlčela, protože víte, že je nezneužije. Přitahuje Vás její moudrost a to, že často dřív než Vy pozná, jaké rozhodnutí je správné.`,

      "3": `Tuto partnerku si vybíráte hlavně pro její jemnost, péči a schopnost vytvořit kolem sebe příjemné prostředí. Trojka bývá upravená, vřelá, romantická, má ráda krásu a zároveň umí vytvořit domov, do kterého se chcete vracet. Často v sobě nese přirozenou hojnost, smyslnost a tvořivost, takže vedle ní působí život plněji.

Postupem času na ní můžete nejvíc oceňovat, že Vás podporuje a nechává Vám prostor pro vlastní realizaci, aniž by s Vámi neustále soupeřila o vedení. Umí být silná ve svém světě, a přitom doma nevytváří boj o to, kdo má větší moc. Přitažlivá je pro Vás také její péče o rodinu a společné zázemí, protože právě blízkost, teplo a pocit, že vedle sebe máte skutečnou partnerku, dávají vztahu největší hodnotu.`,

      "4": `Tuto partnerku si vybíráte hlavně pro její sílu, spolehlivost a schopnost mít věci pod kontrolou. Čtyřka ví, co chce, má řád, umí hospodařit, organizovat a v krizové situaci nepanikaří, takže vedle ní cítíte, že máte za zády někoho, kdo nepovolí. Líbí se Vám, že je na ni spolehnutí a že její slovo platí.

Postupem času na ní můžete nejvíc oceňovat její podporu, praktičnost a schopnost vytvořit stabilní domov. Velmi přitažlivá může být partnerka, která Vám důvěřuje, umí poradit, drží domácnost i finance v pořádku a zároveň respektuje Váš názor i Vaši potřebu také nést odpovědnost. Když svoji sílu nepoužívá k soupeření s Vámi, ale ke společnému budování, vzniká vedle ní vztah, ve kterém máte pocit pevné půdy pod nohama.`,

      "5": `Tuto partnerku si vybíráte hlavně pro její inteligenci, způsob, jakým přemýšlí, mluví a dokáže Vám vysvětlit věci tak, že najednou dávají větší smysl. Pětka působí dojmem člověka, který má v sobě určitý vnitřní řád, svoje hodnoty a pevnější pohled na život, a právě to může vytvářet pocit bezpečí i respektu. Často se Vám na ní líbí, že se máte o čem bavit, dokáže Vás něčemu naučit, rozšířit Vám obzory a přinášet do vztahu nové informace, názory nebo zkušenosti.

Postupem času můžete nejvíc oceňovat její schopnost držet slovo, vážit si rodiny a vytvářet vlastní tradice, které dávají vztahu pocit pevnosti. Velmi přitažlivé může být i to, že partnerka podporuje Váš růst, vidí ve Vás potenciál a má radost z Vašich úspěchů. Pětka umí vytvořit vztah, ve kterém máte pocit, že vedle sebe nestojíte jen jako dva lidé, kteří spolu žijí, ale zároveň jako dva lidé, kteří se navzájem posouvají a pořád mají co objevovat.`,

      "6": `Tuto partnerku si vybíráte hlavně pro pocit, který vedle ní máte. Může působit velmi příjemně, hezky, upraveně, mít dobrý vkus, přirozený šarm a schopnost vytvořit kolem sebe atmosféru, ve které se chcete zdržet déle. Velmi silná bývá také fyzická přitažlivost, protože šestka přináší smyslnost, krásu, dotek, něhu a schopnost dát druhé pocit, že je chtěná a vnímaná.

Časem na partnerce můžete nejvíc milovat její péči, schopnost vytvořit krásný domov, příjemnou atmosféru a vztah, ve kterém se člověk cítí skutečně blízko druhému. Líbí se Vám, když partnerka umí projevit city přirozeně, obejmout Vás, všimnout si detailu, udělat hezké gesto nebo vytvořit obyčejný večer tak, že má najednou úplně jinou atmosféru. Velkou hodnotu má také její společenskost a schopnost navazovat kontakty, protože šestka často umí být mezi lidmi lehká, přitažlivá a zároveň velmi příjemná.`,

      "7": `Tuto partnerku si vybíráte hlavně pro její energii, rozhodnost a pocit, že s ní život nebude stát na místě. Často působí jako někdo, kdo chce něco dělat, někam jet, něco vybudovat nebo se k něčemu konkrétnímu dostat, a právě tato vnitřní dynamika může být na začátku vztahu velmi silně přitažlivá. Vedle ní máte pocit, že se věci hýbou, vznikají plány a společný život má směr.

Postupem času můžete nejvíc oceňovat její schopnost jednat, dotahovat věci a nenechat vztah dlouho stát na jednom místě. Může Vás motivovat ke sportu, cestování, novým zkušenostem nebo k tomu, abyste se konečně pustila do něčeho, co jste dlouho odkládala. Velmi příjemný bývá i pocit, že máte vedle sebe člověka, který se nezalekne změny, dokáže rychle zareagovat a umí převést společné plány z řečí do reality.`,

      "8": `Tuto partnerku si vybíráte hlavně pro její spolehlivost, rozvahu a schopnost zachovat si chladnou hlavu ve chvíli, kdy ostatní začnou reagovat příliš emotivně. Často působí férově, přemýšlí nad důsledky svých rozhodnutí a potřebuje mít věci srovnané, takže vedle ní můžete cítit větší jistotu, že problémy nebude řešit úplně impulzivně.

Velmi příjemná může být také její schopnost hledat dohodu a podívat se na situaci z více stran. Pokud je osmička v dobrém projevu, partnerka Vás nebude při první chybě okamžitě odsuzovat, umí vyslechnout argumenty a hledat řešení, které bude přijatelné pro obě. Časem právě tato vlastnost vytváří pocit, že vedle sebe máte dospělého člověka, se kterým se dá normálně domluvit i na nepříjemných věcech a který respektuje hranice, pravidla i vzájemné dohody.`,

      "9": `Tuto partnerku si vybíráte hlavně pro její hloubku. Často nepůsobí prvoplánově, má bohatý vnitřní svět, přemýšlí nad věcmi do větší hloubky a může mít znalosti nebo zájmy, ke kterým se běžně nedostanete. Vedle ní můžete mít pocit, že každým dalším rozhovorem objevujete další vrstvu její osobnosti, a právě tato určitá tajemnost bývá velmi přitažlivá.

Postupem času můžete nejvíc oceňovat její moudrost, klid a schopnost být samostatným člověkem, který nepotřebuje partnerku kontrolovat každou hodinu. Devítka dokáže respektovat osobní prostor a zároveň nabídnout velmi hluboké spojení ve chvíli, kdy se skutečně otevře. Líbí se Vám také to, že se na ni dá obrátit s vážným tématem, protože často dokáže situaci rozebrat do hloubky, všimnout si věcí, které ostatním unikají, a předat zkušenost bez zbytečného povrchního uklidňování.`,

      "10": `Tuto partnerku si vybíráte hlavně pro její lehkost, optimismus a zvláštní schopnost dostávat se do zajímavých situací. Může působit, jako by se kolem ní pořád něco dělo, přicházely nové možnosti, lidé, nápady a příležitosti, a právě díky tomu s ní vztah nepůsobí těžce ani předvídatelně. Často umí rychle zachytit šanci a využít okamžik, který by někdo jiný vůbec neviděl.

Časem můžete velmi oceňovat její schopnost přinášet do života pohyb, nové kontakty, cestování a větší materiální možnosti. Pokud je desítka v dobrém projevu, partnerka se nebojí úspěchu, umí zacházet s penězi s větší lehkostí a zároveň Vás může učit vidět možnosti i tam, kde jste předtím viděla jen problém. Vedle ní máte často pocit, že život může být větší, zajímavější a štědřejší, protože desítka umí velmi přirozeně spojovat intuici, správné načasování a schopnost být ve správnou chvíli na správném místě.`,

      "11": `Tuto partnerku si vybíráte hlavně pro její energii, fyzickou přítomnost a pocit, že vedle ní všechno působí živěji. Často má silnou vůli, výraznou sexualitu, přirozenou sílu a schopnost rychle Vás strhnout k pohybu, sportu, aktivitě nebo nějaké nové výzvě. Může působit velmi magneticky právě tím, že z ní cítíte energii, rozhodnost a chuť žít naplno.

Postupem času můžete nejvíc oceňovat její schopnost podržet Vás, dodat Vám sílu a motivovat Vás ve chvíli, kdy sama nemáte dostatek energie. Velkou roli zde hraje také fyzická a sexuální kompatibilita, dotek, společný sport, tanec nebo jakákoli aktivita, při které spolu něco skutečně prožíváte tělem. Jedenáctka umí vztahu dát obrovský náboj a pokud tuto sílu používá zdravě, vedle takové partnerky můžete mít pocit, že jste silnější, odvážnější a schopná zvládnout mnohem víc.`,

      "12": `Tuto partnerku si vybíráte hlavně pro její jemnost, citlivost a schopnost opravdu vnímat, co se ve Vás děje. Často dokáže poznat, že něco není v pořádku ještě dřív, než to sama pojmenujete, umí projevit soucit, vyslechnout Vás a vytvořit pocit, že se před ní nemusíte pořád držet. Právě tato hluboká empatie může být na začátku vztahu velmi silně přitažlivá.

Postupem času můžete nejvíc oceňovat její ochotu pomoci, citlivost k Vašim slabším místům a schopnost být s Vámi i v období, kdy nejste ve své nejlepší formě. Dvanáctka může vytvořit velmi hluboké emocionální spojení, protože se nebojí zranitelnosti a dokáže vnímat vztah i na jemnější psychologické úrovni. Pokud má zdravé hranice, její péče nepůsobí dusivě a právě díky tomu můžete vedle ní cítit velkou míru důvěry, pochopení a přijetí.`,

      "13": `Tuto partnerku si vybíráte hlavně pro její sílu, odvahu a schopnost udělat změnu, kterou by jiný člověk odkládal několik let. Často působí jako někdo, kdo se nebojí začít znovu, opustit nefunkční věci a rychle změnit směr, když cítí, že stará cesta už nikam nevede. Vedle ní může být život intenzivní, živý a plný momentů, které Vás donutí vystoupit z pohodlí a podívat se na sebe úplně jinak.

Časem můžete nejvíc oceňovat právě její schopnost nezůstat roky uvězněná v něčem, co už dávno nefunguje. Třináctka umí velmi dobře čistit prostor, měnit návyky, uzavírat staré etapy a vytvořit místo pro něco nového. Pokud společně projdete těžším obdobím, tato partnerka Vás může překvapit tím, jak rychle se dokáže zvednout, přestavět celý systém a jít dál silnější. Právě tato schopnost obnovy a transformace může být jednou z jejích nejpřitažlivějších vlastností.`,

      "14": `Tuto partnerku si vybíráte hlavně pro její klid, jemnost a velmi příjemnou energii. Často nepůsobí hlučně ani tlačivě, spíš vedle ní cítíte, že můžete zpomalit, vydechnout a být chvíli v normálním klidu. Může mít velmi jemný vkus, cit pro krásu, harmonii a schopnost vytvořit příjemnou atmosféru i z úplně obyčejného okamžiku.

Postupem času můžete nejvíc oceňovat její schopnost vztah uklidnit, vracet věci do rovnováhy a nepřehánět každý problém do extrému. Čtrnáctka umí člověka naučit všímat si maličkostí, užívat si společný čas, umění, cestování, dobré jídlo nebo prostě večer, kdy spolu jen sedíte a nic nemusíte řešit. Pokud má tato energie dostatek vnitřní stability, vedle ní často cítíte bezpečí, lehkost a příjemný pocit, že vztah nemusí být pořád plný dramatu, aby byl hluboký.`,

      "15": `Tuto partnerku si vybíráte hlavně pro velmi silnou chemii, sexualitu a pocit, že mezi Vámi okamžitě vzniklo něco intenzivního. Často má výrazné charisma, silnou přítomnost a schopnost probudit emoce, které jste s někým jiným možná vůbec nezažívala. Přitažlivost může být fyzická, emocionální i psychologická a právě tato směs vytváří pocit, že Vás dokáže zasáhnout velmi hluboko.

Postupem času na ní můžete nejvíc oceňovat otevřenost k tématům, o kterých se jiní lidé bojí mluvit. Patnáctka umí otevřít sexualitu, peníze, žárlivost, slabosti, tajná přání i věci, které si člověk běžně nechává pro sebe. Pokud s touto energií obě zacházíte vědomě, vztah může být velmi pravdivý a hluboký, protože před sebou postupně odhalíte i ty části osobnosti, které běžně ukazujete jen málokomu. Právě schopnost přijmout partnerku i s jejími temnějšími stránkami může vytvářet velmi silné pouto a pocit, že se před sebou nemusíte na nic hrát.`,

      "16": `Tuto partnerku si vybíráte hlavně pro její sílu, rozhodnost a zvláštní schopnost vzít něco, co už nefunguje, a opravdu s tím něco udělat. Často nepůsobí jako někdo, kdo bude roky sedět u stejného problému a pouze si na něj stěžovat. Když vidí, že je potřeba něco změnit, dokáže přestavět systém, pustit starý způsob života a začít budovat nový, což může vedle ní vytvářet velmi silný pocit, že společně zvládnete i větší životní otřesy.

Časem na ní můžete nejvíc oceňovat právě její budovatelskou energii. Šestnáctka má schopnost dát dohromady dům, projekt, firmu, nový životní režim nebo celý plán budoucnosti a postupně ho převést do reality. Velmi příjemný může být i pocit, že když něco spadne, tato partnerka se nezhroutí spolu s tím, ale začne přemýšlet, co se dá zachránit, co už potřebujete pustit a co spolu postavíte dál.`,

      "17": `Tuto partnerku si vybíráte hlavně pro její výraznost, talent a pocit, že je v ní něco výjimečného. Může mít velmi zajímavé nápady, kreativní schopnosti, charisma nebo přirozenou schopnost být vidět, aniž by se o to musela přehnaně snažit. Často právě vedle ní začnete víc věřit i vlastním schopnostem, protože sedmnáctka umí druhého člověka povzbudit, pochválit a všimnout si potenciálu, který sám ještě úplně nevidí.

Postupem času můžete nejvíc oceňovat její velké sny, schopnost inspirovat a chuť vytvořit něco, co přesahuje obyčejný každodenní život. Může Vás podporovat v tvorbě, práci, veřejném projevu nebo v nápadu, který ostatním připadá příliš odvážný. Sedmnáctka také umí do vztahu přinést romantiku, komplimenty, krásné události a pocit, že společný život může být opravdu zajímavý a trochu „větší“ než běžná rutina.`,

      "18": `Tuto partnerku si vybíráte hlavně pro její jemnost, citlivost a velmi bohatý vnitřní svět. Často vnímá atmosféru, nálady a drobné změny mnohem citlivěji než ostatní, má silnou představivost a může působit trochu tajemně, protože v sobě nosí mnohem víc, než ukazuje na první pohled. Právě tato emocionální hloubka může vytvářet pocit, že Vás někdo opravdu jemně čte a dokáže zachytit i to, co jste ještě nestihla říct nahlas.

Časem můžete nejvíc oceňovat její fantazii, tvořivost a schopnost vytvářet kolem Vás velmi osobní atmosféru. Osmnáctka umí udělat krásný domov, přinést do vztahu něhu, romantiku, kreativní nápady a spoustu drobných detailů, díky kterým má společný život vlastní náladu. Silná může být také společná intuice, zájem o neobvyklé znalosti a hluboké rozhovory, které vztahu dávají pocit většího propojení.`,

      "19": `Tuto partnerku si vybíráte hlavně pro její sebevědomí, energii a schopnost rozsvítit prostor, do kterého přijde. Často působí aktivně, optimisticky a přirozeně vůdčím způsobem, má chuť něco vytvářet, posouvat a zároveň dokáže strhnout i ostatní. Vedle ní můžete mít pocit větší síly, protože devatenáctka umí motivovat, povzbudit a připomenout Vám, že možnosti jsou často mnohem větší, než se na první pohled zdá.

Postupem času můžete nejvíc oceňovat její štědrost, schopnost postarat se o svoje lidi a přirozenou hrdost na rodinu i společné výsledky. Když je tato energie v dobrém projevu, partnerka Vás netlačí dolů, naopak chce vidět, jak rostete, a dokáže se z Vašeho úspěchu opravdu radovat. Líbí se Vám také její schopnost převzít vedení, rozhodnout se a nést za své rozhodnutí odpovědnost, protože právě díky tomu může ve vztahu vznikat pocit hojnosti, síly a společného směru.`,

      "20": `Tuto partnerku si vybíráte hlavně pro její silný vztah k rodině a kořenům a pro pocit, že o vztahu přemýšlí vážněji a dlouhodobě. Často jí záleží na tom, aby mezi lidmi existovalo opravdové propojení, aby se rodina nerozpadla při prvním konfliktu a aby se zachovaly věci, které mají hodnotu i pro další generaci. Vedle takové partnerky můžete mít pocit, že s Vámi nechce vytvořit pouze vztah pro dnešek, ale skutečný společný rodinný systém.

Časem můžete nejvíc oceňovat její schopnost spojovat lidi, pečovat o příbuzné a vytvářet tradice, které postupně začnou patřit právě Vaší rodině. Dvacítka často bere velmi vážně děti, společný život a předávání zkušeností dál, takže ve vztahu může přinášet pocit kontinuity a stability. Její silná stránka se projeví i tím, že dokáže odpouštět, dívat se na rodinné situace ve větších souvislostech a postupně uzdravovat vztahy, které byly dlouho komplikované.`,

      "21": `Tuto partnerku si vybíráte hlavně pro její otevřenost světu a pocit, že se vedle ní Váš život přirozeně rozšiřuje. Může mít zkušenosti s jinými zeměmi, jazyky, kulturami nebo jednoduše přemýšlet mnohem svobodněji a ve větším měřítku. Často Vás přitáhne právě tím, že nevidí jedinou správnou cestu a dokáže ukázat možnosti, které by Vás samotnou možná vůbec nenapadly.

Postupem času můžete nejvíc oceňovat její toleranci, schopnost domluvit se s velmi rozdílnými lidmi a chuť společně poznávat svět. Cestování, změna země, nové jazyky, technologie nebo mezinárodní prostředí se vedle ní mohou stát přirozenou součástí života. Jednadvacítka umí vztahu dát pocit svobody a růstu, protože partnerka vedle Vás nestaví další zdi, ale často Vám pomáhá překročit ty, které jste si předtím vytvořila sama.`,

      "22": `Tuto partnerku si vybíráte hlavně pro její lehkost, humor a schopnost udělat život mnohem méně komplikovaný. Může působit mladistvě bez ohledu na věk, snadno se nadchne pro nový nápad, umí být spontánní a často Vás vytáhne do situací, do kterých byste se sama nikdy nevydala. Vedle ní můžete mít pocit větší svobody a zároveň se znovu naučit dělat věci jen proto, že Vás baví.

Časem můžete nejvíc oceňovat její schopnost začít znovu a nezůstávat dlouho zaseknutá v tom, co se nepovedlo. Dvaadvacítka umí přinášet nové nápady, humor, kreativitu a lehkost i do období, která by jiný pár prožíval velmi těžce. Velmi hezky se může projevit také ve vztahu k dětem, protože dokáže být hravá, vymýšlet s nimi neobvyklé věci a zároveň celou rodinu vytahovat z příliš vážného režimu. Když se k této spontánnosti přidá odpovědnost, vzniká partnerka, se kterou se můžete cítit svobodně a zároveň vědět, že se o ni dá skutečně opřít.`
    }
  },

  missing: {
    men: {
      "1": `Tento partner ve vztahu málo projevuje iniciativu a otevřenou komunikaci, a druhého to časem začne trápit. Nápady má, ale nerealizuje je, slibuje a odkládá, nebo čeká, až začne ten druhý. O svých přáních mluví jen náznaky, nebo o důležitých věcech prostě mlčí.

Partner pak má pocit, že všechno stojí jen na něm, že musí všechno vymyslet a rozjet sám a z druhého každou informaci páčit. Vztahu pomůže, když tento partner začne dotahovat slíbené, říkat nahlas, co chce a co prožívá, a občas sám udělá první krok.`,

      "2": `Tento partner ve vztahu málo projevuje vnímavost, klid a schopnost naslouchat, a druhého to časem začne trápit. Nevšimne si nálady druhého, přeslechne náznaky, místo naslouchání rychle hodnotí nebo radí a o pocitech mluví nerad nebo vůbec.

Partner se pak vedle něj cítí neviděný a osamělý, i když je fyzicky nablízku, a postupně se přestane svěřovat. Vztahu pomůže, když tento partner zpomalí, nechá druhého domluvit, začne se víc ptát, jak se má, a dá najevo, že ho jeho vnitřní svět opravdu zajímá.`,

      "3": `Tento partner ve vztahu málo projevuje odpovědnost za společný život a ochotu férově se dělit o povinnosti, a druhého to časem začne trápit. Trojka je citlivá, romantická a dobře vnímá potřeby druhého, zároveň však může snadno sklouznout do příliš pohodlné pozice, nebo naopak všechno zařídit sám, rozhodnout za druhého a postupně držet finance, domácnost i většinu důležitých rozhodnutí ve vlastních rukou.

Tím se může vytvořit nepříjemný kruh: čím víc věcí převezme jeden, tím víc se druhý uvolní, a ten aktivnější začne mít pocit, že vedle sebe nemá dostatečně zodpovědného partnera. Ten pasivnější se zase necítí potřebný ani obdivovaný. Citlivým bodem může být také příliš silný vliv rodičů, zejména matky, na rozhodnutí páru. Velkým tématem je proto hlavně rozdělení odpovědnosti a schopnost nechat druhého některé věci skutečně nést.`,

      "4": `Tento partner ve vztahu málo projevuje klidnou, spolehlivou pevnost a respekt k názoru druhého, a druhého to časem začne trápit. Čtyřka potřebuje cítit vlastní sílu, odpovědnost a možnost být tím, kdo umí v důležité chvíli rozhodnout, ale v mínusu snadno přechází do tvrdosti a kontroly.

Pokud začne druhého příliš řídit, diktovat mu pravidla a očekávat, že všechno bude podle něj, partner se může začít bránit právě tím, že sám zesílí a převezme ještě větší část vedení. Stejně těžké je to i obráceně, když svoji pevnost neprojeví vůbec, rozhodnutí odkládá a nechává druhého, aby všechno nesl sám. Potom už spolu nebojujete o řešení problému, ale o to, kdo bude mít ve vztahu poslední slovo.`
    },

    women: {
      "1": `Tato partnerka ve vztahu málo projevuje iniciativu a otevřenou komunikaci, a druhou to časem začne trápit. Nápady má, ale nerealizuje je, slibuje a odkládá, nebo čeká, až začne ta druhá. O svých přáních mluví jen náznaky, nebo o důležitých věcech prostě mlčí.

Partnerka pak má pocit, že všechno stojí jen na ní, že musí všechno vymyslet a rozjet sama a z druhé každou informaci páčit. Vztahu pomůže, když tato partnerka začne dotahovat slíbené, říkat nahlas, co chce a co prožívá, a občas sama udělá první krok.`,

      "2": `Tato partnerka ve vztahu málo projevuje vnímavost, klid a schopnost naslouchat, a druhou to časem začne trápit. Nevšimne si nálady druhé, přeslechne náznaky, místo naslouchání rychle hodnotí nebo radí a o pocitech mluví nerada nebo vůbec.

Partnerka se pak vedle ní cítí neviděná a osamělá, i když je fyzicky nablízku, a postupně se přestane svěřovat. Vztahu pomůže, když tato partnerka zpomalí, nechá druhou domluvit, začne se víc ptát, jak se má, a dá najevo, že ji její vnitřní svět opravdu zajímá.`,

      "3": `Tato partnerka ve vztahu málo projevuje měkkost, důvěru a ochotu férově se dělit o odpovědnost, a druhou to časem začne trápit. Trojka má velmi silnou schopnost všechno zařídit sama, takže pokud partnerka něco neudělá dostatečně rychle, snadno to převezme, rozhodne za ni a postupně začne držet finance, domácnost i většinu důležitých rozhodnutí ve vlastních rukou.

Právě tím se může vytvořit nepříjemný kruh: čím víc věcí za druhou převezme, tím víc se ta druhá uvolní, a jí začne ještě silněji vadit, že vedle sebe nemá dostatečně aktivní a zodpovědnou partnerku. Druhá partnerka se přitom vedle ní necítí potřebná ani obdivovaná. Postupně se přidá kontrola, ztráta respektu a pocit, že všechno musí zvládat sama. Velkým tématem je proto hlavně rozdělení odpovědnosti a schopnost nechat druhou některé věci skutečně nést.`,

      "4": `Tato partnerka ve vztahu málo projevuje důvěru a respekt k vedení druhé, a druhou to časem začne trápit. Čtyřka vede k silné potřebě řídit, kontrolovat a mít věci pod dohledem, takže když něco nefunguje podle jejích představ, může automaticky převzít úkoly i rozhodnutí druhé a přestane jí nechávat prostor.

Časem pak může vzniknout přesně ta situace, která jí začne nejvíc vadit: druhá partnerka se stane pasivní, nerozhodnou a zvyklou, že většinu důležitých věcí vyřeší ona. Přestane ji respektovat, začne ještě více kontrolovat a tlak mezi nimi roste. U této energie bývá proto problémem hlavně boj o vedení vztahu a postupné převzetí příliš velkého množství odpovědnosti jednou z partnerek.`,

      "5": `Tato partnerka ve vztahu málo projevuje chuť učit se nové věci, rozvíjet se a sdílet s druhou svoje poznatky a názory, a druhou to časem začne trápit. Pětka potřebuje cítit, že vztah nestojí na místě a že obě mají o čem mluvit, takže dlouhodobá uzavřenost vůči novému může postupně vytvářet pocit, že se jedna posouvá a druhá zůstává pořád na stejném místě.

Dalším problémem může být nedostatek společných pravidel, tradic a jasně nastavených hodnot. Pokud každá chápe rodinu, věrnost, peníze nebo povinnosti úplně jinak a nedokážete si o tom normálně promluvit, stejné konflikty se budou vracet pořád dokola. Velmi citlivé je také samotné předávání požadavků: místo jednoduchého vysvětlení toho, co člověk potřebuje, může přicházet poučování, kritika nebo očekávání, že partnerka všechno pochopí sama.`,

      "6": `Tato partnerka ve vztahu málo projevuje sebelásku a vnitřní jistotu, a druhou to časem začne trápit: objevuje se nejistota, potřeba neustálého potvrzování vlastní hodnoty nebo přílišná fixace na vzhled a na to, jak ji vnímá okolí. Šestka je velmi citlivá na lásku, krásu a pozornost, takže pokud sama sebe nepřijímá, může od partnerky pořád potřebovat nové důkazy, že je krásná, chtěná a dostatečně milovaná.

Problémy mohou vznikat také z perfekcionismu, podezřívavosti a nedůvěry. Začne příliš sledovat detaily, hledat změny v chování partnerky, porovnávat se s ostatními nebo se na partnerku emocionálně příliš upne. Potom i obyčejná únava, menší množství pozornosti nebo potřeba času o samotě může být vnímána jako odmítnutí. V pozadí těchto problémů velmi často stojí právě nedostatek sebelásky a pocitu vlastní hodnoty.`,

      "7": `Tato partnerka ve vztahu málo projevuje schopnost dotahovat věci do konce: hodně plánuje a mluví o změnách, ale mnohem méně věcí skutečně dokončí, a druhou to časem začne trápit. Sedmička potřebuje pohyb, konkrétní cíle a pocit, že se společný život někam posouvá, takže dlouhá stagnace nebo neustálé odkládání rozhodnutí může postupně vyvolávat velmi silnou nespokojenost.

Problém se může objevit i tehdy, když jí chybí sebevědomí a při první větší překážce začne pochybovat, couvat nebo hledat důvod, proč něco nejde. Jedna z partnerek pak může mít pocit, že musí druhou pořád motivovat a tlačit dopředu. Pokud se k tomu přidá pasivní způsob života, málo pohybu, málo nových zážitků a pořád stejný režim, vztah může rychle ztrácet energii a začít působit mnohem těžší, než ve skutečnosti je.`,

      "8": `Tato partnerka ve vztahu málo projevuje férovost a nadhled, a druhou to časem začne velmi trápit: objevuje se potřeba všechno hodnotit, hledat viníka a rozhodovat, kdo měl pravdu a kdo udělal chybu. Osmička je citlivá na spravedlnost a následky, takže v mínusu se z běžného konfliktu snadno stane dlouhé vyšetřování, během kterého se vytahují staré situace, připomínají se chyby a jedna z partnerek má pocit, že se musí pořád obhajovat.

Velkým problémem může být také pocit viny a přehnaná odpovědnost. Může nést věci, které jí vůbec nepatří, nebo naopak vinu neustále přesouvat na druhou. Pokud se příčina problému nikdy skutečně nepochopí, pár se začne pohybovat v kruhu a opakovat stejný scénář v různých situacích. Někdy mohou být tyto vztahové vzorce velmi podobné tomu, co člověk viděl už u rodičů nebo dalších členů rodiny.`,

      "9": `Tato partnerka ve vztahu málo projevuje otevřenost a ochotu sdílet svůj vnitřní svět, a druhou to časem začne trápit: má pocit, že k jejím skutečným myšlenkám nebo problémům nemá úplný přístup. Devítka má tendenci hodně věcí zpracovávat uvnitř sebe, a pokud se tato vlastnost přežene, přestane sdílet svoje obavy, starosti nebo nespokojenost a partnerka se o problému dozví až ve chvíli, kdy je už velmi hluboký.

Časem se k tomu může přidat chlad, pýcha nebo pocit, že všechno zvládne sama a pomoc druhé vlastně nepotřebuje. Partnerka potom může mít pocit, že vedle ní stojí někdo, kdo ji do svého života pouští jen částečně. Pokud se navíc objeví odsuzování, kritizování nebo neochota podat pomocnou ruku, vzniká velmi zvláštní samota: dva lidé jsou spolu, ale emocionálně si každá žije ve vlastním světě.`,

      "10": `Tato partnerka ve vztahu málo projevuje aktivitu a víru, že věci může změnit sama, a druhou to časem začne trápit: objevuje se pasivita, lenost nebo čekání, až se okolnosti změní samy. Desítka může v mínusu vnímat život jako nekonečnou sérii komplikací a mít pocit, že má jednoduše smůlu, přestože sama opakovaně dělá podobná rozhodnutí nebo se odmítá pohnout z místa.

Právě proto se mohou pořád vracet podobné situace: stejné hádky, stejné finanční problémy, stejné období stagnace nebo stále podobné partnerské scénáře. Druhou partnerku začne časem vyčerpávat, že musí být tou aktivnější, pořád něco vymýšlet, motivovat a hledat další cestu. Pokud partnerka současně odmítá nové zkušenosti a nechce se rozvíjet, může vzniknout pocit, že vztah se točí v jednom kruhu a každý další rok řešíte téměř to samé.`,

      "11": `Tato partnerka ve vztahu málo projevuje zdravou životní energii a schopnost ji rozumně vybít, a druhou to časem začne trápit: objevuje se výbušnost, nahromaděná agrese nebo naopak úplná pasivita a nedostatek síly. Jedenáctka potřebuje pohyb, fyzické vybití a silnou tělesnou energii, takže pokud dlouhodobě nic nedělá, nesportuje a většinu napětí drží v sobě, začne se velmi snadno vybíjet právě na partnerce.

Citlivým bodem může být i sexualita. Pokud se vytratí chuť na sex, fyzická přitažlivost nebo běžný tělesný kontakt, mezi partnerkami může vznikat podráždění, které se potom tváří jako problém úplně někde jinde. Jedna může být stále napjatá a agresivní, druhá se začne uzavírat a vzdalovat, a z původně velmi silné energie vztahu zůstane jen pocit, že si lezete na nervy. Tady proto velmi rychle poznáte, jestli má energie mezi Vámi zdravý prostor, nebo se pouze hromadí.`,

      "12": `Tato partnerka ve vztahu málo projevuje zdravé hranice a péči bez očekávání odměny, a druhou to časem začne trápit: neustále se obětuje, dělá všechno pro ostatní a potom očekává, že jí to bude vráceno nebo alespoň dostatečně oceněno. Dvanáctka může velmi snadno sklouznout do role člověka, který se vzdává vlastních potřeb, přizpůsobuje se a dlouho všechno snáší, až nakonec začne opakovat, že pro vztah dala úplně všechno.

Problém začíná ve chvíli, kdy se z péče stane tichá dohoda typu „já se obětuji a ty mi za to něco dlužíš“. Partnerka přitom o takové dohodě často ani neví. Časem se nahromadí výčitky, pocit nevděku a manipulace přes vlastní utrpení. Může mít pocit, že nemá žádnou možnost volby, přestože velkou část věcí sama dovolila, přijala nebo si je na sebe vzala.`,

      "13": `Tato partnerka ve vztahu málo projevuje schopnost měnit věci citlivě a s ohledem na druhou, a druhou to časem začne trápit: objevuje se přílišná ostrost, agresivita a sklon všechno řešit radikálně. Třináctka může v mínusu velmi rychle „řezat“ lidi, situace i rozhodnutí, a když se k tomu přidá potřeba prosadit svůj názor, druhá partnerka může mít pocit, že pro její tempo nebo názor ve vztahu vůbec není prostor.

Zároveň zde může být úplně opačný problém: neschopnost něco definitivně pustit. Staré věci, zprávy, fotografie, vztahy, křivdy, nefunkční návyky nebo rozdělané projekty zůstávají pořád někde kolem a vytvářejí pocit zahlcení. Změny se bojí, ale zároveň často opouští to, co začala, jakmile přijde těžší fáze. Partnerka pak může časem získat pocit, že se v životě pořád něco bourá nebo začíná znovu, ale máloco se opravdu uzavře a dotáhne.`,

      "14": `Tato partnerka ve vztahu málo projevuje vnitřní vyrovnanost a citovou samostatnost, a druhou to časem začne trápit: objevuje se přílišná citová závislost a potřeba velkého množství pozornosti. Čtrnáctka velmi touží po klidu a rovnováze, ale v mínusu může celou svou emocionální stabilitu postavit na partnerce, takže její nálada, přítomnost, zprávy a množství péče začnou rozhodovat o tom, jestli je den dobrý nebo špatný.

Často se zde také objevuje nerovnováha v dávání. Jedna dává stále víc času, péče, lásky a pozornosti a potom velmi bolestivě vnímá, že druhá nevrací stejné množství. Z toho vzniká zranitelnost, netrpělivost a zvýšená citlivost na každou drobnou změnu v chování partnerky. Časem může druhá cítit, že musí být neustále k dispozici, jinak okamžitě vzniká pocit odmítnutí nebo ochlazení.`,

      "15": `Tato partnerka ve vztahu málo projevuje schopnost ovládat svoje impulsy, pokušení a silné emoce, a druhou to časem začne velmi trápit. Patnáctka může v mínusu přinášet výbuchy agrese, žárlivost, závist nebo situace, kdy přesně ví, co druhou bolí, a právě přes toto místo na ni začne tlačit.

Velmi těžký může být také morální tlak, kdy partnerka používá pocit viny, manipulaci nebo vlastní převahu, aby si prosadila svoje. K tomu se může přidat arogance, potřeba mít věci pod kontrolou a přesvědčení, že její potřeby nebo názor mají větší váhu. Pokud se to dlouhodobě opakuje, vztah začne být velmi intenzivní, ale současně v něm ubývá bezpečí, respektu a normálního klidu.`,

      "16": `Tato partnerka ve vztahu málo projevuje ochotu ke změnám a vnitřnímu růstu, a druhou to časem začne trápit: příliš se drží starého a má velký problém pustit něco, co už dávno nefunguje. Může jít o staré návyky, názory, způsob života, práci nebo vztahové vzorce, které se opakují jen proto, že jsou známé a bojí se udělat větší krok jinam.

Problém může být i přílišná fixace na materiální svět, kdy se všechna pozornost točí kolem majetku, peněz, práce a praktických věcí, zatímco duchovní a vnitřní rozvoj i samotný vztah zůstávají stranou. Druhá partnerka pak může mít pocit, že se společně nikam neposouváte a že jakýkoli hlubší rozhovor nebo změna je vnímána jako zbytečné narušování jistoty.`,

      "17": `Tato partnerka ve vztahu málo projevuje samostatnost, iniciativu a víru ve vlastní schopnosti, a druhou to časem začne trápit: objevuje se apatie a neochota něco skutečně dělat se svým životem. Sedmnáctka potřebuje člověka, který si uvědomuje svoje schopnosti a nebojí se je ukázat, takže dlouhodobá pasivita nebo neustálé pochybování o sobě mohou druhou velmi rychle vyčerpávat.

Stejně nepříjemný může být opačný extrém: pýcha, arogance a nezdravé sobectví. Může být přesvědčená o vlastní výjimečnosti, vyžadovat velké množství pozornosti nebo uznání a zároveň mít velmi vysoké nároky na partnerku. Pokud se k tomu přidá tvrdost a nedostatek empatie, druhá může mít časem pocit, že ve vztahu stále podporuje něčí ego, ale její vlastní potřeby zůstávají stranou.`,

      "18": `Tato partnerka ve vztahu málo projevuje důvěru a citovou otevřenost, a druhou to časem začne trápit: objevuje se podezřívavost, strachy a tendence něco skrývat nebo se emocionálně uzavírat. Osmnáctka v mínusu dokáže velmi rychle vytvořit celé scénáře z drobností, takže i obyčejné zpoždění, změna nálady nebo menší množství pozornosti může spustit obavy, že se děje něco špatného.

Pokud svoje strachy dlouhodobě neřeší, začne je přenášet do vztahu a reagovat na věci, které se reálně ještě vůbec nestaly. U této energie je proto velmi důležité pracovat se strachy a pozitivním myšlením, protože neřešené obavy mohou postupně začít určovat realitu samotného vztahu. K tomu se může přidat chlad, tajemství nebo vyhýbání se otevřenému rozhovoru. Partnerka pak může mít pocit, že musí neustále dokazovat, že je všechno v pořádku, a přesto se atmosféra znovu vrací k nedůvěře a obavám.`,

      "19": `Tato partnerka ve vztahu málo projevuje pozitivní přístup, rozhodnost a schopnost převzít vedení ve chvíli, kdy je to potřeba, a druhou to časem začne trápit. Devatenáctka potřebuje energii, otevřenost, schopnost vytvářet hojnost a pocit, že partnerka věří sobě i společnému životu, takže dlouhodobý strach z odpovědnosti může být velmi vyčerpávající.

Současně se může objevit úplně opačný problém: přílišný tlak na partnerku. Když je nespokojená sama se sebou, může tuto nespokojenost přenášet ven, stále něco požadovat, tlačit na výkon nebo mít pocit, že druhá není dost aktivní, úspěšná nebo schopná. Ve vztahu pak chybí lehkost a podpora, protože místo společného růstu vzniká pocit, že je potřeba pořád něco dokazovat.`,

      "20": `Tato partnerka ve vztahu málo projevuje vztah k rodině a vážný přístup k vytvoření vlastní rodiny, a druhou to časem začne trápit. Může se stát, že rodinu zakládat vůbec nechce, vztah nebere dostatečně vážně, vyhýbá se závazkům nebo odkládá společné plány a děti na neurčito. Jindy se to projeví slabým vztahem k příbuzným, neochotou udržovat s nimi kontakt nebo pocitem, že se od rodinných vazeb příliš odděluje. Dvacítka velmi silně souvisí s rodem a propojením dvou rodin, takže pokud jedna z partnerek odmítá rodinu druhé, nechce se účastnit společných událostí nebo se snaží všechno držet pouze uvnitř páru, může z toho vznikat dlouhodobé napětí.

Problémy mohou začít také tehdy, když mezi rodinami existují staré konflikty a nikdo je nechce řešit. Jedna partnerka může mít pocit, že je nucená vybírat mezi partnerkou a vlastními příbuznými, druhá zase cítí, že její rodina není přijímaná. U této energie je velmi důležité vytvářet pocit, že jste jedna rodina a zároveň dokážete respektovat oba rody, protože právě jejich rozdělení může časem vytvářet mnohem větší problémy, než se na začátku zdá.`,

      "21": `Tato partnerka ve vztahu málo projevuje otevřenost a širší pohled na svět, a druhou to časem začne trápit: objevuje se úzkoprsost, příliš negativní pohled na život nebo potřeba všechno hodnotit pouze podle toho, co zná a považuje za správné. Jednadvacítka potřebuje otevřenost, širší obzory a pocit, že vedle sebe máte člověka, se kterým můžete růst, poznávat nové věci a dívat se na svět z více stran.

Problémy mohou začít ve chvíli, kdy se Vaše pohledy na život výrazně rozejdou a žádná z Vás není ochotná ustoupit ze svého přesvědčení. Jedna může chtít cestovat, měnit prostředí a zkoušet nové možnosti, druhá se bude všeho neznámého bát nebo to automaticky odmítat. Časem pak může vzniknout pocit, že partnerka Vaše možnosti spíš omezuje, než aby Vám pomáhala svět rozšiřovat.`,

      "22": `Tato partnerka ve vztahu málo projevuje zralost a schopnost brát důležité věci vážně, a druhou to časem začne trápit: objevuje se lehkomyslnost a útěk od odpovědnosti. Dvaadvacítka miluje svobodu a lehkost, ale pokud začne utíkat od odpovědnosti, nedodržuje dohody nebo se při každém problému chová, jako by se jí netýkal, druhá partnerka se vedle ní může začít cítit spíš jako rodič než jako rovnocenný člověk.

Může se objevit i opačný extrém, kdy partnerka začne svobodu příliš omezovat, všechno kontroluje a kolem vztahu vytváří tolik pravidel, že v něm postupně nezůstane žádná lehkost. Problémy tedy často vznikají právě kolem hranic svobody: jedna chce příliš mnoho prostoru a odpovědnosti se vyhýbá, druhá se ji snaží stále více držet, a tím se celý konflikt ještě zesiluje.`
    }
  },

  // Úvodní plaketa zóny "Co ... neprojevuje" pro dvě ženy
  missingIntroWomen: "Tato zóna ukazuje vlastnost, kterou partnerka vůči druhé zatím neprojevuje dost. Postrádá ji právě ta druhá, a proto ji to časem začne trápit."
};
