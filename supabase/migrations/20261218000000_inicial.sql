-- =====================================================================
-- Algoritmo Verde · banco de dados no Supabase · versão 1
-- Como usar: Supabase → SQL Editor → New query → colar este arquivo inteiro → Run.
-- Pode rodar de novo sem perder dados (cria só o que falta e atualiza regras e funções).
--
-- Segurança: toda tabela usa RLS (segurança por linha). Cada pessoa só enxerga a(s)
-- organização(ões) de que é membro. Visitantes sem login (chave pública) não leem nada.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Tabelas
-- ---------------------------------------------------------------------
create table if not exists public.organizacoes (
  id          uuid primary key default gen_random_uuid(),
  nome        text not null check (char_length(nome) between 2 and 120),
  criado_em   timestamptz not null default now(),
  criado_por  uuid references auth.users(id) on delete set null
);

create table if not exists public.membros (
  org_id      uuid not null references public.organizacoes(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  papel       text not null default 'Equipe'
              check (papel in ('Administrador', 'Equipe', 'Técnico', 'Consulta')),
  tecnico_id  text not null default '',   -- vínculo do perfil Técnico com um cadastro de técnico
  nome        text not null default '',
  email       text not null default '',
  criado_em   timestamptz not null default now(),
  primary key (org_id, user_id)
);
create index if not exists membros_user_idx on public.membros (user_id);

create table if not exists public.convites (
  org_id         uuid not null references public.organizacoes(id) on delete cascade,
  email          text not null check (email = lower(email) and email like '%_@_%'),
  papel          text not null default 'Equipe'
                 check (papel in ('Administrador', 'Equipe', 'Técnico', 'Consulta')),
  convidado_por  uuid references auth.users(id) on delete set null,
  criado_em      timestamptz not null default now(),
  primary key (org_id, email)
);

-- Todos os cadastros (clientes, licenças, condicionantes, projetos...) numa tabela só:
-- "ent" é o tipo de cadastro e "dados" guarda os campos, como o sistema já usa.
create table if not exists public.registros (
  org_id          uuid not null references public.organizacoes(id) on delete cascade,
  ent             text not null check (ent ~ '^[a-z_]{2,40}$'),
  id              text not null check (char_length(id) between 1 and 64),
  dados           jsonb not null default '{}'::jsonb
                  check (jsonb_typeof(dados) = 'object' and octet_length(dados::text) < 500000),
  atualizado_em   timestamptz not null default now(),
  atualizado_por  uuid default auth.uid(),
  primary key (org_id, ent, id)
);

create table if not exists public.atividades (
  id      bigint generated always as identity primary key,
  org_id  uuid not null references public.organizacoes(id) on delete cascade,
  amb     text not null check (amb in ('lic', 'org')),
  quando  bigint not null,
  acao    text not null check (char_length(acao) <= 40),
  ent     text not null default '' check (char_length(ent) <= 40),
  rotulo  text not null default '' check (char_length(rotulo) <= 140),
  quem    uuid not null default auth.uid()
);
create index if not exists atividades_org_idx on public.atividades (org_id, amb, quando desc);

create table if not exists public.config (
  org_id  uuid primary key references public.organizacoes(id) on delete cascade,
  dados   jsonb not null default '{}'::jsonb check (jsonb_typeof(dados) = 'object')
);

-- ---------------------------------------------------------------------
-- 2. Funções de apoio às regras (rodam com permissão própria para não entrar em laço com o RLS)
-- ---------------------------------------------------------------------
create or replace function public.meu_papel(o uuid) returns text
language sql stable security definer set search_path = '' as $$
  select m.papel from public.membros m where m.org_id = o and m.user_id = auth.uid()
$$;

create or replace function public.pode_escrever(o uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(public.meu_papel(o) in ('Administrador', 'Equipe', 'Técnico'), false)
$$;

-- Mesma regra da função visivel() do site: o Técnico vinculado a um cadastro de técnico
-- só vê os próprios projetos, licenças, empreendimentos, PGRS, contratos e condicionantes,
-- e não vê o financeiro.
create or replace function public.pode_ver(o uuid, e text, d jsonb) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  p text;
  t text;
begin
  select m.papel, m.tecnico_id into p, t
    from public.membros m where m.org_id = o and m.user_id = auth.uid();
  if p is null then return false; end if;
  if p <> 'Técnico' or t = '' then return true; end if;
  if e = 'financeiro' then return false; end if;
  if e in ('licencas', 'projetos') then return d->>'tecnicoId' = t; end if;
  if e = 'empreendimentos' then
    return d->>'rtPrincipal' = t
        or (jsonb_typeof(d->'rtAux') = 'array' and (d->'rtAux') ? t);
  end if;
  if e in ('pgrs', 'contratos') then return d->>'responsavel' = t; end if;
  if e = 'condicionantes' then
    return d->>'responsavel' = t
        or exists (select 1 from public.registros l
                    where l.org_id = o and l.ent = 'licencas'
                      and l.id = d->>'licId' and l.dados->>'tecnicoId' = t);
  end if;
  return true;
end
$$;

-- Lê o código da organização na pasta do anexo ("<org_id>/arquivo.pdf"); nulo se inválido.
create or replace function public.org_do_caminho(caminho text) returns uuid
language plpgsql immutable set search_path = '' as $$
begin
  return split_part(caminho, '/', 1)::uuid;
exception when others then
  return null;
end
$$;

-- ---------------------------------------------------------------------
-- 3. Ações chamadas pelo site (RPC)
-- ---------------------------------------------------------------------
-- Cria uma organização e torna quem criou Administrador.
create or replace function public.criar_organizacao(nome text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  novo uuid;
  u record;
begin
  if auth.uid() is null then raise exception 'É preciso estar logado.'; end if;
  if (select count(*) from public.organizacoes where criado_por = auth.uid()) >= 5 then
    raise exception 'Limite de organizações por conta atingido.';
  end if;
  select email, coalesce(raw_user_meta_data->>'nome', raw_user_meta_data->>'full_name', raw_user_meta_data->>'name', '') as nome into u
    from auth.users where id = auth.uid();
  insert into public.organizacoes (nome, criado_por) values (trim(criar_organizacao.nome), auth.uid())
    returning id into novo;
  insert into public.membros (org_id, user_id, papel, nome, email)
    values (novo, auth.uid(), 'Administrador', u.nome, coalesce(u.email, ''));
  insert into public.config (org_id) values (novo);
  return novo;
end
$$;

-- Entra nas organizações para as quais o e-mail (já confirmado) foi convidado.
create or replace function public.aceitar_convites() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  u record;
  n integer := 0;
  c record;
begin
  select email, email_confirmed_at, coalesce(raw_user_meta_data->>'nome', raw_user_meta_data->>'full_name', raw_user_meta_data->>'name', '') as nome into u
    from auth.users where id = auth.uid();
  if u.email is null or u.email_confirmed_at is null then return 0; end if;
  for c in select * from public.convites where email = lower(u.email) loop
    insert into public.membros (org_id, user_id, papel, nome, email)
      values (c.org_id, auth.uid(), c.papel, u.nome, lower(u.email))
      on conflict (org_id, user_id) do nothing;
    delete from public.convites where org_id = c.org_id and email = c.email;
    n := n + 1;
  end loop;
  return n;
end
$$;

-- Impede que a organização fique sem nenhum Administrador.
create or replace function public.protege_ultimo_admin() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.papel = 'Administrador'
     and (tg_op = 'DELETE' or new.papel <> 'Administrador')
     and exists (select 1 from public.organizacoes where id = old.org_id)
     and (select count(*) from public.membros
           where org_id = old.org_id and papel = 'Administrador' and user_id <> old.user_id) = 0
  then
    raise exception 'A organização precisa de pelo menos um Administrador.';
  end if;
  return coalesce(new, old);
end
$$;
drop trigger if exists membros_ultimo_admin on public.membros;
create trigger membros_ultimo_admin before update or delete on public.membros
  for each row execute function public.protege_ultimo_admin();

-- ---------------------------------------------------------------------
-- 4. Regras de acesso (RLS)
-- ---------------------------------------------------------------------
alter table public.organizacoes enable row level security;
alter table public.membros      enable row level security;
alter table public.convites     enable row level security;
alter table public.registros    enable row level security;
alter table public.atividades   enable row level security;
alter table public.config       enable row level security;

drop policy if exists "org: membros leem"       on public.organizacoes;
drop policy if exists "org: admin altera"       on public.organizacoes;
create policy "org: membros leem" on public.organizacoes for select to authenticated
  using (public.meu_papel(id) is not null);
create policy "org: admin altera" on public.organizacoes for update to authenticated
  using (public.meu_papel(id) = 'Administrador') with check (public.meu_papel(id) = 'Administrador');

drop policy if exists "membros: membros leem"   on public.membros;
drop policy if exists "membros: admin altera"   on public.membros;
drop policy if exists "membros: admin remove"   on public.membros;
create policy "membros: membros leem" on public.membros for select to authenticated
  using (public.meu_papel(org_id) is not null);
create policy "membros: admin altera" on public.membros for update to authenticated
  using (public.meu_papel(org_id) = 'Administrador') with check (public.meu_papel(org_id) = 'Administrador');
create policy "membros: admin remove" on public.membros for delete to authenticated
  using (public.meu_papel(org_id) = 'Administrador' or user_id = auth.uid());

drop policy if exists "convites: admin gerencia" on public.convites;
create policy "convites: admin gerencia" on public.convites for all to authenticated
  using (public.meu_papel(org_id) = 'Administrador') with check (public.meu_papel(org_id) = 'Administrador');

drop policy if exists "registros: ler"    on public.registros;
drop policy if exists "registros: criar"  on public.registros;
drop policy if exists "registros: editar" on public.registros;
drop policy if exists "registros: apagar" on public.registros;
create policy "registros: ler" on public.registros for select to authenticated
  using (public.pode_ver(org_id, ent, dados));
create policy "registros: criar" on public.registros for insert to authenticated
  with check (public.pode_escrever(org_id) and public.pode_ver(org_id, ent, dados));
create policy "registros: editar" on public.registros for update to authenticated
  using (public.pode_escrever(org_id) and public.pode_ver(org_id, ent, dados))
  with check (public.pode_escrever(org_id) and public.pode_ver(org_id, ent, dados));
create policy "registros: apagar" on public.registros for delete to authenticated
  using (public.pode_escrever(org_id) and public.pode_ver(org_id, ent, dados));

drop policy if exists "atividades: ler"       on public.atividades;
drop policy if exists "atividades: registrar" on public.atividades;
create policy "atividades: ler" on public.atividades for select to authenticated
  using (public.meu_papel(org_id) is not null);
create policy "atividades: registrar" on public.atividades for insert to authenticated
  with check (public.pode_escrever(org_id) and quem = auth.uid());

drop policy if exists "config: ler"          on public.config;
drop policy if exists "config: admin grava"  on public.config;
drop policy if exists "config: admin altera" on public.config;
create policy "config: ler" on public.config for select to authenticated
  using (public.meu_papel(org_id) is not null);
create policy "config: admin grava" on public.config for insert to authenticated
  with check (public.meu_papel(org_id) = 'Administrador');
create policy "config: admin altera" on public.config for update to authenticated
  using (public.meu_papel(org_id) = 'Administrador') with check (public.meu_papel(org_id) = 'Administrador');

-- ---------------------------------------------------------------------
-- 5. Permissões: só usuários logados usam a API; visitantes (anon) não têm acesso a nada
-- ---------------------------------------------------------------------
revoke all on public.organizacoes, public.membros, public.convites,
              public.registros, public.atividades, public.config from anon;
grant select                         on public.organizacoes to authenticated;
grant update (nome)                  on public.organizacoes to authenticated;
grant select, delete                 on public.membros      to authenticated;
grant update (papel, tecnico_id)     on public.membros      to authenticated;
grant select, insert, update, delete on public.convites     to authenticated;
grant select, insert, update, delete on public.registros    to authenticated;
grant select, insert                 on public.atividades   to authenticated;
grant select, insert, update         on public.config       to authenticated;

revoke execute on function public.meu_papel(uuid), public.pode_escrever(uuid),
  public.pode_ver(uuid, text, jsonb), public.org_do_caminho(text),
  public.criar_organizacao(text), public.aceitar_convites(), public.protege_ultimo_admin()
  from public, anon;
grant execute on function public.meu_papel(uuid), public.pode_escrever(uuid),
  public.pode_ver(uuid, text, jsonb), public.org_do_caminho(text),
  public.criar_organizacao(text), public.aceitar_convites()
  to authenticated;

-- ---------------------------------------------------------------------
-- 6. Tempo real: o site recebe na hora o que outra pessoa da equipe alterou
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['registros', 'atividades', 'config', 'membros'] loop
    if not exists (select 1 from pg_publication_tables
                    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end
$$;

-- ---------------------------------------------------------------------
-- 7. Anexos (PDFs, imagens...): pasta privada por organização, até 32 MB por arquivo
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('anexos', 'anexos', false, 33554432)
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;

drop policy if exists "anexos: membros leem"     on storage.objects;
drop policy if exists "anexos: equipe envia"     on storage.objects;
drop policy if exists "anexos: equipe apaga"     on storage.objects;
create policy "anexos: membros leem" on storage.objects for select to authenticated
  using (bucket_id = 'anexos' and public.meu_papel(public.org_do_caminho(name)) is not null);
create policy "anexos: equipe envia" on storage.objects for insert to authenticated
  with check (bucket_id = 'anexos' and public.pode_escrever(public.org_do_caminho(name)));
create policy "anexos: equipe apaga" on storage.objects for delete to authenticated
  using (bucket_id = 'anexos' and public.pode_escrever(public.org_do_caminho(name)));
