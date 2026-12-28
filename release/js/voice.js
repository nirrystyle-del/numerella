// Voice input for the chat with Numerella: one tap records, the next tap stops, the recording goes to
// /api/prepis and comes back as text in the composer, still editable. Nothing plays, nothing is kept.
const MAX_MS = 60000;
let rec = null, chunks = [], timer = null, startedAt = 0, stream = null;

export const supported = () => typeof MediaRecorder !== "undefined" && navigator.mediaDevices && navigator.mediaDevices.getUserMedia;
export const recording = () => Boolean(rec && rec.state === "recording");

function mimeType() {
  const list = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus", "audio/mpeg"];
  return list.find(m => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || "";
}

/** Starts recording; onTick(seconds) runs every second, onLimit() when the minute is up. */
export async function start({ onTick, onLimit } = {}) {
  stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const type = mimeType();
  rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
  chunks = []; startedAt = Date.now();
  rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
  rec.start(250);
  timer = setInterval(() => {
    const s = Math.round((Date.now() - startedAt) / 1000);
    if (onTick) onTick(s);
    if (Date.now() - startedAt >= MAX_MS && onLimit) onLimit();
  }, 1000);
}

/** Stops and resolves with { blob, mime, seconds }; null when nothing was recorded. */
export function stop() {
  return new Promise(resolve => {
    clearInterval(timer); timer = null;
    const r = rec; rec = null;
    const release = () => { if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } };
    if (!r || r.state === "inactive") { release(); resolve(null); return; }
    const seconds = Math.round((Date.now() - startedAt) / 1000);
    r.onstop = () => {
      release();
      const mime = (r.mimeType || "audio/webm").split(";")[0];
      const blob = new Blob(chunks, { type: mime }); chunks = [];
      resolve(blob.size ? { blob, mime, seconds } : null);
    };
    try { r.stop(); } catch { release(); resolve(null); }
  });
}

/** Drops a recording in progress without a result. */
export async function cancel() { await stop(); }

export function toBase64(blob) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result).split(",")[1] || "");
    fr.onerror = () => reject(new Error("Nahrávku se nepodařilo přečíst."));
    fr.readAsDataURL(blob);
  });
}
