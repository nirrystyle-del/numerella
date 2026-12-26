-- Numerella: "Co je mezi Vámi", Numerella's short text about the person and one close person.
-- Written once per pair (both birth dates, the relation, the person's sex) and kept; a new date
-- or relation in the place makes a new key and a new text. Safe to re-run.
create table if not exists pary (
  telegram_id bigint not null,
  slot int not null,
  pair_key text not null,
  text text not null,
  zones jsonb,
  created_at timestamptz not null default now(),
  primary key (telegram_id, slot)
);
alter table pary enable row level security;
