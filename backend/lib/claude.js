// Minimal Claude Messages API client. The system prompt is cached, so repeated calls pay
// the cheap cache-read price for Nina's long instruction.
const API = "https://api.anthropic.com/v1/messages";

async function ask({ system, messages, model, maxTokens = 900 }) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("Missing ANTHROPIC_API_KEY");
  const r = await fetch(API, {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
      messages
    })
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error?.message || `Claude API ${r.status}`);
  const text = (data.content || []).filter(b => b.type === "text").map(b => b.text).join("\n").trim();
  // Nina's hard rule: never a dash as punctuation.
  return text.replace(/\s?[—–]\s?/g, ", ").replace(/ ,/g, ",");
}

module.exports = { ask };
