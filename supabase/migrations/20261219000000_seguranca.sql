-- =====================================================================
-- Algoritmo Verde · banco de dados · versão 2: reforço de segurança (auditoria de 18/12/2026)
-- Como usar: Supabase → SQL Editor → New query → colar este arquivo inteiro → Run.
-- Rode DEPOIS do arquivo 20261218000000_inicial.sql. Pode rodar de novo sem perder dados.
-- Não apaga tabelas nem registros: só ajusta permissões, regras, gatilhos e acrescenta colunas.
--
-- O que muda (números do relatório supabase/auditoria/RELATORIO-2026-12-18.md):
--  1, 12, 14  usuários logados só podem mexer nas colunas que o site usa (sem TRUNCATE e sem mudar autor/código)
--  2          Técnico nunca vê o financeiro; sem vínculo, não vê licenças, projetos, contratos etc.
--  3          anexos ficam na pasta do registro e só abre quem pode ver o registro
--  4          Técnico não vê atividades do financeiro
--  5          Técnico só exclui o que ele mesmo criou
--  6          data e autor das alterações são preenchidos pelo banco (não dá para forjar)
--  7          excluir organização e excluir a própria conta (LGPD)
--  10, 11     tipos de arquivo permitidos; convites vencem em 14 dias
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Colunas novas (não mexem nos dados que já existem)
-- ---------------------------------------------------------------------
alter table public.registros add column if not exists criado_por uuid;
alter table public.registros add column if not exists criado_em  timestamptz not null default now();
alter table public.convites  add column if not exists expira_em  timestamptz not null default (now() + interval '14 days');

-- ---------------------------------------------------------------------
-- 2. Gatilhos: o banco preenche autor e data (o navegador não consegue forjar)
-- ---------------------------------------------------------------------
create or replace function public.registros_carimbo() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.criado_por := auth.uid();
    new.criado_em := now();
  else
    if new.org_id <> old.org_id or new.ent <> old.ent or new.id <> old.id then
      raise exception 'Não é permitido mudar a organização, o tipo ou o código de um registro.';
    end if;
    new.criado_por := old.criado_por;
    new.criado_em := old.criado_em;
  end if;
  new.atualizado_em := clock_timestamp();
  new.atualizado_por := auth.uid();
  return new;
end
$$;
drop trigger if exists registros_carimbo on public.registros;
create trigger registros_carimbo before insert or update on public.registros
  for each row execute function public.registros_carimbo();

create or replace function public.atividades_carimbo() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.quem := auth.uid();
  new.quando := (extract(epoch from clock_timestamp()) * 1000)::bigint;
  return new;
end
$$;
drop trigger if exists atividades_carimbo on public.atividades;
create trigger atividades_carimbo before insert on public.atividades
  for each row execute function public.atividades_carimbo();

create or replace function public.convites_carimbo() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.email := lower(trim(new.email));
    new.convidado_por := auth.uid();
    new.criado_em := now();
  else
    new.org_id := old.org_id;
    new.email := old.email;
    new.convidado_por := auth.uid();
  end if;
  new.expira_em := now() + interval '14 days';
  return new;
end
$$;
drop trigger if exists convites_carimbo on public.convites;
create trigger convites_carimbo before insert or update on public.convites
  for each row execute function public.convites_carimbo();

-- ---------------------------------------------------------------------
-- 3. Regras de visibilidade (iguais à função visivel() do site)
-- ---------------------------------------------------------------------
-- Cadastros que o Técnico só vê quando está ligado a eles.
create or replace function public.ent_restrita(e text) returns boolean
language sql immutable set search_path = '' as $$
  select e in ('financeiro', 'licencas', 'projetos', 'empreendimentos', 'pgrs', 'contratos', 'condicionantes')
$$;

create or replace function public.pode_ver(o uuid, e text, d jsonb) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  p text;
  t text;
begin
  select m.papel, m.tecnico_id into p, t
    from public.membros m where m.org_id = o and m.user_id = auth.uid();
  if p is null then return false; end if;
  if p <> 'Técnico' then return true; end if;
  -- daqui em diante: perfil Técnico
  if e = 'financeiro' then return false; end if;
  if not public.ent_restrita(e) then return true; end if;
  if t = '' or d is null then return false; end if;     -- sem vínculo: não vê cadastros restritos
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
  return false;
end
$$;

-- Atividades: o Técnico não vê as do financeiro (nem as de cadastros restritos, se não tiver vínculo).
create or replace function public.pode_ver_atividade(o uuid, e text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  p text;
  t text;
begin
  select m.papel, m.tecnico_id into p, t
    from public.membros m where m.org_id = o and m.user_id = auth.uid();
  if p is null then return false; end if;
  if p <> 'Técnico' then return true; end if;
  if e = 'financeiro' then return false; end if;
  return t <> '' or not public.ent_restrita(e);
end
$$;

-- Exclusão: Técnico só apaga o que ele mesmo criou; Consulta nunca apaga.
create or replace function public.pode_apagar(o uuid, criador uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select case public.meu_papel(o)
           when 'Administrador' then true
           when 'Equipe' then true
           when 'Técnico' then criador is not null and criador = auth.uid()
           else false end
$$;

-- Anexos: caminho "<org>/<tipo>/<código do registro>/<arquivo>".
-- Pode ver quem pode ver o registro. Enquanto o registro ainda não foi salvo, só quem enviou.
create or replace function public.pode_ver_anexo(caminho text, dono text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  partes text[] := string_to_array(caminho, '/');
  o uuid := public.org_do_caminho(caminho);
  p text;
  d jsonb;
begin
  if o is null then return false; end if;
  p := public.meu_papel(o);
  if p is null then return false; end if;
  if array_length(partes, 1) < 4 then                -- formato antigo "<org>/<arquivo>"
    return p <> 'Técnico';
  end if;
  select r.dados into d from public.registros r where r.org_id = o and r.ent = partes[2] and r.id = partes[3];
  if not found then return dono is not null and dono = auth.uid()::text; end if;
  return public.pode_ver(o, partes[2], d);
end
$$;

-- ---------------------------------------------------------------------
-- 4. Convites vencidos não valem mais
-- ---------------------------------------------------------------------
create or replace function public.aceitar_convites() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  u record;
  n integer := 0;
  c record;
begin
  if auth.uid() is null then return 0; end if;
  select email, email_confirmed_at,
         coalesce(raw_user_meta_data->>'nome', raw_user_meta_data->>'full_name', raw_user_meta_data->>'name', '') as nome
    into u from auth.users where id = auth.uid();
  if u.email is null or u.email_confirmed_at is null then return 0; end if;
  delete from public.convites where email = lower(u.email) and expira_em < now();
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

-- ---------------------------------------------------------------------
-- 5. Exclusões pedidas pelo usuário (LGPD)
-- ---------------------------------------------------------------------
-- Apaga a organização e TODOS os dados dela. Só Administrador, digitando o nome exato.
-- (Os arquivos anexos são apagados pelo site antes de chamar esta função.)
create or replace function public.excluir_organizacao(o uuid, confirmacao text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  nome_atual text;
begin
  if public.meu_papel(o) is distinct from 'Administrador' then
    raise exception 'Somente administradores podem excluir a organização.';
  end if;
  select nome into nome_atual from public.organizacoes where id = o;
  if confirmacao is distinct from nome_atual then
    raise exception 'O nome digitado não confere com o nome da organização.';
  end if;
  delete from public.organizacoes where id = o;     -- membros, convites, registros, atividades e config vão junto
end
$$;

-- Apaga a própria conta. Se a pessoa for a única administradora de uma organização com outros
-- membros, o banco recusa: antes é preciso passar a administração para alguém ou excluir a organização.
create or replace function public.excluir_minha_conta() returns void
language plpgsql security definer set search_path = '' as $$
declare
  o record;
begin
  if auth.uid() is null then raise exception 'É preciso estar logado.'; end if;
  for o in select m.org_id from public.membros m
            where m.user_id = auth.uid() and m.papel = 'Administrador'
              and not exists (select 1 from public.membros x where x.org_id = m.org_id and x.user_id <> auth.uid()) loop
    delete from public.organizacoes where id = o.org_id;   -- organização só dele: sai junto
  end loop;
  delete from auth.users where id = auth.uid();
end
$$;

-- ---------------------------------------------------------------------
-- 6. Regras de acesso (RLS) atualizadas
-- ---------------------------------------------------------------------
drop policy if exists "registros: apagar" on public.registros;
create policy "registros: apagar" on public.registros for delete to authenticated
  using (public.pode_apagar(org_id, criado_por) and public.pode_ver(org_id, ent, dados));

drop policy if exists "atividades: ler" on public.atividades;
create policy "atividades: ler" on public.atividades for select to authenticated
  using (public.pode_ver_atividade(org_id, ent));

drop policy if exists "anexos: membros leem" on storage.objects;
drop policy if exists "anexos: equipe envia" on storage.objects;
drop policy if exists "anexos: equipe apaga" on storage.objects;
drop policy if exists "anexos: quem pode ver o registro abre" on storage.objects;
drop policy if exists "anexos: quem pode escrever envia"      on storage.objects;
drop policy if exists "anexos: quem pode escrever apaga"      on storage.objects;
create policy "anexos: quem pode ver o registro abre" on storage.objects for select to authenticated
  using (bucket_id = 'anexos' and public.pode_ver_anexo(name, owner_id));
create policy "anexos: quem pode escrever envia" on storage.objects for insert to authenticated
  with check (bucket_id = 'anexos' and public.pode_escrever(public.org_do_caminho(name))
              and array_length(string_to_array(name, '/'), 1) >= 4
              and (public.meu_papel(public.org_do_caminho(name)) <> 'Técnico'
                   or public.pode_ver_anexo(name, auth.uid()::text)));
create policy "anexos: quem pode escrever apaga" on storage.objects for delete to authenticated
  using (bucket_id = 'anexos' and public.pode_apagar(public.org_do_caminho(name), owner_id::uuid)
         and public.pode_ver_anexo(name, owner_id));

-- Tipos de arquivo aceitos (PDF, imagens, Office, planilhas, texto, mapas, compactados)
update storage.buckets set allowed_mime_types = array[
  'application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif', 'image/tiff',
  'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.oasis.opendocument.text', 'application/vnd.oasis.opendocument.spreadsheet',
  'text/plain', 'text/csv', 'application/vnd.google-earth.kml+xml', 'application/vnd.google-earth.kmz',
  'application/zip', 'application/x-zip-compressed', 'application/octet-stream'
] where id = 'anexos';

-- ---------------------------------------------------------------------
-- 7. Permissões: só as colunas que o site realmente usa (retira tudo e concede o mínimo, seja qual for o padrão do projeto)
-- ---------------------------------------------------------------------
revoke all on public.organizacoes, public.membros, public.convites,
              public.registros, public.atividades, public.config from anon, authenticated;

grant select                                   on public.organizacoes to authenticated;
grant update (nome)                            on public.organizacoes to authenticated;
grant select, delete                           on public.membros      to authenticated;
grant update (papel, tecnico_id)               on public.membros      to authenticated;
grant select, delete                           on public.convites     to authenticated;
grant insert (org_id, email, papel)            on public.convites     to authenticated;
grant update (papel)                           on public.convites     to authenticated;
grant select, delete                           on public.registros    to authenticated;
grant insert (org_id, ent, id, dados)          on public.registros    to authenticated;
grant update (dados)                           on public.registros    to authenticated;
grant select                                   on public.atividades   to authenticated;
grant insert (org_id, amb, acao, ent, rotulo)  on public.atividades   to authenticated;
grant select                                   on public.config       to authenticated;
grant insert (org_id, dados)                   on public.config       to authenticated;
grant update (dados)                           on public.config       to authenticated;

-- Funções: visitantes não executam nenhuma; usuários logados só as que o site chama ou as regras usam.
revoke execute on function
  public.meu_papel(uuid), public.pode_escrever(uuid), public.pode_ver(uuid, text, jsonb),
  public.pode_ver_atividade(uuid, text), public.pode_apagar(uuid, uuid), public.pode_ver_anexo(text, text),
  public.ent_restrita(text), public.org_do_caminho(text),
  public.criar_organizacao(text), public.aceitar_convites(),
  public.excluir_organizacao(uuid, text), public.excluir_minha_conta(),
  public.protege_ultimo_admin(), public.registros_carimbo(), public.atividades_carimbo(), public.convites_carimbo()
  from public, anon, authenticated;
grant execute on function
  public.meu_papel(uuid), public.pode_escrever(uuid), public.pode_ver(uuid, text, jsonb),
  public.pode_ver_atividade(uuid, text), public.pode_apagar(uuid, uuid), public.pode_ver_anexo(text, text),
  public.ent_restrita(text), public.org_do_caminho(text),
  public.criar_organizacao(text), public.aceitar_convites(),
  public.excluir_organizacao(uuid, text), public.excluir_minha_conta()
  to authenticated;

-- Função de gatilho de evento do próprio Supabase (liga o RLS em tabelas novas): ninguém precisa chamá-la pela API.
do $$
begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
              where n.nspname = 'public' and p.proname = 'rls_auto_enable' and pg_get_function_identity_arguments(p.oid) = '') then
    execute 'revoke execute on function public.rls_auto_enable() from public, anon, authenticated';
  end if;
end
$$;
