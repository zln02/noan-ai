-- The Edge Function is the only data client. The public API returns course snapshots, never credentials.
create table if not exists public.training_catalog (
  provider text primary key check (provider in ('kmooc', 'lifelong')),
  checked_at timestamptz not null,
  courses jsonb not null check (jsonb_typeof(courses) = 'array')
);
alter table public.training_catalog enable row level security;
revoke all on table public.training_catalog from public, anon, authenticated;
grant select, insert, update on table public.training_catalog to service_role;
