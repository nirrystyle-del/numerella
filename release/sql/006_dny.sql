-- Numerella: lived days (evening notes) and Sunday letters. Run after 005_blizci.sql. Safe to re-run.
create table if not exists dny (
  telegram_id bigint not null,
  day text not null,                 -- Prague calendar day 'YYYY-MM-DD'
  energy int not null,               -- energy of that day for this person
  note text,                         -- the evening line
  reply text,                        -- Numerella's two or three sentences
  updated_at timestamptz not null default now(),
  primary key (telegram_id, day)
);
create table if not exists dopisy (
  telegram_id bigint not null,
  week_key text not null,            -- ISO week 'YYYY-Www'
  text text not null,
  created_at timestamptz not null default now(),
  primary key (telegram_id, week_key)
);
alter table dny enable row level security;
alter table dopisy enable row level security;
revoke all on dny from anon;
revoke all on dopisy from anon;

-- Evening and Sunday message bookkeeping (like morning_sent_on).
alter table users add column if not exists evening_sent_on text;
alter table users add column if not exists sunday_sent_on text;
