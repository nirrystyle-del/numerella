/** Small DOM and text helpers shared by all screens. */

export const $ = id => document.getElementById(id);

export const esc = text => String(text ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/** Text with line breaks -> paragraphs. */
export const paras = text => esc(text).split(/\n\s*\n|\n/).filter(Boolean).map(p => `<p>${p}</p>`).join("");

/** Text -> short paragraphs of at most two sentences, so long readings breathe on a phone. */
export function airy(text) {
  const out = [];
  for (const para of String(text || "").split(/\n\s*\n|\n/).filter(Boolean)) {
    const sentences = para.match(/[^.!?]+[.!?]+["“”„]*\s*|[^.!?]+$/g) || [para];
    for (let i = 0; i < sentences.length; i += 2) out.push(sentences.slice(i, i + 2).join("").trim());
  }
  return out.map(p => `<p>${esc(p)}</p>`).join("");
}

/** Put a button into a waiting state and back. */
export function busy(btn, on, label = "Chvilku…") {
  if (!btn) return;
  if (on) { btn.dataset.label = btn.textContent; btn.textContent = label; btn.disabled = true; }
  else { btn.textContent = btn.dataset.label || btn.textContent; btn.disabled = false; }
}

/** "2026-10-18" in the phone's own time zone (toISOString would flip the day at 1:00 or 2:00 in Prague). */
export function localDateKey(date = new Date()) {
  const p = n => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}
