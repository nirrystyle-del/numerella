-- Numerella: profile settings and wheel of balance comments.
-- Run once in Supabase SQL editor after 001_numerella.sql. Safe to re-run.

-- Morning message on/off (the cron sets it to false when the user blocks the bot).
alter table users add column if not exists notify boolean default true;
-- Already in 001, repeated so this file works on its own.
alter table users add column if not exists sex text default 'z';

-- Numerella's monthly comment on the wheel of balance (one Claude call per month).
alter table kolo add column if not exists comment text;

-- /api/profile upserts users on telegram_id and the webhook updates subscriptions by
-- telegram_id: both need a unique key. Skip these two lines if they already exist.
create unique index if not exists users_telegram_id_key on users (telegram_id);
create unique index if not exists subscriptions_telegram_id_key on subscriptions (telegram_id);

-- The production webhook already writes this column; make sure it exists.
alter table subscriptions add column if not exists payment_provider text;

-- Faster morning cron query.
create index if not exists users_notify_birth on users (telegram_id) where birth_day is not null;
