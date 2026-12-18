-- Numerella: Anketa pro blízké. The person makes a link for someone close ("moje máma"), that person
-- answers a few questions about them on a public page (no account), the answers come back into the app
-- and Numerella keeps them in mind. Run after 008_nabidky.sql. Safe to re-run.
create table if not exists vzkazy (
  id bigserial primary key,
  telegram_id bigint not null,
  token text not null unique,          -- the secret in the link
  label text not null,                 -- who the link is for, in the person's words
  created_at timestamptz not null default now(),
  answered_at timestamptz,
  answers jsonb,                       -- {questionId: text}
  birth_day int, birth_month int, birth_year int,   -- the close person's date, if they left it
  hidden boolean not null default false
);
create index if not exists vzkazy_tid_idx on vzkazy (telegram_id, created_at);
alter table vzkazy enable row level security;
revoke all on vzkazy from anon;
