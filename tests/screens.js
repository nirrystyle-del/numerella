// Screenshots of every screen on three phone sizes, for before/after comparison with compare.py.
// Usage: node tests/screens.js OUT_DIR http://localhost:8790/index.html
// The clock is pinned to Sunday 18 October 2026 10:00 Prague; evening flows run at 20:00.
const { chromium } = require("playwright");
const fs = require("fs");
const [OUT, BASE] = [process.argv[2], process.argv[3] || "http://localhost:8790/index.html"];
if (!OUT) { console.error("usage: node tests/screens.js OUT_DIR [URL]"); process.exit(1); }
fs.mkdirSync(OUT, { recursive: true });

const SIZES = { se: [375, 667], a412: [412, 915], pm: [440, 956] };
const PROFILE = JSON.stringify({ name: "Lucie", date: "14.09.1992", sex: "z", notify: true });
// Flows: [query, steps, hour]; a step is a selector to click, ["fill", sel, text] or ["wait", ms].
const FLOWS = {
  welcome: ["?new=1", []], form: ["?new=1", ['[data-act="startOnboarding"]']],
  reveal: ["?new=1", ['[data-act="startOnboarding"]', ["fill", "#pn", "Lucie"], ["fill", "#pd", "14.09.1992"], '[data-act="saveProfile"]']],
  dnes: ["", []], penize: ["", ['[data-part="penize"]']], laska: ["", ['[data-part="laska"]']], stav: ["", ['[data-part="stav"]']],
  chat: ["", ['[data-act="openChat"]']], share: ["", ['[data-act="shareOpen"]']],
  mesic: ["", ['.fcard[data-period="m"]']], rok: ["", ['.fcard[data-period="y"]', '[data-per="y"]']], numerella: ["", ["#t-numerella"]],
  karty: ["", ["#t-rozklad"]], k1: ["", ["#t-rozklad", '[data-sp="jedna"]']], k5: ["", ["#t-rozklad", '[data-sp="kriz"]']], kpenize: ["", ["#t-rozklad", '[data-sp="penize"]']],
  matice: ["", ["#t-matice"]], profil: ["", ["#t-matice", '[data-act="openProfile"]']], kolo: ["", ["#t-ja", ".ja-card[data-act=\"openKolo\"]"]], stay: ["", ["#t-ja", ".ja-card[data-act=\"openProfile\"]", "[data-act=\"stayOffer\"]"]], vzkazy: ["", ["#t-ja", ".ja-card[data-act=\"openVzkazy\"]"]], login: ["?login=1&new=1", []], loginCode: ["?login=1&new=1", ["[data-act=\"loginStart\"]"]], ucet: ["", ["#t-matice", '[data-act="openProfile"]', '[data-act="deleteAsk"]']],
  pay: ["?free=1", ["#t-ja", ".ja-card[data-act=\"openKolo\"]", '[data-act="paywall"]']], fdnes: ["?free=1", []],
  fmesic: ["?free=1", ['.fcard[data-period="m"]']], fkarty: ["?free=1", ["#t-rozklad"]], fkolo: ["?free=1", ["#t-ja", ".ja-card[data-act=\"openKolo\"]"]],
  anketa: ["", ["#t-matice", '[data-act="anketaOpen"]']], anketaQ: ["", ["#t-matice", '[data-act="anketaOpen"]', '[data-act="anketaStart"]']],
  blizci: ["", ["#t-matice", '[data-part="blizci"]']], blform: ["", ["#t-matice", '[data-part="blizci"]', ".bl-row"]],
  blsaved: ["", ["#t-matice", '[data-part="blizci"]', ".bl-row", ["fill", "#bn", "Máma"], '[data-rel="matka"]', ["fill", "#bd", "03.05.1965"], '[data-act="blizciSave"]']],
  dar: ["", ["#t-ja", '.ja-card[data-act="openDar"]', ["wait", 500]]],
  sprava: ["?admin=1", ["#t-ja", '.ja-card[data-act="openSprava"]', ["wait", 600]]],
  osoba: ["", ["#t-matice", '[data-part="blizci"]', ".bl-row", ["fill", "#bn", "Máma"], '[data-rel="matka"]', ["fill", "#bd", "03.05.1965"], '[data-act="blizciSave"]', '.bl-row[data-act="blizciOpen"]', ["wait", 1000]]],
  cesta: ["", ["#t-matice", '[data-part="cesta"]']],
  vdnes: ["", [], 20], vecer: ["", ["#t-ja", '.ja-card[data-act="openCesta"]', '[data-act="openVecer"]'], 20],
  vsaved: ["", ["#t-ja", '.ja-card[data-act="openCesta"]', '[data-act="openVecer"]', ["fill", "#veNote", "Celý den v práci, večer jsem si zacvičila a je mi líp."], '[data-act="vecerSave"]'], 20],
  vcesta: ["", ["#t-ja", '.ja-card[data-act="openCesta"]', '[data-act="openVecer"]', ["fill", "#veNote", "Celý den v práci, večer jsem si zacvičila a je mi líp."], '[data-act="vecerSave"]', '[data-act="openCesta"]', ".mo.on"], 20],
  dopis: ["", ["#t-ja", '.ja-card[data-act="openDopis"]', ["wait", 500]], 20],
  fblizci: ["?free=1", ["#t-matice", '[data-part="blizci"]']], fvecer: ["?free=1", ["#t-ja", '.ja-card[data-act="openCesta"]'], 20]
};
const FIX = hour => `(() => { const T = new Date("2026-10-18T${String(hour).padStart(2, "0")}:00:00+02:00").getTime(); const R = Date;
  class D extends R { constructor(...a) { if (a.length) super(...a); else super(T); } static now() { return T; } }
  window.Date = D; Math.random = () => 0.42; })();`;

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  for (const [size, [w, h]] of Object.entries(SIZES)) {
    for (const [name, [query, steps, hour = 10]] of Object.entries(FLOWS)) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
      await ctx.addInitScript(FIX(hour));
      await ctx.addInitScript(p => { window.localStorage.setItem("nm-demo-profile", p); }, PROFILE); // eslint-disable-line no-undef
      const page = await ctx.newPage(); page.setDefaultTimeout(8000);
      page.on("pageerror", e => errors.push(`${size}/${name}: ${e.message}`));
      await page.goto(BASE + query); await page.waitForTimeout(400);
      try {
        for (const s of steps) {
          if (Array.isArray(s) && s[0] === "fill") await page.fill(s[1], s[2]);
          else if (Array.isArray(s) && s[0] === "wait") await page.waitForTimeout(s[1]);
          else await page.click(s);
          await page.waitForTimeout(250);
        }
        await page.screenshot({ path: `${OUT}/${size}_${name}.png`, fullPage: true });
      } catch (e) { errors.push(`${size}/${name}: ${e.message.split("\n")[0]}`); }
      await ctx.close();
    }
  }
  await browser.close();
  console.log(errors.length ? errors.join("\n") : "no page errors");
  console.log(fs.readdirSync(OUT).length);
})();
