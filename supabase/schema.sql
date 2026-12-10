-- SterraWorld — schema do Supabase
--
-- Como rodar: Supabase > SQL Editor > cole este arquivo inteiro > Run.
-- Pode rodar de novo sem quebrar nada (idempotente).
--
-- MODELO DE AMEAÇA: este arquivo é público. A segurança não depende de nada
-- escondido aqui; depende de (1) RLS, (2) privilégios revogados e (3) a
-- service role key e o IP_HASH_SECRET existirem só no servidor do editor.
-- Recomendado: Authentication > Sign In / Providers > desligar "Allow new users to sign up".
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

-- Defesa em profundidade: mesmo que alguém crie uma policy por engano,
-- anon/authenticated não têm privilégio de escrita na tabela.
revoke insert, update, delete, truncate, references, trigger on public.pins from anon, authenticated;
revoke select on public.pins from authenticated;
grant select on public.pins to anon;

-- ---------------------------------------------------------------- rate_limits
-- Um registro por envio. Guardamos HMAC-SHA256(IP, IP_HASH_SECRET), calculado
-- no servidor do editor. O segredo vem de variável de ambiente e NUNCA aparece
-- aqui: sem ele, não dá para reverter o hash testando os ~4 bilhões de IPv4.
create table if not exists public.rate_limits (
  id          bigint generated always as identity primary key,
  ip_hash     text not null,
  created_at  timestamptz not null default now()
);

create index if not exists rate_limits_ip_created_idx
  on public.rate_limits (ip_hash, created_at desc);

alter table public.rate_limits enable row level security;
-- Sem policies e sem privilégios: anon/authenticated não leem nem escrevem.
revoke all on public.rate_limits from anon, authenticated;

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
-- Bucket público para leitura por URL direta. Não criamos NENHUMA policy em
-- storage.objects para este bucket, então anon não lista, não envia, não
-- sobrescreve e não apaga; só a service role faz upload. Limite de 2 MB, só WebP.
-- Nota: foto de pin pendente também abre por URL, mas o nome é um UUID v4
-- aleatório (não adivinhável) e não há listagem pública.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pin-photos', 'pin-photos', true, 2097152, array['image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
