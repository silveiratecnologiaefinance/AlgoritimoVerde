-- =====================================================================
-- Algoritmo Verde · INVENTÁRIO DO BANCO (somente leitura — não altera nada)
-- Mostra tabelas, colunas, restrições, índices, gatilhos, permissões, funções (com o código),
-- políticas RLS (public e storage), tempo real e buckets. Não mostra dados de pessoas: só contagens.
-- Como usar: SQL Editor → New query → colar → Run → copiar o resultado (coluna "inventario").
-- =====================================================================
select jsonb_pretty(jsonb_build_object(
  'versao_postgres', version(),
  'tabelas', (select jsonb_agg(jsonb_build_object(
      'tabela', c.relname, 'rls', c.relrowsecurity, 'rls_forcado', c.relforcerowsecurity, 'replica_identity', c.relreplident,
      'colunas', (select jsonb_agg(a.attname || ' ' || format_type(a.atttypid, a.atttypmod)
                    || case when a.attnotnull then ' not null' else '' end
                    || coalesce(' default ' || pg_get_expr(d.adbin, d.adrelid), '') order by a.attnum)
                  from pg_attribute a left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
                  where a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped),
      'restricoes', (select jsonb_agg(conname || ': ' || pg_get_constraintdef(oid)) from pg_constraint where conrelid = c.oid),
      'indices', (select jsonb_agg(pg_get_indexdef(indexrelid)) from pg_index where indrelid = c.oid),
      'gatilhos', (select jsonb_agg(tgname || ': ' || pg_get_triggerdef(t.oid)) from pg_trigger t where tgrelid = c.oid and not tgisinternal),
      'privilegios', (select jsonb_agg(grantee || ': ' || privs) from (
                        select grantee, string_agg(privilege_type, ',' order by privilege_type) privs
                        from information_schema.role_table_grants g
                        where g.table_schema = 'public' and g.table_name = c.relname and grantee in ('anon', 'authenticated', 'PUBLIC')
                        group by grantee) x),
      'privilegios_coluna', (select jsonb_agg(distinct grantee || ': ' || privilege_type || '(' || column_name || ')')
                        from information_schema.column_privileges cp
                        where cp.table_schema = 'public' and cp.table_name = c.relname and grantee in ('anon', 'authenticated'))
    ) order by c.relname)
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm')),
  'funcoes', (select jsonb_agg(jsonb_build_object(
      'nome', p.proname, 'args', pg_get_function_identity_arguments(p.oid), 'security_definer', p.prosecdef,
      'config', p.proconfig, 'volatilidade', p.provolatile, 'acl', p.proacl::text, 'dono', pg_get_userbyid(p.proowner),
      'codigo', pg_get_functiondef(p.oid)) order by p.proname)
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.prokind = 'f'),
  'politicas', (select jsonb_agg(jsonb_build_object('schema', schemaname, 'tabela', tablename, 'nome', policyname, 'cmd', cmd,
      'papeis', roles, 'permissiva', permissive, 'using', qual, 'with_check', with_check) order by schemaname, tablename, policyname)
    from pg_policies where schemaname in ('public', 'storage')),
  'gatilhos_de_evento', (select jsonb_agg(jsonb_build_object('nome', evtname, 'evento', evtevent, 'funcao', evtfoid::regproc::text,
      'ativo', evtenabled, 'tags', evttags)) from pg_event_trigger),
  'tempo_real', (select jsonb_agg(schemaname || '.' || tablename) from pg_publication_tables where pubname = 'supabase_realtime'),
  'privilegios_padrao_public', (select jsonb_agg(pg_get_userbyid(defaclrole) || ' ' || defaclobjtype::text || ' ' || defaclacl::text)
    from pg_default_acl d join pg_namespace n on n.oid = d.defaclnamespace where n.nspname = 'public'),
  'buckets', (select jsonb_agg(jsonb_build_object('id', id, 'publico', public, 'limite_bytes', file_size_limit,
      'tipos_permitidos', allowed_mime_types)) from storage.buckets),
  'arquivos_por_bucket', (select jsonb_object_agg(bucket_id, n) from (select bucket_id, count(*) n from storage.objects group by 1) x),
  'contagens', jsonb_build_object(
      'usuarios', (select count(*) from auth.users),
      'usuarios_confirmados', (select count(*) from auth.users where email_confirmed_at is not null),
      'logins_por_provedor', (select jsonb_object_agg(provider, n) from (select provider, count(*) n from auth.identities group by 1) x),
      'organizacoes', (select count(*) from public.organizacoes),
      'membros', (select count(*) from public.membros),
      'convites', (select count(*) from public.convites),
      'registros', (select count(*) from public.registros),
      'atividades', (select count(*) from public.atividades))
)) as inventario;
