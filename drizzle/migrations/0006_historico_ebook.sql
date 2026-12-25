alter table public.envios_ebook
  add column if not exists resend_id text,
  add column if not exists arquivo text,
  add column if not exists versao text,
  add column if not exists historico jsonb not null default '[]'::jsonb;
create unique index if not exists envios_ebook_resend_id on public.envios_ebook(resend_id) where resend_id is not null;
create or replace function public.historico_ebook() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    new.historico := new.historico || jsonb_build_array(jsonb_build_object('em',now(),'estado',new.status,'erro',new.erro));
  end if;
  return new;
end $$;
create or replace trigger historico_ebook before insert or update of status on public.envios_ebook for each row execute function public.historico_ebook();
