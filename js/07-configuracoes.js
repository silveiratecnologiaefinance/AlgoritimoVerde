/* Algoritmo Verde · 07-configuracoes.js — Configurações, backup e atalhos.
   Os arquivos js/01 a js/09 são carregados em ordem pelo index.html e compartilham as mesmas variáveis. */
/* ---------- configurações ---------- */
function usuariosConhecidos(){if(S.org)return(S.membros||[]).map(m=>m.user_id);return[...new Set([S.uid,...Object.keys(S.perfis),...S.atividades.map(a=>a.quem),...(S.extraUsers||[])].filter(Boolean))]}
function viewConfig(){if(!(S.isAdmin||S.demo))return`<div class="head"><div><h1>Configurações</h1></div></div><div class="card empty"><b>Acesso restrito</b>Somente administradores alteram as configurações da organização.</div>${cardConta()}`;
  const c=S.cfg||{},U=usuariosConhecidos(),tipos=['Plano de Gerenciamento de Resíduos Sólidos (PGRS)',...TIPOS_PROJ];
  return`<div class="head"><div><h1>Configurações</h1><p>Perfis de acesso, dados do órgão e prazos legais</p></div></div>
  <div class="card"><h2>Perfis de acesso</h2><div class="papeis">${Object.entries(PAPEIS).map(([k,v])=>`<div><b>${h(k)}</b><small>${h(v)}</small></div>`).join('')}</div>
  <table class="stack" style="margin-top:12px"><thead><tr><th>Usuário</th><th>Perfil</th><th>Técnico vinculado</th>${S.org?'<th><span class="vh">Ações</span></th>':''}</tr></thead><tbody>${U.map(u=>{const p=S.perfis[u]||{};const pa=p.papel||(u===S.uid&&S.isAdmin?'Administrador':'Equipe');
    return`<tr><td><b>${h(S.nomes[u]||'Usuário')}</b>${u===S.uid?'<small>você</small>':''}${S.org?`<small>${h((S.membros.find(m=>m.user_id===u)||{}).email||'')}</small>`:''}</td><td><select data-perfil="${h(u)}" aria-label="Perfil">${Object.keys(PAPEIS).map(k=>`<option${k===pa?' selected':''}>${k}</option>`).join('')}</select></td><td><select data-perfiltec="${h(u)}" aria-label="Técnico vinculado"${pa!=='Técnico'?' disabled':''}><option value="">—</option>${refOpts('tecnicos').map(o=>`<option value="${h(o.v)}"${o.v===p.tecnicoId?' selected':''}>${h(o.l)}</option>`).join('')}</select></td>${S.org?`<td>${u===S.uid?'':`<button class="btn sm" type="button" data-rmembro="${h(u)}">${ic('x')}Remover</button>`}</td>`:''}</tr>`}).join('')}</tbody></table>
  ${S.user?`<div class="fld" style="margin-top:12px;max-width:420px"><span>Adicionar pessoa da organização</span><input id="addUser" type="search" placeholder="Digite o nome…" autocomplete="off"><div id="addUserRes" class="list"></div></div>`:''}
  <p class="dica">${S.org?'O perfil controla o que cada pessoa vê e faz. O banco de dados confere as mesmas regras, mesmo fora destas telas.':'O perfil controla o que cada pessoa vê e faz nas telas. Quem pode abrir a plataforma e gravar dados continua definido no menu de compartilhamento da página.'}</p></div>
  ${cardEquipe()}
  <div class="grid g2 sec"><div class="card"><h2>Dados do órgão (cabeçalho dos pareceres)</h2>
  <label class="fld"><span>Nome do órgão</span><input id="cfg_orgaoNome" value="${h(c.orgaoNome||'')}" placeholder="Ex.: Secretaria Municipal de Meio Ambiente"></label>
  <label class="fld" style="margin-top:10px"><span>Município / UF</span><input id="cfg_orgaoMunicipio" value="${h(c.orgaoMunicipio||'')}" placeholder="Ex.: Uberlândia/MG"></label>
  <label class="fld" style="margin-top:10px"><span>Linhas do cabeçalho</span><textarea id="cfg_orgaoCabecalho" placeholder="Prefeitura Municipal de …&#10;Diretoria de Licenciamento Ambiental">${h(c.orgaoCabecalho||'')}</textarea></label></div>
  <div class="card"><h2>Prazos legais por tipo de análise (dias)</h2><label class="fld"><span>Prazo padrão</span><input id="cfg_prazoPadrao" type="number" min="1" value="${h(c.prazoPadrao||60)}"></label>
  <div class="prazos">${tipos.map(t=>`<label><span>${h(curto(t))}</span><input type="number" min="1" data-prazo="${h(t)}" value="${h((c.prazos||{})[t]||'')}" placeholder="${h(c.prazoPadrao||60)}" aria-label="Prazo para ${h(t)}"></label>`).join('')}</div></div></div>
  <div style="margin-top:16px"><button class="btn pri big" type="button" id="cfgSalvar">${ic('check')}Salvar configurações</button></div>
  ${cardBackup()}${cardConta()}${cardPerigo()}`}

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
      if(o.cfg&&typeof o.cfg==='object'&&Object.keys(o.cfg).length&&!Object.keys(S.cfg||{}).length){if(S.db)await S.db.doc('cfg/geral').set(o.cfg);else if(S.org){await sbGravaCfg(o.cfg);S.cfg=o.cfg}else{S.cfg=o.cfg;guardaDemo()}}
      registrar('importou','',`${ok} registros`);fecharModal();toast(`Backup importado: ${ok} registros.`)}
    catch(e){fecharModal();toast(`Importação interrompida depois de ${ok} registros. `+msgErro(e))}}}
async function salvarCfg(){const o={orgaoNome:$('#cfg_orgaoNome').value.trim(),orgaoMunicipio:$('#cfg_orgaoMunicipio').value.trim(),orgaoCabecalho:$('#cfg_orgaoCabecalho').value.trim(),prazoPadrao:+$('#cfg_prazoPadrao').value||60,prazos:{}};
  document.querySelectorAll('[data-prazo]').forEach(i=>{if(+i.value>0)o.prazos[i.dataset.prazo]=+i.value});
  try{if(S.db)await S.db.doc('cfg/geral').set(o);else if(S.org){await sbGravaCfg(o);S.cfg=o;agenda()}else{S.cfg=o;agenda();guardaDemo()}toast('Configurações salvas.')}catch(e){toast(e&&e.code==='invalid_argument'?'Somente administradores podem alterar as configurações.':'Não foi possível salvar agora.')}}
async function salvarPerfil(uid,mud){const o={...(S.perfis[uid]||{papel:'Equipe'}),...mud};if(o.papel!=='Técnico')o.tecnicoId='';
  try{if(S.db)await S.db.doc('cfg_perfis/'+uid).set(o);else if(S.org){await sbGravaPerfil(uid,o);S.perfis[uid]=o;const m=S.membros.find(x=>x.user_id===uid);if(m){m.papel=o.papel;m.tecnico_id=o.tecnicoId||''}S.isAdmin=S.perfis[S.uid]?.papel==='Administrador';aplicaPapel()}else{S.perfis[uid]=o;aplicaPapel();guardaDemo()}toast('Perfil atualizado.')}catch(e){toast(/pelo menos um Administrador/.test(e&&e.message||'')?'A organização precisa de pelo menos um Administrador.':e&&e.code==='invalid_argument'?'Somente administradores podem alterar perfis.':'Não foi possível salvar agora.');render()}}
let tBuscaUser=0;
function buscarUsuarios(q){clearTimeout(tBuscaUser);tBuscaUser=setTimeout(async()=>{const box=$('#addUserRes');if(!box||!S.user||!S.user.search)return;
  try{const r=await S.user.search(q);const L=Array.isArray(r)?r:(r&&(r.results||r.hits))||[];
    box.innerHTML=L.slice(0,8).map(x=>`<button type="button" class="li" data-adduser="${h(x.id)}" data-nome="${h(x.name||'')}"><span class="av" style="width:28px;height:28px;font-size:11px">${h(ini(x.name||'?'))}</span><div><b>${h(x.name||'Sem nome')}</b></div>${ic('plus')}</button>`).join('')||'<p class="dica">Ninguém encontrado.</p>'}catch(e){box.innerHTML='<p class="dica">Busca indisponível.</p>'}},250)}

/* ---------- atalhos e assistente ---------- */
function atalhos(){if(!S.canWrite)return'';const tec=papel()==='Técnico';
  const A=[['clientes','Cliente','users',{}],['projetos','Projeto','proj',{situacao:'Em elaboração'}],['licencas','Licença','lic',{}],...(tec?[]:[['financeiro','Lançamento','pay',{tipo:'A receber – cliente',situacao:'Em aberto'}]]),['documentos','Documento','folder',{}],['org_analises','Análise (órgão)','gov',{situacao:'Aguardando distribuição'}]];
  return`<div class="atalhos">${A.map(([e,t,i,p])=>`<button class="atalho" type="button" data-new="${e}" data-preset="${h(JSON.stringify(p))}"><span class="ai">${ic(i)}</span><span><small>Cadastrar</small>${h(t)}</span><span class="mais">${ic('plus')}</span></button>`).join('')}<button class="atalho wiz" type="button" id="wiz"><span class="ai">${ic('check')}</span><span><small>Passo a passo</small>Assistente de primeiro cadastro</span><span class="mais">${ic('arrow')}</span></button></div>`}
