{
/* ========================= utilidades ========================= */
const $=s=>document.querySelector(s);
const ic=n=>`<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pd=s=>{if(!s||typeof s!=='string')return null;const p=s.split('-').map(Number);if(p.length!==3||p.some(isNaN))return null;return new Date(p[0],p[1]-1,p[2])};
const hoje=()=>{const t=new Date();t.setHours(0,0,0,0);return t};
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const somaDias=n=>{const d=hoje();d.setDate(d.getDate()+n);return iso(d)};
const dias=s=>{const d=pd(s);return d?Math.round((d-hoje())/864e5):null};
const fd=s=>{const d=pd(s);return d?d.toLocaleDateString('pt-BR'):'—'};
const brl=n=>n==null||n===''||isNaN(n)?'—':Number(n).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const num=n=>n==null||n===''?'—':Number(n).toLocaleString('pt-BR');
const quando=t=>{const d=(Date.now()-t)/1000;if(d<60)return'agora';if(d<3600)return`há ${Math.floor(d/60)} min`;if(d<86400)return`há ${Math.floor(d/3600)} h`;return new Date(t).toLocaleDateString('pt-BR')};
const rid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36);
const tamanho=b=>b>1048576?(b/1048576).toFixed(1)+' MB':Math.max(1,Math.round(b/1024))+' KB';
const toast=m=>{const t=document.createElement('div');t.className='toast';t.setAttribute('role','status');t.setAttribute('aria-live','polite');t.textContent=m;document.body.append(t);setTimeout(()=>t.remove(),3200)};
const UFS='AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');

/* CPF / CNPJ */
const dig=s=>String(s||'').replace(/\D/g,'');
function cpfOk(v){const c=dig(v);if(c.length!==11||/^(\d)\1+$/.test(c))return false;for(let t=9;t<11;t++){let s=0;for(let i=0;i<t;i++)s+=c[i]*(t+1-i);if(((s*10)%11)%10!=c[t])return false}return true}
function cnpjOk(v){const c=dig(v);if(c.length!==14||/^(\d)\1+$/.test(c))return false;const calc=n=>{let s=0,p=n-7;for(let i=0;i<n;i++){s+=c[i]*p--;if(p<2)p=9}const r=s%11;return r<2?0:11-r};return calc(12)==c[12]&&calc(13)==c[13]}
function geraCNPJ(base){const c=base.split('').map(Number);const calc=n=>{let s=0,p=n-7;for(let i=0;i<n;i++){s+=c[i]*p--;if(p<2)p=9}const r=s%11;return r<2?0:11-r};c.push(calc(12));c.push(calc(13));return mask('cnpj',c.join(''))}
function geraCPF(base){const c=base.split('').map(Number);for(let t=9;t<11;t++){let s=0;for(let i=0;i<t;i++)s+=c[i]*(t+1-i);c.push(((s*10)%11)%10)}return mask('cpf',c.join(''))}
function mask(tipo,v){const d=dig(v);
  if(tipo==='doc')return d.length>11?mask('cnpj',d):mask('cpf',d);
  if(tipo==='cpf')return d.slice(0,11).replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d{1,2})$/,'$1-$2');
  if(tipo==='cnpj')return d.slice(0,14).replace(/^(\d{2})(\d)/,'$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/,'$1.$2.$3').replace(/\.(\d{3})(\d)/,'.$1/$2').replace(/(\d{4})(\d)/,'$1-$2');
  if(tipo==='cep')return d.slice(0,8).replace(/(\d{5})(\d)/,'$1-$2');
  if(tipo==='tel'){const x=d.slice(0,11);return x.length>10?x.replace(/(\d{2})(\d{5})(\d{0,4})/,'($1) $2-$3'):x.replace(/(\d{2})(\d{4})(\d{0,4})/,'($1) $2-$3').replace(/-$/,'')}
  return v}

/* ========================= estado ========================= */
const ENTS=['clientes','empreendimentos','tecnicos','licencas','condicionantes','pgrs','residuos','movimentacoes','contratos','documentos','projetos','financeiro','org_tecnicos','org_gestao','org_analises','org_pareceres'];
const S={rota:'inicio',detalhe:null,data:{},ui:{},db:null,assets:null,user:null,uid:null,canWrite:true,demo:false,lento:false,atividades:[],nomes:{},cal:null,calDia:null,lidas:new Set(),form:null,entrou:false};
ENTS.forEach(e=>S.data[e]=[]);
try{S.lidas=new Set(JSON.parse(localStorage.getItem('av_lidas')||'[]'))}catch(e){}
const col=e=>e.startsWith('org_')?`amb/org/${e.slice(4)}`:`amb/lic/${e}`;
S.abertos=new Set();S.ativ={lic:[],org:[]};S.cfg={};S.perfis={};S.sel={};S.extraUsers=[];S.baseWrite=true;S.isAdmin=false;S.dl=null;

/* ========================= consultas ========================= */
const by=(e,id)=>S.data[e].find(x=>x.id===id);
const nomeCli=id=>by('clientes',id)?.nome||'—';
const nomeEmp=id=>by('empreendimentos',id)?.nome||'—';
const nomeTec=id=>by('tecnicos',id)?.nome||'—';
const cliDeEmp=id=>by('empreendimentos',id)?.clienteId;
const tipoLic=l=>l.tipo||'Licença';
const rotLic=l=>`${tipoLic(l)} nº ${l.numero||'s/n'}`;

function stLic(l){if(l.situacaoManual&&l.situacaoManual!=='Automática (pelas datas)')return l.situacaoManual;const d=dias(l.vencimento);if(d==null)return'Sem vencimento';if(d<0)return'Vencida';if(d<=120)return'Próxima do vencimento';return'Vigente'}
function stCond(c){if(c.situacao==='Cumprida'||c.situacao==='Não aplicável')return c.situacao;const d=dias(c.prazo);if(d!=null&&d<0)return'Atrasada';return c.situacao||'Pendente'}
function stCon(c){const s=c.situacao||'Ativo';if(s!=='Ativo')return s;const d=dias(c.termino);if(d!=null&&d<0)return'Vencido';if(d!=null&&d<=60)return'A vencer';return'Ativo'}
function stPg(p){const d=dias(p.proxima);if(d!=null&&d<0)return'Revisão vencida';if(p.situacao==='Vigente'&&d!=null&&d<=60)return'Revisão próxima';return p.situacao||'Pendente'}
const FIM_PROJ=['Aprovado','Concluído','Suspenso'];
function stProj(p){const s=p.situacao||'Em elaboração';if(FIM_PROJ.includes(s)||s==='Protocolado no órgão')return s;const d=dias(p.prazo);if(d!=null&&d<0)return'Atrasado';return s}
function stFin(f){if(f.situacao==='Recebido / pago')return'Quitado';if(f.situacao==='Cancelado')return'Cancelado';const d=dias(f.vencimento);if(d!=null&&d<0)return'Atrasado';if(d===0)return'Vence hoje';return'Em aberto'}
function stAnal(a){const s=a.situacao||'Aguardando distribuição';if(['Analisado','Arquivado'].includes(s))return s;const d=dias(a.prazo);if(d!=null&&d<0)return'Prazo vencido';return s}
function stProc(a){const s=a.situacao||'Aberto';if(['Concluído','Arquivado'].includes(s))return s;const d=dias(a.prazo);if(d!=null&&d<0)return'Prazo vencido';return s}
const ehReceber=f=>String(f.tipo||'').startsWith('A receber');
const TOM={'Renovada':'','Em elaboração':'info','Em revisão':'info','Entregue ao cliente':'earth','Protocolado no órgão':'earth','Aprovado':'ok','Concluído':'ok','Atrasado':'bad','Quitado':'ok','Vence hoje':'warn','Em aberto':'info','Cancelado':'','Aguardando distribuição':'warn','Aguardando complementação':'earth','Analisado':'ok','Arquivado':'','Prazo vencido':'bad','Aberto':'info','Aguardando interessado':'earth','Favorável':'ok','Favorável com condicionantes':'earth','Desfavorável':'bad','Inconclusivo – solicitar complementação':'warn','Vigente':'ok','Ativo':'ok','Cumprida':'ok','Próxima do vencimento':'warn','A vencer':'warn','Revisão próxima':'warn','Pendente':'warn','Necessita atualização':'warn','Em andamento':'info','Vencida':'bad','Vencido':'bad','Atrasada':'bad','Revisão vencida':'bad','Suspenso':'bad','Em renovação':'earth','Em análise':'info','Em negociação':'info','Encerrado':'','Inativo':'','Não aplicável':'','Sem vencimento':''};
const pill=s=>`<span class="pill ${TOM[s]||''}">${h(s)}</span>`;

/* ========================= definições dos cadastros ========================= */
const CATS=['Licenças','Contratos','Projetos','Laudos','PGRS','ART','Relatórios','Fotografias','Financeiro','Documentos do cliente','Documentos do imóvel','Outros'];
/* Tipos de projeto, na ordem da planilha. PGRS tem módulo próprio (lic-pgrs). */
const TIPOS_PROJ=['Plano de Gerenciamento de Resíduos da Construção Civil (PGRCC)','Laudo geológico','Laudo de cobertura vegetal','Laudo hidrológico','Plano de supervisão ambiental','Projeto de arborização urbana','Laudo hidrogeológico','Laudo geotécnico','Projeto de aplicação de efluente tratado no solo agrícola','Memorial descritivo de ETE','Cronograma de execução da obra','Corte e aterro','Planta de situação','Planta de localização','Projeto de dispersão atmosférica e vibração','Consulta a unidades de conservação','Projeto de sistema de esgoto sanitário (fossa, filtro e sumidouro)','Plano de lavra','Plano de aproveitamento econômico de lavra','Laudo de fauna','Projeto de cortinamento vegetal'];
const slug=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\(.*?\)/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').split('-').filter(w=>!['de','da','do','no','e','a'].includes(w)).slice(0,5).join('-');
const curto=t=>t.replace(/^Plano de Gerenciamento de Resíduos da Construção Civil \(PGRCC\)$/,'PGRCC – Resíduos da construção civil').replace(/ \(fossa, filtro e sumidouro\)/,' – fossa, filtro e sumidouro');
const PROJ_ROTA={};TIPOS_PROJ.forEach(t=>PROJ_ROTA['lic-proj-'+slug(t)]=t);
const SIT_PROJ=['Em elaboração','Em revisão','Entregue ao cliente','Protocolado no órgão','Aprovado','Concluído','Suspenso'];
const ENT={
 clientes:{novo:'Novo cliente',sing:'Cliente',plural:'Clientes',rot:r=>r.nome,campos:[
  {k:'tipo',l:'Tipo de cadastro',t:'select',o:['Pessoa Jurídica','Pessoa Física'],req:1,sec:'Dados do cliente'},
  {k:'nome',l:'Nome completo ou razão social',req:1,w:1},
  {k:'fantasia',l:'Nome fantasia'},
  {k:'doc',l:'CPF ou CNPJ',mask:'doc',valida:'doc'},
  {k:'ie',l:'Inscrição estadual'},
  {k:'tel',l:'Telefone',mask:'tel'},
  {k:'whats',l:'WhatsApp',mask:'tel'},
  {k:'email',l:'E-mail',t:'email'},
  {k:'endereco',l:'Endereço completo',w:1,sec:'Endereço'},
  {k:'municipio',l:'Município'},
  {k:'uf',l:'Estado',t:'select',o:UFS},
  {k:'cep',l:'CEP',mask:'cep'},
  {k:'avisos',l:'Receber avisos por e-mail',t:'select',o:['Sim','Não'],sec:'Avisos por e-mail'},
  {k:'emailAvisos',l:'E-mail para avisos',t:'email',hint:'Se vazio, usa o e-mail principal'},
  {k:'tiposAviso',l:'Quais avisos receber',t:'multi',o:['Licenças','Condicionantes','Pagamentos'],w:1,hint:'Nenhum marcado = todos'}]},
 empreendimentos:{sing:'Empreendimento',plural:'Empreendimentos',rot:r=>r.nome,campos:[
  {k:'clienteId',l:'Cliente',t:'ref',ref:'clientes',req:1,sec:'Empreendimento'},
  {k:'nome',l:'Nome do empreendimento',req:1},
  {k:'atividade',l:'Atividade desenvolvida',w:1},
  {k:'cnae',l:'CNAE',hint:'Ex.: 0155-5/01'},
  {k:'porte',l:'Porte da atividade',t:'select',o:['Mínimo','Pequeno','Médio','Grande','Excepcional']},
  {k:'unArea',l:'Unidade das áreas',t:'select',o:['m²','ha']},
  {k:'areaTotal',l:'Área total',t:'num'},
  {k:'areaConstr',l:'Área construída',t:'num'},
  {k:'areaAtiv',l:'Área de atividade',t:'num'},
  {k:'endereco',l:'Endereço do empreendimento',w:1,sec:'Localização e imóvel'},
  {k:'municipio',l:'Município'},
  {k:'uf',l:'Estado',t:'select',o:UFS},
  {k:'lat',l:'Latitude',hint:'Graus decimais, ex.: -17.7923'},
  {k:'lng',l:'Longitude',hint:'Graus decimais, ex.: -50.9192'},
  {k:'matricula',l:'Matrícula do imóvel'},
  {k:'car',l:'CAR (quando aplicável)'},
  {k:'rtPrincipal',l:'Responsável técnico principal',t:'ref',ref:'tecnicos',sec:'Responsáveis técnicos'},
  {k:'rtAux',l:'Responsáveis técnicos auxiliares',t:'refs',ref:'tecnicos',w:1},
  {k:'info',l:'Informações complementares',t:'area',w:1,sec:'Complementar'}]},
 tecnicos:{sing:'Técnico',plural:'Técnicos e responsáveis',novo:'Novo técnico',rot:r=>r.nome,campos:[
  {k:'nome',l:'Nome completo',req:1,w:1,sec:'Identificação'},
  {k:'cpf',l:'CPF',mask:'cpf',valida:'cpf'},
  {k:'rg',l:'RG'},
  {k:'formacao',l:'Formação profissional'},
  {k:'profissao',l:'Profissão'},
  {k:'especialidade',l:'Especialidade'},
  {k:'situacao',l:'Situação cadastral',t:'select',o:['Ativo','Inativo','Suspenso']},
  {k:'conselho',l:'Conselho profissional (CREA, CRBio, CRT…)',t:'list',o:['CREA','CRBio','CRT','CFT','CRQ','CAU','CRMV','CRA','CRGeo']},
  {k:'registro',l:'Número de registro profissional',sec:'Registro profissional'},
  {k:'art',l:'ART, TRT ou documento equivalente',hint:'Número do documento de responsabilidade'},
  {k:'tel',l:'Telefone',mask:'tel',sec:'Contato'},
  {k:'email',l:'E-mail',t:'email'},
  {k:'endereco',l:'Endereço',w:1},
  {k:'anexos',l:'Documentos anexados',t:'files',w:1,sec:'Documentos'},
  {k:'obs',l:'Observações',t:'area',w:1},
  {k:'avisos',l:'Receber avisos por e-mail',t:'select',o:['Sim','Não'],sec:'Avisos por e-mail'},
  {k:'emailAvisos',l:'E-mail para avisos',t:'email',hint:'Se vazio, usa o e-mail principal'},
  {k:'tiposAviso',l:'Quais avisos receber',t:'multi',o:['Licenças','Condicionantes','Projetos'],w:1,hint:'Nenhum marcado = todos'}]},
 licencas:{sing:'Licença',plural:'Acompanhamento de licenças',novo:'Nova licença',rot:rotLic,campos:[
  {k:'numero',l:'Número da licença',req:1,sec:'Licença'},
  {k:'tipo',l:'Tipo de licença',t:'list',req:1,o:['LP – Licença Prévia','LI – Licença de Instalação','LO – Licença de Operação','LU – Licença Única','LAS – Licença Ambiental Simplificada','Autorização ambiental','Outorga de uso de recursos hídricos'],hint:'Escolha da lista ou digite outra modalidade'},
  {k:'orgao',l:'Órgão emissor'},
  {k:'processo',l:'Processo administrativo'},
  {k:'empId',l:'Empreendimento',t:'ref',ref:'empreendimentos',req:1,hint:'O cliente é obtido do empreendimento'},
  {k:'tecnicoId',l:'Responsável técnico',t:'ref',ref:'tecnicos'},
  {k:'emissao',l:'Data de emissão',t:'date',sec:'Prazos e situação'},
  {k:'vencimento',l:'Data de vencimento',t:'date'},
  {k:'situacaoManual',l:'Situação',t:'select',o:['Automática (pelas datas)','Em renovação','Em análise','Pendente','Renovada'],hint:'Automática: vigente, próxima do vencimento (120 dias) ou vencida'},
  {k:'arquivo',l:'Arquivo digital da licença',t:'files',w:1,sec:'Arquivo'},
  {k:'obs',l:'Observações',t:'area',w:1}]},
 condicionantes:{novo:'Nova condicionante',sing:'Condicionante',plural:'Condicionantes',rot:r=>r.item?`Condicionante ${r.item}`:'Condicionante',campos:[
  {k:'item',l:'Item / número',sec:'Condicionante'},
  {k:'periodicidade',l:'Periodicidade',t:'select',o:['Única','Mensal','Trimestral','Semestral','Anual','Contínua']},
  {k:'descricao',l:'Descrição',t:'area',req:1,w:1},
  {k:'prazo',l:'Prazo',t:'date'},
  {k:'responsavel',l:'Responsável',t:'ref',ref:'tecnicos'},
  {k:'situacao',l:'Situação',t:'select',o:['Pendente','Em andamento','Cumprida','Não aplicável']},
  {k:'comprovante',l:'Documento comprobatório',t:'files',w:1}]},
 parcelas:{sing:'parcelas',virtual:1,campos:[
  {k:'qtd',l:'Número de parcelas',t:'num',req:1},
  {k:'total',l:'Valor total (R$)',t:'num',req:1},
  {k:'primeiro',l:'Vencimento da 1ª parcela',t:'date',req:1},
  {k:'intervalo',l:'Intervalo',t:'select',o:['Mensal','Quinzenal','Semanal','Bimestral','Trimestral'],req:1},
  {k:'descricao',l:'Descrição',w:1},
  {k:'forma',l:'Forma de pagamento',t:'select',o:['PIX','Boleto','Transferência','Dinheiro','Cartão','Cheque']}]},
 registro:{sing:'registro de cumprimento',virtual:1,campos:[
  {k:'data',l:'Data',t:'date',req:1},
  {k:'situacao',l:'Nova situação',t:'select',o:['Em andamento','Cumprida','Pendente','Não aplicável'],req:1},
  {k:'nota',l:'O que foi feito',t:'area',w:1},
  {k:'anexos',l:'Comprovantes',t:'files',w:1}]},
 pgrs:{novo:'Novo PGRS',sing:'PGRS',plural:'Planos de Gerenciamento de Resíduos Sólidos',rot:r=>`PGRS – ${nomeEmp(r.empId)}`,campos:[
  {k:'empId',l:'Empreendimento',t:'ref',ref:'empreendimentos',req:1,sec:'Plano'},
  {k:'situacao',l:'Situação',t:'select',o:['Vigente','Pendente','Necessita atualização'],req:1},
  {k:'responsavel',l:'Responsável técnico',t:'ref',ref:'tecnicos'},
  {k:'elaboracao',l:'Data de elaboração',t:'date',sec:'Datas'},
  {k:'revisao',l:'Data da última revisão',t:'date'},
  {k:'proxima',l:'Próxima revisão',t:'date'},
  {k:'arquivo',l:'Plano de gerenciamento (PDF e outros formatos)',t:'files',w:1,sec:'Arquivos'},
  {k:'obs',l:'Observações',t:'area',w:1}]},
 residuos:{sing:'Resíduo',plural:'Resíduos',rot:r=>r.tipo,campos:[
  {k:'tipo',l:'Tipo de resíduo',req:1,w:1,sec:'Identificação'},
  {k:'classe',l:'Classificação (NBR 10004)',t:'select',o:['Classe I – Perigoso','Classe II A – Não inerte','Classe II B – Inerte']},
  {k:'codigo',l:'Código de identificação',hint:'Ex.: Lista Brasileira de Resíduos (IBAMA)'},
  {k:'qtd',l:'Quantidade gerada',t:'num',sec:'Geração'},
  {k:'unidade',l:'Unidade de medida',t:'select',o:['kg','t','L','m³','unidade']},
  {k:'freq',l:'Frequência de geração',t:'select',o:['Diária','Semanal','Quinzenal','Mensal','Trimestral','Semestral','Anual','Eventual']},
  {k:'armazenamento',l:'Forma de armazenamento',sec:'Gerenciamento'},
  {k:'transporte',l:'Forma de transporte'},
  {k:'coletora',l:'Empresa responsável pela coleta'},
  {k:'destinacao',l:'Destinação final',t:'list',o:['Reciclagem','Reutilização','Compostagem','Coprocessamento','Rerrefino','Logística reversa','Incineração','Aterro sanitário','Aterro industrial Classe I']},
  {k:'responsavel',l:'Responsável'},
  {k:'anexos',l:'Certificados e comprovantes (CDF, MTR, licenças da coletora)',t:'files',w:1,sec:'Documentos'}]},
 movimentacoes:{sing:'Movimentação',plural:'Movimentações',rot:r=>`Movimentação ${fd(r.data)}`,campos:[
  {k:'data',l:'Data',t:'date',req:1},
  {k:'tipo',l:'Tipo',t:'select',o:['Geração','Coleta / saída','Destinação final'],req:1},
  {k:'qtd',l:'Quantidade',t:'num'},
  {k:'mtr',l:'Nº do MTR / CDF'},
  {k:'obs',l:'Observações',t:'area',w:1},
  {k:'anexos',l:'Comprovantes',t:'files',w:1}]},
 contratos:{sing:'Contrato',plural:'Contratos',rot:r=>`Contrato nº ${r.numero||'s/n'}`,campos:[
  {k:'numero',l:'Número do contrato',req:1,sec:'Contrato'},
  {k:'servico',l:'Tipo de serviço',t:'list',o:['Licenciamento ambiental','Renovação de licença','Elaboração de PGRS','Laudo técnico','Monitoramento ambiental','Consultoria','CAR','Outorga']},
  {k:'clienteId',l:'Cliente',t:'ref',ref:'clientes',req:1},
  {k:'empId',l:'Empreendimento',t:'ref',ref:'empreendimentos'},
  {k:'valor',l:'Valor contratado (R$)',t:'num'},
  {k:'responsavel',l:'Responsável',t:'ref',ref:'tecnicos'},
  {k:'assinatura',l:'Data de assinatura',t:'date',sec:'Vigência'},
  {k:'inicio',l:'Data de início',t:'date'},
  {k:'termino',l:'Data de término',t:'date'},
  {k:'situacao',l:'Situação',t:'select',o:['Ativo','Em negociação','Suspenso','Encerrado'],req:1},
  {k:'arquivo',l:'Arquivo do contrato',t:'files',w:1,sec:'Arquivo'},
  {k:'obs',l:'Observações',t:'area',w:1}]},
 projetos:{sing:'Projeto',plural:'Projetos',novo:'Novo projeto',rot:r=>r.titulo||r.tipo||'Projeto',campos:[
  {k:'tipo',l:'Tipo de projeto',t:'select',o:TIPOS_PROJ,req:1,w:1,sec:'Projeto'},
  {k:'titulo',l:'Nome / identificação do projeto',req:1,w:1},
  {k:'clienteId',l:'Cliente / empreendedor',t:'ref',ref:'clientes'},
  {k:'empId',l:'Empreendimento',t:'ref',ref:'empreendimentos'},
  {k:'tecnicoId',l:'Técnico responsável',t:'ref',ref:'tecnicos',sec:'Responsável técnico'},
  {k:'art',l:'ART / TRT do projeto'},
  {k:'atividade',l:'Atividade',w:1,sec:'Obra e área'},
  {k:'areaVol',l:'Área / volume',t:'num'},
  {k:'unAV',l:'Unidade',t:'select',o:['m²','ha','m³','km','unidade']},
  {k:'endereco',l:'Endereço da obra',w:1},
  {k:'cidade',l:'Cidade'},
  {k:'uf',l:'Estado',t:'select',o:UFS},
  {k:'lat',l:'Latitude',hint:'Graus decimais, ex.: -17.7923'},
  {k:'lng',l:'Longitude',hint:'Graus decimais, ex.: -50.9192'},
  {k:'kml',l:'KML da área',t:'files',w:1},
  {k:'inicio',l:'Data de início',t:'date',sec:'Andamento'},
  {k:'prazo',l:'Prazo de entrega',t:'date',hint:'Alerta 30 e 15 dias antes'},
  {k:'situacao',l:'Situação',t:'select',o:SIT_PROJ,req:1},
  {k:'arquivos',l:'Arquivos do projeto',t:'files',w:1,sec:'Arquivos'},
  {k:'obs',l:'Observações',t:'area',w:1}]},
 financeiro:{sing:'Lançamento',plural:'Pagamentos de clientes e fornecedores',novo:'Novo lançamento',rot:r=>`${r.descricao||'Lançamento'} · ${brl(r.valor)}`,campos:[
  {k:'tipo',l:'Tipo',t:'select',o:['A receber – cliente','A pagar – fornecedor'],req:1,sec:'Lançamento'},
  {k:'situacao',l:'Situação',t:'select',o:['Em aberto','Recebido / pago','Cancelado'],req:1},
  {k:'clienteId',l:'Cliente',t:'ref',ref:'clientes',hint:'Para valores a receber'},
  {k:'fornecedor',l:'Fornecedor',hint:'Para valores a pagar'},
  {k:'descricao',l:'Descrição / referente a',req:1,w:1},
  {k:'contratoId',l:'Contrato',t:'ref',ref:'contratos'},
  {k:'valor',l:'Valor (R$)',t:'num',req:1},
  {k:'vencimento',l:'Data de vencimento',t:'date',req:1},
  {k:'dataPag',l:'Data do pagamento',t:'date',sec:'Pagamento'},
  {k:'forma',l:'Forma de pagamento',t:'select',o:['PIX','Boleto','Transferência','Dinheiro','Cartão','Cheque']},
  {k:'comprovante',l:'Comprovante',t:'files',w:1},
  {k:'obs',l:'Observações',t:'area',w:1}]},
 org_tecnicos:{sing:'Técnico do órgão',plural:'Cadastro do técnico',novo:'Novo técnico',rot:r=>r.nome,campos:[
  {k:'nome',l:'Nome completo',req:1,w:1,sec:'Identificação'},
  {k:'cpf',l:'CPF',mask:'cpf',valida:'cpf'},
  {k:'matricula',l:'Matrícula funcional'},
  {k:'cargo',l:'Cargo'},
  {k:'setor',l:'Setor / departamento'},
  {k:'situacao',l:'Situação',t:'select',o:['Ativo','Inativo','Afastado']},
  {k:'formacao',l:'Formação',sec:'Formação e registro'},
  {k:'profissao',l:'Profissão'},
  {k:'conselho',l:'Conselho profissional',t:'list',o:['CREA','CRBio','CRT','CFT','CRQ','CAU','OAB']},
  {k:'registro',l:'Número de registro'},
  {k:'tel',l:'Telefone',mask:'tel',sec:'Contato'},
  {k:'email',l:'E-mail',t:'email'},
  {k:'anexos',l:'Documentos anexados',t:'files',w:1},
  {k:'obs',l:'Observações',t:'area',w:1}]},
 org_gestao:{sing:'Processo',plural:'Gestão de processos e demandas',novo:'Novo processo',rot:r=>`Protocolo ${r.protocolo||'s/n'}`,campos:[
  {k:'protocolo',l:'Nº do protocolo',req:1,sec:'Processo'},
  {k:'tipo',l:'Tipo',t:'select',o:['Licenciamento','Fiscalização','Denúncia','Autorização','Certidão','Ofício / memorando','Outro'],req:1},
  {k:'interessado',l:'Interessado / requerente',req:1},
  {k:'doc',l:'CPF ou CNPJ do interessado',mask:'doc',valida:'doc'},
  {k:'assunto',l:'Assunto',w:1},
  {k:'municipio',l:'Município / localidade'},
  {k:'entrada',l:'Data de entrada',t:'date',sec:'Tramitação'},
  {k:'responsavel',l:'Responsável',t:'ref',ref:'org_tecnicos'},
  {k:'prazo',l:'Prazo',t:'date'},
  {k:'situacao',l:'Situação',t:'select',o:['Aberto','Em andamento','Aguardando interessado','Concluído','Arquivado'],req:1},
  {k:'arquivos',l:'Arquivos',t:'files',w:1},
  {k:'obs',l:'Observações',t:'area',w:1}]},
 org_analises:{sing:'Análise de projeto',plural:'Análise de projetos',novo:'Nova análise',rot:r=>`Análise ${r.protocolo||'s/n'}`,campos:[
  {k:'protocolo',l:'Nº do protocolo',req:1,sec:'Projeto recebido'},
  {k:'processo',l:'Processo administrativo'},
  {k:'requerente',l:'Requerente',req:1},
  {k:'tipoProjeto',l:'Tipo de projeto',t:'list',o:['Plano de Gerenciamento de Resíduos Sólidos (PGRS)',...TIPOS_PROJ],req:1,w:1},
  {k:'empreendimento',l:'Empreendimento / atividade',w:1},
  {k:'municipio',l:'Município'},
  {k:'rt',l:'Responsável técnico do projeto',hint:'Nome e registro (CREA, CRBio…)'},
  {k:'entrada',l:'Data de entrada',t:'date',sec:'Análise'},
  {k:'analista',l:'Analista',t:'ref',ref:'org_tecnicos'},
  {k:'prazo',l:'Prazo da análise',t:'date'},
  {k:'situacao',l:'Situação',t:'select',o:['Aguardando distribuição','Em análise','Aguardando complementação','Analisado','Arquivado'],req:1},
  {k:'arquivos',l:'Arquivos do projeto',t:'files',w:1,sec:'Arquivos'},
  {k:'obs',l:'Observações',t:'area',w:1}]},
 org_pareceres:{sing:'Parecer',plural:'Pareceres',novo:'Novo parecer',rot:r=>`Parecer nº ${r.numero||'s/n'}`,campos:[
  {k:'numero',l:'Número do parecer',req:1,sec:'Parecer'},
  {k:'analiseId',l:'Análise de projeto',t:'ref',ref:'org_analises'},
  {k:'tipo',l:'Tipo',t:'select',o:['Técnico','Jurídico','Técnico-jurídico']},
  {k:'conclusao',l:'Conclusão',t:'select',o:['Favorável','Favorável com condicionantes','Desfavorável','Inconclusivo – solicitar complementação'],req:1},
  {k:'data',l:'Data',t:'date'},
  {k:'tecnicoId',l:'Técnico responsável',t:'ref',ref:'org_tecnicos'},
  {k:'resumo',l:'Resumo / fundamentação',t:'area',w:1},
  {k:'arquivo',l:'Arquivo do parecer',t:'files',w:1}]},
 documentos:{sing:'Documento',plural:'Gestão documental',rot:r=>r.titulo,campos:[
  {k:'titulo',l:'Título',req:1,w:1},
  {k:'categoria',l:'Categoria',t:'select',o:CATS,req:1},
  {k:'data',l:'Data do documento',t:'date'},
  {k:'clienteId',l:'Cliente',t:'ref',ref:'clientes'},
  {k:'empId',l:'Empreendimento',t:'ref',ref:'empreendimentos'},
  {k:'validade',l:'Validade',t:'date',hint:'Gera alerta 30 dias antes'},
  {k:'arquivo',l:'Arquivos',t:'files',w:1},
  {k:'obs',l:'Observações',t:'area',w:1}]}
};

function refOpts(ref){const L=S.data[ref]||[];
  const m=ref==='empreendimentos'?r=>`${r.nome} — ${nomeCli(r.clienteId)}`:ref==='tecnicos'?r=>r.profissao?`${r.nome} (${r.profissao})`:r.nome:r=>ENT[ref].rot(r);
  return L.map(r=>({v:r.id,l:m(r)||'—'})).sort((a,b)=>a.l.localeCompare(b.l,'pt-BR'))}

/* ========================= armazenamento ========================= */
const ROT_EXTRA={check:'Checklist de documentos',historico:'Histórico de cumprimento',anterior:'Licença anterior',renovadaPor:'Renovação'};
async function salvar(ent,id,obj){
  const ant=by(ent,id),lab={...ROT_EXTRA};(ENT[ent]?.campos||[]).forEach(f=>lab[f.k]=f.l);
  const mud=ant?[...new Set([...Object.keys(ant),...Object.keys(obj)])].filter(k=>!['id','hist','atualizado','por','criado','exemplo'].includes(k)&&JSON.stringify(ant[k]??'')!==JSON.stringify(obj[k]??'')).map(k=>lab[k]||k):[];
  obj.hist=(!ant||mud.length)?[...((ant&&ant.hist)||[]),{q:Date.now(),u:S.uid||'',a:ant?'editou':'criou',c:mud.slice(0,12)}].slice(-25):((ant&&ant.hist)||[]);
  obj.atualizado=Date.now();if(S.uid)obj.por=S.uid;
  if(S.db){await S.db.collection(col(ent)).doc(id).set(obj)}
  else{const L=S.data[ent],i=L.findIndex(x=>x.id===id);const r={id,...obj};if(i<0)L.push(r);else L[i]=r;agenda();guardaDemo()}
}
async function apagar(ent,id){
  if(S.db)await S.db.collection(col(ent)).doc(id).delete();
  else{S.data[ent]=S.data[ent].filter(x=>x.id!==id);agenda();guardaDemo()}
}
function novoId(ent){return S.db?S.db.collection(col(ent)).doc().id:rid()}
async function registrar(acao,ent,rotulo){
  const a={quando:Date.now(),acao,ent,rotulo:String(rotulo||'').slice(0,140),quem:S.uid||''};
  const amb=String(ent).startsWith('org_')?'org':'lic';
  if(S.db){try{await S.db.collection(`amb/${amb}/atividades`).add(a)}catch(e){}}
  else{S.ativ[amb].unshift({id:rid(),...a});S.ativ[amb]=S.ativ[amb].slice(0,40);juntaAtiv();guardaDemo()}
}
function semId(r){const o={...r};delete o.id;return o}

/* ---------- modo demonstração: os dados ficam guardados neste navegador (localStorage) ---------- */
const CHAVE_DEMO='av_demo_v1';let tDemo=0;
function guardaDemo(){if(!S.demo)return;clearTimeout(tDemo);tDemo=setTimeout(()=>{
  try{localStorage.setItem(CHAVE_DEMO,JSON.stringify({v:1,data:S.data,ativ:S.ativ,cfg:S.cfg,perfis:S.perfis}))}
  catch(e){toast('O navegador está sem espaço para guardar os dados da demonstração.')}},200)}
function carregaDemo(){try{const d=JSON.parse(localStorage.getItem(CHAVE_DEMO)||'null');if(!d||d.v!==1)return;
  for(const e of ENTS)if(Array.isArray(d.data&&d.data[e]))S.data[e]=d.data[e];
  if(d.ativ)S.ativ={lic:d.ativ.lic||[],org:d.ativ.org||[]};S.cfg=d.cfg||{};S.perfis=d.perfis||{};juntaAtiv()}catch(e){}}
function iniciaDemo(){S.demo=true;S.isAdmin=true;carregaDemo();atualizaUsuario();render();
  const n=$('#loginNota');if(n)n.textContent='Modo demonstração: ainda não há login nem banco de dados conectados. O que você cadastrar fica guardado só neste navegador.'}
function limparDemo(){confirmar('Apagar todos os dados guardados neste navegador pela demonstração? Esta ação não pode ser desfeita.',async()=>{
  try{localStorage.removeItem(CHAVE_DEMO)}catch(e){}ENTS.forEach(e=>S.data[e]=[]);S.ativ={lic:[],org:[]};S.cfg={};S.perfis={};juntaAtiv();S.detalhe=null;render();toast('Dados da demonstração apagados.')})}

/* ========================= renderização ========================= */
let agendado=0;
function agenda(){if(agendado)return;agendado=requestAnimationFrame(()=>{agendado=0;render()})}
function juntaAtiv(){S.atividades=[...S.ativ.lic,...S.ativ.org].sort((a,b)=>b.quando-a.quando).slice(0,40)}
/* Estrutura do menu (conforme planilha DINHO_SITE) */
const MENU=[
 {g:'lic',t:'Licenciamento Ambiental',ic:'i-leaf',itens:[
  {r:'lic-painel',t:'Dashboard Gestão',ic:'i-chart'},
  {r:'lic-licencas',t:'Acompanhamento de licenças',c:'licencas',ind:1},
  {r:'lic-financeiro',t:'Pagamentos de clientes e fornecedores',c:'financeiro',ind:1,fin:1},
  {r:'lic-avisos',t:'Avisos por e-mail (prévia)',ind:1},
  {r:'lic-tecnicos',t:'Cadastro do técnico e projeto',ic:'i-tech',alias:['lic-projetos']},
  {r:'lic-mapa',t:'Mapa dos empreendimentos',ic:'i-map'},
  {g:'lic-gestao',t:'Gestão',ic:'i-folder',itens:[
   {r:'lic-clientes',t:'Clientes',ic:'i-users',c:'clientes'},
   {r:'lic-empreendimentos',t:'Empreendimentos',ic:'i-pin',c:'empreendimentos'},
   {r:'lic-contratos',t:'Contratos',ic:'i-pen',c:'contratos'},
   {r:'lic-documentos',t:'Documentos',ic:'i-folder',c:'documentos'}]},
  {g:'lic-proj',t:'Projetos',ic:'i-proj',itens:[
   {r:'lic-pgrs',t:'PGRS – Resíduos sólidos',c:'pgrs',mini:1},
   ...TIPOS_PROJ.map(t=>({r:'lic-proj-'+slug(t),t:curto(t),tipo:t,mini:1}))]}]},
 {g:'org',t:'Órgão Público',ic:'i-gov',itens:[
  {r:'org-painel',t:'Dashboard Gestão',ic:'i-chart'},
  {r:'org-tecnicos',t:'Cadastro do técnico',ic:'i-tech',c:'org_tecnicos'},
  {r:'org-gestao',t:'Gestão',ic:'i-folder',c:'org_gestao'},
  {r:'org-analises',t:'Análise de projetos',ic:'i-lic',c:'org_analises'},
  {r:'org-pareceres',t:'Pareceres',ic:'i-pen',c:'org_pareceres'}]},
 {r:'empresa-privada',t:'Empresa Privada',ic:'i-bld'},
 {r:'config',t:'Configurações',ic:'i-cog',adm:1}];
const ROTAS={'inicio':['Início',''],'lic-projetos':['Licenciamento Ambiental','Cadastro do técnico e projeto']};
const GRUPOS_DE={};
(function idx(L,amb,pais){for(const it of L){if(it.itens){idx(it.itens,amb||it.t,[...pais,it.g])}else{ROTAS[it.r]=amb?[amb,it.t]:[it.t,''];GRUPOS_DE[it.r]=pais;(it.alias||[]).forEach(a=>GRUPOS_DE[a]=pais)}}})(MENU,'',[]);
GRUPOS_DE['lic-projetos']=['lic'];ROTAS['orgao-publico']=ROTAS['org-painel'];GRUPOS_DE['orgao-publico']=['org'];
const abreGrupos=r=>(GRUPOS_DE[r]||[]).forEach(g=>S.abertos.add(g));
function contaProj(t){return S.data.projetos.filter(p=>p.tipo===t).length}
function menuHTML(L,nivel){return L.map(it=>{if(it.adm&&!(S.isAdmin||S.demo))return'';if(it.fin&&papel()==='Técnico')return'';
  if(it.itens){const ab=S.abertos.has(it.g),dentro=(GRUPOS_DE[S.rota]||[]).includes(it.g);
    return`<button class="nav grupo${ab?' aberto':''}${dentro?' dentro':''}" type="button" data-g="${it.g}" aria-expanded="${ab}">${it.ic?`<svg aria-hidden="true"><use href="#${it.ic}"/></svg>`:''}<span class="tx">${h(it.t)}</span><b class="chev" aria-hidden="true">›</b></button>${ab?`<div class="sub">${menuHTML(it.itens,nivel+1)}</div>`:''}`}
  const atual=S.rota===it.r||(it.alias||[]).includes(S.rota);const n=it.c?(S.data[it.c]||[]).length:it.tipo?contaProj(it.tipo):0;
  return`<a class="nav${it.mini?' mini':''}${it.ind?' ind':''}" href="#${it.r}" data-r="${it.r}"${atual?' aria-current="page"':''}>${it.ic&&!it.ind?`<svg aria-hidden="true"><use href="#${it.ic}"/></svg>`:''}<span class="tx">${h(it.t)}</span>${n?`<span class="n">${n}</span>`:''}</a>`}).join('')}
function renderMenu(){const m=$('#menu');const st=$('#side').scrollTop;m.innerHTML=menuHTML(MENU,0);$('#side').scrollTop=st;
  const ini=document.querySelector('.side a.nav[data-r="inicio"]');S.rota==='inicio'?ini.setAttribute('aria-current','page'):ini.removeAttribute('aria-current')}
const rotaLista=ent=>ent.startsWith('org_')?'org-'+ent.slice(4):ent==='projetos'?'lic-projetos':'lic-'+ent;
function rotaDe(ent,r){if(ent==='projetos')return r&&r.tipo&&TIPOS_PROJ.includes(r.tipo)?'lic-proj-'+slug(r.tipo):'lic-projetos';
  if(ent==='condicionantes')return'lic-licencas';if(ent==='residuos'||ent==='movimentacoes')return'lic-pgrs';return rotaLista(ent)}

function render(){
  const m=$('#main');
  const foco=document.activeElement,fid=foco&&foco.id&&m.contains(foco)?foco.id:null,sel=fid&&foco.selectionStart!=null?[foco.selectionStart,foco.selectionEnd]:null;
  let html='';
  if(S.demo)html+=`<div class="banner">Modo demonstração: ainda não há banco de dados conectado, então o que você cadastrar fica guardado só neste navegador. <button class="lk" type="button" id="limpaDemo">Apagar dados da demonstração</button></div>`;
  else if(S.lento)html+=`<div class="banner">O banco de dados ainda não respondeu. Os dados exibidos podem estar desatualizados.</div>`;
  if(S.detalhe)html+=viewDetalhe();
  else{const r=S.rota;
    html+=r==='inicio'?viewInicio():r==='lic-painel'?viewPainel():r==='lic-documentos'?viewDocs():r==='lic-tecnicos'?viewTecProj('tec'):r==='lic-projetos'?viewTecProj('proj')
    :PROJ_ROTA[r]?viewLista('projetos',{tipo:PROJ_ROTA[r],key:r,titulo:PROJ_ROTA[r],preset:{tipo:PROJ_ROTA[r]}})
    :r==='lic-financeiro'?(papel()==='Técnico'?viewInicio():viewLista('financeiro',{topo:resumoFin()+graficoFin(),preset:{tipo:'A receber – cliente',situacao:'Em aberto'}}))
    :r==='lic-avisos'?viewAvisos():r==='lic-mapa'?viewMapa():r==='config'?viewConfig()
    :r==='org-painel'||r==='orgao-publico'?viewOrgPainel():r.startsWith('org-')?viewLista('org_'+r.slice(4))
    :r==='empresa-privada'?viewAmb('emp'):r.startsWith('lic-')?viewLista(r.slice(4)):viewInicio()}
  m.innerHTML=html;
  if(fid){const e=document.getElementById(fid);if(e){e.focus();if(sel)try{e.setSelectionRange(...sel)}catch(x){}}}
  const[a,b]=ROTAS[S.rota]||ROTAS.inicio;
  $('#crumb').innerHTML=h(a)+(b?` <span>/ ${h(b)}</span>`:'');
  renderMenu();if(!$('#buscaRes').hidden)renderBusca();
  const al=alertas().filter(x=>!S.lidas.has(x.chave));const bn=$('#bellN');bn.hidden=!al.length;bn.textContent=al.length>99?'99+':al.length;
  if(!$('#notif').hidden)renderNotif();
  fixPaisagem();
}
function fixPaisagem(){document.querySelectorAll('[data-land]:empty').forEach(el=>el.append($('#paisagem').content.cloneNode(true)))}

/* ---------- alertas e eventos ---------- */
function alertas(){const A=[];const pl=n=>`${n} dia${n===1?'':'s'}`;
  for(const l of S.data.licencas){const d=dias(l.vencimento);if(d==null||['Em renovação','Renovada'].includes(l.situacaoManual))continue;const onde=`${nomeEmp(l.empId)} · ${nomeCli(cliDeEmp(l.empId))}`;
    if(d<0)A.push({tom:'bad',data:l.vencimento,t:`${rotLic(l)} vencida`,x:`Venceu há ${pl(-d)} · ${onde}`,ir:['licencas',l.id]});
    else if(d<=15)A.push({tom:'bad',data:l.vencimento,t:`${rotLic(l)} vence em ${pl(d)}`,x:`Aviso de 15 dias · ${onde}`,ir:['licencas',l.id]});
    else if(d<=30)A.push({tom:'warn',data:l.vencimento,t:`${rotLic(l)} vence em ${pl(d)}`,x:`Aviso de 30 dias · ${onde}`,ir:['licencas',l.id]});
    else if(d<=120)A.push({tom:'info',data:l.vencimento,t:`Requerer renovação: ${rotLic(l)}`,x:`Vence em ${pl(d)} · renovação deve ser pedida 120 dias antes · ${onde}`,ir:['licencas',l.id]});}
  for(const c of S.data.condicionantes){const s=stCond(c),d=dias(c.prazo),l=by('licencas',c.licId);if(!l||['Cumprida','Não aplicável'].includes(s))continue;const tx=String(c.descricao||'').slice(0,90);
    if(s==='Atrasada')A.push({tom:'bad',data:c.prazo,t:`Condicionante atrasada · ${rotLic(l)}`,x:tx,ir:['licencas',l.id]});
    else if(d!=null&&d<=15)A.push({tom:'bad',data:c.prazo,t:`Condicionante vence em ${pl(d)} · ${rotLic(l)}`,x:`Aviso de 15 dias · ${tx}`,ir:['licencas',l.id]});
    else if(d!=null&&d<=30)A.push({tom:'warn',data:c.prazo,t:`Condicionante vence em ${pl(d)} · ${rotLic(l)}`,x:`Aviso de 30 dias · ${tx}`,ir:['licencas',l.id]});}
  for(const p of S.data.projetos){const s=stProj(p),d=dias(p.prazo);if(FIM_PROJ.includes(s)||s==='Protocolado no órgão'||d==null)continue;
    if(d<0)A.push({tom:'bad',data:p.prazo,t:`Projeto atrasado: ${p.titulo}`,x:`${curto(p.tipo||'')} · ${pl(-d)} de atraso`,ir:['projetos',p.id]});
    else if(d<=15)A.push({tom:'warn',data:p.prazo,t:`Entrega em ${pl(d)}: ${p.titulo}`,x:curto(p.tipo||''),ir:['projetos',p.id]});}
  for(const f of S.data.financeiro){const s=stFin(f);const quem=ehReceber(f)?nomeCli(f.clienteId):(f.fornecedor||'Fornecedor');
    if(s==='Atrasado')A.push({tom:'bad',data:f.vencimento,t:`${ehReceber(f)?'Recebimento':'Pagamento'} atrasado · ${brl(f.valor)}`,x:`${quem} · ${f.descricao||''}`,ir:['financeiro',f.id]});
    else if(s==='Vence hoje')A.push({tom:'warn',data:f.vencimento,t:`${ehReceber(f)?'A receber':'A pagar'} hoje · ${brl(f.valor)}`,x:`${quem} · ${f.descricao||''}`,ir:['financeiro',f.id]});}
  for(const c of S.data.contratos){const s=stCon(c),d=dias(c.termino);
    if(s==='Vencido')A.push({tom:'bad',data:c.termino,t:`Contrato nº ${c.numero} encerrou o prazo`,x:`${nomeCli(c.clienteId)} · ainda marcado como ativo`,ir:['contratos',c.id]});
    else if(s==='A vencer')A.push({tom:'warn',data:c.termino,t:`Contrato nº ${c.numero} termina em ${pl(d)}`,x:nomeCli(c.clienteId),ir:['contratos',c.id]});}
  for(const p of S.data.pgrs){const s=stPg(p);
    if(s==='Revisão vencida')A.push({tom:'bad',data:p.proxima,t:`PGRS com revisão vencida`,x:nomeEmp(p.empId),ir:['pgrs',p.id]});
    else if(s==='Revisão próxima')A.push({tom:'warn',data:p.proxima,t:`Revisão do PGRS em ${pl(dias(p.proxima))}`,x:nomeEmp(p.empId),ir:['pgrs',p.id]});
    else if(s==='Pendente'||s==='Necessita atualização')A.push({tom:'warn',data:p.proxima||'',t:`PGRS ${s.toLowerCase()}`,x:nomeEmp(p.empId),ir:['pgrs',p.id]});}
  for(const doc of S.data.documentos){const d=dias(doc.validade);if(d==null)continue;
    if(d<0)A.push({tom:'bad',data:doc.validade,t:`Documento vencido: ${doc.titulo}`,x:doc.categoria||'',ir:['documentos',doc.id]});
    else if(d<=30)A.push({tom:'warn',data:doc.validade,t:`Documento vence em ${pl(d)}: ${doc.titulo}`,x:doc.categoria||'',ir:['documentos',doc.id]});}
  for(const[ent,st,rot]of[['org_analises',stAnal,a=>`Análise ${a.protocolo} · ${a.requerente||''}`],['org_gestao',stProc,a=>`Protocolo ${a.protocolo} · ${a.interessado||''}`]])
    for(const a of S.data[ent]){const s=st(a),d=dias(a.prazo);if(['Analisado','Arquivado','Concluído'].includes(s)||d==null)continue;
      if(d<0)A.push({tom:'bad',data:a.prazo,t:`Órgão Público · prazo vencido`,x:rot(a),ir:[ent,a.id]});
      else if(d<=15)A.push({tom:'warn',data:a.prazo,t:`Órgão Público · prazo em ${pl(d)}`,x:rot(a),ir:[ent,a.id]});}
  for(let i=A.length-1;i>=0;i--){const x=A[i];if(!visivel(x.ir[0],by(x.ir[0],x.ir[1])))A.splice(i,1)}
  A.forEach(a=>a.chave=a.ir.join(':')+'|'+a.t+'|'+a.data);
  return A.sort((a,b)=>(a.tom==='bad'?0:1)-(b.tom==='bad'?0:1)||String(a.data||'9').localeCompare(String(b.data||'9')))}

function eventos(){const E=[];
  S.data.licencas.forEach(l=>l.vencimento&&E.push({d:l.vencimento,t:`Vencimento ${rotLic(l)}`,tom:TOM[stLic(l)]||'ok',ir:['licencas',l.id]}));
  S.data.condicionantes.forEach(c=>{const l=by('licencas',c.licId);if(l&&c.prazo&&stCond(c)!=='Cumprida'&&c.situacao!=='Não aplicável')E.push({d:c.prazo,t:`Prazo de condicionante · ${rotLic(l)}`,tom:TOM[stCond(c)]||'warn',ir:['licencas',l.id]})});
  S.data.contratos.forEach(c=>c.termino&&E.push({d:c.termino,t:`Término do contrato nº ${c.numero}`,tom:'info',ir:['contratos',c.id]}));
  S.data.pgrs.forEach(p=>p.proxima&&E.push({d:p.proxima,t:`Revisão do PGRS · ${nomeEmp(p.empId)}`,tom:'earth',ir:['pgrs',p.id]}));
  S.data.documentos.forEach(x=>x.validade&&E.push({d:x.validade,t:`Validade: ${x.titulo}`,tom:'info',ir:['documentos',x.id]}));
  S.data.projetos.forEach(p=>p.prazo&&!FIM_PROJ.includes(stProj(p))&&E.push({d:p.prazo,t:`Entrega: ${p.titulo}`,tom:TOM[stProj(p)]||'info',ir:['projetos',p.id]}));
  S.data.financeiro.forEach(f=>f.vencimento&&f.situacao==='Em aberto'&&E.push({d:f.vencimento,t:`${ehReceber(f)?'Receber':'Pagar'} ${brl(f.valor)} · ${ehReceber(f)?nomeCli(f.clienteId):(f.fornecedor||'')}`,tom:ehReceber(f)?'ok':'earth',ir:['financeiro',f.id]}));
  S.data.org_analises.forEach(a=>a.prazo&&!['Analisado','Arquivado'].includes(a.situacao)&&E.push({d:a.prazo,t:`Órgão · prazo da análise ${a.protocolo}`,tom:'info',ir:['org_analises',a.id]}));
  return E}

function itemAlerta(a){return`<button class="li" type="button" data-open="${h(a.ir[0])}:${h(a.ir[1])}"><span class="mk ${a.tom}"></span><div><b>${h(a.t)}</b><small>${h(a.x)}</small></div><time>${a.data?fd(a.data):''}</time></button>`}

function renderNotif(){const A=alertas();const n=$('#notif');
  n.innerHTML=`<div style="display:flex;align-items:center;padding:8px 8px 4px"><h3 style="font-size:16px;flex:1">Notificações</h3>${A.length?`<button class="btn sm" type="button" id="lerTudo">${ic('check')}Marcar como lidas</button>`:''}</div>`+
  (A.length?`<div class="list">${A.map(a=>itemAlerta(a).replace('class="li"',`class="li" style="opacity:${S.lidas.has(a.chave)?.55:1}"`)).join('')}</div>`:`<div class="empty"><b>Nenhum alerta</b>Prazos e vencimentos aparecerão aqui.</div>`)}

/* ---------- calendário ---------- */
function calendario(){
  const base=S.cal||(()=>{const t=hoje();return new Date(t.getFullYear(),t.getMonth(),1)})();S.cal=base;
  const ano=base.getFullYear(),mes=base.getMonth(),ini=new Date(ano,mes,1).getDay(),nd=new Date(ano,mes+1,0).getDate();
  const ev=eventos(),mapa={};ev.forEach(e=>(mapa[e.d]=mapa[e.d]||[]).push(e));
  const hj=iso(hoje());let cel='';
  for(let i=0;i<ini;i++)cel+='<span></span>';
  for(let d=1;d<=nd;d++){const k=iso(new Date(ano,mes,d)),es=mapa[k]||[];
    cel+=`<button type="button" class="cd${k===hj?' hj':''}${k===S.calDia?' sel':''}" data-dia="${k}" aria-label="${d}${es.length?`, ${es.length} compromisso${es.length>1?'s':''}`:''}">${d}${es.length?`<i>${es.slice(0,3).map(e=>`<em class="${e.tom}"></em>`).join('')}</i>`:''}</button>`}
  const nomeMes=base.toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
  const dia=S.calDia&&pd(S.calDia)?.getMonth()===mes?S.calDia:null;
  const lista=dia?(mapa[dia]||[]):ev.filter(e=>{const x=pd(e.d);return x&&x.getMonth()===mes&&x.getFullYear()===ano}).sort((a,b)=>a.d.localeCompare(b.d));
  return`<div class="card cal"><h2>Calendário de compromissos<span class="acts"><button class="btn sm ic" type="button" data-mes="-1" aria-label="Mês anterior" title="Mês anterior">${ic('left')}</button> <button class="btn sm ic" type="button" data-mes="1" aria-label="Próximo mês" title="Próximo mês">${ic('right')}</button></span></h2>
  <div class="mes">${h(nomeMes)}</div>
  <div class="cg">${['D','S','T','Q','Q','S','S'].map(x=>`<b>${x}</b>`).join('')}${cel}</div>
  <div class="list" style="margin-top:10px">${lista.length?lista.slice(0,8).map(e=>`<button class="li" type="button" data-open="${e.ir[0]}:${h(e.ir[1])}"><span class="mk ${e.tom}"></span><div>${h(e.t)}</div><time>${fd(e.d)}</time></button>`).join(''):`<p style="color:var(--mute);margin:6px 0">${dia?'Nenhum compromisso neste dia.':'Nenhum compromisso neste mês.'}</p>`}</div></div>`}

function atividades(){const A=S.atividades;
  const verbo={criou:'cadastrou',editou:'atualizou',excluiu:'excluiu',registrou:'registrou cumprimento em',exemplo:'carregou os dados de exemplo',importou:'importou um backup com',limpou:'removeu os dados de exemplo'};
  return`<div class="card"><h2>Atividades recentes</h2>${A.length?`<div class="list">${A.slice(0,10).map(a=>`<div class="li" style="cursor:default"><span class="av" style="width:30px;height:30px;font-size:12px">${h(ini(S.nomes[a.quem]||'?'))}</span><div><b>${h(S.nomes[a.quem]||'Alguém')}</b> ${h(verbo[a.acao]||a.acao)} ${a.ent&&ENT[a.ent]?h(ENT[a.ent].sing.toLowerCase()):''}<small>${h(a.rotulo)}</small></div><time>${quando(a.quando)}</time></div>`).join('')}</div>`:'<p style="color:var(--mute)">Nenhuma atividade ainda.</p>'}</div>`}
const ini=n=>String(n||'?').trim().split(/\s+/).slice(0,2).map(p=>p[0]).join('').toUpperCase();

/* ---------- INÍCIO ---------- */
function contagemLic(){const c={'Vigente':0,'Próxima do vencimento':0,'Vencida':0,'Em renovação':0,'Em análise':0,'Pendente':0,'Sem vencimento':0};S.data.licencas.forEach(l=>c[stLic(l)]=(c[stLic(l)]||0)+1);return c}
function viewInicio(){
  const c=contagemLic(),A=alertas(),nome=(S.nomes[S.uid]||'').split(' ')[0];
  const hora=new Date().getHours(),saud=hora<12?'Bom dia':hora<18?'Boa tarde':'Boa noite';
  const vazio=!S.data.clientes.length&&!S.data.licencas.length;
  return`<style>
.hero{position:relative;border-radius:18px;overflow:hidden;background:var(--brand);min-height:clamp(260px,38vw,380px);display:flex;align-items:flex-end;margin-bottom:18px}
.hero [data-land]{position:absolute;inset:0}.hero [data-land] svg{width:100%;height:100%}
.hero .tx{position:relative;padding:clamp(18px,3vw,32px);color:#fff;width:100%;background:linear-gradient(0deg,#01274df0,#01274d00)}.hero h1{color:#fff}
.hero h1{font-size:clamp(28px,4vw,46px);line-height:1.05}
.hero p{margin:8px 0 0;color:#d4ead9;max-width:46em}
.hero .row{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}
.amb{display:flex;flex-direction:column;gap:8px;text-decoration:none;color:inherit;border-top:5px solid var(--leaf)}
.amb.o{border-top-color:var(--info)}.amb.e{border-top-color:var(--earth)}
.amb svg{width:26px;height:26px;color:var(--leaf)}.amb.o svg{color:var(--info)}.amb.e svg{color:var(--earth)}
.amb h3{font-size:18px}.amb p{margin:0;color:var(--mute);font-size:14px}
.cal .mes{font-weight:600;text-transform:capitalize;margin:-4px 0 8px}
.cg{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;text-align:center}
.cg>b{font-size:12px;color:var(--mute);font-weight:600}
.cd{aspect-ratio:1/0.9;border:1px solid transparent;border-radius:9px;background:var(--soft);cursor:pointer;font-size:14px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:0}
.cd.hj{border-color:var(--leaf);font-weight:700}.cd.sel{background:var(--navy);color:#fff}
.cd i{display:flex;gap:2px}.cd em{width:6px;height:6px;border-radius:50%;background:var(--leaf)}
.cd em.bad{background:var(--bad)}.cd em.warn{background:var(--warn)}.cd em.info{background:var(--info)}.cd em.earth{background:var(--earth)}
</style>
<section class="hero"><div data-land></div><div class="tx">
<h1>${h(saud)}${nome?', '+h(nome):''}.</h1>
<p>${A.length?`Há ${A.length} alerta${A.length>1?'s':''} de prazo exigindo atenção — ${A.filter(a=>a.tom==='bad').length} já vencido${A.filter(a=>a.tom==='bad').length===1?'':'s'}.`:'Nenhum prazo vencido ou próximo do vencimento. Tudo em dia.'}</p>
<div class="row"><a class="btn pri" href="#lic-painel">Dashboard Gestão ${ic('arrow')}</a>${S.canWrite?`<button class="btn" type="button" data-new="licencas">${ic('plus')}Nova licença</button>`:''}</div></div></section>
${vazio&&S.canWrite?exemploCard():''}
${atalhos()}
<div class="kpis" style="margin-bottom:16px">
${kpi('Licenças vigentes',c['Vigente'],'ok','licencas','Vigente')}${kpi('Próximas do vencimento',c['Próxima do vencimento'],'warn','licencas','Próxima do vencimento')}${kpi('Licenças vencidas',c['Vencida'],'bad','licencas','Vencida')}${kpi('Condicionantes atrasadas',S.data.condicionantes.filter(x=>stCond(x)==='Atrasada').length,'bad')}${kpi('Contratos a vencer',S.data.contratos.filter(x=>stCon(x)==='A vencer').length,'warn','contratos','A vencer')}${kpi('Clientes',S.data.clientes.length,'','clientes')}
</div>
${portais()}
<div class="grid g2">
<div class="card"><h2>Notificações</h2>${A.length?`<div class="list">${A.slice(0,7).map(itemAlerta).join('')}</div>${A.length>7?`<p style="margin:10px 0 0;color:var(--mute);font-size:13px">Mais ${A.length-7} no sino, no topo da página.</p>`:''}`:'<p style="color:var(--mute)">Nenhum alerta no momento.</p>'}</div>
${calendario()}
</div>
<div class="sec">${atividades()}</div>`}
/* ---------- PORTAIS DOS 3 AMBIENTES (animados) ---------- */
let portaisAnimados=false;
function portais(){
  const anim=portaisAnimados?'':' anim';
  if(!portaisAnimados)setTimeout(()=>portaisAnimados=true,1600);
  const L=[
   {c:'p-lic',href:'#lic-painel',t:'Licenciamento Ambiental',d:'Dashboard de gestão, técnicos, projetos, licenças e pagamentos.',n:`${S.data.licencas.length} licenças · ${S.data.projetos.length} projetos`,cena:`
     <circle class="sol" cx="168" cy="26" r="13" fill="#f3e6b0"/>
     <path d="M0 78 C40 58 80 70 120 60 S180 56 200 62 V110 H0Z" fill="#2f7a4c"/>
     <path d="M0 92 C50 80 110 94 200 84 V110 H0Z" fill="#3f9a5f"/>
     <path d="M70 110 C90 96 84 90 120 84 L132 85 C104 92 100 100 92 110Z" fill="#8fd0e0" opacity=".9"/>
     <g class="arv" style="--o:0s"><use href="#tree" x="14" y="46" width="18" height="36" fill="#1d4a33"/></g>
     <g class="arv" style="--o:.6s"><use href="#tree" x="30" y="40" width="22" height="44" fill="#1d4a33"/></g>
     <g class="arv" style="--o:1.1s"><use href="#tree" x="150" y="52" width="18" height="36" fill="#1d4a33"/></g>
     <g class="doc"><rect x="86" y="22" width="34" height="42" rx="4" fill="#f4f1e8"/><path d="M93 33h20M93 40h20M93 47h12" stroke="#9db8a6" stroke-width="2.4" stroke-linecap="round"/><circle cx="116" cy="58" r="10" fill="#3fae64"/><path class="check" d="M111 58l3.6 3.6 6.4-7" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></g>`},
   {c:'p-org',href:'#org-painel',t:'Órgão Público',d:'Análise de projetos, pareceres, processos e técnicos do órgão.',n:`${S.data.org_analises.length} análises · ${S.data.org_pareceres.length} pareceres`,cena:`
     <circle class="sol" cx="30" cy="24" r="11" fill="#f3e6b0" opacity=".85"/>
     <path d="M0 96 H200 V110 H0Z" fill="#2a5c79"/>
     <path d="M60 46 L100 26 L140 46Z" fill="#e8eef2"/>
     <rect x="60" y="46" width="80" height="6" fill="#d3dee6"/>
     <g fill="#e8eef2"><rect x="66" y="54" width="8" height="36"/><rect x="82" y="54" width="8" height="36"/><rect x="110" y="54" width="8" height="36"/><rect x="126" y="54" width="8" height="36"/></g>
     <rect x="94" y="64" width="12" height="26" rx="6" fill="#163b52"/>
     <rect x="56" y="90" width="88" height="6" fill="#d3dee6"/>
     <path d="M100 26 V8" stroke="#e8eef2" stroke-width="2"/>
     <path class="bandeira" d="M100 8 h18 l-4 5 l4 5 h-18Z" fill="#3fae64"/>`},
   {c:'p-emp',href:'#empresa-privada',t:'Empresa Privada',d:'Ambiente próprio para indústrias, comércio e serviços.',n:'Ambiente isolado · próxima etapa',cena:`
     <path d="M0 96 H200 V110 H0Z" fill="#6b4a2f"/>
     <rect x="36" y="40" width="40" height="56" fill="#efe4d6"/>
     <rect x="84" y="20" width="44" height="76" fill="#f6ede2"/>
     <path d="M134 96 V58 l16 -10 v10 l16 -10 v10 l16 -10 V96Z" fill="#e6d6c2"/>
     <rect x="170" y="30" width="7" height="22" fill="#d9c5ad"/>
     <circle class="fumaca" cx="173" cy="24" r="5" fill="#fff" opacity=".7"/>
     <circle class="fumaca f2" cx="173" cy="24" r="4" fill="#fff" opacity=".7"/>
     ${[[42,48],[58,48],[42,62],[58,62],[42,76],[58,76],[90,28],[106,28],[90,42],[106,42],[90,56],[106,56],[90,70],[106,70],[144,70],[160,70]].map(([x,y],i)=>`<rect class="jan" style="--o:${(i*0.37)%2.6}s" x="${x}" y="${y}" width="${x>140?10:12}" height="8" rx="1"/>`).join('')}`}];
  return`<style>
.portais-h{display:flex;align-items:baseline;gap:10px;margin:4px 0 12px}.portais-h h2{font-size:19px}.portais-h p{margin:0;color:var(--mute);font-size:14px}
.portais{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:16px;margin-bottom:18px}
.portal{position:relative;display:flex;flex-direction:column;border-radius:16px;overflow:hidden;background:var(--panel);border:1px solid var(--line);text-decoration:none;color:inherit;transition:transform .35s cubic-bezier(.2,.8,.2,1),box-shadow .35s,border-color .35s;isolation:isolate}
.portal.anim{animation:sobe .7s cubic-bezier(.2,.8,.2,1) both;animation-delay:var(--d)}
@keyframes sobe{from{opacity:0;transform:translateY(28px) scale(.97)}}
.portal .cena{aspect-ratio:200/110;position:relative;overflow:hidden}
.portal .cena svg{position:absolute;inset:0;width:100%;height:100%;transition:transform .6s cubic-bezier(.2,.8,.2,1)}
.p-lic .cena{background:linear-gradient(180deg,#0b3d23,#1f8a3a)}
.p-org .cena{background:linear-gradient(180deg,#01274d,#028486)}
.p-emp .cena{background:linear-gradient(180deg,#4a3220,#8f6440)}
.portal::after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 35%,#ffffff2e 50%,transparent 65%);transform:translateX(-120%);pointer-events:none;z-index:2}
.portal:hover,.portal:focus-visible{transform:translateY(-6px);box-shadow:0 18px 40px #0000003d}
.portal:hover::after,.portal:focus-visible::after{transform:translateX(120%);transition:transform .9s ease}
.portal:hover .cena svg{transform:scale(1.06)}
.p-lic:hover{border-color:#5dbb0b}.p-org:hover{border-color:var(--cyan)}.p-emp:hover{border-color:#c99a6e}
.portal .pt{padding:16px 18px 18px;display:flex;flex-direction:column;gap:6px;flex:1;border-top:4px solid #5dbb0b}
.p-org .pt{border-top-color:var(--cyan)}.p-emp .pt{border-top-color:#c99a6e}
.portal h3{font-size:clamp(19px,2vw,22px)}
.portal p{margin:0;color:var(--mute);font-size:14px}
.portal .n{font-size:13px;font-weight:600;color:var(--leaf)}
.p-org .n{color:var(--info)}.p-emp .n{color:var(--earth)}
.portal .ir{margin-top:auto}
.portal .ir i{font-style:normal;transition:transform .35s;display:inline-flex}
.portal:hover .ir i{transform:translateX(6px)}
.arv{transform-box:fill-box;transform-origin:50% 100%;animation:balanca 3.2s ease-in-out infinite;animation-delay:var(--o)}
@keyframes balanca{0%,100%{transform:rotate(-2.5deg)}50%{transform:rotate(2.5deg)}}
.doc{animation:flutua 3.6s ease-in-out infinite}
@keyframes flutua{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
.check{stroke-dasharray:16;animation:marca 3.6s ease-in-out infinite}
@keyframes marca{0%,15%{stroke-dashoffset:16}40%,100%{stroke-dashoffset:0}}
.sol{transform-box:fill-box;transform-origin:center;animation:brilha 4s ease-in-out infinite}
@keyframes brilha{0%,100%{transform:scale(1);opacity:.85}50%{transform:scale(1.12);opacity:1}}
.bandeira{transform-box:fill-box;transform-origin:0 50%;animation:tremula 1.4s ease-in-out infinite}
@keyframes tremula{0%,100%{transform:skewY(0) scaleX(1)}50%{transform:skewY(-8deg) scaleX(.9)}}
.jan{fill:#5a3d26;animation:acende 2.6s steps(1) infinite;animation-delay:var(--o)}
@keyframes acende{0%,100%{fill:#5a3d26}40%{fill:#f3d27a}}
.fumaca{animation:sobeFum 3s ease-out infinite}.fumaca.f2{animation-delay:1.5s}
@keyframes sobeFum{from{transform:translate(0,0);opacity:.7}to{transform:translate(8px,-22px);opacity:0}}
</style>
<div class="portais-h"><h2>Ambientes da plataforma</h2><p>Clique para entrar</p></div>
<nav class="portais" aria-label="Ambientes da plataforma">${L.map((p,i)=>`<a class="portal ${p.c}${anim}" href="${p.href}" data-r="${p.href.slice(1)}" style="--d:${i*.15}s"><div class="cena"><svg viewBox="0 0 200 110" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${p.cena}</svg></div><div class="pt"><span class="n">${h(p.n)}</span><h3>${h(p.t)}</h3><p>${h(p.d)}</p><span class="ir btn sm pri" style="align-self:flex-start;pointer-events:none">Acessar <i>${ic('arrow')}</i></span></div></a>`).join('')}</nav>`}
function kpi(l,v,tom,ent,filtro){return ent?`<a class="kpi ${tom}" href="#${rotaLista(ent)}" ${filtro?`data-filtro="${h(ent)}:${h(filtro)}"`:''}><span>${h(l)}</span><b>${v}</b></a>`:`<div class="kpi ${tom}"><span>${h(l)}</span><b>${v}</b></div>`}
function exemploCard(){return`<div class="card" style="margin-bottom:16px;display:flex;gap:16px;flex-wrap:wrap;align-items:center;background:var(--leafbg);border-color:transparent"><div style="flex:1 1 300px"><h2 style="margin:0 0 4px">Comece pelo primeiro cadastro</h2><p style="margin:0;color:var(--mute)">Cadastre um cliente, ou carregue dados de exemplo para ver o sistema funcionando. Os exemplos ficam marcados e podem ser removidos com um clique.</p></div><button class="btn pri" type="button" data-new="clientes">${ic('plus')}Cadastrar cliente</button><button class="btn azul" type="button" id="wiz2">${ic('arrow')}Assistente passo a passo</button><button class="btn" type="button" id="seed">${ic('up')}Carregar exemplos</button></div>`}

/* ---------- DASHBOARD GESTÃO (Licenciamento) ---------- */
function finResumo(){const hj=iso(hoje()),t=hoje(),mes=`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}`;const ab=S.data.financeiro.filter(f=>f.situacao==='Em aberto');
  const soma=L=>L.reduce((s,f)=>s+(+f.valor||0),0);const R=ab.filter(ehReceber),Pg=ab.filter(f=>!ehReceber(f));
  return{hoje:soma(R.filter(f=>f.vencimento===hj)),mes:soma(R.filter(f=>String(f.vencimento||'').startsWith(mes))),atraso:soma(R.filter(f=>f.vencimento&&f.vencimento<hj)),pagarMes:soma(Pg.filter(f=>String(f.vencimento||'').startsWith(mes))),pagarAtraso:soma(Pg.filter(f=>f.vencimento&&f.vencimento<hj)),mesNome:t.toLocaleDateString('pt-BR',{month:'long'}),R,Pg,mesKey:mes}}
const tile=(l,v,tom,sub)=>`<div class="kpi ${tom}"><span>${h(l)}</span><b style="font-size:clamp(20px,2.2vw,26px)">${brl(v)}</b>${sub?`<span>${h(sub)}</span>`:''}</div>`;
function resumoFin(){const f=finResumo();return`<div class="kpis" style="margin-bottom:14px">${tile('A receber hoje',f.hoje,'ok')}${tile('A receber em '+f.mesNome,f.mes,'ok')}${tile('Recebimentos atrasados',f.atraso,f.atraso?'bad':'')}${tile('A pagar em '+f.mesNome,f.pagarMes,'warn')}</div>`}
function proxPrazoLic(l){const C=S.data.condicionantes.filter(c=>c.licId===l.id&&!['Cumprida','Não aplicável'].includes(c.situacao)&&c.prazo).sort((a,b)=>a.prazo.localeCompare(b.prazo));return C[0]?C[0].prazo:null}
function estLic(l){const d=dias(l.vencimento);if(d==null)return null;if(d<0)return'vencida';if(d<=15)return'15';if(d<=30)return'30';return null}
function viewPainel(){
  const c=contagemLic(),temEx=ENTS.some(e=>S.data[e].some(r=>r.exemplo));
  const a15=S.data.licencas.filter(l=>estLic(l)==='15').length,a30=S.data.licencas.filter(l=>estLic(l)==='30').length,venc=S.data.licencas.filter(l=>estLic(l)==='vencida').length;
  const L=S.data.licencas.filter(l=>visivel('licencas',l)).sort((a,b)=>String(a.vencimento||'9').localeCompare(String(b.vencimento||'9'))).slice(0,8);
  const f=finResumo(),hj=iso(hoje());
  const rec=f.R.filter(x=>x.vencimento&&(x.vencimento<hj||String(x.vencimento).startsWith(f.mesKey))).sort((a,b)=>a.vencimento.localeCompare(b.vencimento)).slice(0,8);
  const ativos=S.data.projetos.filter(p=>visivel('projetos',p)&&!FIM_PROJ.includes(stProj(p)));const porTipo={};ativos.forEach(p=>porTipo[p.tipo]=(porTipo[p.tipo]||0)+1);
  const tops=Object.entries(porTipo).sort((a,b)=>b[1]-a[1]).slice(0,6),mx=Math.max(1,...tops.map(x=>x[1]));
  const prx=ativos.filter(p=>p.prazo).sort((a,b)=>a.prazo.localeCompare(b.prazo)).slice(0,6);
  return`<div class="head"><div><h1>Dashboard Gestão</h1><p>Licenciamento Ambiental · acompanhamento de licenças, pagamentos e projetos</p></div><div class="acts">${temEx&&S.canWrite?`<button class="btn dang" type="button" id="unseed">${ic('trash')}Remover exemplos</button>`:''}${S.canWrite?`<button class="btn" type="button" data-new="financeiro" data-preset="{&quot;tipo&quot;:&quot;A receber – cliente&quot;,&quot;situacao&quot;:&quot;Em aberto&quot;}">${ic('pay')}Novo lançamento</button><button class="btn pri" type="button" data-new="licencas">${ic('plus')}Nova licença</button>`:''}</div></div>
  ${!S.data.clientes.length&&S.canWrite?exemploCard():''}
  <div class="card"><h2>Acompanhamento de licenças<span class="acts"><a class="btn sm" href="#lic-licencas">Ver todas ${ic('arrow')}</a></span></h2>
  <div class="kpis" style="margin-bottom:14px">${kpi('Vigentes',c['Vigente'],'ok','licencas','Vigente')}${kpiN('Aviso de 30 dias',a30,'warn')}${kpiN('Aviso de 15 dias',a15,'bad')}${kpiN('Vencidas',venc,'bad')}${kpiN('Condicionantes atrasadas',S.data.condicionantes.filter(x=>stCond(x)==='Atrasada').length,'bad')}</div>
  ${L.length?`<table class="stack"><thead><tr><th>Empreendedor</th><th>Licença</th><th>Validade da licença</th><th>Condicionantes</th><th>Licença anexada</th><th>Próximo prazo</th><th>Situação</th></tr></thead><tbody>${L.map(l=>{const C=S.data.condicionantes.filter(x=>x.licId===l.id),pp=proxPrazoLic(l),d=dias(l.vencimento),dp=dias(pp);
    return`<tr class="click" data-open="licencas:${h(l.id)}" tabindex="0"><td><b>${h(nomeCli(cliDeEmp(l.empId)))}</b><small>${h(nomeEmp(l.empId))}</small></td><td>${h(rotLic(l))}<small>${h(l.orgao||'')}</small></td><td>${fd(l.vencimento)}${d!=null?`<small>${d<0?`vencida há ${-d} dias`:`em ${d} dias`}</small>`:''}</td><td>${C.length?`${C.filter(x=>x.situacao==='Cumprida').length}/${C.length} cumpridas`:'—'}${C.some(x=>stCond(x)==='Atrasada')?'<small style="color:var(--bad)">há atrasadas</small>':''}</td><td>${(l.arquivo||[]).length?`<span class="pill ok">Sim · ${l.arquivo.length}</span>`:'<span class="pill warn">Não</span>'}</td><td>${pp?`${fd(pp)}<small>${dp<0?`atrasado ${-dp} dias`:`em ${dp} dias`}</small>`:'—'}</td><td>${pill(stLic(l))}</td></tr>`}).join('')}</tbody></table>`:'<p style="color:var(--mute);margin:4px 0">Nenhuma licença cadastrada.</p>'}
  <p style="margin:12px 0 0;font-size:13px;color:var(--mute)">Avisos 30 e 15 dias antes do prazo de cada licença e condicionante, além do lembrete de renovação 120 dias antes. O envio por e-mail será configurado na etapa final.</p></div>
  ${papel()==='Técnico'?'':`<div class="card sec"><h2>Pagamentos de clientes e fornecedores<span class="acts"><a class="btn sm" href="#lic-financeiro">Ver todos ${ic('arrow')}</a></span></h2>
  <div class="kpis" style="margin-bottom:14px">${tile('A receber hoje',f.hoje,'ok')}${tile('A receber em '+f.mesNome,f.mes,'ok')}${tile('Recebimentos atrasados',f.atraso,f.atraso?'bad':'')}${tile('A pagar em '+f.mesNome,f.pagarMes,'warn',f.pagarAtraso?`${brl(f.pagarAtraso)} em atraso`:'')}</div>
  ${rec.length?`<table class="stack"><thead><tr><th>Cliente a receber</th><th>Referente a</th><th>Valor</th><th>Data</th><th>Situação</th></tr></thead><tbody>${rec.map(x=>`<tr class="click" data-open="financeiro:${h(x.id)}" tabindex="0"><td><b>${h(nomeCli(x.clienteId))}</b></td><td>${h(x.descricao||'')}</td><td><b>${brl(x.valor)}</b></td><td>${fd(x.vencimento)}</td><td>${pill(stFin(x))}</td></tr>`).join('')}</tbody></table>`:'<p style="color:var(--mute);margin:4px 0">Nenhum valor a receber neste mês.</p>'}</div>`}
  <div class="grid g2 sec">
  <div class="card"><h2>Projetos em andamento · ${ativos.length}<span class="acts"><a class="btn sm" href="#lic-projetos">Ver todos ${ic('arrow')}</a></span></h2><div class="bars">${tops.map(([t,v])=>`<a class="bar" href="#lic-proj-${slug(t)}" style="color:inherit;text-decoration:none"><span>${h(curto(t))}</span><i><em style="width:${v/mx*100}%;background:var(--leaf)"></em></i><b>${v}</b></a>`).join('')||'<p style="color:var(--mute)">Nenhum projeto em andamento.</p>'}</div></div>
  <div class="card"><h2>Próximas entregas de projetos</h2>${prx.length?`<div class="list">${prx.map(p=>{const d=dias(p.prazo);return`<button class="li" type="button" data-open="projetos:${h(p.id)}"><span class="mk ${TOM[stProj(p)]||''}"></span><div><b>${h(p.titulo)}</b><small>${h(curto(p.tipo||''))} · ${h(nomeTec(p.tecnicoId))}</small></div><time>${fd(p.prazo)}<br>${d<0?`${-d} dias atrás`:`em ${d} dias`}</time></button>`}).join('')}</div>`:'<p style="color:var(--mute)">Sem prazos de entrega cadastrados.</p>'}</div>
  </div>`}
const kpiN=(l,v,tom)=>`<div class="kpi ${v?tom:''}"><span>${h(l)}</span><b>${v}</b></div>`;
function mini(t,v,s,ent){return`<a class="kpi" href="#${rotaLista(ent)}"><span>${h(t)}</span><b>${v}</b><span>${h(s)}</span></a>`}

/* ---------- DASHBOARD GESTÃO (Órgão Público) ---------- */
function viewOrgPainel(){const An=S.data.org_analises,Pa=S.data.org_pareceres,Pr=S.data.org_gestao;const t=hoje(),mes=`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}`;
  const cont={};An.forEach(a=>{const s=stAnal(a);cont[s]=(cont[s]||0)+1});const tot=An.length||1;
  const cores={'Aguardando distribuição':'var(--warn)','Em análise':'var(--info)','Aguardando complementação':'var(--earth)','Prazo vencido':'var(--bad)','Analisado':'var(--leaf)','Arquivado':'var(--line)'};
  const prx=[...An.filter(a=>!['Analisado','Arquivado'].includes(a.situacao)&&a.prazo).map(a=>({e:'org_analises',r:a,t:`Análise ${a.protocolo}`,x:`${a.requerente||''} · ${a.tipoProjeto||''}`,s:stAnal(a)})),...Pr.filter(a=>!['Concluído','Arquivado'].includes(a.situacao)&&a.prazo).map(a=>({e:'org_gestao',r:a,t:`Protocolo ${a.protocolo}`,x:`${a.tipo||''} · ${a.interessado||''}`,s:stProc(a)}))].sort((a,b)=>a.r.prazo.localeCompare(b.r.prazo)).slice(0,8);
  const conc={};Pa.forEach(p=>conc[p.conclusao||'—']=(conc[p.conclusao||'—']||0)+1);
  return`<div class="head"><div><h1>Dashboard Gestão</h1><p>Órgão Público · análises, pareceres e processos</p></div><div class="acts">${S.canWrite?`<button class="btn" type="button" data-new="org_gestao">${ic('plus')}Novo processo</button><button class="btn pri" type="button" data-new="org_analises">${ic('plus')}Nova análise</button>`:''}</div></div>
  <div class="kpis" style="margin-bottom:16px">${kpi('Análises em andamento',An.filter(a=>!['Analisado','Arquivado'].includes(a.situacao)).length,'','org_analises')}${kpiN('Prazos vencidos',An.filter(a=>stAnal(a)==='Prazo vencido').length+Pr.filter(a=>stProc(a)==='Prazo vencido').length,'bad')}${kpiN('Aguardando complementação',An.filter(a=>a.situacao==='Aguardando complementação').length,'warn')}${kpiN('Pareceres no mês',Pa.filter(p=>String(p.data||'').startsWith(mes)).length,'ok')}${kpi('Processos abertos',Pr.filter(a=>!['Concluído','Arquivado'].includes(a.situacao)).length,'','org_gestao')}${kpi('Técnicos',S.data.org_tecnicos.length,'','org_tecnicos')}</div>
  <div class="grid g2"><div class="card"><h2>Análises por situação</h2><div class="bars">${Object.entries(cont).map(([k,v])=>`<div class="bar"><span>${h(k)}</span><i><em style="width:${v/tot*100}%;background:${cores[k]||'var(--mute)'}"></em></i><b>${v}</b></div>`).join('')||'<p style="color:var(--mute)">Nenhuma análise cadastrada.</p>'}</div>
  <h2 style="margin-top:20px">Pareceres por conclusão</h2><div class="bars">${Object.entries(conc).map(([k,v])=>`<div class="bar"><span>${h(k)}</span><i><em style="width:${v/(Pa.length||1)*100}%;background:${{'Favorável':'var(--leaf)','Favorável com condicionantes':'var(--earth)','Desfavorável':'var(--bad)'}[k]||'var(--warn)'}"></em></i><b>${v}</b></div>`).join('')||'<p style="color:var(--mute)">Nenhum parecer emitido.</p>'}</div></div>
  <div class="card"><h2>Próximos prazos</h2>${prx.length?`<div class="list">${prx.map(x=>{const d=dias(x.r.prazo);return`<button class="li" type="button" data-open="${x.e}:${h(x.r.id)}"><span class="mk ${TOM[x.s]||''}"></span><div><b>${h(x.t)}</b><small>${h(x.x)}</small></div><time>${fd(x.r.prazo)}<br>${d<0?`${-d} dias atrás`:`em ${d} dias`}</time></button>`}).join('')}</div>`:'<p style="color:var(--mute)">Sem prazos em aberto.</p>'}</div></div>
  <p style="margin:16px 0 0;font-size:13px;color:var(--mute)">Os dados do Órgão Público ficam num espaço próprio, separados dos cadastros do Licenciamento Ambiental. Campos iniciais propostos — ajustáveis.</p>`}

/* ---------- CADASTRO DO TÉCNICO E PROJETO ---------- */
function viewTecProj(aba){const tabs=`<div class="chips" style="margin-bottom:14px"><a class="chip" href="#lic-tecnicos" aria-pressed="${aba==='tec'}">Técnicos · ${S.data.tecnicos.length}</a><a class="chip" href="#lic-projetos" aria-pressed="${aba==='proj'}">Projetos · ${S.data.projetos.length}</a></div>`;
  return aba==='tec'?viewLista('tecnicos',{titulo:'Cadastro do técnico e projeto',topo:tabs}):viewLista('projetos',{titulo:'Cadastro do técnico e projeto',topo:tabs,key:'proj-todos'})}

/* ---------- AMBIENTES FUTUROS ---------- */
function viewAmb(k){const o=k==='org';
  return`<div class="head"><div><h1>${o?'Órgão Público':'Empresa Privada'}</h1><p>Ambiente com painel, cadastros e documentos próprios.</p></div></div>
  <div class="card" style="border-top:5px solid ${o?'var(--info)':'var(--earth)'}"><h2>Ambiente reservado</h2>
  <p style="margin:0 0 10px">Este ambiente já está separado na estrutura do sistema: seus dados ficam num espaço próprio (<code>amb/${k}</code>), sem acesso aos cadastros do Licenciamento Ambiental.</p>
  <p style="margin:0;color:var(--mute)">As funcionalidades serão adicionadas na próxima etapa, assim que a especificação deste ambiente for definida — sem reconstruir os módulos existentes.</p></div>`}

/* ---------- LISTAS ---------- */
const COLS={
 clientes:{cols:[['Cliente',r=>`<b>${h(r.nome)}</b><small>${h(r.fantasia||r.tipo||'')}</small>`],['CPF / CNPJ',r=>h(r.doc||'—')],['Município',r=>h([r.municipio,r.uf].filter(Boolean).join(' / ')||'—')],['Empreendimentos',r=>S.data.empreendimentos.filter(e=>e.clienteId===r.id).length],['Contato',r=>`${h(r.tel||r.whats||'—')}<small>${h(r.email||'')}</small>`]],
   filtro:r=>r.tipo,ops:['Pessoa Jurídica','Pessoa Física'],busca:r=>[r.nome,r.fantasia,r.doc,r.municipio,r.email]},
 empreendimentos:{cols:[['Empreendimento',r=>`<b>${h(r.nome)}</b><small>${h(r.atividade||'')}</small>`],['Cliente',r=>h(nomeCli(r.clienteId))],['Município',r=>h([r.municipio,r.uf].filter(Boolean).join(' / ')||'—')],['Porte',r=>h(r.porte||'—')],['Licenças',r=>S.data.licencas.filter(l=>l.empId===r.id).length]],
   filtro:r=>r.porte,ops:['Mínimo','Pequeno','Médio','Grande','Excepcional'],busca:r=>[r.nome,r.atividade,r.cnae,nomeCli(r.clienteId),r.municipio,r.car,r.matricula]},
 tecnicos:{cols:[['Técnico',r=>`<b>${h(r.nome)}</b><small>${h(r.profissao||r.formacao||'')}</small>`],['Registro',r=>h([r.conselho,r.registro].filter(Boolean).join(' ')||'—')],['Especialidade',r=>h(r.especialidade||'—')],['Empreendimentos',r=>S.data.empreendimentos.filter(e=>e.rtPrincipal===r.id||(e.rtAux||[]).includes(r.id)).length],['Situação',r=>r.situacao?pill(r.situacao):'—']],
   filtro:r=>r.situacao,ops:['Ativo','Inativo','Suspenso'],busca:r=>[r.nome,r.cpf,r.registro,r.profissao,r.especialidade]},
 licencas:{cols:[['Licença',r=>`<b>${h(rotLic(r))}</b><small>${h(r.orgao||'')}${r.processo?' · Proc. '+h(r.processo):''}</small>`],['Empreendimento',r=>`${h(nomeEmp(r.empId))}<small>${h(nomeCli(cliDeEmp(r.empId)))}</small>`],['Vencimento',r=>{const d=dias(r.vencimento);return r.vencimento?`${fd(r.vencimento)}<small>${d<0?`há ${-d} dias`:`em ${d} dias`}</small>`:'—'}],['Condicionantes',r=>{const C=S.data.condicionantes.filter(c=>c.licId===r.id);const a=C.filter(c=>stCond(c)==='Atrasada').length;return C.length?`${C.filter(c=>c.situacao==='Cumprida').length}/${C.length} cumpridas${a?`<small style="color:var(--bad)">${a} atrasada${a>1?'s':''}</small>`:''}`:'—'}],['Situação',r=>pill(stLic(r))]],
   filtro:stLic,ops:['Vigente','Próxima do vencimento','Vencida','Em renovação','Em análise','Pendente'],busca:r=>[r.numero,r.tipo,r.orgao,r.processo,nomeEmp(r.empId),nomeCli(cliDeEmp(r.empId))],ordem:(a,b)=>String(a.vencimento||'9').localeCompare(String(b.vencimento||'9'))},
 pgrs:{cols:[['Empreendimento',r=>`<b>${h(nomeEmp(r.empId))}</b><small>${h(nomeCli(cliDeEmp(r.empId)))}</small>`],['Resíduos',r=>S.data.residuos.filter(x=>x.pgrsId===r.id).length],['Última revisão',r=>fd(r.revisao||r.elaboracao)],['Próxima revisão',r=>fd(r.proxima)],['Situação',r=>pill(stPg(r))]],
   filtro:stPg,ops:['Vigente','Revisão próxima','Revisão vencida','Pendente','Necessita atualização'],busca:r=>[nomeEmp(r.empId),nomeCli(cliDeEmp(r.empId))]},
 contratos:{cols:[['Contrato',r=>`<b>Nº ${h(r.numero)}</b><small>${h(r.servico||'')}</small>`],['Cliente',r=>`${h(nomeCli(r.clienteId))}<small>${r.empId?h(nomeEmp(r.empId)):''}</small>`],['Valor',r=>brl(r.valor)],['Vigência',r=>`${fd(r.inicio)} a ${fd(r.termino)}`],['Situação',r=>pill(stCon(r))]],
   filtro:stCon,ops:['Ativo','A vencer','Vencido','Em negociação','Suspenso','Encerrado'],busca:r=>[r.numero,r.servico,nomeCli(r.clienteId),nomeEmp(r.empId)],ordem:(a,b)=>String(a.termino||'9').localeCompare(String(b.termino||'9'))},
 projetos:{cols:[['Projeto',r=>`<b>${h(r.titulo)}</b><small>${h(curto(r.tipo||''))}</small>`],['Cliente',r=>`${h(nomeCli(r.clienteId||cliDeEmp(r.empId)))}<small>${r.empId?h(nomeEmp(r.empId)):''}</small>`],['Técnico',r=>`${h(r.tecnicoId?nomeTec(r.tecnicoId):'—')}<small>${r.art?'ART '+h(r.art):''}</small>`],['Cidade',r=>h([r.cidade,r.uf].filter(Boolean).join(' / ')||'—')],['Prazo',r=>{const d=dias(r.prazo);return r.prazo?`${fd(r.prazo)}<small>${d<0?`há ${-d} dias`:`em ${d} dias`}</small>`:'—'}],['Documentos',r=>{const[n,t]=progChk(r);return`<span class="pill ${n===t?'ok':n/t>=.5?'info':'warn'}">${n}/${t}</span>`}],['Situação',r=>pill(stProj(r))]],
   filtro:stProj,ops:[...SIT_PROJ.slice(0,6),'Atrasado','Suspenso'],busca:r=>[r.titulo,r.tipo,r.art,r.atividade,r.cidade,nomeCli(r.clienteId),nomeTec(r.tecnicoId)],ordem:(a,b)=>String(a.prazo||'9').localeCompare(String(b.prazo||'9'))},
 financeiro:{cols:[['Lançamento',r=>`<b>${h(r.descricao)}</b><small>${h(r.tipo||'')}</small>`],['Cliente / fornecedor',r=>h(ehReceber(r)?nomeCli(r.clienteId):(r.fornecedor||'—'))],['Valor',r=>`<b style="color:${ehReceber(r)?'var(--leaf)':'var(--earth)'}">${ehReceber(r)?'':'− '}${brl(r.valor)}</b>`],['Data',r=>{const d=dias(r.vencimento);return`${fd(r.vencimento)}${r.situacao==='Em aberto'&&d!=null?`<small>${d<0?`há ${-d} dias`:d===0?'hoje':`em ${d} dias`}</small>`:''}`}],['Situação',r=>pill(stFin(r))]],
   filtro:stFin,ops:['Em aberto','Vence hoje','Atrasado','Quitado','Cancelado'],busca:r=>[r.descricao,r.fornecedor,nomeCli(r.clienteId),r.tipo],ordem:(a,b)=>String(a.vencimento||'9').localeCompare(String(b.vencimento||'9'))},
 org_tecnicos:{cols:[['Técnico',r=>`<b>${h(r.nome)}</b><small>${h(r.cargo||r.profissao||'')}</small>`],['Matrícula',r=>h(r.matricula||'—')],['Setor',r=>h(r.setor||'—')],['Registro',r=>h([r.conselho,r.registro].filter(Boolean).join(' ')||'—')],['Situação',r=>r.situacao?pill(r.situacao):'—']],
   filtro:r=>r.situacao,ops:['Ativo','Inativo','Afastado'],busca:r=>[r.nome,r.matricula,r.cargo,r.setor,r.registro]},
 org_gestao:{cols:[['Protocolo',r=>`<b>${h(r.protocolo)}</b><small>${h(r.tipo||'')}</small>`],['Interessado',r=>`${h(r.interessado||'—')}<small>${h(r.assunto||'')}</small>`],['Responsável',r=>h(r.responsavel?refNome('org_tecnicos',r.responsavel):'—')],['Prazo',r=>fd(r.prazo)],['Situação',r=>pill(stProc(r))]],
   filtro:stProc,ops:['Aberto','Em andamento','Aguardando interessado','Prazo vencido','Concluído','Arquivado'],busca:r=>[r.protocolo,r.interessado,r.assunto,r.tipo,r.doc],ordem:(a,b)=>String(a.prazo||'9').localeCompare(String(b.prazo||'9'))},
 org_analises:{cols:[['Protocolo',r=>`<b>${h(r.protocolo)}</b><small>${r.processo?'Proc. '+h(r.processo):''}</small>`],['Requerente',r=>`${h(r.requerente||'—')}<small>${h(r.empreendimento||'')}</small>`],['Tipo de projeto',r=>h(curto(r.tipoProjeto||'—'))],['Analista',r=>h(r.analista?refNome('org_tecnicos',r.analista):'—')],['Prazo',r=>fd(r.prazo)],['Situação',r=>pill(stAnal(r))]],
   filtro:stAnal,ops:['Aguardando distribuição','Em análise','Aguardando complementação','Prazo vencido','Analisado','Arquivado'],busca:r=>[r.protocolo,r.processo,r.requerente,r.tipoProjeto,r.empreendimento,r.municipio],ordem:(a,b)=>String(a.prazo||'9').localeCompare(String(b.prazo||'9'))},
 org_pareceres:{cols:[['Parecer',r=>`<b>Nº ${h(r.numero)}</b><small>${h(r.tipo||'')}</small>`],['Análise',r=>{const a=by('org_analises',r.analiseId);return a?`${h(a.protocolo)}<small>${h(a.requerente||'')}</small>`:'—'}],['Técnico',r=>h(r.tecnicoId?refNome('org_tecnicos',r.tecnicoId):'—')],['Data',r=>fd(r.data)],['Conclusão',r=>r.conclusao?pill(r.conclusao):'—']],
   filtro:r=>r.conclusao,ops:['Favorável','Favorável com condicionantes','Desfavorável','Inconclusivo – solicitar complementação'],busca:r=>[r.numero,r.resumo,by('org_analises',r.analiseId)?.protocolo,by('org_analises',r.analiseId)?.requerente],ordem:(a,b)=>String(b.data||'').localeCompare(String(a.data||''))}
};
const SORT={'Vencimento':r=>r.vencimento||'','Prazo':r=>r.prazo||'','Data':r=>r.data||r.vencimento||'','Valor':r=>+r.valor||0,'Vigência':r=>r.termino||'','Próxima revisão':r=>r.proxima||'','Última revisão':r=>r.revisao||r.elaboracao||''};
const FILTRO_DATA={licencas:['vencimento','Vencimento'],projetos:['prazo','Prazo'],contratos:['termino','Término'],financeiro:['vencimento','Vencimento'],pgrs:['proxima','Próxima revisão'],org_analises:['prazo','Prazo'],org_gestao:['prazo','Prazo'],org_pareceres:['data','Data']};
const FILTRO_TEC={licencas:['tecnicoId','tecnicos'],projetos:['tecnicoId','tecnicos'],contratos:['responsavel','tecnicos'],pgrs:['responsavel','tecnicos'],empreendimentos:['rtPrincipal','tecnicos'],org_analises:['analista','org_tecnicos'],org_gestao:['responsavel','org_tecnicos'],org_pareceres:['tecnicoId','org_tecnicos']};
function viewLista(ent,o={}){const E=ENT[ent],C=COLS[ent];if(!E||!C)return viewInicio();
  const key=o.key||ent;const u=S.ui[key]=S.ui[key]||{q:'',f:'Todos'};
  const q=u.q.trim().toLowerCase();const base=S.data[ent].filter(r=>(!o.tipo||r.tipo===o.tipo)&&visivel(ent,r));
  const df=FILTRO_DATA[ent],tf=FILTRO_TEC[ent];
  let L=base.filter(r=>(u.f==='Todos'||C.filtro(r)===u.f)&&(!q||C.busca(r).join(' ').toLowerCase().includes(q))&&(!df||((!u.de||String(r[df[0]]||'')>=u.de)&&(!u.ate||(r[df[0]]&&r[df[0]]<=u.ate))))&&(!tf||!u.tec||r[tf[0]]===u.tec||(tf[0]==='rtPrincipal'&&(r.rtAux||[]).includes(u.tec))));
  if(u.ord&&C.cols[u.ord.i]){const c=C.cols[u.ord.i],fn=SORT[c[0]]||(r=>textoPlano(c[1](r)).toLowerCase());L.sort((a,b)=>{const x=fn(a),y=fn(b);if(x===''&&y!=='')return 1;if(y===''&&x!=='')return -1;return(x>y?1:x<y?-1:0)*u.ord.d})}
  else L=L.sort(C.ordem||((a,b)=>String(E.rot(a)||'').localeCompare(String(E.rot(b)||''),'pt-BR')));
  S.ultima={ent,key,titulo:o.titulo||E.plural,L};
  const cont={};base.forEach(r=>{const k=C.filtro(r);cont[k]=(cont[k]||0)+1});
  const pre=o.preset?` data-preset="${h(JSON.stringify(o.preset))}"`:'';
  const lote=S.canWrite&&LOTE[ent];const sel=S.sel[key]=S.sel[key]||new Set();const ids=new Set(L.map(r=>r.id));[...sel].forEach(x=>{if(!ids.has(x))sel.delete(x)});
  const todos=L.length&&L.every(r=>sel.has(r.id));const filtrando=u.de||u.ate||u.tec||u.f!=='Todos'||q;
  return`<div class="head"><div>${o.tipo?'<p style="margin:0 0 4px">Projetos</p>':''}<h1>${h(o.titulo||E.plural)}</h1><p>${filtrando?`${L.length} de `:''}${base.length} registro${base.length===1?'':'s'}</p></div><div class="acts"><button class="btn" type="button" data-exp="xlsx" title="Exportar a lista filtrada para Excel">${ic('xls')}Excel</button><button class="btn" type="button" data-exp="pdf" title="Exportar a lista filtrada em PDF">${ic('pdf')}PDF</button>${S.canWrite?`<button class="btn pri" type="button" data-new="${ent}"${pre}>${ic('plus')}${h(E.novo||'Novo '+E.sing.toLowerCase())}</button>`:''}</div></div>
  ${o.topo||''}
  <div class="tools"><input type="search" id="q_${key}" data-busca="${key}" placeholder="Buscar nesta lista…" value="${h(u.q)}" aria-label="Buscar nesta lista">
  ${df||tf?`<div class="fdat">${df?`<label>${h(df[1])} de <input type="date" id="de_${key}" data-flt="${key}:de" value="${h(u.de||'')}"></label><label>até <input type="date" id="ate_${key}" data-flt="${key}:ate" value="${h(u.ate||'')}"></label>`:''}${tf?`<select id="tec_${key}" data-flt="${key}:tec" aria-label="Filtrar por técnico"><option value="">Todos os técnicos</option>${refOpts(tf[1]).map(x=>`<option value="${h(x.v)}"${x.v===u.tec?' selected':''}>${h(x.l)}</option>`).join('')}</select>`:''}${u.de||u.ate||u.tec?`<button class="btn sm" type="button" data-limpaflt="${key}">${ic('x')}Limpar filtros</button>`:''}</div>`:''}</div>
  <div class="chips" style="margin:-4px 0 14px">${['Todos',...C.ops].map(op=>`<button type="button" class="chip" data-chip="${key}" data-v="${h(op)}" aria-pressed="${u.f===op}">${h(op)}${op!=='Todos'&&cont[op]?` · ${cont[op]}`:''}</button>`).join('')}</div>
  ${lote?barraLote(key,LOTE[ent]):''}
  <div class="card" style="padding:6px 10px">${L.length?`<table class="stack"><thead><tr>${lote?`<th class="cx"><input type="checkbox" data-selall="${key}" aria-label="Selecionar todos"${todos?' checked':''}></th>`:''}${C.cols.map((c,i)=>`<th><button type="button" class="th" data-ord="${key}:${i}" title="Ordenar por ${h(c[0])}">${h(c[0])}${u.ord&&u.ord.i===i?(u.ord.d>0?' ▲':' ▼'):''}</button></th>`).join('')}</tr></thead><tbody>${L.map(r=>`<tr class="click" data-open="${ent}:${h(r.id)}" tabindex="0">${lote?`<td class="cx"><input type="checkbox" data-sel="${key}" value="${h(r.id)}" aria-label="Selecionar"${sel.has(r.id)?' checked':''}></td>`:''}${C.cols.map(c=>`<td>${c[1](r)}</td>`).join('')}</tr>`).join('')}</tbody></table>`:
  `<div class="empty"><b>${base.length?'Nada encontrado':'Nenhum registro ainda'}</b>${base.length?'Ajuste a busca ou os filtros.':ent==='empreendimentos'&&!S.data.clientes.length?'Cadastre um cliente primeiro.':'Use o botão acima para cadastrar.'}</div>`}</div>`}

/* ---------- DOCUMENTOS ---------- */
function todosAnexos(){const R=[];
  const add=(ent,r,k,cat,orig)=>(r[k]||[]).forEach(f=>R.push({f,cat,orig,ir:[ent,r.id],data:r.data||r.emissao||r.assinatura||r.elaboracao||'',cli:r.clienteId||cliDeEmp(r.empId)}));
  S.data.documentos.forEach(r=>add('documentos',r,'arquivo',r.categoria||'Outros',r.titulo));
  S.data.licencas.forEach(r=>add('licencas',r,'arquivo','Licenças',rotLic(r)));
  S.data.condicionantes.forEach(c=>{const l=by('licencas',c.licId);if(l)add('licencas',{...c,id:l.id,empId:l.empId},'comprovante','Licenças',`Comprovante · ${rotLic(l)}`)});
  S.data.contratos.forEach(r=>add('contratos',r,'arquivo','Contratos',`Contrato nº ${r.numero}`));
  S.data.pgrs.forEach(r=>add('pgrs',r,'arquivo','PGRS',`PGRS · ${nomeEmp(r.empId)}`));
  S.data.residuos.forEach(x=>{const p=by('pgrs',x.pgrsId);if(p)add('pgrs',{...x,id:p.id,empId:p.empId},'anexos','PGRS',`${x.tipo} · PGRS ${nomeEmp(p.empId)}`)});
  S.data.movimentacoes.forEach(x=>{const p=by('pgrs',x.pgrsId);if(p)add('pgrs',{...x,id:p.id,empId:p.empId},'anexos','PGRS',`Movimentação ${fd(x.data)} · ${nomeEmp(p.empId)}`)});
  S.data.tecnicos.forEach(r=>add('tecnicos',r,'anexos','ART',r.nome));
  S.data.projetos.forEach(r=>{add('projetos',r,'arquivos','Projetos',r.titulo);add('projetos',r,'kml','Projetos',`KML · ${r.titulo}`)});
  S.data.financeiro.forEach(r=>add('financeiro',{...r,data:r.dataPag||r.vencimento},'comprovante','Financeiro',r.descricao));
  return R}
function viewDocs(){const u=S.ui.docs=S.ui.docs||{q:'',f:'Todos',aba:'cad'};const q=u.q.trim().toLowerCase();
  const D=S.data.documentos.filter(r=>(u.f==='Todos'||r.categoria===u.f)&&(!q||[r.titulo,r.categoria,nomeCli(r.clienteId),nomeEmp(r.empId),r.obs].join(' ').toLowerCase().includes(q))).sort((a,b)=>String(b.data||'').localeCompare(String(a.data||'')));
  const T=todosAnexos(),A=T.filter(x=>(u.f==='Todos'||x.cat===u.f)&&(!q||[x.f.nome,x.orig,x.cat,nomeCli(x.cli)].join(' ').toLowerCase().includes(q)));
  const cont={};(u.aba==='cad'?S.data.documentos.map(r=>r.categoria):T.map(x=>x.cat)).forEach(k=>cont[k]=(cont[k]||0)+1);
  return`<div class="head"><div><h1>Gestão documental</h1><p>${S.data.documentos.length} documentos cadastrados · ${T.length} arquivos em todo o módulo</p></div><div class="acts">${S.canWrite?`<button class="btn pri" type="button" data-new="documentos">${ic('plus')}Novo documento</button>`:''}</div></div>
  <div class="chips" style="margin-bottom:12px"><button type="button" class="chip" data-aba="cad" aria-pressed="${u.aba==='cad'}">Documentos cadastrados</button><button type="button" class="chip" data-aba="arq" aria-pressed="${u.aba==='arq'}">Todos os arquivos do módulo</button></div>
  <div class="tools"><input type="search" id="q_docs" data-busca="docs" placeholder="Buscar por título, cliente, arquivo…" value="${h(u.q)}" aria-label="Buscar documentos">
  <div class="chips">${['Todos',...CATS].map(o=>`<button type="button" class="chip" data-chip="docs" data-v="${h(o)}" aria-pressed="${u.f===o}">${h(o)}${o!=='Todos'&&cont[o]?` · ${cont[o]}`:''}</button>`).join('')}</div></div>
  <div class="card" style="padding:6px 10px">${u.aba==='cad'?(D.length?`<table class="stack"><thead><tr><th>Documento</th><th>Categoria</th><th>Cliente / empreendimento</th><th>Data</th><th>Validade</th><th>Arquivos</th></tr></thead><tbody>${D.map(r=>{const d=dias(r.validade);return`<tr class="click" data-open="documentos:${h(r.id)}" tabindex="0"><td><b>${h(r.titulo)}</b></td><td>${h(r.categoria||'—')}</td><td>${h(r.clienteId?nomeCli(r.clienteId):r.empId?nomeCli(cliDeEmp(r.empId)):'—')}<small>${r.empId?h(nomeEmp(r.empId)):''}</small></td><td>${fd(r.data)}</td><td>${r.validade?`${fd(r.validade)}${d<0?' '+pill('Vencido'):d<=30?' '+pill('A vencer'):''}`:'—'}</td><td>${(r.arquivo||[]).length||'—'}</td></tr>`}).join('')}</tbody></table>`:'<div class="empty"><b>Nenhum documento</b>Cadastre laudos, relatórios, fotografias e documentos do cliente ou do imóvel.</div>')
  :(A.length?`<table class="stack"><thead><tr><th>Arquivo</th><th>Categoria</th><th>Origem</th><th>Cliente</th><th>Tamanho</th></tr></thead><tbody>${A.map(x=>`<tr><td>${linkArq(x.f)}</td><td>${h(x.cat)}</td><td><button type="button" class="back" style="margin:0;color:var(--leaf)" data-open="${x.ir[0]}:${h(x.ir[1])}">${h(x.orig)}</button></td><td>${h(x.cli?nomeCli(x.cli):'—')}</td><td>${x.f.tam?tamanho(x.f.tam):'—'}</td></tr>`).join('')}</tbody></table>`:'<div class="empty"><b>Nenhum arquivo</b>Arquivos anexados em licenças, contratos, PGRS, condicionantes e técnicos aparecem aqui.</div>')}</div>`}
function linkArq(f){return`<a class="file" href="/_blob/${encodeURIComponent(f.id)}" target="_blank" rel="noopener"><svg><use href="#i-clip"/></svg><span>${h(f.nome||'arquivo')}</span></a>`}

/* ---------- DETALHE ---------- */
function kv(ent,r){const E=ENT[ent];let html='',sec='';
  for(const f of E.campos){if(f.t==='files')continue;
    if(f.sec&&f.sec!==sec){if(sec)html+='</dl></div>';sec=f.sec;html+=`<div class="card sec"><h2>${h(sec)}</h2><dl class="kv">`}
    else if(!sec){sec='Dados';html+=`<div class="card sec"><dl class="kv">`}
    html+=`<div class="${f.w?'w2':''}"><dt>${h(f.l)}</dt><dd>${valor(f,r[f.k],r)}</dd></div>`}
  if(sec)html+='</dl></div>';
  const fs=E.campos.filter(f=>f.t==='files'&&(r[f.k]||[]).length);
  if(fs.length)html+=`<div class="card sec"><h2>Arquivos</h2>${fs.map(f=>`<p style="margin:0 0 6px;font-size:13px;color:var(--mute)">${h(f.l)}</p><div class="files" style="margin-bottom:12px">${r[f.k].map(linkArq).join('')}</div>`).join('')}</div>`;
  return html}
function refNome(ref,id){if(ref==='empreendimentos')return nomeEmp(id);const x=by(ref,id);return x?ENT[ref].rot(x):'—'}
function valor(f,v,r){if(v==null||v===''||(Array.isArray(v)&&!v.length))return'—';
  if(f.t==='date')return fd(v);
  if(f.t==='ref')return`<button type="button" class="back" style="margin:0;padding:0;color:var(--leaf);font-weight:600" data-open="${f.ref}:${h(v)}">${h(refNome(f.ref,v))}</button>`;
  if(f.t==='refs')return v.map(id=>h(refNome(f.ref,id))).join(', ');
  if(f.t==='multi')return h(v.join(', '));
  if(f.k==='valor')return brl(v);
  if(f.t==='num'){const un=['areaTotal','areaConstr','areaAtiv'].includes(f.k)?' '+(r.unArea||'m²'):f.k==='areaVol'?' '+(r.unAV||''):'';return num(v)+h(un)}
  if(f.t==='email')return`${h(v)}`;
  if(f.k==='lng'&&r.lat){const la=parseFloat(String(r.lat).replace(',','.')),lo=parseFloat(String(v).replace(',','.'));if(!isNaN(la)&&!isNaN(lo))return`${h(v)} · <a href="https://www.google.com/maps?q=${la},${lo}" target="_blank" rel="noopener">abrir no mapa</a>`}
  return h(v).replace(/\n/g,'<br>')}

function viewDetalhe(){const{ent,id}=S.detalhe,E=ENT[ent],r=by(ent,id);
  if(!r)return`<button class="btn sm voltar" type="button" data-voltar>${ic('back')}Voltar</button><div class="card empty"><b>Registro não encontrado</b>Ele pode ter sido excluído.</div>`;
  const st=ent==='licencas'?stLic(r):ent==='contratos'?stCon(r):ent==='pgrs'?stPg(r):ent==='projetos'?stProj(r):ent==='financeiro'?stFin(r):ent==='org_analises'?stAnal(r):ent==='org_gestao'?stProc(r):ent==='org_pareceres'?r.conclusao:['tecnicos','org_tecnicos'].includes(ent)?r.situacao:null;
  const sub=ent==='licencas'?`${nomeEmp(r.empId)} · ${nomeCli(cliDeEmp(r.empId))}`:ent==='empreendimentos'?nomeCli(r.clienteId):ent==='contratos'?nomeCli(r.clienteId):ent==='pgrs'?nomeCli(cliDeEmp(r.empId)):ent==='clientes'?[r.tipo,r.doc].filter(Boolean).join(' · '):ent==='tecnicos'?[r.profissao,r.conselho&&r.registro?`${r.conselho} ${r.registro}`:''].filter(Boolean).join(' · '):ent==='projetos'?[curto(r.tipo||''),nomeCli(r.clienteId||cliDeEmp(r.empId))].join(' · '):ent==='financeiro'?[r.tipo,ehReceber(r)?nomeCli(r.clienteId):r.fornecedor].filter(Boolean).join(' · '):ent==='org_analises'?[r.requerente,curto(r.tipoProjeto||'')].filter(Boolean).join(' · '):ent==='org_gestao'?[r.tipo,r.interessado].filter(Boolean).join(' · '):ent==='org_tecnicos'?[r.cargo,r.setor].filter(Boolean).join(' · '):ent==='org_pareceres'?(by('org_analises',r.analiseId)?.requerente||''):r.categoria||'';
  return`<button class="btn sm voltar" type="button" data-voltar>${ic('back')}Voltar para ${h(ent==='projetos'&&r.tipo?curto(r.tipo).toLowerCase():E.plural.toLowerCase())}</button>
  <div class="head"><div><p style="margin:0 0 4px">${h(E.sing)}${r.exemplo?' · <span class="pill earth">exemplo</span>':''}</p><h1>${h(E.rot(r)||'—')} ${st?pill(st):''}</h1><p>${h(sub)}</p></div>
  <div class="acts">${acoesExtra(ent,r)}${S.canWrite?`<button class="btn azul" type="button" data-edit="${ent}:${h(id)}">${ic('edit')}Editar</button><button class="btn dang" type="button" data-del="${ent}:${h(id)}">${ic('trash')}Excluir</button>`:''}</div></div>
  ${extrasTopo(ent,r)}${relacoes(ent,r)}${kv(ent,r)}${historicoAlt(ent,r)}`}

function tabela(cab,linhas,vazio){return linhas.length?`<table class="stack"><thead><tr>${cab.map(c=>`<th>${h(c)}</th>`).join('')}</tr></thead><tbody>${linhas.join('')}</tbody></table>`:`<p style="color:var(--mute);margin:4px 0">${h(vazio)}</p>`}
function bloco(t,acao,cont){return`<div class="card sec"><h2>${h(t)}${acao&&S.canWrite?`<span class="acts">${acao}</span>`:''}</h2>${cont}</div>`}
const novo=(ent,preset,txt)=>`<button class="btn sm pri" type="button" data-new="${ent}" data-preset="${h(JSON.stringify(preset))}">${ic('plus')}${h(String(txt).replace(/^\+\s*/,''))}</button>`;
const linhaLic=l=>`<tr class="click" data-open="licencas:${h(l.id)}" tabindex="0"><td><b>${h(rotLic(l))}</b><small>${h(l.orgao||'')}</small></td><td>${h(nomeEmp(l.empId))}</td><td>${fd(l.vencimento)}</td><td>${pill(stLic(l))}</td></tr>`;

const linhaProj=p=>`<tr class="click" data-open="projetos:${h(p.id)}" tabindex="0"><td><b>${h(p.titulo)}</b><small>${h(curto(p.tipo||''))}</small></td><td>${fd(p.prazo)}</td><td>${pill(stProj(p))}</td></tr>`;
const linhaFin=f=>`<tr class="click" data-open="financeiro:${h(f.id)}" tabindex="0"><td><b>${h(f.descricao)}</b><small>${h(f.tipo||'')}</small></td><td>${brl(f.valor)}</td><td>${fd(f.vencimento)}</td><td>${pill(stFin(f))}</td></tr>`;
function relacoes(ent,r){
  const ext=relExtra(ent,r);if(ext!==null)return ext+relBase(ent,r);return relBase(ent,r)}
function relExtra(ent,r){
  if(ent==='org_analises'){const Ps=S.data.org_pareceres.filter(p=>p.analiseId===r.id);return bloco(`Pareceres (${Ps.length})`,novo('org_pareceres',{analiseId:r.id,data:iso(hoje())},'+ Parecer'),tabela(['Parecer','Data','Conclusão'],Ps.map(p=>`<tr class="click" data-open="org_pareceres:${h(p.id)}" tabindex="0"><td><b>Nº ${h(p.numero)}</b><small>${h(p.tipo||'')}</small></td><td>${fd(p.data)}</td><td>${p.conclusao?pill(p.conclusao):'—'}</td></tr>`),'Nenhum parecer emitido para esta análise.'))}
  if(ent==='org_tecnicos'){const As=S.data.org_analises.filter(a=>a.analista===r.id),Ps=S.data.org_pareceres.filter(p=>p.tecnicoId===r.id);return`<div class="grid g2">${bloco(`Análises (${As.length})`,'',tabela(['Protocolo','Prazo','Situação'],As.map(a=>`<tr class="click" data-open="org_analises:${h(a.id)}" tabindex="0"><td><b>${h(a.protocolo)}</b><small>${h(a.requerente||'')}</small></td><td>${fd(a.prazo)}</td><td>${pill(stAnal(a))}</td></tr>`),'Nenhuma análise distribuída.'))}${bloco(`Pareceres (${Ps.length})`,'',tabela(['Parecer','Data','Conclusão'],Ps.map(p=>`<tr class="click" data-open="org_pareceres:${h(p.id)}" tabindex="0"><td><b>Nº ${h(p.numero)}</b></td><td>${fd(p.data)}</td><td>${p.conclusao?pill(p.conclusao):'—'}</td></tr>`),'Nenhum parecer.'))}</div>`}
  if(ent==='clientes'){const ids=S.data.empreendimentos.filter(e=>e.clienteId===r.id).map(e=>e.id);const Ps=S.data.projetos.filter(p=>p.clienteId===r.id||ids.includes(p.empId)),Fs=S.data.financeiro.filter(f=>f.clienteId===r.id).sort((a,b)=>String(b.vencimento).localeCompare(String(a.vencimento)));const ab=Fs.filter(f=>f.situacao==='Em aberto').reduce((s,f)=>s+(+f.valor||0),0);
    return`<div class="grid g2">${bloco(`Projetos (${Ps.length})`,novo('projetos',{clienteId:r.id,situacao:'Em elaboração'},'+ Projeto'),tabela(['Projeto','Prazo','Situação'],Ps.map(linhaProj),'Nenhum projeto.'))}${bloco(`Financeiro · ${brl(ab)} em aberto`,novo('financeiro',{clienteId:r.id,tipo:'A receber – cliente',situacao:'Em aberto'},'+ Lançamento'),tabela(['Lançamento','Valor','Data','Situação'],Fs.map(linhaFin),'Nenhum lançamento.'))}</div>`}
  if(ent==='empreendimentos'){const Ps=S.data.projetos.filter(p=>p.empId===r.id);return bloco(`Projetos (${Ps.length})`,novo('projetos',{empId:r.id,clienteId:r.clienteId,situacao:'Em elaboração',cidade:r.municipio||'',uf:r.uf||'',lat:r.lat||'',lng:r.lng||'',endereco:r.endereco||''},'+ Projeto'),tabela(['Projeto','Prazo','Situação'],Ps.map(linhaProj),'Nenhum projeto.'))}
  if(ent==='tecnicos'){const Ps=S.data.projetos.filter(p=>p.tecnicoId===r.id);return bloco(`Projetos sob responsabilidade (${Ps.length})`,novo('projetos',{tecnicoId:r.id,situacao:'Em elaboração'},'+ Projeto'),tabela(['Projeto','Prazo','Situação'],Ps.map(linhaProj),'Nenhum projeto.'))}
  if(ent==='contratos'){const Fs=S.data.financeiro.filter(f=>f.contratoId===r.id);return bloco(`Pagamentos do contrato (${Fs.length})`,novo('financeiro',{contratoId:r.id,clienteId:r.clienteId,tipo:'A receber – cliente',situacao:'Em aberto',descricao:`Contrato nº ${r.numero}`},'+ Parcela'),tabela(['Lançamento','Valor','Data','Situação'],Fs.map(linhaFin),'Nenhuma parcela lançada.'))}
  return null}
function relBase(ent,r){
  if(ent==='clientes'){const Es=S.data.empreendimentos.filter(e=>e.clienteId===r.id),ids=Es.map(e=>e.id);
    const Ls=S.data.licencas.filter(l=>ids.includes(l.empId)),Cs=S.data.contratos.filter(c=>c.clienteId===r.id),Ds=S.data.documentos.filter(d=>d.clienteId===r.id||ids.includes(d.empId));
    return bloco(`Empreendimentos (${Es.length})`,novo('empreendimentos',{clienteId:r.id},'+ Empreendimento'),tabela(['Empreendimento','Atividade','Município','Licenças'],Es.map(e=>`<tr class="click" data-open="empreendimentos:${h(e.id)}" tabindex="0"><td><b>${h(e.nome)}</b></td><td>${h(e.atividade||'—')}</td><td>${h([e.municipio,e.uf].filter(Boolean).join(' / ')||'—')}</td><td>${S.data.licencas.filter(l=>l.empId===e.id).length}</td></tr>`),'Nenhum empreendimento.'))+
    `<div class="grid g2">${bloco(`Licenças (${Ls.length})`,'',tabela(['Licença','Empreendimento','Vencimento','Situação'],Ls.map(linhaLic),'Nenhuma licença.'))}${bloco(`Contratos (${Cs.length})`,novo('contratos',{clienteId:r.id},'+ Contrato'),tabela(['Contrato','Término','Situação'],Cs.map(c=>`<tr class="click" data-open="contratos:${h(c.id)}" tabindex="0"><td><b>Nº ${h(c.numero)}</b><small>${h(c.servico||'')}</small></td><td>${fd(c.termino)}</td><td>${pill(stCon(c))}</td></tr>`),'Nenhum contrato.'))}</div>`+
    bloco(`Documentos (${Ds.length})`,novo('documentos',{clienteId:r.id,categoria:'Documentos do cliente'},'+ Documento'),tabela(['Documento','Categoria','Data'],Ds.map(d=>`<tr class="click" data-open="documentos:${h(d.id)}" tabindex="0"><td><b>${h(d.titulo)}</b></td><td>${h(d.categoria||'')}</td><td>${fd(d.data)}</td></tr>`),'Nenhum documento.'))}
  if(ent==='empreendimentos'){const Ls=S.data.licencas.filter(l=>l.empId===r.id),Ps=S.data.pgrs.filter(p=>p.empId===r.id),Ds=S.data.documentos.filter(d=>d.empId===r.id);
    return`<div class="grid g2">${bloco(`Licenças (${Ls.length})`,novo('licencas',{empId:r.id},'+ Licença'),tabela(['Licença','Empreendimento','Vencimento','Situação'],Ls.map(linhaLic),'Nenhuma licença.'))}${bloco(`PGRS (${Ps.length})`,Ps.length?'':novo('pgrs',{empId:r.id},'+ PGRS'),tabela(['Plano','Próxima revisão','Situação'],Ps.map(p=>`<tr class="click" data-open="pgrs:${h(p.id)}" tabindex="0"><td><b>PGRS</b><small>${S.data.residuos.filter(x=>x.pgrsId===p.id).length} resíduos</small></td><td>${fd(p.proxima)}</td><td>${pill(stPg(p))}</td></tr>`),'Nenhum PGRS.'))}</div>`+
    bloco(`Documentos do empreendimento (${Ds.length})`,novo('documentos',{empId:r.id,clienteId:r.clienteId,categoria:'Documentos do imóvel'},'+ Documento'),tabela(['Documento','Categoria','Data'],Ds.map(d=>`<tr class="click" data-open="documentos:${h(d.id)}" tabindex="0"><td><b>${h(d.titulo)}</b></td><td>${h(d.categoria||'')}</td><td>${fd(d.data)}</td></tr>`),'Nenhum documento.'))}
  if(ent==='tecnicos'){const Es=S.data.empreendimentos.filter(e=>e.rtPrincipal===r.id||(e.rtAux||[]).includes(r.id)),Ls=S.data.licencas.filter(l=>l.tecnicoId===r.id),Cs=S.data.condicionantes.filter(c=>c.responsavel===r.id&&!['Cumprida','Não aplicável'].includes(c.situacao));
    return`<div class="grid g2">${bloco(`Empreendimentos (${Es.length})`,'',tabela(['Empreendimento','Cliente','Função'],Es.map(e=>`<tr class="click" data-open="empreendimentos:${h(e.id)}" tabindex="0"><td><b>${h(e.nome)}</b></td><td>${h(nomeCli(e.clienteId))}</td><td>${e.rtPrincipal===r.id?'Principal':'Auxiliar'}</td></tr>`),'Não vinculado a empreendimentos. Vincule pelo cadastro do empreendimento.'))}${bloco(`Licenças sob responsabilidade (${Ls.length})`,'',tabela(['Licença','Empreendimento','Vencimento','Situação'],Ls.map(linhaLic),'Nenhuma licença.'))}</div>`+
    (Cs.length?bloco(`Condicionantes em aberto (${Cs.length})`,'',tabela(['Condicionante','Licença','Prazo','Situação'],Cs.map(c=>{const l=by('licencas',c.licId);return`<tr class="click" data-open="licencas:${h(c.licId)}" tabindex="0"><td>${h(String(c.descricao||'').slice(0,80))}</td><td>${l?h(rotLic(l)):'—'}</td><td>${fd(c.prazo)}</td><td>${pill(stCond(c))}</td></tr>`}),'')):'')}
  if(ent==='licencas'){const Cs=S.data.condicionantes.filter(c=>c.licId===r.id).sort((a,b)=>String(a.item||'').localeCompare(String(b.item||''),'pt-BR',{numeric:true}));
    const ok=Cs.filter(c=>c.situacao==='Cumprida').length;
    const ck='cond:'+r.id,sl=S.sel[ck]=S.sel[ck]||new Set();
    return bloco(`Condicionantes · ${ok} de ${Cs.length} cumpridas`,novo('condicionantes',{licId:r.id,situacao:'Pendente'},'+ Condicionante'),
    (S.canWrite?barraLote(ck,[['cumprir','Marcar como cumpridas','check','pri']]):'')+(Cs.length?`<table class="stack"><thead><tr>${S.canWrite?`<th class="cx"><input type="checkbox" data-selall="${ck}" aria-label="Selecionar todas"></th>`:''}<th>Item</th><th>Descrição</th><th>Prazo</th><th>Responsável</th><th>Situação</th><th>Comprovantes</th><th></th></tr></thead><tbody>${Cs.map(c=>`<tr>${S.canWrite?`<td class="cx"><input type="checkbox" data-sel="${ck}" value="${h(c.id)}" aria-label="Selecionar condicionante"${sl.has(c.id)?' checked':''}></td>`:''}<td><b>${h(c.item||'—')}</b><small>${h(c.periodicidade||'')}</small></td><td>${h(c.descricao||'')}${(c.historico||[]).length?`<details class="hist"><summary>Histórico (${c.historico.length})</summary>${c.historico.slice().reverse().map(x=>`<div style="padding:6px 0;border-bottom:1px dashed var(--line);font-size:13.5px"><b>${fd(x.data)}</b> · ${h(x.situacao)} · <span style="color:var(--mute)">${h(S.nomes[x.quem]||'')}</span><br>${h(x.nota||'')}${(x.anexos||[]).length?`<div class="files" style="margin-top:4px">${x.anexos.map(linkArq).join('')}</div>`:''}</div>`).join('')}</details>`:''}</td><td>${fd(c.prazo)}</td><td>${h(c.responsavel?nomeTec(c.responsavel):'—')}</td><td>${pill(stCond(c))}</td><td>${(c.comprovante||[]).length?`<div class="files">${c.comprovante.map(linkArq).join('')}</div>`:'—'}</td><td>${S.canWrite?`<div style="display:flex;gap:4px"><button class="btn sm pri" type="button" data-reg="${h(c.id)}" title="Registrar cumprimento">${ic('check')}Registrar</button><button class="btn sm ic" type="button" data-edit="condicionantes:${h(c.id)}" title="Editar condicionante" aria-label="Editar condicionante">${ic('edit')}</button><button class="btn sm ic dang" type="button" data-del="condicionantes:${h(c.id)}" title="Excluir condicionante" aria-label="Excluir condicionante">${ic('trash')}</button></div>`:''}</td></tr>`).join('')}</tbody></table>`:'<p style="color:var(--mute);margin:4px 0">Nenhuma condicionante cadastrada para esta licença.</p>'))}
  if(ent==='pgrs'){const Rs=S.data.residuos.filter(x=>x.pgrsId===r.id);
    return bloco(`Resíduos (${Rs.length})`,novo('residuos',{pgrsId:r.id},'+ Resíduo'),
    Rs.length?`<table class="stack"><thead><tr><th>Resíduo</th><th>Classe</th><th>Geração</th><th>Armazenamento / transporte</th><th>Destinação</th><th>Documentos</th><th></th></tr></thead><tbody>${Rs.map(x=>{const Ms=S.data.movimentacoes.filter(m=>m.residuoId===x.id).sort((a,b)=>String(b.data).localeCompare(String(a.data)));
    return`<tr><td><b>${h(x.tipo)}</b><small>${h(x.codigo||'')}</small>${Ms.length?`<details class="hist"><summary>Movimentações (${Ms.length})</summary>${Ms.map(m=>`<div style="padding:6px 0;border-bottom:1px dashed var(--line);font-size:13.5px"><b>${fd(m.data)}</b> · ${h(m.tipo)} · ${num(m.qtd)} ${h(x.unidade||'')}${m.mtr?` · MTR/CDF ${h(m.mtr)}`:''}${m.obs?`<br>${h(m.obs)}`:''}${(m.anexos||[]).length?`<div class="files" style="margin-top:4px">${m.anexos.map(linkArq).join('')}</div>`:''}${S.canWrite?` <button class="back" style="padding:0;margin:0;color:var(--bad)" type="button" data-del="movimentacoes:${h(m.id)}">excluir</button>`:''}</div>`).join('')}</details>`:''}</td><td>${h(x.classe||'—')}</td><td>${num(x.qtd)} ${h(x.unidade||'')}<small>${h(x.freq||'')}</small></td><td>${h(x.armazenamento||'—')}<small>${h(x.transporte||'')}</small></td><td>${h(x.destinacao||'—')}<small>${h(x.coletora||'')}</small></td><td>${(x.anexos||[]).length?`<div class="files">${x.anexos.map(linkArq).join('')}</div>`:'—'}</td><td>${S.canWrite?`<div style="display:flex;gap:4px"><button class="btn sm" type="button" data-new="movimentacoes" data-preset="${h(JSON.stringify({residuoId:x.id,pgrsId:r.id,data:iso(hoje())}))}" title="Registrar movimentação">${ic('flow')}Movimentação</button><button class="btn sm ic" type="button" data-edit="residuos:${h(x.id)}" title="Editar resíduo" aria-label="Editar resíduo">${ic('edit')}</button><button class="btn sm ic dang" type="button" data-del="residuos:${h(x.id)}" title="Excluir resíduo" aria-label="Excluir resíduo">${ic('trash')}</button></div>`:''}</td></tr>`}).join('')}</tbody></table>`:'<p style="color:var(--mute);margin:4px 0">Nenhum resíduo cadastrado neste plano.</p>')}
  return''}

/* ========================= formulário ========================= */
function campoHTML(f,v){const id='f_'+f.k;let inp;
  if(f.t==='select')inp=`<select id="${id}"><option value="">Selecione…</option>${f.o.map(o=>`<option${o===v?' selected':''}>${h(o)}</option>`).join('')}</select>`;
  else if(f.t==='list')inp=`<input id="${id}" list="dl_${f.k}" value="${h(v)}" autocomplete="off"><datalist id="dl_${f.k}">${f.o.map(o=>`<option value="${h(o)}">`).join('')}</datalist>`;
  else if(f.t==='area')inp=`<textarea id="${id}">${h(v)}</textarea>`;
  else if(f.t==='date')inp=`<input id="${id}" type="date" value="${h(v)}">`;
  else if(f.t==='num')inp=`<input id="${id}" type="number" step="any" inputmode="decimal" value="${h(v)}">`;
  else if(f.t==='email')inp=`<input id="${id}" type="email" value="${h(v)}" autocomplete="off">`;
  else if(f.t==='ref'){const o=refOpts(f.ref);inp=`<select id="${id}"><option value="">${o.length?'Selecione…':'Nenhum cadastrado'}</option>${o.map(x=>`<option value="${h(x.v)}"${x.v===v?' selected':''}>${h(x.l)}</option>`).join('')}</select>`}
  else if(f.t==='multi'){const sel=v||[];return`<div class="fld w2"><span>${h(f.l)}</span><div class="checks" id="${id}">${f.o.map(x=>`<label><input type="checkbox" value="${h(x)}"${sel.includes(x)?' checked':''}>${h(x)}</label>`).join('')}</div>${f.hint?`<small>${h(f.hint)}</small>`:''}</div>`}
  else if(f.t==='refs'){const o=refOpts(f.ref),sel=v||[];return`<div class="fld w2"><span>${h(f.l)}</span><div class="checks" id="${id}">${o.length?o.map(x=>`<label><input type="checkbox" value="${h(x.v)}"${sel.includes(x.v)?' checked':''}>${h(x.l)}</label>`).join(''):'<span style="color:var(--mute)">Nenhum técnico cadastrado.</span>'}</div></div>`}
  else if(f.t==='files'){S.form.files[f.k]=(v||[]).slice();return`<div class="fld w2"><span>${h(f.l)}</span><div class="up" id="${id}">${filesHTML(f.k)}</div></div>`}
  else inp=`<input id="${id}" value="${h(v)}"${f.mask?` data-mask="${f.mask}" inputmode="numeric"`:''} autocomplete="off">`;
  return`<label class="fld${f.w?' w2':''}" id="w_${f.k}"><span>${h(f.l)}${f.req?' *':''}</span>${inp}${f.hint?`<small>${h(f.hint)}</small>`:''}</label>`}
function filesHTML(k){const L=S.form.files[k]||[];
  return`<div class="files">${L.map((f,i)=>`<span class="file"><svg><use href="#i-clip"/></svg><span>${h(f.nome)}</span>${f.enviando?' <small>enviando…</small>':`<button type="button" data-rmf="${k}:${i}" aria-label="Remover ${h(f.nome)}">×</button>`}</span>`).join('')}</div>`+
  (S.assets?`<label class="btn sm azul"><input type="file" multiple data-up="${k}">${ic('up')}Anexar arquivo</label><small style="color:var(--mute)">PDF, imagens, planilhas e textos · até 32 MB</small>`:`<small style="color:var(--mute)">Anexos ficam disponíveis para quem tem permissão de edição desta página.</small>`)}

function abrirForm(ent,id,preset={},ctx=null){
  if(!S.canWrite){toast('Você tem acesso somente de leitura.');return}
  const E=ENT[ent],r=id?by(ent,id):null;
  if(!E.virtual&&(ent==='empreendimentos'||ent==='licencas'||ent==='pgrs')&&!(ent==='empreendimentos'?S.data.clientes:S.data.empreendimentos).length){toast(ent==='empreendimentos'?'Cadastre um cliente antes.':'Cadastre um empreendimento antes.');return}
  if(ent==='org_pareceres'&&!id&&!preset.numero)preset={...preset,numero:proxParecer()};
  const v={...(r||{}),...(id?{}:preset)};
  S.form={ent,id,files:{},ctx,extra:id?{}:preset};
  let html='',sec=null,aberto=false;
  for(const f of E.campos){if(f.sec!==undefined&&f.sec!==sec){if(aberto)html+='</fieldset>';sec=f.sec;html+=`<fieldset><legend>${h(sec)}</legend>`;aberto=true}else if(!aberto){html+='<fieldset>';aberto=true}
    html+=campoHTML(f,v[f.k])}
  if(aberto)html+='</fieldset>';
  const wiz=ctx&&ctx.wiz;const tit=wiz?`Assistente · passo ${wiz} de 3 — ${['Cliente','Empreendimento','Licença'][wiz-1]}`:ent==='registro'?'Registrar cumprimento':ent==='parcelas'?'Gerar parcelas do contrato':ctx&&ctx.renovar?'Renovar licença':`${id?'Editar':'Cadastrar'} ${E.sing.toLowerCase()}`;
  const topo=wiz?`<div class="passo">${[1,2,3].map(n=>`<i class="${n<=wiz?'on':''}"></i>`).join('')}</div><p class="dica" style="margin:0 0 14px">${['Comece pelos dados do cliente.','Agora o empreendimento deste cliente.','Por fim, a licença do empreendimento (opcional).'][wiz-1]}</p>`:ctx&&ctx.renovar?`<p class="dica" style="margin:0 0 14px">Os dados da licença anterior já estão preenchidos. Informe o novo número, as datas e anexe a nova licença. As condicionantes serão copiadas como pendentes.</p>`:'';
  modal(`<header><h2>${h(tit)}</h2><button class="ib" type="button" data-fechar aria-label="Fechar" title="Fechar">${ic('x')}</button></header>
  <form id="frm" novalidate><div class="body">${topo}${ent==='registro'&&ctx?`<p style="margin:0 0 14px;color:var(--mute)">${h(by('condicionantes',ctx)?.descricao||'')}</p>`:''}${html}<p id="frmErr" style="color:var(--bad);font-weight:600;margin:0" role="alert"></p></div>
  <footer><button class="btn" type="button" data-fechar>${ic('x')}${wiz===3?'Concluir sem licença':'Cancelar'}</button><button class="btn pri" type="submit" id="btnSalvar">${ic(wiz&&wiz<3?'arrow':'check')}${wiz&&wiz<3?'Salvar e continuar':ent==='parcelas'?'Gerar parcelas':'Salvar'}</button></footer></form>`);
  if(ent==='org_analises')setTimeout(calcPrazoAnalise,0);
  setTimeout(()=>{const p=$('#modal input:not([type=checkbox]):not([type=file]),#modal select,#modal textarea');p&&p.focus()},30);
}
function modal(html,sm){const m=$('#modal');if(m.hidden)S.focoAntes=document.activeElement;m.innerHTML=`<div class="dlg${sm?' sm':''}" role="dialog" aria-modal="true" aria-labelledby="dlgTit">${html}</div>`;const t=m.querySelector('header h2');if(t)t.id='dlgTit';m.hidden=false;document.body.style.overflow='hidden';
  if(!m.contains(document.activeElement))setTimeout(()=>{if(!m.hidden&&!m.contains(document.activeElement)){const b=m.querySelector('input:not([type=hidden]),select,textarea,button');b&&b.focus()}},40)}
function fecharModal(){$('#modal').hidden=true;$('#modal').innerHTML='';S.form=null;document.body.style.overflow='';const f=S.focoAntes;S.focoAntes=null;if(f&&f.isConnected&&f.focus)f.focus()}
function confirmar(txt,acao){modal(`<header><h2>Confirmar exclusão</h2></header><div class="body"><p style="margin:0">${txt}</p></div><footer><button class="btn" type="button" data-fechar>${ic('x')}Cancelar</button><button class="btn dang cheio" type="button" id="btnOk">${ic('trash')}Excluir</button></footer>`,1);
  $('#btnOk').onclick=async()=>{$('#btnOk').disabled=true;try{await acao();fecharModal()}catch(e){erroEscrita(e);fecharModal()}}}

function coletar(){const E=ENT[S.form.ent],o={},erros=[];
  document.querySelectorAll('#modal .fld.bad').forEach(x=>{x.classList.remove('bad');x.querySelector('.err')?.remove()});
  for(const f of E.campos){const el=document.getElementById('f_'+f.k);let v;
    if(f.t==='refs'||f.t==='multi')v=[...el.querySelectorAll('input:checked')].map(x=>x.value);
    else if(f.t==='files')v=(S.form.files[f.k]||[]).filter(x=>!x.enviando).map(({id,nome,tipo,tam})=>({id,nome,tipo,tam}));
    else if(f.t==='num'){v=el.value===''?'':Number(el.value)}
    else v=el.value.trim();
    o[f.k]=v;
    let err='';
    if(f.req&&(v===''||v==null||(Array.isArray(v)&&!v.length)))err='Campo obrigatório';
    else if(v&&f.valida==='cpf'&&!cpfOk(v))err='CPF inválido';
    else if(v&&f.valida==='doc'&&!(dig(v).length===11?cpfOk(v):cnpjOk(v)))err='CPF ou CNPJ inválido';
    else if(v&&f.t==='email'&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))err='E-mail inválido';
    if(err){erros.push(f.l);const w=el.closest('.fld');if(w){w.classList.add('bad');const s=document.createElement('span');s.className='err';s.textContent=err;w.append(s)}}}
  if(S.form.ent==='contratos'&&o.inicio&&o.termino&&o.termino<o.inicio)erros.push('Término antes do início');
  if(S.form.ent==='licencas'&&o.emissao&&o.vencimento&&o.vencimento<o.emissao)erros.push('Vencimento antes da emissão');
  return{o,erros}}

async function enviarForm(){
  if(Object.values(S.form.files).flat().some(x=>x.enviando)){$('#frmErr').textContent='Aguarde o envio dos arquivos terminar.';return}
  const{o,erros}=coletar();if(erros.length){$('#frmErr').textContent='Verifique: '+erros.join(', ')+'.';document.querySelector('#modal .fld.bad input,#modal .fld.bad select,#modal .fld.bad textarea')?.focus();return}
  const{ent,id,ctx,extra}=S.form;const btn=$('#btnSalvar');btn.disabled=true;btn.textContent='Salvando…';
  try{
    if(ent==='registro'){const c=by('condicionantes',ctx);if(!c)throw{message:'Condicionante não encontrada'};
      const n=semId(c);n.historico=[...(c.historico||[]),{data:o.data,situacao:o.situacao,nota:o.nota,anexos:o.anexos,quem:S.uid||'',quando:Date.now()}].slice(-60);n.situacao=o.situacao;n.comprovante=[...(c.comprovante||[]),...o.anexos];
      await salvar('condicionantes',c.id,n);registrar('registrou','condicionantes',`${o.situacao} · ${String(c.descricao||'').slice(0,80)}`);fecharModal();toast('Cumprimento registrado.');return}
    if(ent==='parcelas'){const n=await gerarParcelas(o,ctx);fecharModal();toast(`${n} parcela(s) lançada(s) em Pagamentos.`);return}
    const atual=id?semId(by(ent,id)||{}):{...extra,criado:Date.now()};
    const novoReg={...atual,...o};
    if(o.doc&&ent==='clientes')novoReg.doc=mask('doc',o.doc);
    const nid=id||novoId(ent);
    if(ctx&&ctx.renovar)novoReg.anterior=ctx.renovar;
    await salvar(ent,nid,novoReg);
    if(ctx&&ctx.renovar){const ant=by('licencas',ctx.renovar);for(const c of S.data.condicionantes.filter(c=>c.licId===ctx.renovar)){const n=semId(c);delete n.hist;await salvar('condicionantes',novoId('condicionantes'),{...n,licId:nid,situacao:'Pendente',prazo:'',historico:[],comprovante:[],criado:Date.now()})}if(ant)await salvar('licencas',ant.id,{...semId(ant),situacaoManual:'Renovada',renovadaPor:nid});registrar('criou','licencas',`Renovação de ${ant?rotLic(ant):''}`)}
    else registrar(id?'editou':'criou',ent,ENT[ent].rot({...novoReg,id:nid}));
    fecharModal();toast(ctx&&ctx.renovar?'Licença renovada. Condicionantes copiadas como pendentes.':`${ENT[ent].sing} ${id?'atualizado':'salvo'}.`);
    if(ctx&&ctx.wiz){if(ctx.wiz===1)return abrirForm('empreendimentos',null,{clienteId:nid,municipio:novoReg.municipio||'',uf:novoReg.uf||''},{wiz:2});if(ctx.wiz===2)return abrirForm('licencas',null,{empId:nid,situacaoManual:'Automática (pelas datas)'},{wiz:3});toast('Pronto! Primeiro cadastro concluído.')}
    if(ctx&&ctx.renovar){S.detalhe={ent:'licencas',id:nid};render();scrollTo(0,0);return}
    if(!id&&['clientes','empreendimentos','licencas','pgrs','tecnicos','projetos','org_analises','org_tecnicos'].includes(ent)&&!S.detalhe){S.detalhe={ent,id:nid};render();scrollTo(0,0)}
  }catch(e){btn.disabled=false;btn.textContent='Salvar';$('#frmErr').textContent=msgErro(e)}}
function msgErro(e){const c=e&&e.code;return c==='quota_exceeded'?'O limite de armazenamento do banco foi atingido. Exclua registros antigos para continuar.':c==='invalid_argument'?'Você não tem permissão para gravar dados nesta página, ou o registro é grande demais.':'Não foi possível salvar agora. Tente novamente.'}
function erroEscrita(e){toast(msgErro(e))}

async function enviarArquivos(k,lista){
  for(const file of lista){const item={nome:file.name,tipo:file.type,tam:file.size,enviando:true};S.form.files[k].push(item);atualizaFiles(k);
    try{const a=await S.assets.upload(file);Object.assign(item,{id:a.id,tam:a.sizeBytes,tipo:a.contentType});delete item.enviando}
    catch(e){S.form.files[k]=S.form.files[k].filter(x=>x!==item);toast(e&&e.code==='unsupported_type'?String(e.message||'Tipo de arquivo não aceito.'):`Falha ao enviar ${file.name}.`)}
    if(S.form)atualizaFiles(k)}}
function atualizaFiles(k){const el=document.getElementById('f_'+k);if(el)el.innerHTML=filesHTML(k)}

/* ========================= exclusão ========================= */
function excluir(ent,id){const r=by(ent,id);if(!r)return;const E=ENT[ent];
  if(ent==='clientes'){const n=S.data.empreendimentos.filter(e=>e.clienteId===id).length+S.data.contratos.filter(c=>c.clienteId===id).length+S.data.projetos.filter(p=>p.clienteId===id).length+S.data.financeiro.filter(f=>f.clienteId===id).length;if(n){toast(`Este cliente tem ${n} registro(s) vinculados (empreendimentos, contratos, projetos ou lançamentos). Exclua-os primeiro.`);return}}
  if(ent==='org_analises'){const n=S.data.org_pareceres.filter(p=>p.analiseId===id).length;if(n){toast(`Esta análise tem ${n} parecer(es) vinculado(s). Exclua-os primeiro.`);return}}
  if(ent==='empreendimentos'){const n=S.data.licencas.filter(l=>l.empId===id).length+S.data.pgrs.filter(p=>p.empId===id).length;if(n){toast(`Este empreendimento tem ${n} licença(s)/PGRS vinculados. Exclua-os primeiro.`);return}}
  const filhos=ent==='licencas'?S.data.condicionantes.filter(c=>c.licId===id).map(c=>['condicionantes',c.id]):ent==='pgrs'?[...S.data.residuos.filter(x=>x.pgrsId===id).map(x=>['residuos',x.id]),...S.data.movimentacoes.filter(m=>m.pgrsId===id).map(m=>['movimentacoes',m.id])]:ent==='residuos'?S.data.movimentacoes.filter(m=>m.residuoId===id).map(m=>['movimentacoes',m.id]):[];
  confirmar(`Excluir <b>${h(E.rot(r)||E.sing)}</b>${filhos.length?` e ${filhos.length} registro(s) vinculado(s)`:''}? Esta ação não pode ser desfeita. Os arquivos anexados continuam guardados no armazenamento da página.`,async()=>{
    for(const[e,i]of filhos)await apagar(e,i);await apagar(ent,id);registrar('excluiu',ent,E.rot(r));
    if(S.detalhe&&S.detalhe.id===id){S.detalhe=null}toast(`${E.sing} excluído.`);render()})}

/* ========================= dados de exemplo ========================= */
async function carregarExemplos(){
  const b=$('#seed');if(b){b.disabled=true;b.textContent='Carregando…'}
  const X={exemplo:true};const I=e=>novoId(e);
  const c1=I('clientes'),c2=I('clientes'),c3=I('clientes'),t1=I('tecnicos'),t2=I('tecnicos'),e1=I('empreendimentos'),e2=I('empreendimentos'),e3=I('empreendimentos'),e4=I('empreendimentos');
  const l1=I('licencas'),l2=I('licencas'),l3=I('licencas'),l4=I('licencas'),l5=I('licencas'),p1=I('pgrs'),p2=I('pgrs'),r1=I('residuos'),r2=I('residuos'),r3=I('residuos');
  const o1=I('org_tecnicos'),o2=I('org_tecnicos'),a1=I('org_analises'),a2=I('org_analises'),a3=I('org_analises');
  const D=somaDias;
  const regs=[
   ['clientes',c1,{tipo:'Pessoa Jurídica',nome:'Agropecuária Vale do Cerrado Ltda',fantasia:'Fazenda Boa Vista',doc:geraCNPJ('123456780001'),ie:'10.456.789-2',tel:'(64) 3621-4400',whats:'(64) 99812-3344',email:'contato@valedocerrado.com.br',avisos:'Sim',tiposAviso:['Licenças','Pagamentos'],endereco:'Rodovia GO-174, km 32, Zona Rural',municipio:'Rio Verde',uf:'GO',cep:'75901-970'}],
   ['clientes',c2,{tipo:'Pessoa Jurídica',nome:'Cerâmica Santa Luzia Ltda',fantasia:'Cerâmica Santa Luzia',doc:geraCNPJ('987654320001'),ie:'0012345670089',tel:'(34) 3212-7788',email:'adm@ceramicasantaluzia.com.br',avisos:'Sim',tiposAviso:[],endereco:'Av. das Indústrias, 1450, Distrito Industrial',municipio:'Uberlândia',uf:'MG',cep:'38402-100'}],
   ['clientes',c3,{tipo:'Pessoa Física',nome:'João Batista Ferreira',doc:geraCPF('123456789'),tel:'(66) 99654-1122',whats:'(66) 99654-1122',email:'joaobferreira@email.com',endereco:'Estrada Vicinal 7, Lote 14',municipio:'Sinop',uf:'MT',cep:'78550-000'}],
   ['tecnicos',t1,{nome:'Mariana Costa Albuquerque',cpf:geraCPF('529982247'),rg:'4.512.889 SSP/GO',formacao:'Engenharia Ambiental',profissao:'Engenheira ambiental',especialidade:'Licenciamento e PGRS',situacao:'Ativo',conselho:'CREA',registro:'GO-1012345678',art:'ART 1020250145789',tel:'(64) 99901-2233',email:'mariana.albuquerque@algoritmoverde.com.br',avisos:'Sim',tiposAviso:[]}],
   ['tecnicos',t2,{nome:'Rafael Nunes Prado',cpf:geraCPF('111444777'),formacao:'Ciências Biológicas',profissao:'Biólogo',especialidade:'Fauna, flora e monitoramento hídrico',situacao:'Ativo',conselho:'CRBio',registro:'04-112233',art:'TRT 2025/00871',tel:'(34) 99777-4455',email:'rafael.prado@algoritmoverde.com.br',avisos:'Sim',tiposAviso:['Licenças','Condicionantes']}],
   ['empreendimentos',e1,{clienteId:c1,nome:'Granja Boa Vista',atividade:'Avicultura de corte em galpões climatizados',cnae:'0155-5/01',porte:'Médio',unArea:'ha',areaTotal:412,areaConstr:3.6,areaAtiv:5.2,endereco:'Rodovia GO-174, km 32',municipio:'Rio Verde',uf:'GO',lat:'-17.7923',lng:'-50.9192',matricula:'12.345',car:'GO-5218805-8F1A2B3C4D5E',rtPrincipal:t1,rtAux:[t2]}],
   ['empreendimentos',e2,{clienteId:c1,nome:'Armazém de Grãos Boa Vista',atividade:'Armazenamento e secagem de grãos',cnae:'5211-7/01',porte:'Pequeno',unArea:'m²',areaTotal:18000,areaConstr:4200,areaAtiv:6000,endereco:'Rodovia GO-174, km 33',municipio:'Rio Verde',uf:'GO',lat:'-17.8011',lng:'-50.9305',matricula:'12.346',rtPrincipal:t1,rtAux:[]}],
   ['empreendimentos',e3,{clienteId:c2,nome:'Cerâmica Santa Luzia – Unidade I',atividade:'Fabricação de tijolos e telhas cerâmicas',cnae:'2342-7/02',porte:'Médio',unArea:'m²',areaTotal:25000,areaConstr:7800,areaAtiv:12000,endereco:'Av. das Indústrias, 1450',municipio:'Uberlândia',uf:'MG',lat:'-18.8800',lng:'-48.2300',matricula:'88.120',rtPrincipal:t1,rtAux:[t2]}],
   ['empreendimentos',e4,{clienteId:c3,nome:'Sítio Ferreira – Piscicultura',atividade:'Piscicultura em tanques escavados',cnae:'0322-1/07',porte:'Pequeno',unArea:'ha',areaTotal:38,areaAtiv:6.5,endereco:'Estrada Vicinal 7, Lote 14',municipio:'Sinop',uf:'MT',lat:'-11.8600',lng:'-55.5100',matricula:'4.578',car:'MT-5107909-AB12CD34EF56',rtPrincipal:t2,rtAux:[]}],
   ['licencas',l1,{numero:'1234/2024',tipo:'LO – Licença de Operação',orgao:'SEMAD/GO',processo:'202400017004512',empId:e1,tecnicoId:t1,emissao:D(-430),vencimento:D(300),situacaoManual:'Automática (pelas datas)'}],
   ['licencas',l2,{numero:'0457/2025',tipo:'LI – Licença de Instalação',orgao:'SEMAD/GO',processo:'202500017000233',empId:e2,tecnicoId:t1,emissao:D(-320),vencimento:D(45),situacaoManual:'Automática (pelas datas)'}],
   ['licencas',l3,{numero:'2211/2021',tipo:'LO – Licença de Operação',orgao:'SUPRAM Triângulo Mineiro',processo:'08741/2021',empId:e3,tecnicoId:t1,emissao:D(-1800),vencimento:D(-12),situacaoManual:'Automática (pelas datas)'}],
   ['licencas',l4,{numero:'LAS-778/2025',tipo:'LAS – Licença Ambiental Simplificada',orgao:'SEMA/MT',processo:'SEMA-PRO-2025/04412',empId:e4,tecnicoId:t2,emissao:D(-90),vencimento:D(1370),situacaoManual:'Automática (pelas datas)'}],
   ['licencas',l5,{numero:'Requerimento 31/2026',tipo:'Outorga de uso de recursos hídricos',orgao:'SEMAD/GO',processo:'202600017002210',empId:e1,tecnicoId:t2,situacaoManual:'Em análise'}],
   ['condicionantes',I('condicionantes'),{licId:l1,item:'1',descricao:'Apresentar relatório anual de monitoramento de efluentes da lagoa de estabilização.',prazo:D(20),periodicidade:'Anual',responsavel:t1,situacao:'Em andamento'}],
   ['condicionantes',I('condicionantes'),{licId:l1,item:'2',descricao:'Manter o PGRS atualizado e os comprovantes de destinação arquivados.',prazo:D(-60),periodicidade:'Contínua',responsavel:t1,situacao:'Cumprida',historico:[{data:D(-62),situacao:'Cumprida',nota:'PGRS revisado e protocolado.',anexos:[],quem:S.uid||'',quando:Date.now()}]}],
   ['condicionantes',I('condicionantes'),{licId:l1,item:'3',descricao:'Monitoramento semestral da qualidade da água subterrânea (poço de monitoramento PM-01).',prazo:D(-5),periodicidade:'Semestral',responsavel:t2,situacao:'Pendente'}],
   ['condicionantes',I('condicionantes'),{licId:l2,item:'1',descricao:'Comunicar ao órgão o início das obras com 30 dias de antecedência.',prazo:D(-200),periodicidade:'Única',responsavel:t1,situacao:'Cumprida'}],
   ['condicionantes',I('condicionantes'),{licId:l3,item:'4',descricao:'Apresentar inventário anual de resíduos sólidos industriais.',prazo:D(14),periodicidade:'Anual',responsavel:t1,situacao:'Pendente'}],
   ['contratos',I('contratos'),{numero:'2025/014',servico:'Licenciamento ambiental',clienteId:c1,empId:e2,valor:18500,responsavel:t1,assinatura:D(-330),inicio:D(-325),termino:D(40),situacao:'Ativo'}],
   ['contratos',I('contratos'),{numero:'2026/003',servico:'Elaboração de PGRS',clienteId:c2,empId:e3,valor:9600,responsavel:t1,assinatura:D(-40),inicio:D(-35),termino:D(200),situacao:'Ativo'}],
   ['contratos',I('contratos'),{numero:'2026/011',servico:'Monitoramento ambiental',clienteId:c3,empId:e4,valor:7200,responsavel:t2,termino:D(380),situacao:'Em negociação'}],
   ['pgrs',p1,{empId:e3,situacao:'Vigente',responsavel:t1,elaboracao:D(-400),revisao:D(-30),proxima:D(335)}],
   ['pgrs',p2,{empId:e1,situacao:'Necessita atualização',responsavel:t1,elaboracao:D(-760),revisao:D(-375),proxima:D(-10)}],
   ['residuos',r1,{pgrsId:p1,tipo:'Cacos e peças cerâmicas quebradas',classe:'Classe II B – Inerte',codigo:'10 12 08',qtd:4.5,unidade:'t',freq:'Mensal',armazenamento:'Baia coberta a granel',transporte:'Caminhão basculante',coletora:'Reuso interno',destinacao:'Reutilização',responsavel:'Encarregado de produção'}],
   ['residuos',r2,{pgrsId:p1,tipo:'Óleo lubrificante usado',classe:'Classe I – Perigoso',codigo:'13 02 05*',qtd:60,unidade:'L',freq:'Trimestral',armazenamento:'Tambores em área com bacia de contenção',transporte:'Veículo licenciado (MTR)',coletora:'Rerrefinadora licenciada',destinacao:'Rerrefino',responsavel:'Manutenção'}],
   ['residuos',r3,{pgrsId:p1,tipo:'Lâmpadas fluorescentes',classe:'Classe I – Perigoso',codigo:'20 01 21*',qtd:12,unidade:'unidade',freq:'Semestral',armazenamento:'Caixas originais em local seco',transporte:'Logística reversa',coletora:'Ponto de coleta do fabricante',destinacao:'Logística reversa',responsavel:'Almoxarifado'}],
   ['movimentacoes',I('movimentacoes'),{residuoId:r2,pgrsId:p1,data:D(-45),tipo:'Coleta / saída',qtd:60,mtr:'MTR 250012345678'}],
   ['movimentacoes',I('movimentacoes'),{residuoId:r1,pgrsId:p1,data:D(-15),tipo:'Geração',qtd:4.2}],
   ['projetos',I('projetos'),{tipo:TIPOS_PROJ[0],titulo:'PGRCC – Ampliação do galpão de secagem',clienteId:c1,empId:e2,tecnicoId:t1,art:'ART 1020260031144',atividade:'Ampliação de estrutura metálica e piso industrial',areaVol:2400,unAV:'m²',endereco:'Rodovia GO-174, km 33',cidade:'Rio Verde',uf:'GO',lat:'-17.8011',lng:'-50.9305',inicio:D(-20),prazo:D(12),situacao:'Em elaboração'}],
   ['projetos',I('projetos'),{tipo:'Laudo geológico',titulo:'Laudo geológico – área de extração de argila',clienteId:c2,empId:e3,tecnicoId:t1,art:'ART 1420260008870',atividade:'Extração de argila para cerâmica vermelha',areaVol:18500,unAV:'m³',endereco:'Área rural, Fazenda Barreiro',cidade:'Uberlândia',uf:'MG',lat:'-18.9012',lng:'-48.2511',inicio:D(-45),prazo:D(-3),situacao:'Em revisão'}],
   ['projetos',I('projetos'),{tipo:'Planta de situação',titulo:'Planta de situação – Granja Boa Vista',clienteId:c1,empId:e1,tecnicoId:t1,atividade:'Avicultura de corte',areaVol:412,unAV:'ha',cidade:'Rio Verde',uf:'GO',lat:'-17.7923',lng:'-50.9192',prazo:D(28),situacao:'Em elaboração'}],
   ['projetos',I('projetos'),{tipo:'Laudo de fauna',titulo:'Levantamento de fauna – Sítio Ferreira',clienteId:c3,empId:e4,tecnicoId:t2,art:'TRT 2026/00112',atividade:'Piscicultura em tanques escavados',areaVol:38,unAV:'ha',cidade:'Sinop',uf:'MT',lat:'-11.8600',lng:'-55.5100',inicio:D(-90),prazo:D(-30),situacao:'Concluído'}],
   ['projetos',I('projetos'),{tipo:'Projeto de sistema de esgoto sanitário (fossa, filtro e sumidouro)',titulo:'Fossa, filtro e sumidouro – vestiários',clienteId:c2,empId:e3,tecnicoId:t1,atividade:'Vestiários da unidade fabril',areaVol:12,unAV:'m³',cidade:'Uberlândia',uf:'MG',prazo:D(45),situacao:'Entregue ao cliente'}],
   ['financeiro',I('financeiro'),{tipo:'A receber – cliente',situacao:'Em aberto',clienteId:c1,descricao:'Parcela 4/6 – licenciamento do armazém',valor:3083.33,vencimento:D(0),forma:'PIX'}],
   ['financeiro',I('financeiro'),{tipo:'A receber – cliente',situacao:'Em aberto',clienteId:c2,descricao:'Elaboração do PGRS – 2ª parcela',valor:4800,vencimento:D(9),forma:'Boleto'}],
   ['financeiro',I('financeiro'),{tipo:'A receber – cliente',situacao:'Em aberto',clienteId:c3,descricao:'Laudo de fauna – saldo final',valor:2500,vencimento:D(-6),forma:'Transferência'}],
   ['financeiro',I('financeiro'),{tipo:'A receber – cliente',situacao:'Recebido / pago',clienteId:c2,descricao:'Elaboração do PGRS – 1ª parcela',valor:4800,vencimento:D(-21),dataPag:D(-21),forma:'Boleto'}],
   ['financeiro',I('financeiro'),{tipo:'A pagar – fornecedor',situacao:'Em aberto',fornecedor:'Laboratório AquaLab Análises',descricao:'Análises de água subterrânea – PM-01',valor:1350,vencimento:D(5),forma:'Boleto'}],
   ['financeiro',I('financeiro'),{tipo:'A pagar – fornecedor',situacao:'Em aberto',fornecedor:'GeoMap Topografia',descricao:'Levantamento planialtimétrico',valor:2200,vencimento:D(14),forma:'PIX'}],
   ['org_tecnicos',o1,{nome:'Patrícia Lemos Andrade',matricula:'SEMMA-0412',cargo:'Analista ambiental',setor:'Licenciamento',situacao:'Ativo',formacao:'Engenharia Florestal',profissao:'Engenheira florestal',conselho:'CREA',registro:'MG-210554'}],
   ['org_tecnicos',o2,{nome:'Henrique Batista Moura',matricula:'SEMMA-0388',cargo:'Fiscal ambiental',setor:'Fiscalização',situacao:'Ativo',formacao:'Gestão Ambiental',profissao:'Tecnólogo em gestão ambiental',conselho:'CRT',registro:'01234567890'}],
   ['org_analises',a1,{protocolo:'2026/1187',processo:'PA-0452/2026',requerente:'Loteamento Jardim das Palmeiras SPE Ltda',tipoProjeto:'Projeto de arborização urbana',empreendimento:'Loteamento residencial – 312 lotes',municipio:'Uberlândia/MG',rt:'Eng. Agr. Lucas Freitas – CREA-MG 198877',entrada:D(-25),analista:o1,prazo:D(5),situacao:'Em análise'}],
   ['org_analises',a2,{protocolo:'2026/1102',requerente:'Mineração Serra Clara Ltda',tipoProjeto:'Plano de lavra',empreendimento:'Extração de areia em leito de rio',municipio:'Uberlândia/MG',entrada:D(-60),analista:o1,prazo:D(-4),situacao:'Aguardando complementação'}],
   ['org_analises',a3,{protocolo:'2026/0990',requerente:'Posto Avenida Combustíveis Ltda',tipoProjeto:'Plano de Gerenciamento de Resíduos Sólidos (PGRS)',empreendimento:'Posto de combustíveis',municipio:'Uberlândia/MG',entrada:D(-80),analista:o1,prazo:D(-35),situacao:'Analisado'}],
   ['org_pareceres',I('org_pareceres'),{numero:'PT-041/2026',analiseId:a3,tipo:'Técnico',conclusao:'Favorável com condicionantes',data:D(-38),tecnicoId:o1,resumo:'Plano atende às exigências, condicionado à apresentação trimestral dos MTRs e certificados de destinação.'}],
   ['org_gestao',I('org_gestao'),{protocolo:'2026/1203',tipo:'Denúncia',interessado:'Associação de Moradores do Bairro Lagoinha',assunto:'Supressão de vegetação em APP do córrego Lagoinha',municipio:'Uberlândia/MG',entrada:D(-3),responsavel:o2,prazo:D(12),situacao:'Em andamento'}],
   ['org_gestao',I('org_gestao'),{protocolo:'2026/1150',tipo:'Certidão',interessado:'Cerâmica Santa Luzia Ltda',assunto:'Certidão de uso e ocupação do solo',municipio:'Uberlândia/MG',entrada:D(-18),responsavel:o1,prazo:D(-2),situacao:'Aberto'}],
   ['documentos',I('documentos'),{titulo:'Laudo de qualidade da água – poço PM-01',categoria:'Laudos',data:D(-160),validade:D(25),clienteId:c1,empId:e1}],
   ['documentos',I('documentos'),{titulo:'Relatório fotográfico da vistoria de campo',categoria:'Fotografias',data:D(-20),clienteId:c2,empId:e3}],
   ['documentos',I('documentos'),{titulo:'Certidão de inteiro teor – matrícula 12.345',categoria:'Documentos do imóvel',data:D(-90),clienteId:c1,empId:e1}],
   ['documentos',I('documentos'),{titulo:'ART de elaboração do PGRS',categoria:'ART',data:D(-30),clienteId:c2,empId:e3}],
   ['documentos',I('documentos'),{titulo:'Contrato social e alterações',categoria:'Documentos do cliente',data:D(-700),clienteId:c2}]];
  try{for(const[e,id,o]of regs)await salvar(e,id,{...o,...X,criado:Date.now()});registrar('exemplo','',`${regs.length} registros`);toast('Dados de exemplo carregados.')}
  catch(e){erroEscrita(e);if(b){b.disabled=false;b.textContent='Carregar exemplos'}}}
async function removerExemplos(){confirmar('Remover todos os registros marcados como exemplo? Os seus próprios cadastros não são afetados.',async()=>{
  for(const e of ENTS)for(const r of S.data[e].filter(x=>x.exemplo))await apagar(e,r.id);registrar('limpou','','');toast('Dados de exemplo removidos.')})}

/* =====================================================================
   MELHORIAS v0.4 — busca, exportação, PDF, renovação, parcelas, checklist,
   perfis, histórico, mapa, financeiro, avisos, lote, assistente, órgão
   ===================================================================== */
const STATUS={licencas:stLic,projetos:stProj,financeiro:stFin,contratos:stCon,pgrs:stPg,org_analises:stAnal,org_gestao:stProc,condicionantes:stCond};
const textoPlano=html=>{const t=document.createElement('template');t.innerHTML=String(html).replace(/<small>/g,' · <small>');return t.content.textContent.replace(/\s+/g,' ').replace(/^ · /,'').trim()};
const slugArq=t=>String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9]+/g,'_').replace(/^_|_$/g,'').slice(0,60);

/* ---------- perfis de acesso ---------- */
const PAPEIS={'Administrador':'Acesso total, inclusive Configurações e perfis','Equipe':'Cadastra e edita tudo, sem acesso às Configurações','Técnico':'Vê apenas os próprios projetos, licenças e empreendimentos; sem financeiro','Consulta':'Somente leitura'};
function papel(){if(S.demo)return'Administrador';const p=S.perfis[S.uid];if(p&&PAPEIS[p.papel])return p.papel;return S.isAdmin?'Administrador':'Equipe'}
function aplicaPapel(){S.canWrite=S.baseWrite&&papel()!=='Consulta';atualizaUsuario();agenda()}
function visivel(ent,r){if(!r||papel()!=='Técnico')return true;const t=S.perfis[S.uid]?.tecnicoId;if(!t)return true;
  if(ent==='financeiro')return false;
  if(ent==='licencas'||ent==='projetos')return r.tecnicoId===t;
  if(ent==='empreendimentos')return r.rtPrincipal===t||(r.rtAux||[]).includes(t);
  if(ent==='pgrs'||ent==='contratos')return r.responsavel===t;
  if(ent==='condicionantes'){const l=by('licencas',r.licId);return r.responsavel===t||(l&&l.tecnicoId===t)}
  return true}

/* ---------- busca global ---------- */
const OCULTA_BUSCA=new Set(['id','por','atualizado','criado','hist','exemplo']);
function buscaGlobal(q){q=q.trim().toLowerCase();if(q.length<2)return[];const R=[];
  for(const e of ENTS){if(e==='movimentacoes')continue;
    for(const r of S.data[e]){if(!visivel(e,r))continue;
      const txt=Object.entries(r).filter(([k,v])=>!OCULTA_BUSCA.has(k)&&!/Id$/.test(k)&&(typeof v==='string'||typeof v==='number')).map(([,v])=>v).join(' ').toLowerCase()+' '+String(ENT[e].rot(r)||'').toLowerCase();
      if(txt.includes(q))R.push({e,r});if(R.length>=60)break}}
  return R.slice(0,14)}
function subBusca(e,r){if(e==='condicionantes'){const l=by('licencas',r.licId);return l?rotLic(l):''}
  if(e==='licencas')return nomeEmp(r.empId);if(e==='empreendimentos'||e==='contratos')return nomeCli(r.clienteId);if(e==='projetos')return curto(r.tipo||'');
  if(e==='financeiro')return brl(r.valor);if(e==='clientes')return r.doc||r.municipio||'';if(e==='org_analises')return r.requerente||'';return''}
function renderBusca(){const box=$('#buscaRes'),q=$('#busca').value;if(!q.trim()){box.hidden=true;return}
  const R=buscaGlobal(q);box.hidden=false;
  box.innerHTML=R.length?R.map(({e,r})=>`<button type="button" class="res" data-open="${e}:${h(r.id)}"><span class="pill ${e.startsWith('org_')?'info':'ok'}">${h(e==='condicionantes'?'Condicionante':ENT[e].sing)}</span><b>${h(e==='condicionantes'?String(r.descricao||'').slice(0,70):ENT[e].rot(r))}</b><small>${h(subBusca(e,r))}</small></button>`).join(''):`<p class="vazio">Nada encontrado para “${h(q)}”.</p>`}

/* ---------- arquivos: Excel e PDF ---------- */
/* Bibliotecas guardadas no próprio projeto (pasta vendor/): SheetJS 0.20.3, jsPDF 4.2.1, AutoTable 5.0.9 */
const LIBS={xlsx:['vendor/xlsx.full.min.js'],pdf:['vendor/jspdf.umd.min.js','vendor/jspdf.plugin.autotable.min.js']};
const carregadas={};
function lib(n){if(!carregadas[n])carregadas[n]=LIBS[n].reduce((p,u)=>p.then(()=>new Promise((ok,er)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>er(new Error('lib'));document.head.append(s)})),Promise.resolve()).catch(e=>{delete carregadas[n];throw e});return carregadas[n]}
async function baixar(nome,blob){
  if(S.dl){try{await S.dl.save({filename:nome,data:blob});toast('Arquivo pronto: '+nome)}catch(e){if(e&&e.code==='declined')return;toast(e&&e.code==='host_unavailable'?'Este aplicativo não salva arquivos. Abra a plataforma no navegador do computador.':'Não foi possível salvar o arquivo.')}return}
  try{const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=nome;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}catch(e){toast('Não foi possível salvar o arquivo nesta visualização.')}}
function valorTexto(f,v,r){if(v==null||v===''||(Array.isArray(v)&&!v.length))return'';
  if(f.t==='date')return fd(v);if(f.t==='ref')return refNome(f.ref,v);if(f.t==='refs')return v.map(id=>refNome(f.ref,id)).join(', ');
  if(f.t==='multi')return v.join(', ');if(f.t==='files')return v.map(x=>x.nome).join(', ');if(f.t==='num')return Number(v);return String(v)}
const pdfTxt=s=>String(s??'').replace(/[–—−]/g,'-').replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/…/g,'...').replace(/→/g,'->');
let logoData=null;
async function logoURL(){if(logoData!==null)return logoData;try{const b=await (await fetch('logo.png')).blob();const im=await createImageBitmap(b);const w=480,c=document.createElement('canvas');c.width=w;c.height=Math.round(im.height*w/im.width);c.getContext('2d').drawImage(im,0,0,c.width,c.height);logoData=c.toDataURL('image/png')/* reduzida: PDF bem mais leve */}catch(e){logoData=''}return logoData}
function novoPdf(or){return new window.jspdf.jsPDF({orientation:or||'portrait',unit:'pt',format:'a4'})}
async function cabecalhoPdf(doc,titulo,sub){const W=doc.internal.pageSize.getWidth();const lg=await logoURL();
  if(lg){try{doc.addImage(lg,'PNG',36,24,140,59,'logo','FAST')}catch(e){}}
  doc.setTextColor(1,39,77);doc.setFont('helvetica','bold');doc.setFontSize(16);doc.text(pdfTxt(titulo),W-36,48,{align:'right',maxWidth:W-230});
  doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(85,103,124);if(sub)doc.text(pdfTxt(sub),W-36,66,{align:'right'});
  doc.setDrawColor(93,187,11);doc.setLineWidth(2);doc.line(36,92,W-36,92);doc.setTextColor(11,32,56);return 108}
function rodapePdf(doc,txt){const n=doc.getNumberOfPages(),W=doc.internal.pageSize.getWidth(),H=doc.internal.pageSize.getHeight();
  for(let i=1;i<=n;i++){doc.setPage(i);doc.setFontSize(8);doc.setTextColor(120,135,150);doc.text(pdfTxt(txt||'Algoritmo Verde · Inteligência Artificial a Serviço do Meio Ambiente'),36,H-20);doc.text(`Página ${i} de ${n}`,W-36,H-20,{align:'right'})}}
async function exportar(fmt){const U=S.ultima;if(!U||!U.L.length){toast('Nada para exportar nesta lista.');return}
  const E=ENT[U.ent],C=COLS[U.ent],nome=`${slugArq(U.titulo)}_${iso(hoje())}`;toast('Gerando arquivo…');
  try{
    if(fmt==='xlsx'){await lib('xlsx');const campos=E.campos.filter(f=>f.t!=='files');
      const linhas=U.L.map(r=>{const o={};if(STATUS[U.ent])o['Situação']=STATUS[U.ent](r);for(const f of campos)o[f.l]=valorTexto(f,r[f.k],r);o['Arquivos anexados']=E.campos.filter(f=>f.t==='files').reduce((s,f)=>s+(r[f.k]||[]).length,0);return o});
      const ws=XLSX.utils.json_to_sheet(linhas);ws['!cols']=Object.keys(linhas[0]).map(k=>({wch:Math.min(50,Math.max(k.length,...linhas.map(l=>String(l[k]??'').length))+2)}));
      const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,U.titulo.replace(/[\\/?*[\]:]/g,' ').slice(0,31));
      await baixar(nome+'.xlsx',new Blob([XLSX.write(wb,{bookType:'xlsx',type:'array'})]))}
    else{await lib('pdf');const doc=novoPdf('landscape');const y=await cabecalhoPdf(doc,U.titulo,`${U.L.length} registro(s) · gerado em ${new Date().toLocaleString('pt-BR')}`);
      doc.autoTable({startY:y,head:[C.cols.map(c=>pdfTxt(c[0]))],body:U.L.map(r=>C.cols.map(c=>pdfTxt(textoPlano(c[1](r))))),styles:{fontSize:8.5,cellPadding:4,textColor:[11,32,56]},headStyles:{fillColor:[1,39,77],textColor:255},alternateRowStyles:{fillColor:[242,246,249]},margin:{left:36,right:36,bottom:36}});
      rodapePdf(doc);await baixar(nome+'.pdf',doc.output('blob'))}
  }catch(e){toast('Não foi possível gerar o arquivo agora. Verifique a conexão e tente de novo.')}}
async function fichaLicenca(id){const l=by('licencas',id);if(!l)return;toast('Gerando ficha…');
  try{await lib('pdf');const doc=novoPdf();let y=await cabecalhoPdf(doc,'Ficha da licença ambiental',`Gerada em ${new Date().toLocaleString('pt-BR')}`);
    const t=by('tecnicos',l.tecnicoId),C=S.data.condicionantes.filter(c=>c.licId===id).sort((a,b)=>String(a.item||'').localeCompare(String(b.item||''),'pt-BR',{numeric:true}));
    const dados=[['Empreendedor',nomeCli(cliDeEmp(l.empId))],['Empreendimento',nomeEmp(l.empId)],['Licença',rotLic(l)],['Órgão emissor',l.orgao||'—'],['Processo administrativo',l.processo||'—'],['Data de emissão',fd(l.emissao)],['Validade',fd(l.vencimento)+(dias(l.vencimento)!=null?` (${dias(l.vencimento)<0?'vencida há '+(-dias(l.vencimento))+' dias':'faltam '+dias(l.vencimento)+' dias'})`:'')],['Situação',stLic(l)],['Responsável técnico',t?`${t.nome}${t.conselho?' · '+t.conselho+' '+(t.registro||''):''}`:'—'],['Licença anexada',(l.arquivo||[]).length?'Sim ('+l.arquivo.map(f=>f.nome).join(', ')+')':'Não']];
    doc.autoTable({startY:y,body:dados.map(([a,b])=>[pdfTxt(a),pdfTxt(b)]),theme:'plain',styles:{fontSize:10,cellPadding:5},columnStyles:{0:{fontStyle:'bold',cellWidth:150,textColor:[1,39,77]}},margin:{left:36,right:36}});
    y=doc.lastAutoTable.finalY+22;doc.setFont('helvetica','bold');doc.setFontSize(12);doc.setTextColor(1,39,77);doc.text(`Condicionantes (${C.filter(c=>c.situacao==='Cumprida').length} de ${C.length} cumpridas)`,36,y);
    doc.autoTable({startY:y+8,head:[['Item','Descrição','Prazo','Responsável','Situação']],body:C.length?C.map(c=>[pdfTxt(c.item||'-'),pdfTxt(c.descricao||''),fd(c.prazo),pdfTxt(c.responsavel?nomeTec(c.responsavel):'-'),pdfTxt(stCond(c))]):[['-','Nenhuma condicionante cadastrada','','','']],styles:{fontSize:9,cellPadding:4},headStyles:{fillColor:[1,39,77]},columnStyles:{1:{cellWidth:230}},margin:{left:36,right:36,bottom:36}});
    if(l.obs){y=doc.lastAutoTable.finalY+20;doc.setFont('helvetica','bold');doc.setFontSize(11);doc.text('Observações',36,y);doc.setFont('helvetica','normal');doc.setFontSize(10);doc.text(doc.splitTextToSize(pdfTxt(l.obs),doc.internal.pageSize.getWidth()-72),36,y+14)}
    rodapePdf(doc);await baixar(`Ficha_${slugArq(rotLic(l))}.pdf`,doc.output('blob'))}catch(e){toast('Não foi possível gerar a ficha agora.')}}
async function pdfParecer(id){const p=by('org_pareceres',id);if(!p)return;const a=by('org_analises',p.analiseId),t=by('org_tecnicos',p.tecnicoId),c=S.cfg||{};toast('Gerando parecer…');
  try{await lib('pdf');const doc=novoPdf(),W=doc.internal.pageSize.getWidth(),H=doc.internal.pageSize.getHeight();let y=48;
    doc.setTextColor(1,39,77);doc.setFont('helvetica','bold');doc.setFontSize(14);doc.text(pdfTxt(c.orgaoNome||'Órgão Público'),W/2,y,{align:'center'});
    doc.setFont('helvetica','normal');doc.setFontSize(9.5);doc.setTextColor(60,72,88);(String(c.orgaoCabecalho||'').split('\n').filter(Boolean).slice(0,4)).forEach((ln,i)=>doc.text(pdfTxt(ln),W/2,y+16+i*12,{align:'center'}));
    y+=16+Math.min(4,String(c.orgaoCabecalho||'').split('\n').filter(Boolean).length)*12+10;doc.setDrawColor(1,39,77);doc.setLineWidth(1.2);doc.line(36,y,W-36,y);y+=28;
    doc.setTextColor(11,32,56);doc.setFont('helvetica','bold');doc.setFontSize(13);doc.text(pdfTxt(`PARECER ${String(p.tipo||'Técnico').toUpperCase()} Nº ${p.numero||'s/n'}`),W/2,y,{align:'center'});y+=14;
    const linhas=[['Protocolo',a?a.protocolo:'-'],['Processo',a&&a.processo||'-'],['Requerente',a&&a.requerente||'-'],['Empreendimento / atividade',a&&a.empreendimento||'-'],['Tipo de projeto',a&&a.tipoProjeto||'-'],['Município',a&&a.municipio||c.orgaoMunicipio||'-'],['Responsável técnico do projeto',a&&a.rt||'-'],['Data do parecer',fd(p.data)]];
    doc.autoTable({startY:y,body:linhas.map(([x,v])=>[pdfTxt(x),pdfTxt(v)]),theme:'grid',styles:{fontSize:9.5,cellPadding:5,lineColor:[210,220,230]},columnStyles:{0:{fontStyle:'bold',cellWidth:170,fillColor:[242,246,249]}},margin:{left:36,right:36}});
    y=doc.lastAutoTable.finalY+24;doc.setFont('helvetica','bold');doc.setFontSize(11);doc.text('CONCLUSÃO',36,y);doc.setFont('helvetica','normal');doc.text(pdfTxt(p.conclusao||'-'),130,y);y+=24;
    doc.setFont('helvetica','bold');doc.text('FUNDAMENTAÇÃO',36,y);y+=16;doc.setFont('helvetica','normal');doc.setFontSize(10.5);
    for(const ln of doc.splitTextToSize(pdfTxt(p.resumo||'Sem fundamentação registrada.'),W-72)){if(y>H-150){doc.addPage();y=60}doc.text(ln,36,y);y+=14}
    y=Math.max(y+50,H-170);if(y>H-90){doc.addPage();y=H-170}
    const dt=pd(p.data)||new Date();doc.text(pdfTxt(`${c.orgaoMunicipio||(a&&a.municipio)||''}${c.orgaoMunicipio||(a&&a.municipio)?', ':''}${dt.toLocaleDateString('pt-BR',{day:'numeric',month:'long',year:'numeric'})}.`),W/2,y,{align:'center'});
    y+=56;doc.setDrawColor(60,72,88);doc.setLineWidth(.6);doc.line(W/2-130,y,W/2+130,y);doc.setFont('helvetica','bold');doc.text(pdfTxt(t?t.nome:'Técnico responsável'),W/2,y+14,{align:'center'});
    doc.setFont('helvetica','normal');doc.setFontSize(9.5);doc.text(pdfTxt([t&&t.cargo,t&&t.conselho&&t.registro?`${t.conselho} ${t.registro}`:'',t&&t.matricula?'Matrícula '+t.matricula:''].filter(Boolean).join(' · ')),W/2,y+27,{align:'center'});
    rodapePdf(doc,'Documento gerado pelo Algoritmo Verde');await baixar(`Parecer_${slugArq(p.numero||'sn')}.pdf`,doc.output('blob'))}catch(e){toast('Não foi possível gerar o PDF do parecer agora.')}}
function proxParecer(){const ano=new Date().getFullYear();let mx=0;for(const p of S.data.org_pareceres){const m=String(p.numero||'').match(/(\d+)\s*\/\s*(\d{4})/);if(m&&+m[2]===ano)mx=Math.max(mx,+m[1])}return`PT-${String(mx+1).padStart(3,'0')}/${ano}`}

/* ---------- prazo legal por tipo de análise ---------- */
function prazoLegal(tipo){const p=(S.cfg.prazos||{})[tipo];return +p>0?+p:(+S.cfg.prazoPadrao>0?+S.cfg.prazoPadrao:60)}
function calcPrazoAnalise(){if(!S.form||S.form.ent!=='org_analises')return;const en=$('#f_entrada'),ti=$('#f_tipoProjeto'),pr=$('#f_prazo');if(!en||!pr)return;
  const n=prazoLegal(ti?ti.value:'');const w=$('#w_prazo small')||(()=>{const s=document.createElement('small');$('#w_prazo').append(s);return s})();w.textContent=`Prazo legal configurado para este tipo: ${n} dias a partir da entrada`;
  if(en.value&&(!pr.value||pr.dataset.auto==='1')){const d=pd(en.value);d.setDate(d.getDate()+n);pr.value=iso(d);pr.dataset.auto='1'}}

/* ---------- checklist de documentos por tipo de projeto ---------- */
const CHECK_BASE=['ART / TRT do responsável técnico','Documentos do cliente (CPF/CNPJ, contrato social)','Matrícula / certidão do imóvel','Coordenadas geográficas','KML da área','Relatório fotográfico'];
const CHECK_TIPO={
 [TIPOS_PROJ[0]]:['Inventário de resíduos por classe (CONAMA 307)','Cronograma da obra','Cadastro/licença das transportadoras','Áreas de destinação licenciadas'],
 'Laudo geológico':['Mapa geológico da área','Sondagens e perfis','Registro fotográfico de afloramentos'],
 'Laudo de cobertura vegetal':['Inventário florístico','Mapa de uso e cobertura do solo','Delimitação de APP e reserva legal'],
 'Laudo hidrológico':['Delimitação da bacia de contribuição','Dados pluviométricos / fluviométricos','Memorial de cálculo de vazões'],
 'Plano de supervisão ambiental':['Lista de programas ambientais','Cronograma de vistorias','Modelo de relatório de supervisão'],
 'Projeto de arborização urbana':['Inventário arbóreo','Lista de espécies indicadas','Planta de locação das mudas'],
 'Laudo hidrogeológico':['Perfil construtivo dos poços','Teste de bombeamento','Análise físico-química da água'],
 'Laudo geotécnico':['Sondagens SPT','Ensaios de laboratório','Análise de estabilidade'],
 'Projeto de aplicação de efluente tratado no solo agrícola':['Caracterização do efluente','Análise de solo','Cálculo da taxa de aplicação','Plano de monitoramento'],
 'Memorial descritivo de ETE':['Memorial de cálculo','Fluxograma do tratamento','Plantas e cortes da ETE'],
 'Cronograma de execução da obra':['Etapas da obra detalhadas','Prazos e marcos por etapa'],
 'Corte e aterro':['Levantamento planialtimétrico','Cálculo de volumes','Seções transversais','Destino do material excedente'],
 'Planta de situação':['Levantamento topográfico','Confrontantes','Escala e indicação do norte'],
 'Planta de localização':['Vias de acesso','Pontos de referência','Escala e indicação do norte'],
 'Projeto de dispersão atmosférica e vibração':['Inventário de fontes de emissão','Dados meteorológicos','Modelagem de dispersão','Medições de vibração'],
 'Consulta a unidades de conservação':['Mapa de distância às UCs','Consulta aos órgãos gestores','Verificação de zona de amortecimento'],
 'Projeto de sistema de esgoto sanitário (fossa, filtro e sumidouro)':['Teste de percolação do solo','Dimensionamento (NBR 7229 e NBR 13969)','Planta e detalhes construtivos'],
 'Plano de lavra':['Título minerário (ANM)','Cálculo de reservas','PRAD – recuperação de área degradada','Planta de lavra'],
 'Plano de aproveitamento econômico de lavra':['Título minerário (ANM)','Estudo de viabilidade econômica','Cronograma de produção'],
 'Laudo de fauna':['Autorização de captura e coleta','Esforço amostral e metodologia','Lista de espécies e status de ameaça'],
 'Projeto de cortinamento vegetal':['Espécies indicadas','Espaçamento e planta de plantio','Cronograma de manutenção']};
function itensChk(r){return[...CHECK_BASE,...(CHECK_TIPO[r.tipo]||[])]}
function autoChk(r){return{'ART / TRT do responsável técnico':!!r.art,'KML da área':(r.kml||[]).length>0,'Coordenadas geográficas':!!(r.lat&&r.lng)}}
function progChk(r){const it=itensChk(r),a=autoChk(r),c=r.check||{};return[it.filter(i=>a[i]||c[i]).length,it.length]}
function checklist(r){const it=itensChk(r),a=autoChk(r),c=r.check||{};const ok=i=>!!(a[i]||c[i]);const[n,t]=progChk(r);
  return bloco(`Checklist de documentos · ${n} de ${t}`,'',`<div class="prog"><i style="width:${n/t*100}%"></i></div><div class="chk">${it.map(i=>`<label class="${ok(i)?'ok':''}"><input type="checkbox" data-chk="${h(r.id)}" value="${h(i)}"${ok(i)?' checked':''}${a[i]||!S.canWrite?' disabled':''}>${h(i)}${a[i]?' <small>automático</small>':''}</label>`).join('')}</div><p class="dica">Itens automáticos são marcados pelo próprio cadastro (ART preenchida, coordenadas e KML anexado).</p>`)}

/* ---------- histórico de alterações ---------- */
function historicoAlt(ent,r){const H=(r.hist||[]).slice().reverse();if(!H.length)return'';
  return`<details class="card sec hist2"><summary><h2 style="display:inline">Histórico de alterações · ${H.length}</h2></summary><div class="list">${H.map(x=>`<div class="li" style="cursor:default"><span class="av" style="width:30px;height:30px;font-size:12px">${h(ini(S.nomes[x.u]||'?'))}</span><div><b>${h(S.nomes[x.u]||'Alguém')}</b> ${x.a==='criou'?'cadastrou o registro':'alterou '+h((x.c||[]).join(', ')||'dados')}</div><time>${new Date(x.q).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})}</time></div>`).join('')}</div></details>`}

/* ---------- ações extras do detalhe ---------- */
function acoesExtra(ent,r){let b='';
  if(ent==='licencas'){b+=`<button class="btn" type="button" data-ficha="${h(r.id)}">${ic('pdf')}Ficha em PDF</button>`;if(S.canWrite&&!r.renovadaPor)b+=`<button class="btn pri" type="button" data-renovar="${h(r.id)}">${ic('refresh')}Renovar licença</button>`}
  if(ent==='org_pareceres')b+=`<button class="btn pri" type="button" data-parecerpdf="${h(r.id)}">${ic('pdf')}Gerar PDF do parecer</button>`;
  if(ent==='contratos'&&S.canWrite)b+=`<button class="btn pri" type="button" data-parcelas="${h(r.id)}">${ic('pay')}Gerar parcelas</button>`;
  return b}
function extrasTopo(ent,r){let s='';
  if(ent==='licencas'&&(r.anterior||r.renovadaPor)){const a=by('licencas',r.anterior),n=by('licencas',r.renovadaPor);
    s+=`<div class="card sec renov">${ic('refresh')}<div>${a?`Esta licença renova a <button type="button" class="lk" data-open="licencas:${h(a.id)}">${h(rotLic(a))}</button>. `:''}${n?`Foi renovada pela <button type="button" class="lk" data-open="licencas:${h(n.id)}">${h(rotLic(n))}</button>.`:''}</div></div>`}
  if(ent==='projetos')s+=checklist(r);
  return s}

/* ---------- renovação e parcelas ---------- */
function renovar(id){const l=by('licencas',id);if(!l)return;
  abrirForm('licencas',null,{tipo:l.tipo,orgao:l.orgao,processo:l.processo,empId:l.empId,tecnicoId:l.tecnicoId,situacaoManual:'Automática (pelas datas)',anterior:l.id,numero:''},{renovar:id})}
function addData(s,intervalo,n){const d=pd(s);if(!d)return s;
  if(intervalo==='Semanal'||intervalo==='Quinzenal'){d.setDate(d.getDate()+n*(intervalo==='Semanal'?7:15));return iso(d)}
  const m={Mensal:1,Bimestral:2,Trimestral:3}[intervalo]||1,dia=d.getDate(),t=new Date(d.getFullYear(),d.getMonth()+n*m,1),ult=new Date(t.getFullYear(),t.getMonth()+1,0).getDate();t.setDate(Math.min(dia,ult));return iso(t)}
async function gerarParcelas(o,contratoId){const c=by('contratos',contratoId);const n=Math.max(1,Math.min(120,Math.round(+o.qtd||1))),tot=Math.round((+o.total||0)*100);
  const base=Math.floor(tot/n),resto=tot-base*n;
  for(let i=0;i<n;i++){await salvar('financeiro',novoId('financeiro'),{tipo:'A receber – cliente',situacao:'Em aberto',clienteId:c?c.clienteId:'',contratoId,descricao:`${o.descricao||('Contrato nº '+(c?c.numero:''))} – parcela ${i+1}/${n}`,valor:(base+(i===n-1?resto:0))/100,vencimento:addData(o.primeiro,o.intervalo,i),forma:o.forma||'',criado:Date.now()})}
  registrar('criou','financeiro',`${n} parcela(s) · ${brl(tot/100)}`);return n}

/* ---------- ações em lote ---------- */
const LOTE={financeiro:[['baixa','Dar baixa (pago hoje)','check','pri'],['cancelar','Cancelar lançamentos','x','dang']],projetos:[['situacao','Alterar situação','edit','azul']]};
function barraLote(key,acoes){const s=S.sel[key];if(!s||!s.size)return'';
  return`<div class="lote">${ic('check')}<b>${s.size} selecionado${s.size>1?'s':''}</b>${acoes.map(([a,t,i,c])=>`<button class="btn sm ${c}" type="button" data-lote="${h(key)}:${a}">${ic(i)}${h(t)}</button>`).join('')}<button class="btn sm" type="button" data-lote="${h(key)}:limpar">Limpar seleção</button></div>`}
async function executarLote(key,acao){const s=S.sel[key];if(acao==='limpar'){s&&s.clear();render();return}if(!s||!s.size)return;const ids=[...s];
  try{
  if(key.startsWith('cond:')&&acao==='cumprir'){for(const id of ids){const c=by('condicionantes',id);if(!c||c.situacao==='Cumprida')continue;const n=semId(c);n.situacao='Cumprida';n.historico=[...(c.historico||[]),{data:iso(hoje()),situacao:'Cumprida',nota:'Baixa em lote',anexos:[],quem:S.uid||'',quando:Date.now()}].slice(-60);await salvar('condicionantes',id,n)}registrar('registrou','condicionantes',`${ids.length} condicionante(s) cumprida(s) em lote`);toast('Condicionantes marcadas como cumpridas.')}
  else if(acao==='baixa'){for(const id of ids){const f=by('financeiro',id);if(!f||f.situacao!=='Em aberto')continue;await salvar('financeiro',id,{...semId(f),situacao:'Recebido / pago',dataPag:f.dataPag||iso(hoje())})}registrar('editou','financeiro',`Baixa em lote de ${ids.length} lançamento(s)`);toast('Baixa registrada.')}
  else if(acao==='cancelar'){for(const id of ids){const f=by('financeiro',id);if(f)await salvar('financeiro',id,{...semId(f),situacao:'Cancelado'})}toast('Lançamentos cancelados.')}
  else if(acao==='situacao'){modal(`<header><h2>Alterar situação de ${ids.length} projeto(s)</h2></header><div class="body"><label class="fld"><span>Nova situação</span><select id="loteSit">${SIT_PROJ.map(x=>`<option>${h(x)}</option>`).join('')}</select></label></div><footer><button class="btn" type="button" data-fechar>${ic('x')}Cancelar</button><button class="btn pri" type="button" id="loteOk">${ic('check')}Aplicar</button></footer>`,1);
    $('#loteOk').onclick=async()=>{const v=$('#loteSit').value;$('#loteOk').disabled=true;try{for(const id of ids){const p=by('projetos',id);if(p)await salvar('projetos',id,{...semId(p),situacao:v})}fecharModal();s.clear();toast('Situação atualizada.');render()}catch(e){fecharModal();erroEscrita(e)}};return}
  s.clear();render()}catch(e){erroEscrita(e)}}

/* ---------- mapa dos empreendimentos ---------- */
const numC=v=>{const n=parseFloat(String(v??'').replace(',','.'));return isNaN(n)?null:n};
function corEmp(e){const L=S.data.licencas.filter(l=>l.empId===e.id&&!['Renovada'].includes(l.situacaoManual));if(!L.length)return'none';
  if(L.some(l=>stLic(l)==='Vencida'))return'bad';if(L.some(l=>{const d=dias(l.vencimento);return d!=null&&d<=30}))return'warn';return'ok'}
async function carregaGeo(){if(S.geo||S.geoCarregando)return;S.geoCarregando=1;try{S.geo=await (await fetch('brasil.json')).json()}catch(e){S.geoErr=1}S.geoCarregando=0;agenda()}
function viewMapa(){const head=`<div class="head"><div><h1>Mapa dos empreendimentos</h1><p>Localização pelas coordenadas cadastradas, colorida pela situação das licenças</p></div><div class="acts"><button class="btn${(S.ui.mapa||'auto')==='auto'?' azul':''}" type="button" data-mapa="auto">${ic('pin')}Aproximar nos pontos</button><button class="btn${S.ui.mapa==='br'?' azul':''}" type="button" data-mapa="br">${ic('map')}Brasil inteiro</button></div></div>`;
  if(!S.geo){carregaGeo();return head+`<div class="card empty"><b>${S.geoErr?'Não foi possível carregar o mapa':'Carregando mapa…'}</b></div>`}
  const pts=[];S.data.empreendimentos.filter(e=>visivel('empreendimentos',e)).forEach(e=>{const la=numC(e.lat),lo=numC(e.lng);if(la!=null&&lo!=null)pts.push({k:'e',ent:'empreendimentos',r:e,la,lo,t:e.nome,s:corEmp(e),sub:nomeCli(e.clienteId)})});
  S.data.projetos.filter(p=>visivel('projetos',p)&&!p.empId).forEach(p=>{const la=numC(p.lat),lo=numC(p.lng);if(la!=null&&lo!=null)pts.push({k:'p',ent:'projetos',r:p,la,lo,t:p.titulo,s:'proj',sub:curto(p.tipo||'')})});
  const sem=S.data.empreendimentos.filter(e=>visivel('empreendimentos',e)&&(numC(e.lat)==null||numC(e.lng)==null));
  let x0=-74.2,x1=-28.6,y0=-34,y1=5.5;
  if((S.ui.mapa||'auto')==='auto'&&pts.length){x0=Math.min(...pts.map(p=>p.lo));x1=Math.max(...pts.map(p=>p.lo));y0=Math.min(...pts.map(p=>p.la));y1=Math.max(...pts.map(p=>p.la));
    const span=Math.max(x1-x0,y1-y0,7),cx=(x0+x1)/2,cy=(y0+y1)/2;x0=cx-span/2-1.5;x1=cx+span/2+1.5;y0=cy-span/2-1.5;y1=cy+span/2+1.5}
  const kx=Math.cos((y0+y1)/2*Math.PI/180),W=(x1-x0)*kx,Hh=y1-y0,P=(lo,la)=>[((lo-x0)*kx).toFixed(3),(y1-la).toFixed(3)];
  const estados=S.geo.map(st=>{let big=st.p[0]||[];st.p.forEach(p=>{if(p.length>big.length)big=p});const c=big.reduce((a,q)=>[a[0]+q[0]/big.length,a[1]+q[1]/big.length],[0,0]);
    return{d:st.p.map(p=>'M'+p.map(q=>P(q[0],q[1]).join(',')).join('L')+'Z').join(''),uf:st.uf,c}});
  const r=Math.max(W,Hh)*.011,fs=Math.max(W,Hh)*.018;
  const cor={bad:'#c0362b',warn:'#e0a03a',ok:'#2fa84f',none:'#7f8ea3',proj:'#0fddf0'};
  const svg=`<svg class="mapa" viewBox="0 0 ${W.toFixed(2)} ${Hh.toFixed(2)}" role="img" aria-label="Mapa do Brasil com ${pts.length} pontos">
   ${estados.map(e=>`<path d="${e.d}" class="uf"/>`).join('')}
   ${estados.map(e=>{const[cx,cy]=P(e.c[0],e.c[1]);return cx>0&&cy>0&&cx<W&&cy<Hh?`<text x="${cx}" y="${cy}" font-size="${fs.toFixed(3)}" class="ufl">${e.uf}</text>`:''}).join('')}
   ${pts.map(p=>{const[cx,cy]=P(p.lo,p.la);return`<g class="pt" data-open="${p.ent}:${h(p.r.id)}" tabindex="0" role="button" aria-label="${h(p.t)}"><title>${h(p.t)} · ${h(p.sub)}</title>${p.k==='p'?`<rect x="${(cx-r*.8).toFixed(3)}" y="${(cy-r*.8).toFixed(3)}" width="${(r*1.6).toFixed(3)}" height="${(r*1.6).toFixed(3)}" transform="rotate(45 ${cx} ${cy})" fill="${cor.proj}" stroke="#01274d" stroke-width="${(r*.25).toFixed(3)}"/>`:`<circle cx="${cx}" cy="${cy}" r="${r.toFixed(3)}" fill="${cor[p.s]}" stroke="#fff" stroke-width="${(r*.3).toFixed(3)}"/>`}</g>`}).join('')}</svg>`;
  const leg=[['bad','Licença vencida'],['warn','Vence em até 30 dias'],['ok','Licenças em dia'],['none','Sem licença'],['proj','Projeto avulso']];
  return head+`<div class="grid mapa-g"><div class="card" style="padding:10px">${svg}</div><div class="card"><h2>Legenda</h2><div class="leg">${leg.map(([k,t])=>`<span><i style="background:${cor[k]};${k==='proj'?'transform:rotate(45deg);border-radius:2px':''}"></i>${t} · ${pts.filter(p=>p.s===k).length}</span>`).join('')}</div>
  <h2 style="margin-top:18px">Pontos no mapa · ${pts.length}</h2><div class="list">${pts.slice(0,14).map(p=>`<button class="li" type="button" data-open="${p.ent}:${h(p.r.id)}"><span class="mk" style="background:${cor[p.s]}"></span><div><b>${h(p.t)}</b><small>${h(p.sub)}</small></div><a class="lk2" href="https://www.google.com/maps?q=${p.la},${p.lo}" target="_blank" rel="noopener">Google Maps</a></button>`).join('')||'<p style="color:var(--mute)">Nenhum ponto com coordenadas.</p>'}</div>
  ${sem.length?`<h2 style="margin-top:18px">Sem coordenadas · ${sem.length}</h2><div class="list">${sem.map(e=>`<button class="li" type="button" data-open="empreendimentos:${h(e.id)}"><span class="mk"></span><div><b>${h(e.nome)}</b><small>Clique para cadastrar latitude e longitude</small></div></button>`).join('')}</div>`:''}</div></div>`}

/* ---------- painel financeiro ---------- */
function graficoFin(){const t=hoje(),M=[];for(let i=-5;i<=3;i++){const d=new Date(t.getFullYear(),t.getMonth()+i,1);M.push({k:`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`,n:d.toLocaleDateString('pt-BR',{month:'short'}).replace('.',''),i})}
  const R=S.data.financeiro.filter(f=>ehReceber(f)&&f.situacao!=='Cancelado'),soma=L=>L.reduce((s,f)=>s+(+f.valor||0),0);
  M.forEach(m=>{m.prev=soma(R.filter(f=>String(f.vencimento||'').startsWith(m.k)));m.rec=soma(R.filter(f=>f.situacao==='Recebido / pago'&&String(f.dataPag||f.vencimento||'').startsWith(m.k)))});
  const mx=Math.max(1,...M.map(m=>Math.max(m.prev,m.rec)));const hj=iso(t);
  const inad={};R.filter(f=>f.situacao==='Em aberto'&&f.vencimento&&f.vencimento<hj).forEach(f=>{const k=f.clienteId||'—';inad[k]=(inad[k]||0)+(+f.valor||0)});
  const IL=Object.entries(inad).sort((a,b)=>b[1]-a[1]),im=Math.max(1,...IL.map(x=>x[1]));
  return`<div class="grid g2" style="margin-bottom:16px"><div class="card"><h2>Recebido × previsto</h2><div class="fc">${M.map(m=>`<div class="m${m.i===0?' atual':''}" title="${h(m.n)}: previsto ${brl(m.prev)} · recebido ${brl(m.rec)}"><div class="bs"><i class="pv" style="height:${m.prev/mx*100}%"></i><i class="rc" style="height:${m.rec/mx*100}%"></i></div><span>${h(m.n)}</span></div>`).join('')}</div><div class="leg"><span><i style="background:var(--info)"></i>Previsto (vencimentos)</span><span><i style="background:var(--leaf)"></i>Recebido</span></div></div>
  <div class="card"><h2>Inadimplência por cliente · ${brl(IL.reduce((s,x)=>s+x[1],0))}</h2>${IL.length?`<div class="bars">${IL.slice(0,6).map(([k,v])=>`<div class="bar"><span>${h(nomeCli(k))}</span><i><em style="width:${v/im*100}%;background:var(--bad)"></em></i><b style="white-space:nowrap">${brl(v)}</b></div>`).join('')}</div>`:'<p style="color:var(--mute)">Nenhum recebimento atrasado. 👍</p>'.replace(' 👍','')}</div></div>`}

/* ---------- avisos por e-mail (prévia) ---------- */
function destinatario(p,tipo){if(!p||p.avisos!=='Sim')return null;const tipos=p.tiposAviso||[];if(tipos.length&&!tipos.includes(tipo))return null;const email=p.emailAvisos||p.email;return email?{nome:p.nome,email}:null}
function envios(){const out=[],hj=hoje(),lim=45;
  const add=(prazo,antes,tipo,ref,txt,para,ir)=>{const d=pd(prazo);if(!d)return;const env=new Date(d);env.setDate(env.getDate()-antes);const dd=Math.round((env-hj)/864e5);if(dd<0||dd>lim)return;para.filter(Boolean).forEach(p=>out.push({data:iso(env),dd,antes,tipo,ref,txt,para:p,ir,prazo}))};
  for(const l of S.data.licencas){if(['Em renovação','Renovada'].includes(l.situacaoManual))continue;const cli=by('clientes',cliDeEmp(l.empId)),tec=by('tecnicos',l.tecnicoId);
    [30,15].forEach(a=>add(l.vencimento,a,'Licenças',rotLic(l),`${nomeEmp(l.empId)} · ${nomeCli(cliDeEmp(l.empId))}`,[destinatario(tec,'Licenças'),destinatario(cli,'Licenças')],['licencas',l.id]))}
  for(const c of S.data.condicionantes){if(['Cumprida','Não aplicável'].includes(c.situacao))continue;const l=by('licencas',c.licId);if(!l)continue;const cli=by('clientes',cliDeEmp(l.empId)),tec=by('tecnicos',c.responsavel||l.tecnicoId);
    [30,15].forEach(a=>add(c.prazo,a,'Condicionantes',`Condicionante ${c.item||''} · ${rotLic(l)}`,String(c.descricao||''),[destinatario(tec,'Condicionantes'),destinatario(cli,'Condicionantes')],['licencas',l.id]))}
  for(const p of S.data.projetos){if(FIM_PROJ.includes(p.situacao)||p.situacao==='Protocolado no órgão')continue;add(p.prazo,15,'Projetos',p.titulo,curto(p.tipo||''),[destinatario(by('tecnicos',p.tecnicoId),'Projetos')],['projetos',p.id])}
  for(const f of S.data.financeiro){if(!ehReceber(f)||f.situacao!=='Em aberto')continue;add(f.vencimento,3,'Pagamentos',`${f.descricao} · ${brl(f.valor)}`,'Lembrete de vencimento',[destinatario(by('clientes',f.clienteId),'Pagamentos')],['financeiro',f.id])}
  return out.sort((a,b)=>a.data.localeCompare(b.data)||a.para.email.localeCompare(b.para.email))}
function assuntoAviso(x){return x.tipo==='Pagamentos'?`[Algoritmo Verde] Lembrete: pagamento vence em ${x.antes} dias`:`[Algoritmo Verde] ${x.tipo==='Projetos'?'Entrega de projeto':x.tipo.slice(0,-1)} vence em ${x.antes} dias – ${x.ref}`}
function previaAviso(x){if(!x)return'<p style="color:var(--mute)">Selecione um envio para ver a prévia.</p>';
  return`<div class="email"><div class="eh"><img src="logo.png" alt="Algoritmo Verde" width="1000" height="421"></div><div class="ec"><p class="meta"><b>Para:</b> ${h(x.para.nome)} &lt;${h(x.para.email)}&gt;<br><b>De:</b> Algoritmo Verde &lt;avisos@seudominio.com.br&gt;<br><b>Assunto:</b> ${h(assuntoAviso(x))}</p>
  <p>Olá, ${h(String(x.para.nome||'').split(' ')[0])}.</p><p>${x.tipo==='Pagamentos'?'Este é um lembrete de pagamento com vencimento próximo:':`Este é um aviso automático de prazo com <b>${x.antes} dias de antecedência</b>:`}</p>
  <table><tr><td>Item</td><td><b>${h(x.ref)}</b></td></tr><tr><td>Detalhes</td><td>${h(x.txt)}</td></tr><tr><td>Prazo</td><td><b>${fd(x.prazo)}</b></td></tr></table>
  <p>${x.tipo==='Licenças'?'Lembre-se: a renovação da licença de operação deve ser requerida com antecedência mínima de 120 dias do vencimento.':x.tipo==='Pagamentos'?'Se o pagamento já foi realizado, desconsidere esta mensagem.':'Acesse a plataforma para registrar o andamento.'}</p>
  <p class="ass">Algoritmo Verde · Inteligência Artificial a Serviço do Meio Ambiente</p></div></div>`}
function viewAvisos(){const E=envios(),hj=E.filter(x=>x.dd===0).length,sem=[...S.data.tecnicos,...S.data.clientes].filter(p=>p.avisos!=='Sim').length;const i=Math.min(S.ui.avisoSel||0,Math.max(0,E.length-1));
  return`<div class="head"><div><h1>Avisos por e-mail</h1><p>Prévia dos envios automáticos dos próximos 45 dias</p></div></div>
  <div class="banner" style="background:var(--infobg);color:var(--info)">Prévia: nenhum e-mail é enviado ainda. O envio real será ativado na etapa final (servidor SMTP). Regras: licenças e condicionantes avisam 30 e 15 dias antes; projetos, 15 dias antes da entrega; pagamentos a receber, 3 dias antes do vencimento.</div>
  <div class="kpis" style="margin-bottom:16px">${kpiN('Envios hoje',hj,'ok')}${kpiN('Próximos 7 dias',E.filter(x=>x.dd<=7).length,'warn')}${kpiN('Próximos 45 dias',E.length,'')}${kpiN('Cadastros sem aviso ativado',sem,'warn')}</div>
  <div class="grid g2"><div class="card" style="padding:6px 10px;overflow-x:auto">${E.length?`<table class="stack"><thead><tr><th>Envio</th><th>Destinatário</th><th>Aviso</th></tr></thead><tbody>${E.map((x,j)=>`<tr class="click${j===i?' sel':''}" data-aviso="${j}" tabindex="0"><td><b>${fd(x.data)}</b><small>${x.dd===0?'hoje':`em ${x.dd} dias`}</small></td><td>${h(x.para.nome)}<small>${h(x.para.email)}</small></td><td><span class="pill ${x.antes<=15?'bad':'warn'}">${x.antes} dias</span> ${h(x.tipo)}<small>${h(x.ref)}</small></td></tr>`).join('')}</tbody></table>`:`<div class="empty"><b>Nenhum envio previsto</b>Ative "Receber avisos por e-mail" nos cadastros de técnicos e clientes.</div>`}</div>
  <div class="card"><h2>Prévia do e-mail</h2>${previaAviso(E[i])}</div></div>
  ${sem?`<p class="dica" style="margin-top:14px">${sem} cadastro(s) de técnicos e clientes ainda sem aviso ativado. Edite o cadastro e marque "Receber avisos por e-mail".</p>`:''}`}

/* ---------- configurações ---------- */
function usuariosConhecidos(){return[...new Set([S.uid,...Object.keys(S.perfis),...S.atividades.map(a=>a.quem),...(S.extraUsers||[])].filter(Boolean))]}
function viewConfig(){if(!(S.isAdmin||S.demo))return`<div class="card empty"><b>Acesso restrito</b>Somente administradores (Editores e o dono da página) alteram as configurações.</div>`;
  const c=S.cfg||{},U=usuariosConhecidos(),tipos=['Plano de Gerenciamento de Resíduos Sólidos (PGRS)',...TIPOS_PROJ];
  return`<div class="head"><div><h1>Configurações</h1><p>Perfis de acesso, dados do órgão e prazos legais</p></div></div>
  <div class="card"><h2>Perfis de acesso</h2><div class="papeis">${Object.entries(PAPEIS).map(([k,v])=>`<div><b>${h(k)}</b><small>${h(v)}</small></div>`).join('')}</div>
  <table class="stack" style="margin-top:12px"><thead><tr><th>Usuário</th><th>Perfil</th><th>Técnico vinculado</th></tr></thead><tbody>${U.map(u=>{const p=S.perfis[u]||{};const pa=p.papel||(u===S.uid&&S.isAdmin?'Administrador':'Equipe');
    return`<tr><td><b>${h(S.nomes[u]||'Usuário')}</b>${u===S.uid?'<small>você</small>':''}</td><td><select data-perfil="${h(u)}" aria-label="Perfil">${Object.keys(PAPEIS).map(k=>`<option${k===pa?' selected':''}>${k}</option>`).join('')}</select></td><td><select data-perfiltec="${h(u)}" aria-label="Técnico vinculado"${pa!=='Técnico'?' disabled':''}><option value="">—</option>${refOpts('tecnicos').map(o=>`<option value="${h(o.v)}"${o.v===p.tecnicoId?' selected':''}>${h(o.l)}</option>`).join('')}</select></td></tr>`}).join('')}</tbody></table>
  ${S.user?`<div class="fld" style="margin-top:12px;max-width:420px"><span>Adicionar pessoa da organização</span><input id="addUser" type="search" placeholder="Digite o nome…" autocomplete="off"><div id="addUserRes" class="list"></div></div>`:''}
  <p class="dica">O perfil controla o que cada pessoa vê e faz nas telas. Quem pode abrir a plataforma e gravar dados continua definido no menu de compartilhamento da página.</p></div>
  <div class="grid g2 sec"><div class="card"><h2>Dados do órgão (cabeçalho dos pareceres)</h2>
  <label class="fld"><span>Nome do órgão</span><input id="cfg_orgaoNome" value="${h(c.orgaoNome||'')}" placeholder="Ex.: Secretaria Municipal de Meio Ambiente"></label>
  <label class="fld" style="margin-top:10px"><span>Município / UF</span><input id="cfg_orgaoMunicipio" value="${h(c.orgaoMunicipio||'')}" placeholder="Ex.: Uberlândia/MG"></label>
  <label class="fld" style="margin-top:10px"><span>Linhas do cabeçalho</span><textarea id="cfg_orgaoCabecalho" placeholder="Prefeitura Municipal de …&#10;Diretoria de Licenciamento Ambiental">${h(c.orgaoCabecalho||'')}</textarea></label></div>
  <div class="card"><h2>Prazos legais por tipo de análise (dias)</h2><label class="fld"><span>Prazo padrão</span><input id="cfg_prazoPadrao" type="number" min="1" value="${h(c.prazoPadrao||60)}"></label>
  <div class="prazos">${tipos.map(t=>`<label><span>${h(curto(t))}</span><input type="number" min="1" data-prazo="${h(t)}" value="${h((c.prazos||{})[t]||'')}" placeholder="${h(c.prazoPadrao||60)}" aria-label="Prazo para ${h(t)}"></label>`).join('')}</div></div></div>
  <div style="margin-top:16px"><button class="btn pri big" type="button" id="cfgSalvar">${ic('check')}Salvar configurações</button></div>
  ${cardBackup()}`}

/* ---------- backup: exportar e importar todos os dados (JSON) ---------- */
function cardBackup(){const n=ENTS.reduce((s,e)=>s+S.data[e].length,0);
  return`<div class="card sec" id="backup"><h2>${ic('folder')}Backup dos dados</h2>
  <p style="margin:0 0 12px;color:var(--mute)">Baixe uma cópia de todos os cadastros (${n} registros) num arquivo .json, ou importe uma cópia feita antes, inclusive de outro navegador ou da demonstração. Os anexos não vão no arquivo: só os nomes deles.</p>
  <div class="up"><button class="btn azul" type="button" id="bkpExp">${ic('down')}Baixar backup</button>
  ${S.canWrite?`<label class="btn"><input type="file" accept=".json,application/json" id="bkpArq">${ic('up')}Importar backup</label>`:''}</div></div>`}
async function exportarBackup(){const dados={};for(const e of ENTS)dados[e]=S.data[e];
  const o={app:'algoritmo-verde',formato:1,gerado:new Date().toISOString(),dados,cfg:S.cfg||{}};
  await baixar(`Backup_Algoritmo_Verde_${iso(hoje())}.json`,new Blob([JSON.stringify(o,null,1)],{type:'application/json'}))}
async function lerBackup(file){let o;try{o=JSON.parse(await file.text())}catch(e){toast('Este arquivo não é um backup válido.');return}
  if(!o||o.app!=='algoritmo-verde'||o.formato!==1||typeof o.dados!=='object'){toast('Este arquivo não é um backup do Algoritmo Verde.');return}
  const regs=[];for(const e of ENTS)for(const r of(Array.isArray(o.dados[e])?o.dados[e]:[]))if(r&&typeof r==='object'&&typeof r.id==='string'&&r.id)regs.push([e,r]);
  if(!regs.length){toast('O backup não tem registros.');return}
  const iguais=regs.filter(([e,r])=>by(e,r.id)).length;
  modal(`<header><h2>Importar backup</h2></header><div class="body"><p style="margin:0 0 8px">O arquivo tem <b>${regs.length} registros</b>, gerado em ${h(fd(String(o.gerado||'').slice(0,10))||'data desconhecida')}.</p>
  <p style="margin:0;color:var(--mute)">${iguais?`${iguais} deles já existem aqui e serão substituídos pela versão do arquivo. `:''}Os demais cadastros que você já tem não são alterados.</p></div>
  <footer><button class="btn" type="button" data-fechar>${ic('x')}Cancelar</button><button class="btn pri" type="button" id="bkpOk">${ic('check')}Importar</button></footer>`,1);
  $('#bkpOk').onclick=async()=>{const b=$('#bkpOk');b.disabled=true;let ok=0;
    try{for(const[e,r]of regs){b.textContent=`Importando ${ok+1} de ${regs.length}…`;await salvar(e,r.id,semId(r));ok++}
      if(o.cfg&&typeof o.cfg==='object'&&Object.keys(o.cfg).length&&!Object.keys(S.cfg||{}).length){if(S.db)await S.db.doc('cfg/geral').set(o.cfg);else{S.cfg=o.cfg;guardaDemo()}}
      registrar('importou','',`${ok} registros`);fecharModal();toast(`Backup importado: ${ok} registros.`)}
    catch(e){fecharModal();toast(`Importação interrompida depois de ${ok} registros. `+msgErro(e))}}}
async function salvarCfg(){const o={orgaoNome:$('#cfg_orgaoNome').value.trim(),orgaoMunicipio:$('#cfg_orgaoMunicipio').value.trim(),orgaoCabecalho:$('#cfg_orgaoCabecalho').value.trim(),prazoPadrao:+$('#cfg_prazoPadrao').value||60,prazos:{}};
  document.querySelectorAll('[data-prazo]').forEach(i=>{if(+i.value>0)o.prazos[i.dataset.prazo]=+i.value});
  try{if(S.db)await S.db.doc('cfg/geral').set(o);else{S.cfg=o;agenda();guardaDemo()}toast('Configurações salvas.')}catch(e){toast(e&&e.code==='invalid_argument'?'Somente administradores podem alterar as configurações.':'Não foi possível salvar agora.')}}
async function salvarPerfil(uid,mud){const o={...(S.perfis[uid]||{papel:'Equipe'}),...mud};if(o.papel!=='Técnico')o.tecnicoId='';
  try{if(S.db)await S.db.doc('cfg_perfis/'+uid).set(o);else{S.perfis[uid]=o;aplicaPapel();guardaDemo()}toast('Perfil atualizado.')}catch(e){toast(e&&e.code==='invalid_argument'?'Somente administradores podem alterar perfis.':'Não foi possível salvar agora.')}}
let tBuscaUser=0;
function buscarUsuarios(q){clearTimeout(tBuscaUser);tBuscaUser=setTimeout(async()=>{const box=$('#addUserRes');if(!box||!S.user||!S.user.search)return;
  try{const r=await S.user.search(q);const L=Array.isArray(r)?r:(r&&(r.results||r.hits))||[];
    box.innerHTML=L.slice(0,8).map(x=>`<button type="button" class="li" data-adduser="${h(x.id)}" data-nome="${h(x.name||'')}"><span class="av" style="width:28px;height:28px;font-size:11px">${h(ini(x.name||'?'))}</span><div><b>${h(x.name||'Sem nome')}</b></div>${ic('plus')}</button>`).join('')||'<p class="dica">Ninguém encontrado.</p>'}catch(e){box.innerHTML='<p class="dica">Busca indisponível.</p>'}},250)}

/* ---------- atalhos e assistente ---------- */
function atalhos(){if(!S.canWrite)return'';const tec=papel()==='Técnico';
  const A=[['clientes','Cliente','users',{}],['projetos','Projeto','proj',{situacao:'Em elaboração'}],['licencas','Licença','lic',{}],...(tec?[]:[['financeiro','Lançamento','pay',{tipo:'A receber – cliente',situacao:'Em aberto'}]]),['documentos','Documento','folder',{}],['org_analises','Análise (órgão)','gov',{situacao:'Aguardando distribuição'}]];
  return`<div class="atalhos">${A.map(([e,t,i,p])=>`<button class="atalho" type="button" data-new="${e}" data-preset="${h(JSON.stringify(p))}"><span class="ai">${ic(i)}</span><span><small>Cadastrar</small>${h(t)}</span><span class="mais">${ic('plus')}</span></button>`).join('')}<button class="atalho wiz" type="button" id="wiz"><span class="ai">${ic('check')}</span><span><small>Passo a passo</small>Assistente de primeiro cadastro</span><span class="mais">${ic('arrow')}</span></button></div>`}

/* ========================= eventos ========================= */
document.addEventListener('click',e=>{
  const cb=e.target.closest('input[data-sel],input[data-selall]');
  if(cb){const k=cb.dataset.sel||cb.dataset.selall,s=S.sel[k]=S.sel[k]||new Set();
    if(cb.dataset.sel){cb.checked?s.add(cb.value):s.delete(cb.value)}
    else{const vis=[...document.querySelectorAll(`input[data-sel="${CSS.escape(k)}"]`)].map(x=>x.value);if(cb.checked)vis.forEach(v=>s.add(v));else s.clear()}
    render();return}
  if(e.target.closest('input[data-chk]'))return;
  if(!e.target.closest('.busca'))$('#buscaRes').hidden=true;
  const t=e.target.closest('button,a,tr[data-open],[data-open]');
  if(!$('#notif').hidden&&!e.target.closest('#notif,#bell')){$('#notif').hidden=true}
  if($('#app').classList.contains('open')&&!e.target.closest('#side,#menuBtn')){$('#app').classList.remove('open');$('#menuBtn').setAttribute('aria-expanded','false')}
  if(!t)return;const d=t.dataset;
  if(t.id==='btnEntrar'){entrar();return}
  if(t.id==='wiz'||t.id==='wiz2'){abrirForm('clientes',null,{tipo:'Pessoa Jurídica'},{wiz:1});return}
  if(t.id==='cfgSalvar'){salvarCfg();return}
  if(t.id==='bkpExp'){exportarBackup();return}
  if(d.exp){exportar(d.exp);return}
  if(d.ficha){fichaLicenca(d.ficha);return}
  if(d.parecerpdf){pdfParecer(d.parecerpdf);return}
  if(d.renovar){renovar(d.renovar);return}
  if(d.parcelas){const c=by('contratos',d.parcelas);abrirForm('parcelas',null,{qtd:'',total:c&&c.valor||'',primeiro:c&&c.inicio||iso(hoje()),intervalo:'Mensal',descricao:c?`Contrato nº ${c.numero}${c.servico?' – '+c.servico:''}`:'',forma:'PIX'},d.parcelas);return}
  if(d.lote){const[k,a]=d.lote.split(/:(?=[^:]+$)/);executarLote(k,a);return}
  if(d.ord){const[k,i]=d.ord.split(/:(?=[^:]+$)/);const u=S.ui[k];if(u){u.ord=u.ord&&u.ord.i===+i?(u.ord.d>0?{i:+i,d:-1}:null):{i:+i,d:1};render()}return}
  if(d.limpaflt){const u=S.ui[d.limpaflt];if(u){u.de=u.ate=u.tec=''};render();return}
  if(d.aviso){S.ui.avisoSel=+d.aviso;render();return}
  if(d.mapa){S.ui.mapa=d.mapa;render();return}
  if(d.adduser){S.extraUsers.push(d.adduser);S.nomes[d.adduser]=d.nome||S.nomes[d.adduser]||'';render();return}
  if(t.id==='sair'){try{sessionStorage.removeItem('av_in')}catch(x){}S.entrou=false;mostraLogin();return}
  if(d.g){S.abertos.has(d.g)?S.abertos.delete(d.g):S.abertos.add(d.g);renderMenu();return}
  if(t.id==='menuBtn'){const ab=$('#app').classList.toggle('open');t.setAttribute('aria-expanded',ab);if(ab){const a=$('#side a.nav');a&&a.focus()}return}
  if(t.id==='bell'){const n=$('#notif');n.hidden=!n.hidden;if(!n.hidden)renderNotif();return}
  if(t.id==='lerTudo'){alertas().forEach(a=>S.lidas.add(a.chave));try{localStorage.setItem('av_lidas',JSON.stringify([...S.lidas].slice(-500)))}catch(x){}render();return}
  if(t.id==='seed'){carregarExemplos();return}
  if(t.id==='unseed'){removerExemplos();return}
  if(t.id==='limpaDemo'){limparDemo();return}
  if(d.r){$('#app').classList.remove('open');S.detalhe=null;if(location.hash==='#'+d.r){e.preventDefault();S.rota=d.r;render()}return}
  if(d.filtro){const[en,f]=d.filtro.split(':');S.ui[en]={q:'',f};S.detalhe=null;if(location.hash==='#'+rotaLista(en)){e.preventDefault();render()}return}
  if('fechar' in d){fecharModal();return}
  if('voltar' in d){S.detalhe=null;render();scrollTo(0,0);return}
  if(d.open){const[en,id]=d.open.split(':');$('#notif').hidden=true;$('#buscaRes').hidden=true;$('#busca').value='';
    if(en==='condicionantes'){const c=by(en,id);if(c){S.detalhe={ent:'licencas',id:c.licId}}}
    else S.detalhe={ent:en,id};
    if(!S.detalhe)return;const rota=rotaDe(S.detalhe.ent,by(S.detalhe.ent,S.detalhe.id));if(ROTAS[rota]){S.rota=rota;abreGrupos(rota);if(location.hash!=='#'+rota)history.replaceState(null,'','#'+rota)}
    render();scrollTo(0,0);return}
  if(d.new){let p={};try{p=d.preset?JSON.parse(d.preset):{}}catch(x){}abrirForm(d.new,null,p);return}
  if(d.edit){const[en,id]=d.edit.split(':');abrirForm(en,id);return}
  if(d.del){const[en,id]=d.del.split(':');excluir(en,id);return}
  if(d.reg){abrirForm('registro',null,{data:iso(hoje())},d.reg);return}
  if(d.chip){const u=S.ui[d.chip]=S.ui[d.chip]||{q:'',f:'Todos',aba:'cad'};u.f=d.v;render();return}
  if(d.aba){S.ui.docs.aba=d.aba;S.ui.docs.f='Todos';render();return}
  if(d.mes){const c=S.cal;S.cal=new Date(c.getFullYear(),c.getMonth()+ +d.mes,1);S.calDia=null;render();return}
  if(d.dia){S.calDia=S.calDia===d.dia?null:d.dia;render();return}
  if(d.rmf){const[k,i]=d.rmf.split(':');S.form.files[k].splice(+i,1);atualizaFiles(k);return}
});
document.addEventListener('keydown',e=>{
  if(e.key==='/'&&!e.target.closest('input,textarea,select')&&$('#modal').hidden){e.preventDefault();$('#busca').focus();return}
  if(e.target.id==='busca'&&e.key==='Enter'){const f=document.querySelector('#buscaRes .res');if(f)f.click();return}
  if(e.target.id==='busca'&&e.key==='ArrowDown'){const f=document.querySelector('#buscaRes .res');if(f){e.preventDefault();f.focus()}return}
  if(e.key==='Tab'&&!$('#modal').hidden){const F=[...$('#modal').querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(x=>x.offsetParent!==null);
    if(F.length){const a=F[0],z=F[F.length-1];if(!$('#modal').contains(document.activeElement)){e.preventDefault();a.focus()}else if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}}
  if(e.key==='Escape'){if(!$('#modal').hidden)fecharModal();else if($('#app').classList.contains('open')){$('#app').classList.remove('open');$('#menuBtn').focus()}else{$('#notif').hidden=true;$('#buscaRes').hidden=true}}
  if(e.key==='Enter'&&e.target.matches('tr[data-open],tr[data-aviso],g[data-open]'))e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))});
document.addEventListener('input',e=>{const t=e.target;
  if(t.dataset.mask){const p=t.value.length;t.value=mask(t.dataset.mask,t.value)}
  if(t.dataset.busca){const k=t.dataset.busca;(S.ui[k]=S.ui[k]||{q:'',f:'Todos',aba:'cad'}).q=t.value;render()}
  if(t.id==='busca')renderBusca();
  if(t.id==='addUser')buscarUsuarios(t.value);
  if(t.id==='f_tipoProjeto')calcPrazoAnalise()});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='bkpArq'&&t.files.length){lerBackup(t.files[0]);t.value='';return}if(t.dataset.up&&t.files.length){enviarArquivos(t.dataset.up,[...t.files]);t.value=''}
  if(t.dataset.flt){const[k,c]=t.dataset.flt.split(/:(?=[^:]+$)/);(S.ui[k]=S.ui[k]||{q:'',f:'Todos'})[c]=t.value;render()}
  if(t.dataset.chk){const p=by('projetos',t.dataset.chk);if(p){const ch={...(p.check||{})};ch[t.value]=t.checked;salvar('projetos',p.id,{...semId(p),check:ch}).catch(erroEscrita)}}
  if(t.dataset.perfil)salvarPerfil(t.dataset.perfil,{papel:t.value});
  if(t.dataset.perfiltec)salvarPerfil(t.dataset.perfiltec,{tecnicoId:t.value});
  if(t.id==='f_prazo')t.dataset.auto='0';
  if(t.id==='f_entrada'||t.id==='f_tipoProjeto')calcPrazoAnalise()});
document.addEventListener('submit',e=>{if(e.target.id==='frm'){e.preventDefault();enviarForm()}});
addEventListener('hashchange',()=>{const r=location.hash.slice(1);if(ROTAS[r]){abreGrupos(r);S.rota=r;if(S.detalhe&&rotaDe(S.detalhe.ent,by(S.detalhe.ent,S.detalhe.id))!==r)S.detalhe=null;render();scrollTo(0,0);$('#main').focus({preventScroll:true})}});

/* ========================= login ========================= */
function mostraLogin(){const l=$('#login');l.hidden=false;$('#app').hidden=true;const a=l.querySelector('.art');if(!a.querySelector('svg'))a.prepend($('#paisagem').content.cloneNode(true))}
function entrar(){S.entrou=true;try{sessionStorage.setItem('av_in','1')}catch(x){}$('#login').hidden=true;$('#app').hidden=false;render()}
function atualizaUsuario(){const n=S.nomes[S.uid]||'Usuário';$('#meNome').textContent=n.split(' ').slice(0,2).join(' ');$('#meAv').textContent=ini(n);
  $('#mePapel').textContent=(S.demo?'Demonstração · ':'')+papel()+(S.canWrite?'':' · leitura');
  $('#loginWho').innerHTML=S.uid||S.nomes[S.uid]?`<b>${h(n)}</b><br><small style="color:var(--mute)">${S.canWrite?'Acesso com permissão de edição':'Acesso somente para leitura'}</small>`:'<b>Visitante</b><br><small style="color:var(--mute)">Conta não identificada nesta visualização</small>'}

async function resolverNomes(){const ids=[...new Set(S.atividades.map(a=>a.quem).concat(S.data.condicionantes.flatMap(c=>(c.historico||[]).map(x=>x.quem))).concat(ENTS.flatMap(e=>S.data[e].flatMap(r=>(r.hist||[]).map(x=>x.u)))).concat(Object.keys(S.perfis)).filter(x=>x&&!(x in S.nomes)))];
  if(!ids.length||!S.user)return;try{const ps=await S.user.profiles(ids);let mud=0;for(const id of ids){S.nomes[id]=ps?.[id]?.name||'';mud=1}if(mud)agenda()}catch(e){}}

/* ========================= inicialização ========================= */
const rotaIni=location.hash.slice(1);if(ROTAS[rotaIni]){S.rota=rotaIni;abreGrupos(rotaIni)}
const hot=window.claude?.hot;
if(hot){hot.snapshot(()=>({rota:S.rota,detalhe:S.detalhe,ui:S.ui}));hot.ready(d=>{if(d&&d.rota&&ROTAS[d.rota]){S.rota=d.rota;abreGrupos(d.rota);S.detalhe=d.detalhe||null;S.ui=d.ui||{};agenda()}})}
let jaEntrou=false;try{jaEntrou=sessionStorage.getItem('av_in')==='1'}catch(x){}
if(jaEntrou){S.entrou=true;$('#app').hidden=false;render()}else mostraLogin();
/* PWA: funciona offline quando hospedado no próprio domínio (não dentro do Claude) */
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)&&!window.claude)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));

(async()=>{
  const cl=window.claude;
  if(!cl||!cl.use){iniciaDemo();return}
  const[db,assets,user]=await Promise.all([cl.use('db').catch(()=>null),cl.use('assets').catch(()=>null),cl.use('user').catch(()=>null)]);
  S.assets=assets;S.user=user;
  if(user){try{S.uid=await user.id()}catch(e){}try{const me=await user.me();if(S.uid)S.nomes[S.uid]=me?.name||''}catch(e){}
    try{const w=await user.can('data.write');S.baseWrite=S.canWrite=w!==false}catch(e){}
    try{S.isAdmin=!!(await user.canEdit())}catch(e){}}
  try{S.dl=await cl.use('downloads')}catch(e){S.dl=null}
  if(!db){iniciaDemo();return}
  S.db=db;atualizaUsuario();
  db.doc('cfg/geral').onSnapshot(sn=>{S.cfg=sn.exists?{...sn.data()}:{};agenda()},()=>{});
  db.collection('cfg_perfis').onSnapshot(sn=>{const P={};sn.docs.forEach(x=>P[x.id]={...x.data()});S.perfis=P;aplicaPapel();resolverNomes()},()=>{});
  let pend=new Set(ENTS);const timer=setTimeout(()=>{if(pend.size){S.lento=true;render()}},10000);
  for(const e of ENTS){db.collection(col(e)).onSnapshot(snap=>{S.data[e]=snap.docs.map(d=>({...d.data(),id:d.id}));if(!snap.metadata.fromCache){pend.delete(e);if(!pend.size){clearTimeout(timer);S.lento=false}}resolverNomes();agenda()},err=>{pend.delete(e);if(!pend.size)clearTimeout(timer);if(err&&err.code==='invalid_argument'){S.canWrite=false;atualizaUsuario()}agenda()})}
  for(const amb of['lic','org'])db.collection(`amb/${amb}/atividades`).orderBy('quando','desc').limit(40).onSnapshot(snap=>{S.ativ[amb]=snap.docs.map(d=>({...d.data(),id:d.id}));juntaAtiv();resolverNomes();agenda()},()=>{});
  render();
})();
}
