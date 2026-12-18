-- Numerella: the line "ve spojení s Vaším rokem a měsícem" on the Dnes screen.
-- One text per calendar day and triple of energies (year, month, day), shared by everyone with
-- the same triple, so Numerella writes it once a day per combination. Run after 006_dny.sql. Safe to re-run.
create table if not exists spojeni (
  key text primary key,              -- 'YYYY-MM-DD|year|month|day'
  text text not null,
  created_at timestamptz not null default now()
);
alter table spojeni enable row level security;
revoke all on spojeni from anon;
