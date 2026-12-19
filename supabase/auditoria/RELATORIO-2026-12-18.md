# Auditoria do Supabase — Algoritmo Verde · 18/12/2026

Projeto: `vemerdaarvwkhtsicvzr` (São Paulo, plano grátis). **Nenhuma alteração foi feita no banco.**

## Como cada informação foi obtida

| Sigla | Significado |
|---|---|
| **[REAL]** | Confirmado no servidor real, só com a chave pública (o mesmo acesso de qualquer visitante) |
| **[SIM]** | Comprovado rodando o SQL do projeto num PostgreSQL local que imita o Supabase, inclusive as permissões padrão que ele dá para tabelas novas |
| **[CÓDIGO]** | Lido no SQL ou no site, ainda sem prova no servidor |
| **[PENDENTE]** | Depende do inventário (`inventario.sql`) ou do painel do Supabase |

## 1. Estado atual

- **[REAL]** As 6 tabelas e as funções da migration `20261218000000_inicial.sql` existem no servidor.
- **[REAL]** Visitante sem login recebe "permissão negada" em todas as tabelas e nas funções `meu_papel`, `pode_escrever`, `org_do_caminho` e `aceitar_convites`. O Storage devolve lista vazia.
- **[REAL]** Auth tem e-mail ativo, **Google ativo**, cadastro aberto, confirmação de e-mail obrigatória e login anônimo desligado.
- **[REAL]** O site no ar (GitHub Pages) ainda é a **v0.7**, que usa `window.claude` ou o modo demonstração.
- **[CÓDIGO]** A **v0.8**, com o site integrado ao Supabase, está pronta no computador e testada (48 testes com Supabase simulado e 44 testes do banco), mas **não foi enviada ao GitHub**. Por isso o item "remover `window.claude`" do plano já está feito localmente: a v0.8 usa Supabase fora do Claude e mantém o modo Claude só como alternativa.
- **[PENDENTE]** A 8ª função, `rls_auto_enable`, não vem da nossa migration. **[REAL]** Ela é do tipo *event_trigger* (provavelmente o recurso do Supabase que liga o RLS sozinho em tabelas novas). Visitantes conseguem chamá-la (o erro foi de tipo, não de permissão), mas uma função desse tipo não executa quando chamada assim. Precisamos confirmar a origem pelo inventário.

## 2. Problemas encontrados (mais graves primeiro)

| # | Gravidade | Problema | Prova | Correção proposta |
|---|---|---|---|---|
| 1 | **Média** (ver seção 6) | A tabela de membros pode ser alterada além do perfil. O Supabase dá permissão total de UPDATE aos usuários logados, então a restrição de colunas da migration (`papel`, `tecnico_id`) não vale. Um admin consegue **trocar o `user_id`** de um membro (colocando qualquer conta na organização), **mover membros** entre duas organizações que administra e **alterar e-mail e nome** | [SIM] testes 1, 2 e 3 | `revoke all` de `authenticated` em todas as tabelas e depois conceder só o necessário, coluna a coluna |
| 2 | **Alta** | Técnico **sem vínculo** com um cadastro de técnico vê **tudo, inclusive o financeiro** (a regra "sem vínculo = sem restrição" existe no SQL e no site) | [SIM] teste 6 | Técnico nunca vê financeiro. Sem vínculo, vê só cadastros gerais até o admin vincular |
| 3 | **Alta** | Técnico **lista e abre todos os anexos** da organização (contratos, financeiro), mesmo de registros que não pode ver | [SIM] teste 9 | Guardar o anexo na pasta do registro (`org/ent/id/arquivo`) e conferir `pode_ver` do registro na política do Storage |
| 4 | **Média** | Técnico lê **todas as atividades**, inclusive os títulos de lançamentos financeiros | [SIM] teste 8 | Esconder do Técnico as atividades de `financeiro` (e de entidades que ele não vê) |
| 5 | **Média** | Técnico **apaga** clientes, documentos e resíduos de toda a organização | [SIM] teste 7 | Decisão de negócio: Técnico edita, mas não exclui, ou exclui só o que criou |
| 6 | **Média** | Histórico e autoria podem ser forjados: `atualizado_por`, `hist`, `por` e `atividades.quando` vêm do navegador, e `atualizado_em` não muda ao editar | [SIM] testes 5 e 10 | Gatilho no banco preenchendo `atualizado_em`, `atualizado_por` e `quando` com dados do servidor, mais uma tabela de auditoria gravada só pelo banco |
| 7 | **Média** | Não existe forma de **excluir uma organização ou uma conta** (direito de eliminação da LGPD) nem de exportar tudo pelo servidor | [CÓDIGO] | Funções `excluir_organizacao` (admin, com confirmação) e `sair_da_conta` |
| 8 | **Média** | Plano grátis: o projeto **pausa depois de 7 dias sem uso** e não tem backup baixável | [PENDENTE] confirmar plano | Plano Pro antes da produção, ou backup semanal com `pg_dump` pelo GitHub Actions (com a senha guardada em *secret*, nunca no código) |
| 9 | **Média** | Duas pessoas editando o mesmo registro: **a última gravação apaga a outra** sem aviso | [CÓDIGO] | Conferir `atualizado_em` antes de gravar e avisar sobre o conflito |
| 10 | **Baixa** | Pasta `anexos` aceita **qualquer tipo de arquivo** (inclusive HTML e SVG) | [CÓDIGO] | Lista de tipos permitidos (PDF, imagens, Office, CSV, KML/KMZ, ZIP) |
| 11 | **Baixa** | Convites não expiram | [CÓDIGO] | Coluna `expira_em` (ex.: 14 dias) |
| 12 | **Baixa** | Admin muda `criado_por` da organização e fura o limite de 5 | [SIM] teste 4 | Resolvido junto com o item 1 |
| 13 | **Baixa** | Avisos de exclusão em tempo real chegam a todos os logados com o código do registro (sem conteúdo). Limitação do Supabase Realtime | [CÓDIGO] | Trocar por *broadcast* privado por organização |
| 14 | **Baixa** | Usuários logados podem executar TRUNCATE. Isso só é possível com SQL direto, não pela API | [SIM] teste 11 | Resolvido junto com o item 1 |
| 15 | **Baixa** | Senha mínima de 8 caracteres só é exigida no site | [PENDENTE] | Painel: Auth → mínimo 8, com letras e números |
| 16 | **Info** | E-mail padrão do Supabase envia poucos e-mails por hora | [CÓDIGO] | SMTP próprio (Locaweb) antes de liberar para clientes |

**O que está correto:**
- **[SIM]** Isolamento entre organizações para leitura e escrita de registros, configurações e convites.
- **[SIM]** Perfil Consulta só lê; o último administrador é protegido; convites exigem e-mail confirmado.
- **[SIM]** Funções com `SECURITY DEFINER` têm `search_path` vazio, e visitantes não leem nada.

## 3. Pendências do painel (só leitura, para conferir)

1. Rodar `supabase/auditoria/inventario.sql` e enviar o resultado. Ele não mostra dados pessoais, só contagens.
2. Auth → URL Configuration: Site URL e Redirect URLs (hoje e no domínio `www.algoritimoverde.com`).
3. Auth → Providers → Google: está ativo [REAL], mas o login nunca foi testado de ponta a ponta.
4. Auth → Password: tamanho mínimo e proteção contra senhas vazadas.
5. Plano e backups (Settings → Billing / Database → Backups).

## 4. Sequência proposta

1. **Migration `20261219000000_seguranca.sql`**, versionada e testada localmente antes de tocar no servidor: itens 1 a 6, 10, 11, 12 e 14, com testes novos para cada ataque acima. Antes de aplicar, backup do esquema pelo inventário e exportação dos dados.
2. Ajustes do site para a migration: anexos na pasta do registro, aviso de conflito e mensagens de permissão.
3. Exclusão de organização e de conta (item 7) e textos da Política de privacidade.
4. Testes reais com contas de verdade (e-mail, Google, recuperação de senha, os 4 perfis, duas organizações).
5. Produção: domínio, VPS/Nginx/HTTPS, CSP, SMTP, plano e backups.

## 5. Andamento (19/12/2026)

**Implementado e testado localmente** (ainda NÃO aplicado no Supabase real):

- `supabase/migrations/20261219000000_seguranca.sql` corrige os itens 1, 2, 3, 4, 5, 6, 7, 10, 11, 12 e 14.
- Site: conflito de edição (item 9), anexos na pasta do registro, Técnico só exclui o que criou, "Minha conta" e "Excluir a organização".
- `npm run test:banco`: 73/73, aplicando as duas migrations com as permissões padrão do Supabase simuladas, incluindo os 11 ataques.
- `npm test`: 53/53 com Supabase simulado.

**Continua pendente:**

- Item 8 (plano e backups) e itens 15 e 16 (senha mínima e SMTP no painel).
- Item 13 (avisos de exclusão no tempo real).
- Testes com contas reais depois de aplicar a migration.

## 6. Inventário do banco real (18/12/2026, 21:36, antes da migration 2)

Resultado de `inventario.sql`, enviado pelo usuário. Contagens: 0 usuários, 0 organizações, 0 registros. Aplicar a migration 2 agora não afeta nenhum dado.

**Correção da suposição do item 1:** neste projeto, as tabelas novas **não** nascem com permissão total.
- As permissões padrão do papel `postgres` dão a `anon` e `authenticated` só TRUNCATE, REFERENCES, TRIGGER e MAINTAIN (`Dxtm`), não SELECT, INSERT, UPDATE nem DELETE.
- Por isso, na tabela `membros`, só `papel` e `tecnico_id` podem ser alterados, e em `organizacoes` só o `nome`.
- Os ataques 1, 2, 3, 4 e 12 **não são possíveis no banco real**. Na simulação eles funcionavam porque o teste considerou o pior caso, com permissão total.

**O que o inventário confirmou como real:**
- `registros`: UPDATE e INSERT em **todas** as colunas, inclusive `org_id`, `ent`, `id` e `atualizado_por`. É o item 6: autoria forjável e código do registro alterável.
- `convites`: UPDATE em todas as colunas. `config`: UPDATE(`org_id`). `atividades`: INSERT(`quem`, `quando`), item 10.
- TRUNCATE para `authenticated` em todas as tabelas, item 14. Não dá para usar pela API, mas é retirado.
- Itens 2, 3, 4, 5 e 7: a lógica das funções e políticas está igual à do arquivo, então eles valem no banco real.
- Pasta `anexos`: privada, 32 MB, sem lista de tipos (item 10).
- `rls_auto_enable`: é o gatilho de evento `ensure_rls` do próprio Supabase, que liga o RLS em tabelas novas do `public`. É benigno. A ACL é nula, então PUBLIC pode executá-la, mas uma função de gatilho de evento não roda se for chamada diretamente. A migration 2 retira essa permissão mesmo assim.
- `anon` não tem nenhuma permissão nas 6 tabelas. Todas as funções do projeto são `SECURITY DEFINER` com `search_path` vazio e só `authenticated` pode executá-las.

Com isso, o item 1 cai de **Alta** para **Média**: continua valendo para `registros`, `convites`, `config` e `atividades`. A migration 2 resolve os dois cenários, porque retira tudo e concede só o necessário. Os testes simulam o pior caso de propósito.

## 7. Migration 2 aplicada e conferida no banco real (18/12/2026)

O usuário aplicou `20261219000000_seguranca.sql` ("Success"), e o inventário rodado em seguida confirmou:
- Permissões: só as colunas previstas em todas as tabelas, sem TRUNCATE, REFERENCES nem TRIGGER para `authenticated` e nada para `anon`.
- Gatilhos de carimbo em `registros`, `atividades` e `convites`, mais as colunas `registros.criado_por`/`criado_em` e `convites.expira_em`.
- Funções `pode_ver` (nova regra do Técnico), `pode_ver_atividade`, `pode_apagar`, `pode_ver_anexo`, `excluir_organizacao` e `excluir_minha_conta`. As funções de gatilho e `rls_auto_enable` só podem ser executadas pelo `postgres`.
- Políticas novas de `registros` (apagar), `atividades` (ler) e `storage.objects` (abrir, enviar, apagar), e a lista de tipos permitidos no bucket `anexos`.
- Por fora, com a chave pública, as funções novas respondem "permission denied" para visitantes.

Itens corrigidos no servidor real: 1, 2, 3, 4, 5, 6, 7, 10, 11, 12 e 14.
Falta: testes com contas reais, item 8 (plano e backups), itens 15 e 16 (painel) e item 13.
