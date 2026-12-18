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

async function ask({ system, messages, model, maxTokens = 900 }) {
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

module.exports = { ask, MODELS, cleanDashes };
