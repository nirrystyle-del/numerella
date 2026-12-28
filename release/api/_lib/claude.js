// Minimal Claude Messages API client. Nina's long instruction is sent as a cached system prompt,
// so repeated calls pay the cheap cache-read price. One retry on 429 / 5xx / network trouble.
const API = "https://api.anthropic.com/v1/messages";
const TIMEOUT_MS = Number(process.env.CLAUDE_TIMEOUT_MS || 40000);

const MODELS = {
  guide: process.env.GUIDE_MODEL || "claude-sonnet-5-5",
  spread: process.env.SPREAD_MODEL || "claude-opus-5-5",
  kolo: process.env.KOLO_MODEL || "claude-sonnet-5-5",
  vecer: process.env.VECER_MODEL || "claude-sonnet-5-5",
  letter: process.env.LETTER_MODEL || "claude-opus-5-5",
  spojeni: process.env.SPOJENI_MODEL || "claude-sonnet-5-5"
};

const sleep = ms => new Promise(r => setTimeout(r, ms));

/** Writes one row of token counts to `naklady` (sql/013); never fails the call it describes. */
function logUsage(log, model, usage) {
  if (!log || !usage) return;
  try {
    const db = require("./supabase");
    Promise.resolve(db.logCost({
      telegram_id: log.tid == null ? null : Number(log.tid), kind: log.kind || "guide", model,
      input_tokens: Number(usage.input_tokens || 0), output_tokens: Number(usage.output_tokens || 0),
      cache_read: Number(usage.cache_read_input_tokens || 0), cache_write: Number(usage.cache_creation_input_tokens || 0)
    })).catch(e => console.error("cost log", e.message));
  } catch (e) { console.error("cost log", e.message); }
}

async function once(payload, key) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(API, {
      method: "POST",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify(payload),
      signal: ctl.signal
    });
    const data = await r.json().catch(() => ({}));
    return { status: r.status, ok: r.ok, data };
  } finally {
    clearTimeout(timer);
  }
}

/** Nina's hard rule: never a dash as punctuation. Numeric ranges (5–7, 2026–2027) keep their dash. */
function cleanDashes(text) {
  return text
    .replace(/(\d)\s*[—–]\s*(\d)/g, "$1-$2")
    .replace(/\s?[—–]\s?/g, ", ")
    .replace(/ ,/g, ",")
    .replace(/,\s*,/g, ",");
}

async function ask({ system, messages, model, maxTokens = 900, log }) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("Missing ANTHROPIC_API_KEY");
  const payload = {
    model, max_tokens: maxTokens,
    system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
    messages
  };
  let last;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await once(payload, key);
      if (r.ok) {
        const text = (r.data.content || []).filter(b => b.type === "text").map(b => b.text).join("\n").trim();
        logUsage(log, model, r.data.usage);
        return cleanDashes(text);
      }
      last = new Error(r.data.error?.message || `Claude API ${r.status}`);
      if (r.status !== 429 && r.status < 500) throw last;
    } catch (e) {
      last = e;
      if (e.name !== "AbortError" && !/fetch failed|ECONN|ETIMEDOUT|socket/i.test(String(e.message)) && !/Claude API (429|5\d\d)|rate|overloaded/i.test(String(e.message))) throw e;
    }
    await sleep(800);
  }
  throw last;
}

/**
 * The same call, streamed: onText(piece) gets the answer as it is written, dashes already cleaned.
 * Resolves with the whole cleaned text. No retry mid-stream; a failure before the first byte retries once like ask().
 */
async function askStream({ system, messages, model, maxTokens = 900, onText, log }) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("Missing ANTHROPIC_API_KEY");
  const payload = {
    model, max_tokens: maxTokens, stream: true,
    system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
    messages
  };
  let r, last;
  for (let attempt = 0; attempt < 2 && !r; attempt++) {
    try {
      const res = await fetch(API, { method: "POST", headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" }, body: JSON.stringify(payload) });
      if (res.ok && res.body) { r = res; break; }
      const data = await res.json().catch(() => ({}));
      last = new Error(data.error?.message || `Claude API ${res.status}`);
      if (res.status !== 429 && res.status < 500) throw last;
    } catch (e) {
      last = e;
      if (!/fetch failed|ECONN|ETIMEDOUT|socket|Claude API (429|5\d\d)|rate|overloaded/i.test(String(e.message))) throw e;
    }
    await sleep(800);
  }
  if (!r) throw last;

  const reader = r.body.getReader(), dec = new TextDecoder();
  let buf = "", raw = "", carry = "", out = "";
  const usage = {};
  const flush = (final) => {
    // dashes are cleaned on text with a little carry-over, so a dash split between two chunks is still caught
    const text = cleanDashes(carry + raw); raw = "";
    const keep = final ? 0 : Math.min(3, text.length);
    const piece = text.slice(0, text.length - keep); carry = text.slice(text.length - keep);
    if (piece) { out += piece; if (onText) onText(piece); }
  };
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf("\n\n")) >= 0) {
      const ev = buf.slice(0, i); buf = buf.slice(i + 2);
      const line = ev.split("\n").find(l => l.startsWith("data:"));
      if (!line) continue;
      let d; try { d = JSON.parse(line.slice(5).trim()); } catch { continue; }
      if (d.type === "content_block_delta" && d.delta && d.delta.type === "text_delta") { raw += d.delta.text; flush(false); }
      else if (d.type === "message_start" && d.message && d.message.usage) Object.assign(usage, d.message.usage);
      else if (d.type === "message_delta" && d.usage) Object.assign(usage, d.usage);
      else if (d.type === "error") throw new Error(d.error?.message || "Claude stream error");
    }
  }
  flush(true);
  logUsage(log, model, usage);
  return out.trim();
}

module.exports = { ask, askStream, MODELS, cleanDashes };
