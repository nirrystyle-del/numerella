// POST /api/vzkaz  { initData, action: "create" | "list" | "hide" | "show" | "delete", label?, id? }
// Anketa pro blízké, the app side: make a link for a close person, see what came back, hide or
// delete. The public page the close person fills in talks to /api/vzkaz-public with the token only.
const { authed } = require("../lib/telegram");
const db = require("../lib/supabase");
const V = require("../lib/vzkaz");

module.exports = async function handler(req, res) {
  try {
    const a = await authed(req, res); if (!a) return;
    const { tid, body } = a;
    const appUrl = (process.env.APP_URL || "").replace(/\/$/, "");
    const action = String(body.action || "list");
    const rows = await db.getVzkazy(tid);

    if (action === "create") {
      if (!(await db.hasActiveAccess(tid))) return res.status(402).json({ error: "Anketa pro blízké je součástí předplatného." });
      const label = V.cleanLabel(body.label);
      if (!label) return res.status(400).json({ error: "Napište, pro koho odkaz je, třeba „moje máma“." });
      if (rows.filter(r => !r.answered_at).length >= V.MAX_LINKS_OPEN) return res.status(409).json({ error: "Máte už deset otevřených odkazů. Počkejte na odpovědi, nebo některý smažte." });
      const row = await db.createVzkaz(tid, V.newToken(), label);
      return res.status(200).json({ created: V.rowsOut([row], appUrl)[0], rows: V.rowsOut([row, ...rows], appUrl) });
    }
    if (action === "hide" || action === "show") {
      const id = Number(body.id);
      if (!rows.some(r => Number(r.id) === id)) return res.status(404).json({ error: "Tenhle vzkaz tu není." });
      await db.patchVzkaz(id, tid, { hidden: action === "hide" });
      return res.status(200).json({ rows: V.rowsOut(rows.map(r => Number(r.id) === id ? { ...r, hidden: action === "hide" } : r), appUrl) });
    }
    if (action === "delete") {
      const id = Number(body.id);
      const row = rows.find(r => Number(r.id) === id);
      if (!row) return res.status(404).json({ error: "Tenhle odkaz tu není." });
      if (row.answered_at) return res.status(409).json({ error: "Odpověď už dorazila, můžete ji jen skrýt." });
      await db.deleteVzkaz(id, tid);
      return res.status(200).json({ rows: V.rowsOut(rows.filter(r => Number(r.id) !== id), appUrl) });
    }
    return res.status(200).json({ rows: V.rowsOut(rows, appUrl) });
  } catch (e) {
    console.error("vzkaz error", e);
    return res.status(500).json({ error: "Anketu pro blízké se teď nepodařilo načíst. Zkuste to prosím za chvíli." });
  }
};
