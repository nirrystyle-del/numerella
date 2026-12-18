// Transactional e-mail through Resend (https://resend.com): one HTTPS call, no SMTP.
// Env: RESEND_API_KEY, MAIL_FROM ("Numerella <numerella@maticeosudu.cz>", the domain verified in Resend).
const enabled = () => Boolean(process.env.RESEND_API_KEY);

async function sendMail({ to, subject, text, html }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("Missing RESEND_API_KEY");
  const from = process.env.MAIL_FROM || "Numerella <numerella@maticeosudu.cz>";
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [to], subject, text, html })
  });
  if (!r.ok) throw new Error(`Resend ${r.status}: ${await r.text()}`);
  return r.json();
}

const escapeHtml = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** The sign-in e-mail: the code large, a line of context, nothing to click. */
function codeMail(code) {
  const text = `Váš kód do Numerelly: ${code}\n\nPlatí 15 minut. Pokud jste o něj nežádali, tento e-mail klidně ignorujte, bez kódu se nikdo nepřihlásí.\n\nNumerella, kapesní numeroložka od Niny Zakharové\nmaticeosudu.cz`;
  const html = `<div style="font-family:Georgia,serif;background:#0b0407;color:#f1e6d2;padding:36px 24px;text-align:center">
  <p style="margin:0 0 6px;font-size:13px;letter-spacing:.24em;text-transform:uppercase;color:#c9a96a">Numerella</p>
  <p style="margin:0 0 22px;font-size:16px;color:#e8dcc6">Váš kód pro přihlášení</p>
  <p style="margin:0 0 22px;font-size:40px;letter-spacing:.3em;color:#f6ead3">${escapeHtml(code)}</p>
  <p style="margin:0;font-size:14px;line-height:1.6;color:#bfae93">Platí 15 minut. Pokud jste o něj nežádali, tento e-mail klidně ignorujte, bez kódu se nikdo nepřihlásí.</p>
  <p style="margin:28px 0 0;font-size:12px;color:#8d7d64">Numerella, kapesní numeroložka od Niny Zakharové · maticeosudu.cz</p></div>`;
  return { subject: `Váš kód do Numerelly: ${code}`, text, html };
}

module.exports = { sendMail, codeMail, enabled };
