-- Numerella: close people. Run after 004_anketa.sql. Safe to re-run.
create table if not exists blizci (
  telegram_id bigint not null,
  slot int not null,                 -- 1..3 in the subscription, 4+ bought monthly
  name text not null default '',
  relation text not null default 'jiný',
  birth_day int,
  birth_month int,
  birth_year int,
  changed_at timestamptz,            -- the birth date may change 30 days after this
  primary key (telegram_id, slot)
);
alter table blizci enable row level security;
revoke all on blizci from anon;

-- Extra slots: quantity of the monthly slot item on the Stripe subscription, mirrored by the webhook.
alter table users add column if not exists extra_slots int not null default 0;
