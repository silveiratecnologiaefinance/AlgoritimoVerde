# Algoritmo Verde — Inteligência Artificial a Serviço do Meio Ambiente

Protótipo navegável · versão 0.7 · no ar em https://silveiratecnologiaefinance.github.io/AlgoritimoVerde/

## Como abrir no VS Code

1. Descompacte a pasta e abra-a no VS Code (`Arquivo > Abrir pasta`).
2. Instale a extensão **Live Server** (Ritwick Dey).
3. Clique com o botão direito em `index.html` → **Open with Live Server**.
   (Use sempre o Live Server: abrindo o arquivo direto, o navegador bloqueia o mapa, a logo nos PDFs e o modo offline.)

Fora do Claude o sistema abre em **modo demonstração**: tudo funciona e os dados ficam guardados **só neste navegador**
(localStorage, chave `av_demo_v1`). Outro computador ou outro navegador não vê os mesmos dados. O botão
"Apagar dados da demonstração", no aviso amarelo, limpa tudo. Para salvar de verdade e compartilhar entre pessoas é
preciso ligar um banco de dados (veja "Próximos passos").

## Estrutura de arquivos

| Arquivo | O que contém |
|---|---|
| `index.html` | Estrutura da página: ícones SVG, ilustração, login, menu, barra superior |
| `css/estilo.css` | Todo o visual (cores, componentes, telas, ajustes para celular) |
| `js/01-base.js` … `js/09-inicializacao.js` | Toda a lógica, em 9 arquivos carregados em ordem pelo `index.html` (compartilham as mesmas variáveis): |
| ↳ `01-base.js` | utilidades, estado e consultas |
| ↳ `02-cadastros.js` | **definição de todos os cadastros e campos (`ENT`)** |
| ↳ `03-armazenamento.js` | **o único lugar que fala com o banco** (é aqui que entra o Supabase) e o modo demonstração |
| ↳ `04-telas.js` | menu, alertas, calendário, início, painéis, listas e detalhe |
| ↳ `05-formularios.js` | formulários, exclusão e dados de exemplo |
| ↳ `06-recursos.js` | perfis, busca, Excel/PDF, checklist, renovação, lote, mapa, financeiro, avisos |
| ↳ `07-configuracoes.js` | configurações, backup e atalhos |
| ↳ `08-eventos.js` | cliques, teclado, digitação e navegação |
| ↳ `09-inicializacao.js` | login e inicialização |
| `css/impressao.css` | Layout de impressão (Ctrl+P): só o conteúdo, fundo branco |
| `logo.webp`, `logo-icone.webp` | Versões leves da logo usadas nas telas (a `logo.png` continua nos PDFs e na prévia de links) |
| `js/tabela-celular.js` | Transforma as tabelas em cartões no celular |
| `vendor/` | Bibliotecas guardadas no projeto: SheetJS 0.20.3 (Excel), jsPDF 4.2.1 e AutoTable 5.0.9 (PDF) |
| `manifest.webmanifest`, `sw.js`, `icones/` | App instalável (PWA) que abre sem internet |
| `css/fontes.css`, `fontes/` | Fontes Inter e Sora servidas pelo próprio site (sem Google Fonts) |
| `privacidade.html`, `termos.html` | Política de privacidade (LGPD) e Termos de uso — **rascunhos: preencher os campos `[PREENCHER]` e revisar com advogado** |
| `tests/`, `package.json`, `.github/workflows/testes.yml` | Testes automáticos no navegador (rodam a cada envio ao GitHub) |
| `logo.png`, `logo-icone.png`, `favicon.png` | Imagens da marca |
| `brasil.json` | Contorno dos estados para o mapa |

**Ao publicar uma versão nova**, troque `VERSAO` no topo do `sw.js` (ex.: `av-v0.6`) para os navegadores
descartarem a cópia offline antiga.

### Paleta da logo (variáveis no `:root`)
| Cor | Hex | Uso |
|---|---|---|
| Azul-marinho | `#01274D` | menu lateral, títulos, botões de edição |
| Verde claro | `#6AC701` | início do degradê dos botões principais |
| Verde escuro | `#027716` | fim do degradê, item ativo do menu |
| Ciano | `#0FDDF0` | foco, destaques do Órgão Público |
| Teal | `#028486` | bordas ao passar o mouse, céu da ilustração |

### Botões
- **Verde (principal)**: cadastrar, salvar, registrar, acessar
- **Azul-marinho**: editar, anexar arquivo
- **Contorno**: navegação e ações secundárias (voltar, ver todos, cancelar)
- **Vermelho**: excluir

### Onde fica cada parte

| Trecho | O que contém |
|---|---|
| `<svg><defs>` no topo | Logotipo e ícones (símbolos SVG reutilizados) |
| `<template id="paisagem">` | Ilustração de floresta/rio usada no login e no Início |
| `#login` | Tela de entrada |
| `.app` / `.side` / `.top` | Estrutura: menu lateral, barra superior, área principal |
| `const ENT = {...}` (em `js/02-cadastros.js`) | **Definição de todos os cadastros e campos.** Para adicionar ou alterar campos, edite aqui — os formulários e as telas de detalhe são gerados automaticamente |
| `const COLS = {...}` | Colunas, filtros e busca das listagens |
| `stLic`, `stCond`, `stCon`, `stPg` | Regras de situação (vigente, vencida, etc.) e prazos de alerta |
| `alertas()` / `eventos()` | Notificações e calendário |
| `viewInicio`, `viewPainel`, `viewLista`, `viewDetalhe`, `viewDocs`, `viewAmb` | Telas |
| `portais()` | Cards animados dos três ambientes |
| `salvar`, `apagar`, `novoId`, `registrar` | **Camada de armazenamento** — o único lugar que fala com o banco |
| `guardaDemo`, `carregaDemo`, `iniciaDemo`, `limparDemo` | Modo demonstração guardado no navegador |
| Bloco "inicialização" no final | Login, carregamento dos dados e assinaturas em tempo real |

### Regras de prazo atuais
- Licença: avisos com **30 e 15 dias** do vencimento, e lembrete de renovação com **120 dias** (LC 140/2011, art. 14 §4º).
- Condicionante: avisos com **30 e 15 dias**; vira "Atrasada" após o prazo.
- Projeto: alerta **15 dias** antes da entrega e quando atrasado.
- Pagamentos: alerta no dia do vencimento e quando atrasado.
- Envio por e-mail (30 e 15 dias): **pendente** — será configurado por último, via SSH.
- Contrato: alerta com **60 dias** do término.
- PGRS: alerta com **60 dias** da próxima revisão.
- Documento com validade: alerta com **30 dias**.

## Estrutura do menu (planilha DINHO_SITE)

- **Licenciamento Ambiental**
  - Dashboard Gestão → Acompanhamento de licenças · Pagamentos de clientes e fornecedores
  - Cadastro do técnico e projeto (abas Técnicos / Projetos)
  - Gestão → Clientes · Empreendimentos · Contratos · Documentos
  - Projetos → PGRS (módulo próprio) + 21 tipos com formulário comum (lista `TIPOS_PROJ`)
- **Órgão Público** → Dashboard Gestão · Cadastro do técnico · Gestão (processos e demandas) · Análise de projetos · Pareceres
- **Empresa Privada** → reservado

O menu é gerado a partir da constante `MENU`; para incluir um item basta acrescentá-lo lá.

## Testes automáticos

```
npm install
npm test
```

Abre o site num Chrome sem janela e confere 28 itens, incluindo a política de segurança (CSP): login, dados de exemplo, persistência da demonstração,
Excel, PDFs, backup (exportar, apagar, importar e recusar arquivo inválido), teclado nas janelas, páginas legais,
modo offline, celular sem rolagem lateral, nenhum erro de JavaScript e nenhum acesso a sites externos.
No GitHub, os mesmos testes rodam a cada `git push` (aba **Actions**); se algo quebrar, aparece um ✗ vermelho no commit.

## Novidades da versão 0.7

- **Código dividido em 9 arquivos** por assunto (veja a tabela acima). Nenhuma lógica mudou; os testes confirmam.
- **Política de segurança (CSP)** nas três páginas: o navegador só executa scripts do próprio site, então código injetado
  num cadastro não roda. O Supabase já está liberado. Para usar outro serviço externo, inclua o endereço na tag
  `Content-Security-Policy` do `<head>`.
- **Versão para impressão** (`css/impressao.css`).
- **Auditoria Lighthouse**: Acessibilidade, Boas práticas e SEO com nota 100 no celular e no computador; Desempenho 100 no
  computador e 88 no celular (era 77). A logo da tela passou de 390 KB para 97 KB (WebP).
- **Dependabot** (`.github/dependabot.yml`): o GitHub propõe atualizações das ferramentas toda segunda-feira.

## Novidades da versão 0.6

- **Backup dos dados** em *Configurações*: baixa todos os cadastros num arquivo .json e importa de volta (inclusive de
  outro navegador ou da demonstração — é assim que os dados de teste vão para o Supabase).
- **Fontes no próprio site**: nenhuma visita envia dados ao Google (ponto de atenção da LGPD) e as fontes funcionam offline.
- **Política de privacidade e Termos de uso** (rascunhos), com links no login e no menu.
- **Testes automáticos** no repositório e no GitHub Actions.
- Login legível no tema escuro; ícone nos títulos dos cards com tamanho correto.

## Novidades da versão 0.5

- **Arquivo único dividido** em `index.html`, `css/estilo.css` e `js/app.js`, que ficam mais fáceis de editar e revisar.
- **Bibliotecas atualizadas e guardadas no projeto** (`vendor/`): SheetJS 0.18.5 → 0.20.3 e jsPDF 2.5.1 → 4.2.1,
  versões que corrigem falhas de segurança conhecidas. Exportar não depende mais do cdnjs.
- **PDFs cerca de 12× menores**: a logo é reduzida antes de entrar no arquivo (ficha da licença: 1,6 MB → 135 KB).
- **Modo demonstração que guarda os dados** no navegador, com botão para apagar tudo.
- **App instalável e offline (PWA)**: `manifest.webmanifest`, `sw.js` e ícones em `icones/`.
- **SEO e compartilhamento**: descrição, cor do tema e metatags Open Graph (prévia do link no WhatsApp e nas redes sociais).
- **Acessibilidade**: link "Pular para o conteúdo"; o foco do teclado fica preso dentro das janelas e volta ao botão
  de origem ao fechar; avisos lidos por leitores de tela; ícones decorativos ocultos; o foco vai para o conteúdo ao trocar de tela.
- **Celular**: a busca ganha uma linha própria na barra superior; o menu fecha com Esc ou ao tocar fora; os cabeçalhos dos
  cards não vazam mais da tela; os rótulos longos dos cartões de tabela não encostam mais no valor.

## Funcionalidades da versão 0.4

| Recurso | Onde fica no código |
|---|---|
| Busca global (atalho `/`) | `buscaGlobal`, `renderBusca` |
| Exportar listas para Excel e PDF | `exportar` (SheetJS e jsPDF carregados da pasta `vendor/` só quando usados) |
| Ficha da licença em PDF | `fichaLicenca` |
| Renovar licença com um clique | `renovar` + trecho `ctx.renovar` em `enviarForm` |
| Parcelas automáticas do contrato | `gerarParcelas`, entidade virtual `parcelas` |
| Checklist de documentos por tipo de projeto | `CHECK_BASE`, `CHECK_TIPO` (edite as listas aqui) |
| Perfis de acesso (Administrador, Equipe, Técnico, Consulta) | `PAPEIS`, `papel`, `visivel`, tela `viewConfig` |
| Histórico de alterações | campo `hist` gravado em `salvar` |
| Mapa dos empreendimentos | `viewMapa` + `brasil.json` (contorno dos estados, IBGE via click_that_hood) |
| Painel financeiro (recebido × previsto, inadimplência) | `graficoFin` |
| Preferências e prévia dos avisos por e-mail | campos `avisos/emailAvisos/tiposAviso`, `envios`, `previaAviso` |
| Filtros por período e técnico, ordenar colunas | `FILTRO_DATA`, `FILTRO_TEC`, `SORT` em `viewLista` |
| Ações em lote | `LOTE`, `barraLote`, `executarLote` |
| Atalhos e assistente de primeiro cadastro | `atalhos`, `ctx.wiz` |
| Parecer em PDF com numeração automática | `pdfParecer`, `proxParecer` |
| Prazo legal por tipo de análise | `prazoLegal`, `calcPrazoAnalise` (valores em Configurações) |

**Atenção sobre perfis:** o perfil controla o que cada pessoa vê nas telas. Na hospedagem atual, a gravação de
Configurações e perfis é restrita por regra do banco a administradores; o restante dos dados segue o
compartilhamento da página. No servidor próprio, as mesmas regras devem ser aplicadas no back-end.

**Regras de aviso por e-mail (prévia):** licenças e condicionantes 30 e 15 dias antes; projetos 15 dias antes da
entrega; pagamentos a receber 3 dias antes do vencimento.

## Organização dos dados

Cada ambiente tem seu próprio espaço, sem mistura:

- `amb/lic/<cadastro>` — Licenciamento Ambiental (clientes, empreendimentos, tecnicos, projetos, licencas, condicionantes, pgrs, residuos, movimentacoes, contratos, documentos, financeiro, atividades)
- `amb/org/<cadastro>` — Órgão Público (tecnicos, gestao, analises, pareceres, atividades)
- `cfg/geral` — configurações (dados do órgão, prazos legais) · `cfg_perfis/<usuário>` — perfis de acesso
- `amb/emp/...` — Empresa Privada (reservado)

Anexos são guardados como `{ id, nome, tipo, tam }` dentro do registro.

## Próximos passos sugeridos

1. **Banco de dados e login próprios.** Hoje o protótipo usa o banco, os arquivos e o login da hospedagem no Claude (`window.claude.use("db" | "assets" | "user")`). Para hospedar por conta própria, troque apenas as funções `salvar`, `apagar`, `novoId`, `registrar`, o upload em `enviarArquivos` e o bloco de inicialização por um serviço como **Supabase** (PostgreSQL + autenticação + armazenamento de arquivos) ou **Firebase**.
2. **Separar em arquivos/projeto** (ex.: Vite + React ou Next.js) quando o sistema crescer.
3. **Módulos de Órgão Público e Empresa Privada** — aguardando especificação.
4. **Perfis de acesso** (administrador, técnico, cliente) e permissões por ambiente.
5. **Relatórios em PDF/Excel** e envio de alertas por e-mail/WhatsApp.
