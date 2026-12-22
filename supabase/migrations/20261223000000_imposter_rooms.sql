create table public.imposter_rooms (
  code text primary key,
  ver integer not null default 1,
  data jsonb not null,
  open boolean not null default false,
  updated_at timestamptz not null default now()
);
create index imposter_rooms_updated_at on public.imposter_rooms (updated_at);

-- Rooms hold the impostor's identity, so browsers get no access at all. Only the edge function reads this.
alter table public.imposter_rooms enable row level security;
revoke all on public.imposter_rooms from anon, authenticated;
grant select, insert, update, delete on public.imposter_rooms to service_role;
