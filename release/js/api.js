/** Server calls. Every request carries Telegram initData, or the e-mail session token outside Telegram; the server verifies either. */
import { S, store, live } from "./state.js";

const OFFLINE = "Jste offline. Až se připojíte k internetu, zkuste to prosím znovu.";
const SLOW = "Odpověď trvá déle než obvykle. Zkuste to prosím za chvíli.";
const NETWORK = "Spojení se přerušilo. Zkontrolujte internet a zkuste to znovu.";
const GENERIC = "Něco se nepovedlo. Zkuste to prosím znovu.";

function fail(message, status) { const err = new Error(message); err.status = status; return err; }

/** POST /api/<path>; resolves with JSON or throws an Error with a Czech message and .status. */
export async function api(path, body = {}, timeoutMs = 60000, { auth = true } = {}) {
  if (navigator.onLine === false) throw fail(OFFLINE, 0);
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  let res;
  try {
    res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...(auth ? (S.mode === "web" ? { session: S.session } : { initData: S.initData }) : {}), ...body }),
      signal: ctl.signal
    });
  } catch (e) {
    throw fail(e.name === "AbortError" ? SLOW : NETWORK, 0);
  } finally {
    clearTimeout(timer);
  }
  let data = {};
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) {
    // the e-mail session is gone (expired or the account was deleted): back to the sign-in screen
    if (res.status === 401 && data.relogin && S.mode === "web") { store.remove("session"); location.replace(location.pathname); }
    throw fail(data.error || GENERIC, res.status);
  }
  return data;
}

/**
 * POST with a streamed answer (text/event-stream): onText(piece) as the text is written, resolves with the final
 * event ({ done, left, ... }). A JSON answer (an error, or a server that does not stream) is handled like api().
 */
export async function apiStream(path, body, onText, timeoutMs = 90000) {
  if (navigator.onLine === false) throw fail(OFFLINE, 0);
  const ctl = new AbortController();
  let timer = setTimeout(() => ctl.abort(), timeoutMs);
  let res;
  try {
    res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "text/event-stream, application/json" },
      body: JSON.stringify({ ...(S.mode === "web" ? { session: S.session } : { initData: S.initData }), ...body, stream: true }),
      signal: ctl.signal
    });
  } catch (e) {
    clearTimeout(timer);
    throw fail(e.name === "AbortError" ? SLOW : NETWORK, 0);
  }
  const type = res.headers.get("content-type") || "";
  if (!type.includes("text/event-stream") || !res.body) {
    clearTimeout(timer);
    let data = {}; try { data = await res.json(); } catch { /* empty */ }
    if (!res.ok) {
      if (res.status === 401 && data.relogin && S.mode === "web") { store.remove("session"); location.replace(location.pathname); }
      throw fail(data.error || GENERIC, res.status);
    }
    if (data.answer && onText) onText(data.answer);
    return data;
  }
  const reader = res.body.getReader(), dec = new TextDecoder();
  let buf = "", last = null;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      clearTimeout(timer); timer = setTimeout(() => ctl.abort(), 30000);   // quiet for 30 s = gone
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf("\n\n")) >= 0) {
        const ev = buf.slice(0, i); buf = buf.slice(i + 2);
        const line = ev.split("\n").find(l => l.startsWith("data:")); if (!line) continue;
        let d; try { d = JSON.parse(line.slice(5).trim()); } catch { continue; }
        if (d.error) throw fail(d.error, 500);
        if (d.t && onText) onText(d.t);
        if (d.done) last = d;
      }
    }
  } catch (e) {
    if (e.status) throw e;
    throw fail(e.name === "AbortError" ? SLOW : NETWORK, 0);
  } finally { clearTimeout(timer); }
  if (!last) throw fail(GENERIC, 0);
  return last;
}

/** Calls that need no signed-in person (sending a sign-in code). */
export const apiOpen = (path, body) => api(path, body, 30000, { auth: false });

export async function loadMe() {
  if (live()) S.me = await api("/api/me");
}
