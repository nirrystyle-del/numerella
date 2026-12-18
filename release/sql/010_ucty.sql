-- Numerella: sign-in by e-mail for the versions outside Telegram (App Store, Google Play, web).
-- Run once in Supabase SQL editor after 009_vzkazy.sql. Safe to re-run.

-- One row per e-mail account. The person's data lives in the same tables as for Telegram users,
-- under telegram_id = -id (negative, so it can never collide with a real Telegram id).
create table if not exists ucty (
  id bigserial primary key,
  email text not null unique,
  created_at timestamptz not null default now(),
  last_login_at timestamptz
);

-- Six-digit sign-in codes, one open code per e-mail. The code itself is never stored, only its hash.
create table if not exists kody (
  email text primary key,
  code_hash text not null,
  expires_at timestamptz not null,
  attempts int not null default 0,
  sent_count int not null default 0,
  first_sent_at timestamptz not null default now()
);

-- The e-mail is shown in the profile; Telegram users have it empty.
alter table users add column if not exists email text;

alter table ucty enable row level security;
alter table kody enable row level security;
