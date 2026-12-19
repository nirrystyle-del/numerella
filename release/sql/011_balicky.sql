-- Numerella: packs of extra questions (one-off purchase, e.g. 15 questions for 50 Kč, valid 30 days).
-- Used only once the day's included questions are spent. Safe to re-run.
create table if not exists balicky (
  id bigserial primary key,
  telegram_id bigint not null,
  bought int not null,
  used int not null default 0,
  expires_at timestamptz not null,
  stripe_session text unique,
  created_at timestamptz not null default now()
);
create index if not exists balicky_tid on balicky (telegram_id, expires_at);
alter table balicky enable row level security;
