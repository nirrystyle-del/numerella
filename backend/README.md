# Numerella server

Vercel serverless functions (Node 22, CommonJS) behind the Telegram Mini App. Every request carries
the Mini App `initData`; the server verifies its signature with the bot token, so the person's
Telegram id is never trusted from the body. The browser never talks to Supabase or Stripe directly.

## Endpoints (all POST with JSON `{ initData, ... }` unless noted)

Outside Telegram (App Store, Google Play, web) the body carries `{ session, ... }` instead: the token
`/api/ucet` issues after an e-mail code. `lib/telegram.js authed()` accepts either and returns `{ tid, user, via }`;
e-mail accounts live under a negative `telegram_id` (`-ucty.id`), so every table and endpoint works unchanged.
The cron skips negative ids (no bot to message).

| Endpoint | Body | Returns |
|---|---|---|
| `/api/me` | | profile, access, limits, latest wheel, questionnaire answers, close people, slots, lived days, letters, `letterWeek`; creates the users row and marks today as lived |
| `/api/profile` | `{name, date "DD.MM.RRRR", sex "z"/"m", notify}` | `{profile}`; the birth date may change once in 30 days (409 with `daysLeft`) |
| `/api/guide` | `{question}` | `{answer, left}`; subscribers, `QUESTION_LIMIT` per Prague day With `stream: true` the answer comes as `text/event-stream` (`data: {t}` pieces, then `data: {done,left,packLeft}`); the app uses this, the JSON form stays for other callers |
| `/api/spread` | `{type, question?, partnerDob?, optA?, optB?}` | `{cards, reading, kind, left}`; `jedna` counts against `SINGLE_LIMIT` per day, the rest against `SPREAD_LIMIT` per ISO week |
| `/api/kolo` | `{values: {sphere: 0..100}}` | `{saved, comment}`; one Numerella comment per calendar month |
| `/api/anketa` | `{answers: {id: text}}` | `{answers, answered, total}`; merged, empty value deletes, free for everyone |
| `/api/blizci` | `{action: "save", slot, name, relation, date}` / `{action: "remove", slot}` | `{people, slots}`; 3 places, each keeps its birth date 30 days |
| `/api/vecer` | `{note}` | `{day, energy, note, reply}`; subscribers get one reply per day |
| `/api/dopis` | | `{ready, letter?, letters}`; the Sunday letter of the week on offer (from Sunday 18:00 Prague), written once |
| `/api/pary` | `{slot}` | `{text, zones}`; "Co je mezi Vámi": three short paragraphs about the person and one close person from Nina's relationship texts for their joint matrix, plus four numbers with names; subscribers; written once per pair (both dates, relation, sex) and kept in `pary` |
| `/api/prepis` | `{audio: base64, mime}` | `{text}`; voice input for the chat: up to ~60 s of audio transcribed in Czech by OpenAI (`OPENAI_API_KEY`, `STT_MODEL`, default `gpt-4o-mini-transcribe`); 503 without the key (the app then hides the microphone), subscribers only, nothing stored |
| `/api/checkout` kind `gift` | `{kind: "gift", months, currency}` | one-off Checkout with an inline price (no Stripe price to create); the webhook writes a code to `dary` on `checkout.session.completed` (metadata kind=gift, months), once per session; success URL carries `dar=1` so the app opens the gift screen |
| `/api/dar` | `{action: "list" \| "redeem", code?}` | gifts: `list` returns the gift lengths with prices (1 month 349 Kč / 14 €, 3 months 789 Kč / 32 €, `GIFT_PRICES_JSON` overrides) and the codes this person bought; `redeem` adds the months to the person's access (stacks on remaining time; a renewing Stripe subscription is refused with a message to keep the code) |
| `/api/export` | | "Stáhnout moje údaje": all rows about the person as JSON; in Telegram the bot sends it as a document into the chat (`{sent: true}`), an e-mail account gets `{data}` to download; Stripe ids left out |
| `/api/admin` | | Nina's overview for Já → Správa: people, active subscriptions, this week's activity, Claude cost per part and model (estimated from `naklady`); only ids in `ADMIN_IDS` (fallback `FREE_ACCESS_IDS`) |
| `/api/spojeni` | | `{key, year, month, day, text}`; two sentences on how today's energy sits in the person's year and month; subscribers; written once per Prague day and triple of energies and shared (no personal data in it) |
| `/api/checkout` | `{kind?, plan?}` | `{url}` Stripe Checkout for the subscription (409 when active); `plan` m1 / m3 / m6 / m12 picks the price (lib/plans.js), monthly when the plan has no price id; `kind: "slot"` / `"slot_remove"` changes the monthly add-on for one more close person and returns `{slots, extra}` |
| `/api/customer-portal` | | `{url}` Stripe billing portal of the verified user |
| `/api/vzkaz` | `{action: "create" \| "list" \| "hide" \| "show" \| "delete", label?, id?}` | Anketa pro blízké, the app side: a link per close person (subscribers, 10 open at once), the answers that came back, hide or delete |
| `/api/vzkaz-public` | `{token, action: "info" \| "send", answers?, date?}` | the public page for the close person: no Telegram, token only; `info` → first name, label, questions with the person's word forms; `send` stores the answers once (2 at least, 600 chars each) and the optional birth date |
| `/api/ucet` | `{action: "start", email}` / `{action: "verify", email, code}` / `{action: "delete", initData\|session}` | e-mail sign-in: `start` mails a six-digit code (15 min, 5 codes an hour, hash only stored in `kody`); `verify` → `{session, email}` and creates `ucty` + `users` rows; `delete` cancels an open Stripe subscription, wipes every row of the person and the account (works for Telegram users too) |
| `/api/checkout` kind `pack` | `{kind: "pack"}` | one-off Checkout (mode payment) for a pack of extra questions; the webhook credits `balicky` on `checkout.session.completed` (metadata kind=pack), once per session. Spent in `/api/guide` only after the day's questions; `/api/me` returns `pack: {left, until, questions, days, price, canBuy}` |
| `/api/zustat` | `{action: "offer" \| "accept"}` | the offer before cancelling: `offer` → `{eligible, percent, periods, left}` (50 % on a monthly plan, 30 % on longer, at most `OFFER_LIMIT` per 365 days, never on a subscription that already has a discount or is set to cancel); `accept` creates a repeating Stripe coupon for `OFFER_MONTHS` periods, puts it on the subscription and records it in `nabidky` |
| `/api/stripe-webhook` | Stripe event (raw body) | signature checked, subscription re-fetched from Stripe, access and `users.extra_slots` mirrored |
| `/api/cron-morning?slot=morning\|evening\|sunday` | GET, `Authorization: Bearer CRON_SECRET` | Telegram messages: 8:00 energy of the day, 21:00 "Jak Vám dnes bylo?", Sunday 19:00 "dopis je připravený"; runs outside their Prague hour do nothing |

Errors come back as `{ error: "Czech sentence for the person" }` with 400 / 401 / 402 / 409 / 429 / 500.

## Environment variables (Vercel → Settings → Environment Variables)

Required: `TELEGRAM_BOT_TOKEN`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`,
`STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID` (monthly subscription price), `STRIPE_WEBHOOK_SECRET`,
`STRIPE_PRICE_3M_ID`, `STRIPE_PRICE_6M_ID`, `STRIPE_PRICE_12M_ID` (optional recurring prices for 3, 6 and 12 months; a plan is offered in the app only when its id is set), `OFFER_LIMIT` (2), `OFFER_MONTHS` (3),
`APP_URL` (the deployed app, e.g. `https://numerella.vercel.app`), `CRON_SECRET` (any long random string;
Vercel sends it with every cron call).

Optional:
- `BOT_LINK` (`https://t.me/maticeosudu_bot`): the button back to Telegram on the thank-you page.
- `FREE_ACCESS_IDS` (`123,456`): Telegram ids with full access without paying (Nina, testers).
- `ADMIN_IDS` (optional): who sees Já → Správa and may call `/api/admin`; without it the free-access ids. `CLAUDE_PRICES_JSON` (optional) overrides the USD-per-million-token prices used for the cost estimate, `CZK_PER_USD` (default 23) the rate.
- `OPENAI_API_KEY` (optional): turns on voice input in the chat (`/api/prepis`), `STT_MODEL` picks the transcription model.
- Cron e-mails: once `RESEND_API_KEY` is set, e-mail accounts get the morning energy, the evening question and the Sunday letter note as e-mails (2 per second); a rejected address switches that person's notifications off.
- `STRIPE_SLOT_PRICE_ID`: recurring monthly price for one more close-person slot, added to the
  subscription as an item whose quantity is the number of extra slots. Without it the button is hidden.
  `SLOT_PRICE_TEXT` (`90 Kč měsíčně`): the price as shown in the app.
- `QUESTION_LIMIT` (3), `SPREAD_LIMIT` (3), `SINGLE_LIMIT` (1), `FREE_PEOPLE_SLOTS` (3).
- `STRIPE_PACK_PRICE_ID` (a one-time price, e.g. 50 Kč / 2 €), `PACK_QUESTIONS` (15), `PACK_DAYS` (30), `PACK_PRICE_TEXT` ("50 Kč / 2 €"):
  the pack of extra questions. Without the price id the app never offers it.
- `RESEND_API_KEY`, `MAIL_FROM` (`Numerella <numerella@maticeosudu.cz>`, a domain verified in Resend): the sign-in
  e-mails. Without the key `/api/ucet start` answers 503 and the app says sign-in by e-mail is not switched on yet.
  `SESSION_SECRET` (any long random string; until set, a key derived from the bot token is used), `SESSION_DAYS` (180).
  `REVIEW_EMAIL`, `REVIEW_CODE` (six digits): a fixed sign-in for App Store / Google Play reviewers, no mail is sent for it.
- `GUIDE_MODEL`, `KOLO_MODEL`, `VECER_MODEL`, `SPOJENI_MODEL` (claude-sonnet-5-5), `SPREAD_MODEL`, `LETTER_MODEL` (claude-opus-5-5),
  `CLAUDE_TIMEOUT_MS` (40000), `CRON_BUDGET_MS` (50000).

## Nina's library (lib/library.js, lib/gen/)

`lib/gen/` holds unchanged copies of the data and calculation modules of Nina's reading generators
(matrix-pdf-generator, rodovy-kalkulator, vztahovy-kalkulator). `lib/library.js` reads a person's
reading through them (karmic tail, life scenario, qualities, talents, purpose, money and relationship
channels, ideal partner, sexuality program, life guide, health, the rod, children, programs) and, for
one question, picks the shelves of the matching topic (money, relationships, rod, purpose, health,
self), up to two programs by word overlap, and the pair shelves when a close person is named, within
a character budget (guide 9000, letter 4000, spread 3500, evening 2500). Nothing of it reaches the
browser; the system prompt tells Numerella to take one thought and one step from it, never the whole
reading. Refresh the copies by copying the generators' `data/*.js` and `calculations/*.js` again.

## Database (Supabase SQL editor, in this order)

`sql/001_numerella.sql` (usage, messages, kolo), `002_profile.sql` (notify, comment, unique keys),
`003_lockdown.sql` (row level security everywhere, anon locked out, atomic `bump_usage`, checks),
`004_anketa.sql`, `005_blizci.sql` (close people, `users.extra_slots`), `006_dny.sql` (lived days,
letters, evening/sunday bookkeeping), `007_spojeni.sql` (the shared day line), `008_nabidky.sql` (offers before cancelling), `009_vzkazy.sql` (Anketa pro blízké), `010_ucty.sql` (e-mail accounts and sign-in codes, `users.email`), `011_balicky.sql` (packs of extra questions), `012_pary.sql` ("Co je mezi Vámi", one text per close person), `013_naklady.sql` (token counts per Claude call, `users.created_at`), `014_dary.sql` (gift codes). All are safe to re-run. The `users` and `subscriptions` tables
come from the site and keep their data.

## Cron

`vercel.json` fires each slot twice (winter and summer UTC offset); the handler checks the Prague hour
and does nothing in the wrong one. Vercel Hobby allows two cron jobs in total, so the evening and
Sunday messages need the Pro plan. A run stops after `CRON_BUDGET_MS` and the next run resumes:
every sent message is noted in `users.morning_sent_on` / `evening_sent_on` / `sunday_sent_on`.

## Tests

`node test/run.js` runs offline with fake Supabase, Stripe, Telegram and Claude and the real signature
checks and knowledge (also from `release/`: `npm test`).
