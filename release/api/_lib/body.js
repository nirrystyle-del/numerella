// Request bodies. Vercel pre-parses JSON into req.body for most functions; the Stripe webhook turns
// that off (config.api.bodyParser = false) because its signature covers the exact raw bytes.
// Both helpers accept a parsed body, a string, a Buffer or a stream, so tests and other hosts work too.

function readRaw(req) {
  if (typeof req.body === "string") return Promise.resolve(req.body);
  if (Buffer.isBuffer(req.body)) return Promise.resolve(req.body.toString("utf8"));
  if (req.body && typeof req.body === "object" && typeof req.on !== "function") return Promise.resolve(JSON.stringify(req.body));
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", c => {
      size += c.length;
      if (size > 1e6) { reject(new Error("Body too large")); req.destroy(); return; }
      chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c));
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

async function readJson(req) {
  if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) return req.body;
  const raw = await readRaw(req);
  if (!raw) return {};
  try { return JSON.parse(raw); } catch { return {}; }
}

module.exports = { readRaw, readJson };
