/** Sign-in by e-mail, for the versions outside Telegram (App Store, Google Play, web). Two steps: e-mail, then the six-digit code. */
import { S } from "../state.js";
import { BOT_LINK } from "../config.js";
import { OCTA } from "../components.js";
import { esc } from "../util.js";

export function viewLogin() {
  const L = S.login || { step: "email", email: "" };
  const msg = L.msg ? `<p class="${L.err ? "err" : "note"}" style="text-align:center;margin:0" aria-live="polite">${esc(L.msg)}</p>` : "";
  const telegram = BOT_LINK ? `<p class="login-alt">Máte Telegram? <a href="${BOT_LINK}">Otevřít Numerellu tam</a></p>` : "";
  if (L.step === "code") {
    return `<div class="welcome form login">${OCTA}<h1 class="w-title">Numerella</h1>
    <p class="w-sub">Kód jsme poslali na <b>${esc(L.email)}</b>. Platí 15 minut. Když nepřišel, podívejte se prosím i do nevyžádané pošty.</p>
    <div class="card login-card"><label for="lcode">Šestimístný kód</label>
      <input type="text" id="lcode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]*" placeholder="000000" autofocus>
      <button class="btn solid" data-act="loginVerify">Přihlásit se</button>${msg}
      <button class="linkish" data-act="loginStart" data-again="1">Poslat kód znovu ›</button>
      <button class="linkish" data-act="loginBack">Jiný e-mail ›</button></div></div>`;
  }
  return `<div class="welcome form login">${OCTA}<h1 class="w-title">Numerella</h1>
    <p class="w-sub">Kapesní numeroložka podle Vaší matice osudu. Přihlaste se e-mailem, pošleme Vám šestimístný kód, žádné heslo si pamatovat nemusíte.</p>
    <div class="card login-card"><label for="lemail">Váš e-mail</label>
      <input type="email" id="lemail" autocomplete="email" inputmode="email" placeholder="jmeno@email.cz" value="${esc(L.email || "")}" autofocus>
      <button class="btn solid" data-act="loginStart">Poslat kód</button>${msg}</div>
    ${telegram}
    <p class="login-legal">Přihlášením souhlasíte s <a href="podminky.html">podmínkami</a> a berete na vědomí <a href="soukromi.html">zásady ochrany soukromí</a>.</p></div>`;
}

/** The profile card for the account: who is signed in, sign out, delete everything. */
export function accountCard() {
  const u = (S.me && S.me.user) || {};
  const who = u.via === "email" && u.email ? `<p class="note" style="margin:0;font-style:normal">Přihlášeni jako <b>${esc(u.email)}</b></p><button class="linkish" data-act="logout">Odhlásit se ›</button>` : "";
  const d = S.delAsk;
  const del = d
    ? `<p class="part-body" style="margin-top:14px">Smažeme Váš profil, zápisy, dopisy, blízké, vzkazy i předplatné. Zpět to nejde. Opravdu?</p><button class="btn ghost danger" data-act="deleteAccount">Ano, smazat všechno</button><button class="linkish" data-act="deleteCancel">Nechat být</button>`
    : `<button class="linkish" data-act="deleteAsk">Smazat účet a všechna data ›</button>`;
  const ex = S.exportMsg ? `<p class="note" style="margin:6px 0 0;font-style:normal">${esc(S.exportMsg)}</p>` : "";
  return `<h2 class="sec-title">Účet</h2><div class="card">${who}<button class="linkish" data-act="exportData">Stáhnout moje údaje ›</button>${ex}${del}</div>`;
}
