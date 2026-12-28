-- Numerella: a row per Claude call with its token counts, so Nina can see what the app costs
-- (Já → Správa, /api/admin). No text is stored here, only numbers. Safe to re-run.
create table if not exists naklady (
  id bigserial primary key,
  telegram_id bigint,
  kind text not null,                 -- guide | spread | kolo | vecer | letter | spojeni | pary
  model text not null,
  input_tokens int not null default 0,
  cache_read int not null default 0,
  cache_write int not null default 0,
  output_tokens int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists naklady_created_idx on naklady (created_at);
alter table naklady enable row level security;

-- when a person first appeared, for the overview (older rows get the moment this runs)
alter table users add column if not exists created_at timestamptz not null default now();
