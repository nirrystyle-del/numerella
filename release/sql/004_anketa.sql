-- Numerella: the questionnaire "O mně". Run after 003_lockdown.sql. Safe to re-run.
create table if not exists anketa (
  telegram_id bigint primary key,
  answers jsonb not null default '{}'::jsonb,   -- { questionId: text }
  updated_at timestamptz not null default now()
);
alter table anketa enable row level security;
revoke all on anketa from anon;
