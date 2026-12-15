// POST /api/blizci  { initData, action: "save", slot, name, relation, date } | { action: "remove", slot }
// Close people of a subscriber. A place keeps its birth date for 30 days (lib/blizci.js); removing
// a person frees the name but keeps that lock, so one place cannot cycle through many people.
const { authed } = require("./_lib/telegram");
const db = require("./_lib/supabase");
const bl = require("./_lib/blizci");

module.exports = async function handler(req, res) {
  try {
    const a = await authed(req, res); if (!a) return;
    const { tid, body } = a;
    if (!(await db.hasActiveAccess(tid))) return res.status(402).json({ error: "Blízcí lidé jsou součástí předplatného." });
    const row = await db.getProfile(tid);
    const total = bl.slotCount(row);
    const slot = Number(body.slot);
    if (!Number.isInteger(slot) || slot < 1 || slot > total) return res.status(400).json({ error: "Takové místo nemáte." });
    const people = await db.getPeople(tid);
    const current = people.find(p => Number(p.slot) === slot) || null;

    if (body.action === "remove") {
      if (current) await db.patchPerson(tid, slot, { name: "", relation: "jiný" });
      return res.status(200).json({ people: bl.peopleOut(await db.getPeople(tid)), slots: total });
    }
    if (body.action !== "save") return res.status(400).json({ error: "Neznámá akce." });

    const c = bl.cleanPerson(body);
    if (!c.ok) return res.status(400).json({ error: c.error });
    const left = bl.lockDaysLeft(current);
    const dateChanges = current && current.birth_day && !bl.sameDate(current, c.person);
    if (dateChanges && left) return res.status(409).json({ error: bl.lockMessage(left), daysLeft: left });

    const payload = { slot, ...c.person };
    if (!current || !current.birth_day || dateChanges) payload.changed_at = new Date().toISOString();
    await db.savePerson(tid, payload);
    return res.status(200).json({ people: bl.peopleOut(await db.getPeople(tid)), slots: total });
  } catch (e) {
    console.error("blizci error", e);
    return res.status(500).json({ error: "Nepodařilo se to uložit. Zkuste to prosím za chvíli." });
  }
};
