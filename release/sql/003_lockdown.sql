-- Numerella: lock the database down and make the limit counter atomic.
-- Run after 002_profile.sql. Safe to re-run.

-- The browser never talks to the database any more (everything goes through /api with the service
-- role key), so the anon key may not read or write anything.
alter table users enable row level security;
alter table subscriptions enable row level security;
alter table usage enable row level security;
alter table messages enable row level security;
alter table kolo enable row level security;
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;

-- Drop any policy that still lets anon in (names from the old site setup, ignored when absent).
do $$
declare p record;
begin
  for p in select policyname, tablename from pg_policies where schemaname = 'public' and roles @> '{anon}'::name[] loop
    execute format('drop policy if exists %I on %I', p.policyname, p.tablename);
  end loop;
end $$;

-- usage.kind now also holds 'single' (one card a day); period_key is a Prague day or an ISO week.
alter table usage drop constraint if exists usage_kind_check;
alter table usage add constraint usage_kind_check check (kind in ('question', 'spread', 'single'));

-- Atomic +1 for the limits: two requests at the same moment cannot share one slot.
create or replace function bump_usage(p_telegram_id bigint, p_kind text, p_period_key text)
returns int language sql security definer set search_path = public as $$
  insert into usage (telegram_id, kind, period_key, count) values (p_telegram_id, p_kind, p_period_key, 1)
  on conflict (telegram_id, kind, period_key) do update set count = usage.count + 1
  returning count;
$$;
revoke all on function bump_usage(bigint, text, text) from public, anon;

-- Morning message bookkeeping: a run that stops early resumes without sending twice.
alter table users add column if not exists morning_sent_on text;

-- Sanity checks on the profile.
alter table users drop constraint if exists users_birth_check;
alter table users add constraint users_birth_check check (
  (birth_day is null or (birth_day between 1 and 31)) and
  (birth_month is null or (birth_month between 1 and 12)) and
  (birth_year is null or (birth_year between 1900 and 2100))
);
alter table users drop constraint if exists users_sex_check;
alter table users add constraint users_sex_check check (sex is null or sex in ('z', 'm'));
