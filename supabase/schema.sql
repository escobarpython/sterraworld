-- SterraWorld — schema do Supabase
--
-- Como rodar: Supabase > SQL Editor > cole este arquivo inteiro > Run.
-- Pode rodar de novo sem quebrar nada (idempotente).
--
-- COMO APROVAR UM PIN:
--   Table Editor > pins > ache a linha (status = 'pending') > mude status para 'approved'.
--   Ou via SQL:  update public.pins set status = 'approved' where id = '<uuid>';
--   Para recusar: apague a linha e o arquivo <id>.webp no bucket pin-photos.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- pins
create table if not exists public.pins (
  id          uuid primary key default gen_random_uuid(),
  photo_url   text not null,
  lat         double precision not null check (lat between -90 and 90),
  lng         double precision not null check (lng between -180 and 180),
  caption     text check (caption is null or char_length(caption) <= 140),
  is_cutout   boolean not null default false,
  status      text not null default 'pending' check (status in ('pending', 'approved')),
  created_at  timestamptz not null default now()
);

create index if not exists pins_approved_created_idx
  on public.pins (created_at desc) where status = 'approved';

alter table public.pins enable row level security;

-- Única policy: anon lê só os aprovados. Nenhuma policy de escrita:
-- só a service role (servidor do editor) grava, e ela ignora RLS.
drop policy if exists "anon le pins aprovados" on public.pins;
create policy "anon le pins aprovados"
  on public.pins for select
  to anon
  using (status = 'approved');

-- ---------------------------------------------------------------- rate_limits
-- Um registro por envio. Guardamos o hash do IP (sha256 + sal), não o IP.
create table if not exists public.rate_limits (
  id          bigint generated always as identity primary key,
  ip_hash     text not null,
  created_at  timestamptz not null default now()
);

create index if not exists rate_limits_ip_created_idx
  on public.rate_limits (ip_hash, created_at desc);

alter table public.rate_limits enable row level security;
-- Sem policies: anon/authenticated não leem nem escrevem.

-- Verifica e registra numa só chamada (atômico por IP via advisory lock).
-- Retorna true se o envio é permitido.
create or replace function public.rate_limit_hit(
  p_ip_hash text,
  p_max int default 5,
  p_window interval default interval '1 hour'
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  n int;
begin
  perform pg_advisory_xact_lock(hashtext(p_ip_hash));

  -- limpeza oportunista de registros velhos
  delete from rate_limits where created_at < now() - interval '1 day';

  select count(*) into n
    from rate_limits
   where ip_hash = p_ip_hash
     and created_at > now() - p_window;

  if n >= p_max then
    return false;
  end if;

  insert into rate_limits (ip_hash) values (p_ip_hash);
  return true;
end;
$$;

revoke all on function public.rate_limit_hit(text, int, interval) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, int, interval) to service_role;

-- ---------------------------------------------------------------- storage
-- Bucket público para leitura (URL pública), sem policies de escrita:
-- só a service role faz upload. Limite de 2 MB e só WebP.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pin-photos', 'pin-photos', true, 2097152, array['image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
