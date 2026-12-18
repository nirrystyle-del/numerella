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

/** Calls that need no signed-in person (sending a sign-in code). */
export const apiOpen = (path, body) => api(path, body, 30000, { auth: false });

export async function loadMe() {
  if (live()) S.me = await api("/api/me");
}
