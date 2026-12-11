/** Server calls. Every request carries Telegram initData, which the server verifies. */
import { S } from "./state.js";

const OFFLINE = "Jste offline. Až se připojíte k internetu, zkuste to prosím znovu.";
const SLOW = "Odpověď trvá déle než obvykle. Zkuste to prosím za chvíli.";
const NETWORK = "Spojení se přerušilo. Zkontrolujte internet a zkuste to znovu.";
const GENERIC = "Něco se nepovedlo. Zkuste to prosím znovu.";

function fail(message, status) { const err = new Error(message); err.status = status; return err; }

/** POST /api/<path>; resolves with JSON or throws an Error with a Czech message and .status. */
export async function api(path, body = {}, timeoutMs = 60000) {
  if (navigator.onLine === false) throw fail(OFFLINE, 0);
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  let res;
  try {
    res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ initData: S.initData, ...body }),
      signal: ctl.signal
    });
  } catch (e) {
    throw fail(e.name === "AbortError" ? SLOW : NETWORK, 0);
  } finally {
    clearTimeout(timer);
  }
  let data = {};
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) throw fail(data.error || GENERIC, res.status);
  return data;
}

export async function loadMe() {
  if (S.mode === "tg") S.me = await api("/api/me");
}
