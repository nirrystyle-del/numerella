-- Numerella: gift subscriptions. The giver pays once (Stripe Checkout, inline price), the webhook
-- writes a code here, the recipient enters it in Já → Mám dárkový kód and gets the months on top of
-- whatever access they have. Safe to re-run.
create table if not exists dary (
  code text primary key,
  months int not null,
  buyer_id bigint,
  currency text,
  amount int,                          -- in the smallest unit, as Stripe reports it
  stripe_session text unique,
  redeemed_by bigint,
  redeemed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists dary_buyer_idx on dary (buyer_id);
alter table dary enable row level security;
