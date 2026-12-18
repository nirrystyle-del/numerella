-- Numerella: offers made before cancelling (a lower price for the next periods), at most a few per year.
-- Run after 007_spojeni.sql. Safe to re-run.
create table if not exists nabidky (
  id bigserial primary key,
  telegram_id bigint not null,
  percent int not null,
  months int not null,               -- length of the plan the person was on
  coupon text,                       -- Stripe coupon id
  created_at timestamptz not null default now()
);
create index if not exists nabidky_tid_idx on nabidky (telegram_id, created_at);
alter table nabidky enable row level security;
revoke all on nabidky from anon;
