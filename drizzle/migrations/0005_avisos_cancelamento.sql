begin;
create table if not exists public.avisos_cancelamento (
  evento text primary key,
  reservado_em timestamptz not null default now(),
  enviado_em timestamptz
);
alter table public.avisos_cancelamento enable row level security;
revoke all on public.avisos_cancelamento from public, anon, authenticated;
grant select, insert, update, delete on public.avisos_cancelamento to service_role;
commit;
