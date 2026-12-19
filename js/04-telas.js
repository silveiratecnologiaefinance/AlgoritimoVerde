/* Algoritmo Verde · 04-telas.js — Renderização: menu, alertas, calendário, início, painéis, listas, documentos e detalhe.
   Os arquivos js/01 a js/09 são carregados em ordem pelo index.html e compartilham as mesmas variáveis. */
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
function menuHTML(L,nivel){return L.map(it=>{if(it.adm&&!(S.isAdmin||S.demo||S.org))return'';if(it.fin&&papel()==='Técnico')return'';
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
function linkArq(f){return`<a class="file" ${S.org?`href="#" data-anexo="${h(f.id||'')}"`:`href="/_blob/${encodeURIComponent(f.id)}" target="_blank" rel="noopener"`}><svg><use href="#i-clip"/></svg><span>${h(f.nome||'arquivo')}</span></a>`}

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
  <div class="acts">${acoesExtra(ent,r)}${S.canWrite?`<button class="btn azul" type="button" data-edit="${ent}:${h(id)}">${ic('edit')}Editar</button>${podeApagar(ent,id)?`<button class="btn dang" type="button" data-del="${ent}:${h(id)}">${ic('trash')}Excluir</button>`:''}`:''}</div></div>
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
