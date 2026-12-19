// Testa as regras de segurança do banco (supabase/migrations) num PostgreSQL embutido (PGlite),
// com uma imitação mínima do Supabase. Não acessa o servidor real.  Rodar: npm run test:banco
import { PGlite } from '@electric-sql/pglite';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// todas as migrations, em ordem (como serão aplicadas no Supabase)
const PASTA = path.join(RAIZ, 'supabase/migrations');
const MIGRATIONS = fs.readdirSync(PASTA).filter(f => f.endsWith('.sql')).sort();
const SQL = MIGRATIONS.map(f => fs.readFileSync(path.join(PASTA, f), 'utf8')).join('\n');
const db = new PGlite();
let falhas = 0, total = 0;
const ok = (nome, cond, det = '') => { total++; if (cond) console.log('  ✓ ' + nome); else { falhas++; console.log('  ✗ ' + nome + (det ? ' — ' + det : '')); } };

await db.exec(`
create role anon nologin; create role authenticated nologin;
create schema auth;
create table auth.users(id uuid primary key, email text, email_confirmed_at timestamptz, raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create schema storage;
create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects(id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner_id text default auth.uid()::text);
alter table storage.objects enable row level security;
create publication supabase_realtime;
grant usage on schema public, auth, storage to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
grant select, insert, delete on storage.objects to authenticated;
-- como no Supabase: tabelas e funções novas do schema public nascem com permissão total para anon e authenticated
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;
alter default privileges in schema public grant all on sequences to anon, authenticated;
`);

console.log('Instalação');
await db.exec(SQL); ok(`SQL roda sem erro (${MIGRATIONS.length} migrations)`, true);
await db.exec(SQL); ok('SQL roda de novo sem erro (idempotente)', true);
const pub = await db.query(`select tablename from pg_publication_tables where pubname='supabase_realtime' order by 1`);
ok('tempo real ligado em 4 tabelas', pub.rows.length === 4, JSON.stringify(pub.rows));

const U = { A: '00000000-0000-0000-0000-00000000000a', B: '00000000-0000-0000-0000-00000000000b', C: '00000000-0000-0000-0000-00000000000c',
            D: '00000000-0000-0000-0000-00000000000d', E: '00000000-0000-0000-0000-00000000000e', G: '00000000-0000-0000-0000-000000000006' };
for (const [k, id] of Object.entries(U))
  await db.query(`insert into auth.users values ($1, $2, now(), $3)`, [id, k.toLowerCase() + '@x.com', k === 'G' ? { full_name: 'Pessoa do Google' } : { nome: 'Pessoa ' + k }]);

// executa como um usuário logado (papel authenticated + id no token)
async function como(quem, sql, params = []) {
  await db.exec('reset role');
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [quem ? U[quem] : '']);
  await db.exec(quem ? 'set role authenticated' : 'set role anon');
  try { const r = await db.query(sql, params); return { rows: r.rows, n: r.affectedRows ?? r.rows.length }; }
  catch (e) { return { erro: e.message }; }
  finally { await db.exec('reset role'); }
}
const negado = r => !!r.erro;

console.log('Organizações e convites');
const o1 = (await como('A', `select public.criar_organizacao('Silveira Teste') as id`)).rows[0].id;
const o2 = (await como('E', `select public.criar_organizacao('Outra Empresa') as id`)).rows[0].id;
ok('A e E criam organizações', !!o1 && !!o2);
ok('A vira Administrador', (await como('A', `select papel from membros where org_id=$1`, [o1])).rows[0]?.papel === 'Administrador');
ok('A convida C (Técnico) e D (Consulta)', !negado(await como('A', `insert into convites(org_id,email,papel) values ($1,'c@x.com','Técnico'),($1,'d@x.com','Consulta')`, [o1])));
ok('E não vê nem cria convites da organização de A', negado(await como('E', `insert into convites(org_id,email) values ($1,'e2@x.com')`, [o1])));
ok('C aceita convite', (await como('C', `select public.aceitar_convites() n`)).rows[0].n === 1);
ok('D aceita convite', (await como('D', `select public.aceitar_convites() n`)).rows[0].n === 1);
ok('B (sem convite) não entra em nada', (await como('B', `select public.aceitar_convites() n`)).rows[0].n === 0);
ok('A vincula C ao técnico t1', (await como('A', `update membros set tecnico_id='t1' where org_id=$1 and user_id=$2`, [o1, U.C])).n === 1);
ok('A não consegue mover C para outra organização', negado(await como('A', `update membros set org_id=$2 where org_id=$1 and user_id=$3`, [o1, o2, U.C])));
ok('C não consegue se promover a Administrador', (await como('C', `update membros set papel='Administrador' where org_id=$1 and user_id=$2`, [o1, U.C])).n === 0);

console.log('Cadastros');
const ins = (q, e, id, d) => como(q, `insert into registros(org_id,ent,id,dados) values ($1,$2,$3,$4)`, [o1, e, id, d]);
for (const [e, id, d] of [['licencas', 'L1', { tecnicoId: 't1' }], ['licencas', 'L2', { tecnicoId: 't2' }], ['financeiro', 'F1', { valor: 10 }],
  ['condicionantes', 'K1', { licId: 'L1' }], ['condicionantes', 'K2', { licId: 'L2' }], ['empreendimentos', 'E1', { rtAux: ['t1'] }],
  ['empreendimentos', 'E2', { rtPrincipal: 't9' }], ['clientes', 'C1', { nome: 'Cliente' }]])
  { const r = await ins('A', e, id, d); if (r.erro) console.log('    erro inserindo', id, r.erro); }
ok('A cadastra 8 registros', (await como('A', `select count(*)::int n from registros`)).rows[0].n === 8);
const vistosC = (await como('C', `select id from registros order by id`)).rows.map(r => r.id).join(',');
ok('Técnico C vê só o que é dele (sem financeiro e sem L2/K2/E2)', vistosC === 'C1,E1,K1,L1', vistosC);
await db.exec(`update membros set tecnico_id='' where user_id='${U.C}'`);
const semVinculo = (await como('C', `select id from registros order by id`)).rows.map(r => r.id).join(',');
ok('Técnico SEM vínculo não vê financeiro, licenças nem empreendimentos', semVinculo === 'C1', semVinculo);
await db.exec(`update membros set tecnico_id='t1' where user_id='${U.C}'`);
ok('Técnico C não cadastra licença de outro técnico', negado(await ins('C', 'licencas', 'L3', { tecnicoId: 't2' })));
ok('Técnico C cadastra licença própria', !negado(await ins('C', 'licencas', 'L4', { tecnicoId: 't1' })));
ok('Técnico C não apaga licença de outro técnico', (await como('C', `delete from registros where id='L2'`)).n === 0);
ok('Consulta D lê tudo', (await como('D', `select count(*)::int n from registros`)).rows[0].n === 9);
ok('Consulta D não grava', negado(await ins('D', 'clientes', 'C9', {})));
ok('Consulta D não altera', (await como('D', `update registros set dados='{}' where id='C1'`)).n === 0);
ok('B (sem organização) não vê nada', (await como('B', `select count(*)::int n from registros`)).rows[0].n === 0);
ok('E (outra empresa) não vê nada da organização de A', (await como('E', `select count(*)::int n from registros`)).rows[0].n === 0);
ok('E não grava na organização de A', negado(await ins('E', 'clientes', 'X', {})));
ok('E não altera dados da organização de A', (await como('E', `update registros set dados='{}'`)).n === 0);
ok('Visitante sem login não lê nada', negado(await como(null, `select * from registros`)));
ok('Visitante sem login não cria organização', negado(await como(null, `select public.criar_organizacao('X')`)));

console.log('Atividades e configurações');
ok('A registra atividade', !negado(await como('A', `insert into atividades(org_id,amb,acao) values ($1,'lic','criou')`, [o1])));
ok('A não registra atividade em nome de C', negado(await como('A', `insert into atividades(org_id,amb,acao,quem) values ($1,'lic','criou',$2)`, [o1, U.C])));
ok('Consulta D não registra atividade', negado(await como('D', `insert into atividades(org_id,amb,acao) values ($1,'lic','x')`, [o1])));
ok('Técnico C não altera configurações', (await como('C', `update config set dados='{"a":1}' where org_id=$1`, [o1])).n === 0);
ok('A altera configurações', (await como('A', `update config set dados='{"orgaoNome":"X"}' where org_id=$1`, [o1])).n === 1);

console.log('Administradores');
ok('A não pode deixar de ser o único Administrador', negado(await como('A', `update membros set papel='Equipe' where user_id=$1`, [U.A])));
ok('A não pode sair sendo o único Administrador', negado(await como('A', `delete from membros where user_id=$1`, [U.A])));
ok('D pode sair da organização', (await como('D', `delete from membros where user_id=$1`, [U.D])).n === 1);
ok('D, fora da organização, não vê mais nada', (await como('D', `select count(*)::int n from registros`)).rows[0].n === 0);

console.log('Anexos (pasta do registro: org/tipo/código/arquivo)');
const anexo = (q, c) => como(q, `insert into storage.objects(bucket_id,name) values ('anexos',$1)`, [c]);
ok('A envia anexo da licença L1', !negado(await anexo('A', o1 + '/licencas/L1/lic.pdf')));
ok('A envia anexo do financeiro F1', !negado(await anexo('A', o1 + '/financeiro/F1/boleto.pdf')));
ok('E não envia anexo na pasta da organização de A', negado(await anexo('E', o1 + '/clientes/C1/x.pdf')));
ok('Caminho inválido é recusado', negado(await anexo('A', 'qualquer/clientes/C1/x.pdf')));
ok('Caminho fora da pasta de um registro é recusado', negado(await anexo('A', o1 + '/solto.pdf')));
const vistosAnexo = (await como('C', `select name from storage.objects order by name`)).rows.map(r => r.name.split('/').slice(1).join('/')).join(',');
ok('Técnico C abre o anexo da sua licença, mas não o do financeiro', vistosAnexo === 'licencas/L1/lic.pdf', vistosAnexo);
ok('Técnico C não envia anexo para licença de outro técnico', negado(await anexo('C', o1 + '/licencas/L2/x.pdf')));
ok('Técnico C envia anexo para registro novo (ainda não salvo) e só ele vê', !negado(await anexo('C', o1 + '/licencas/NOVO1/a.pdf'))
  && (await como('C', `select count(*)::int n from storage.objects where name like '%NOVO1%'`)).rows[0].n === 1
  && (await como('D', `select count(*)::int n from storage.objects where name like '%NOVO1%'`)).rows[0].n === 0);
ok('Administrador abre os anexos dos registros (o de registro não salvo, só quem enviou)', (await como('A', `select count(*)::int n from storage.objects`)).rows[0].n === 2);
ok('E (outra empresa) não lê o anexo', (await como('E', `select count(*)::int n from storage.objects`)).rows[0].n === 0);
ok('Técnico C não apaga anexo que outra pessoa enviou', (await como('C', `delete from storage.objects where name like '%L1/lic.pdf'`)).n === 0);
ok('tipos de arquivo limitados (PDF sim, HTML não)', (await db.query(`select 'application/pdf' = any(allowed_mime_types) pdf, 'text/html' = any(allowed_mime_types) html from storage.buckets where id='anexos'`)).rows.map(r => r.pdf && !r.html)[0]);
ok('bucket de anexos é privado', (await db.query(`select public from storage.buckets where id='anexos'`)).rows[0].public === false);

console.log('Ataques da auditoria de 18/12 (todos devem ser bloqueados)');
const o3 = (await como('A', `select public.criar_organizacao('Segunda de A') as id`)).rows[0].id;
ok('1. admin não move membro entre organizações', negado(await como('A', `update membros set org_id=$2 where org_id=$1 and user_id=$3`, [o1, o3, U.C])));
ok('2. admin não troca a conta (user_id) de um membro', negado(await como('A', `update membros set user_id=$2 where org_id=$1 and user_id=$3`, [o1, U.B, U.C])));
ok('3. admin não altera e-mail nem nome de um membro', negado(await como('A', `update membros set email='falso@x.com' where org_id=$1 and user_id=$2`, [o1, U.C])));
ok('4. admin não altera quem criou a organização', negado(await como('A', `update organizacoes set criado_por=null where id=$1`, [o1])));
ok('5. ninguém grava registro em nome de outra pessoa', negado(await como('A', `insert into registros(org_id,ent,id,dados,atualizado_por) values ($1,'clientes','C5','{}',$2)`, [o1, U.C])));
await ins('A', 'clientes', 'C6', { nome: 'Autor' });
ok('   autor e data vêm do banco', (await db.query(`select criado_por::text c, atualizado_por::text a from registros where id='C6'`)).rows.every(r => r.c === U.A && r.a === U.A));
ok('   não dá para mudar o código de um registro', negado(await como('A', `update registros set id='C7' where id='C6'`)));
ok('7. Técnico não apaga cliente criado por outra pessoa', (await como('C', `delete from registros where id='C1'`)).n === 0);
ok('   Técnico apaga o que ele mesmo criou', (await como('C', `delete from registros where id='L4'`)).n === 1);
ok('   Consulta não apaga nada', (await como('D', `delete from registros where id='C6'`)).n === 0);
await como('A', `insert into atividades(org_id,amb,acao,ent,rotulo) values ($1,'lic','criou','financeiro','Pagamento sigiloso')`, [o1]);
ok('8. Técnico não vê atividades do financeiro', (await como('C', `select count(*)::int n from atividades where ent='financeiro'`)).rows[0].n === 0
  && (await como('A', `select count(*)::int n from atividades where ent='financeiro'`)).rows[0].n === 1);
ok('10. data da atividade vem do banco', negado(await como('C', `insert into atividades(org_id,amb,acao,quando) values ($1,'lic','x',0)`, [o1]))
  && (await db.query(`select min(quando) m from atividades`)).rows[0].m > 1.6e12);
ok('11. membro não faz TRUNCATE', negado(await como('C', `truncate atividades`)));
await como('A', `insert into convites(org_id,email,papel) values ($1,'b@x.com','Equipe')`, [o3]);
await db.exec(`alter table convites disable trigger convites_carimbo; update convites set expira_em = now() - interval '1 day' where email='b@x.com'; alter table convites enable trigger convites_carimbo;`);
const rv = await como('B', `select public.aceitar_convites() n`);
ok('convite vencido não vale', rv.rows?.[0]?.n === 0
  && (await db.query(`select count(*)::int n from convites where email='b@x.com'`)).rows[0].n === 0);
ok('convite novo vence em 14 dias', !negado(await como('A', `insert into convites(org_id,email) values ($1,'Z@X.com')`, [o3]))
  && (await db.query(`select (expira_em - now()) > interval '13 days' v, email from convites where email='z@x.com'`)).rows[0]?.v === true);
ok('visitante não executa nenhuma função', negado(await como(null, `select public.pode_ver_anexo('x','y')`)) && negado(await como(null, `select public.excluir_minha_conta()`)));

console.log('Exclusão de organização e de conta (LGPD)');
ok('Técnico não exclui a organização', negado(await como('C', `select public.excluir_organizacao($1,'Silveira Teste')`, [o1])));
ok('nome errado não exclui', negado(await como('A', `select public.excluir_organizacao($1,'outro nome')`, [o3])));
ok('admin exclui a organização digitando o nome', !negado(await como('A', `select public.excluir_organizacao($1,'Segunda de A')`, [o3]))
  && (await db.query(`select count(*)::int n from organizacoes where id=$1`, [o3])).rows[0].n === 0
  && (await db.query(`select count(*)::int n from convites where org_id=$1`, [o3])).rows[0].n === 0);
ok('único admin de organização com equipe não exclui a conta', negado(await como('A', `select public.excluir_minha_conta()`)));
const oE = (await como('E', `select count(*)::int n from organizacoes`)).rows[0].n;
ok('pessoa exclui a própria conta (e a organização só dela vai junto)', oE === 1 && !negado(await como('E', `select public.excluir_minha_conta()`))
  && (await db.query(`select count(*)::int n from auth.users where id=$1`, [U.E])).rows[0].n === 0
  && (await db.query(`select count(*)::int n from organizacoes where id=$1`, [o2])).rows[0].n === 0);

console.log('Login com Google');
const og = (await como('G', `select public.criar_organizacao('Org Google') as id`)).rows[0]?.id;
ok('nome da conta Google vai para o cadastro de membro', (await como('G', `select nome from membros where org_id=$1`, [og])).rows[0]?.nome === 'Pessoa do Google');

console.log('Limite');
let criadas = 0; for (let i = 0; i < 7; i++) if (!negado(await como('B', `select public.criar_organizacao('Org ${i}')`))) criadas++;
ok('no máximo 5 organizações por conta', criadas === 5, `${criadas} criadas`);

console.log(`\n${total - falhas} de ${total} verificações do banco passaram.`);
process.exit(falhas ? 1 : 0);
