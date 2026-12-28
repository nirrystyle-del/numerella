// POST /api/prepis  { initData | session, audio: <base64>, mime: "audio/webm" | "audio/mp4" | ... }
// Voice to text for the chat with Numerella: the recording goes to OpenAI's transcription model
// (OPENAI_API_KEY, STT_MODEL, default gpt-4o-mini-transcribe) in Czech and comes back as text the
// person can still edit before sending. Nothing is stored. Subscribers only; at most ~60 s of audio.
const { authed } = require("./_lib/telegram");
const db = require("./_lib/supabase");

const MAX_BYTES = 2.5 * 1024 * 1024;
const enabled = () => Boolean(process.env.OPENAI_API_KEY);
const EXT = { "audio/webm": "webm", "audio/mp4": "m4a", "audio/mpeg": "mp3", "audio/ogg": "ogg", "audio/wav": "wav", "audio/x-m4a": "m4a", "audio/aac": "aac" };

async function transcribe(buf, mime) {
  const type = String(mime || "audio/webm").split(";")[0].trim().toLowerCase();
  const form = new FormData();
  form.append("file", new Blob([buf], { type }), `hlas.${EXT[type] || "webm"}`);
  form.append("model", process.env.STT_MODEL || "gpt-4o-mini-transcribe");
  form.append("language", "cs");
  form.append("response_format", "json");
  const r = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST", headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` }, body: form
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error?.message || `OpenAI ${r.status}`);
  return String(data.text || "").trim();
}

module.exports = async function handler(req, res) {
  try {
    const a = await authed(req, res); if (!a) return;
    if (!enabled()) return res.status(503).json({ error: "Hlasový vstup zatím není zapnutý." });
    if (!(await db.hasActiveAccess(a.tid))) return res.status(402).json({ error: "Hlasový vstup je součástí předplatného." });
    const b64 = String(a.body.audio || "");
    if (!b64 || b64.length > MAX_BYTES * 1.4) return res.status(400).json({ error: "Nahrávka je příliš dlouhá, zkuste to do minuty." });
    const buf = Buffer.from(b64, "base64");
    if (buf.length < 1000) return res.status(400).json({ error: "Nahrávka je moc krátká." });
    if (buf.length > MAX_BYTES) return res.status(400).json({ error: "Nahrávka je příliš dlouhá, zkuste to do minuty." });
    const text = await transcribe(buf, a.body.mime);
    if (!text) return res.status(200).json({ text: "", empty: true });
    return res.status(200).json({ text });
  } catch (e) {
    console.error("prepis error", e);
    return res.status(500).json({ error: "Nahrávku se teď nepodařilo přepsat. Zkuste to prosím znovu, nebo napište." });
  }
};

module.exports.enabled = enabled;
