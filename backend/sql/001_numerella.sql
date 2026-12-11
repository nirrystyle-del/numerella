-- Numerella: new tables + row level security.
-- Run once in Supabase SQL editor. Safe to re-run (IF NOT EXISTS).

-- Gender for men's texts (energies 3 and 4).
alter table users add column if not exists sex text default 'z';

-- Usage counters for limits (questions per day, spreads per week).
create table if not exists usage (
  telegram_id bigint not null,
  kind text not null,              -- 'question' | 'spread'
  period_key text not null,        -- '2026-10-18' or '2026-W42'
  count int not null default 0,
  primary key (telegram_id, kind, period_key)
);

-- Conversation memory for Numerella.
create table if not exists messages (
  id bigserial primary key,
  telegram_id bigint not null,
  role text not null,              -- 'user' | 'assistant'
  kind text not null default 'question',
  content text not null,
  created_at timestamptz not null default now()
);
create index if not exists messages_tid_created on messages (telegram_id, created_at desc);

-- Monthly wheel of balance.
create table if not exists kolo (
  telegram_id bigint not null,
  month_key text not null,         -- '2026-10'
  values jsonb not null,
  created_at timestamptz not null default now(),
  primary key (telegram_id, month_key)
);

-- Lock everything down: the browser (anon key) may not touch these tables.
-- Only the server (service role key) can read and write.
alter table usage enable row level security;
alter table messages enable row level security;
alter table kolo enable row level security;
alter table subscriptions enable row level security;
-- IMPORTANT: today the app writes the users table and test subscriptions from the browser.
-- After the new server endpoints are live, also run:
--   alter table users enable row level security;
-- and drop any policy that lets anon write to subscriptions.
