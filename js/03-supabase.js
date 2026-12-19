/* Algoritmo Verde · 03-supabase.js — Login por e-mail e banco de dados online (Supabase).
   Usado quando js/00-config.js tem o endereço do Supabase. Sem ele, o site abre só a demonstração.
   Os arquivos js/ são carregados em ordem pelo index.html e compartilham as mesmas variáveis. */

/* ---------- erros ---------- */
function sbErro(er){if(!er)return null;const e=new Error(er.message||'Erro');const st=+(er.status||er.statusCode||0);
  e.code=(er.code==='42501'||er.code==='23514'||st===403||/row-level security/i.test(er.message||''))?'invalid_argument':(er.code||'erro');e.original=er;return e}
async function sbOk(p){const{data,error}=await p;if(error)throw sbErro(error);return data}
function msgAuth(e){const c=e&&e.code,st=+(e&&(e.status||0)),m=String(e&&e.message||'');
  if(c==='invalid_credentials'||/invalid login/i.test(m))return'E-mail ou senha incorretos.';
  if(c==='email_not_confirmed'||/not confirmed/i.test(m))return'Confirme seu e-mail antes de entrar: abra o link que enviamos para você.';
  if(c==='weak_password'||/password should/i.test(m))return'Senha fraca: use pelo menos 8 caracteres, misturando letras e números.';
  if(c==='same_password')return'A nova senha precisa ser diferente da atual.';
  if(st===429||/rate limit/i.test(m))return'Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.';
  if(c==='signup_disabled')return'O cadastro de novas contas está desativado.';
  if(!st||/fetch|network/i.test(m))return'Sem conexão com o servidor. Verifique a internet e tente de novo.';
  return'Não foi possível concluir agora. Tente novamente.'}
const urlBase=()=>location.origin+location.pathname;

/* ---------- gravação (chamadas pela camada de armazenamento) ---------- */
/* Cada registro guarda a "versão" (data da última gravação no banco). Ao salvar, o banco só aceita se
   ninguém mudou o registro nesse meio-tempo: assim uma edição não apaga a de outra pessoa sem aviso. */
const chaveReg=(ent,id)=>ent+':'+id;
function erroConflito(){const e=new Error('conflito');e.code='conflito';return e}
async function sbSalvar(ent,id,dados){const k=chaveReg(ent,id),v=S.versao[k];let L;
  if(v){L=await sbOk(S.sb.from('registros').update({dados}).match({org_id:S.org,ent,id}).eq('atualizado_em',v).select('atualizado_em,criado_por'));
    if(!L.length){sbRecarregaRegistro(ent,id);throw erroConflito()}}
  else{const{data,error}=await S.sb.from('registros').insert({org_id:S.org,ent,id,dados}).select('atualizado_em,criado_por');
    if(error){if(error.code==='23505'){sbRecarregaRegistro(ent,id);throw erroConflito()}throw sbErro(error)}L=data}
  if(L[0]){S.versao[k]=L[0].atualizado_em;S.criador[k]=L[0].criado_por}}
async function sbRecarregaRegistro(ent,id){try{const r=await sbOk(S.sb.from('registros').select('id,dados,atualizado_em,criado_por').match({org_id:S.org,ent,id}).maybeSingle());
  if(r){S.versao[chaveReg(ent,id)]=r.atualizado_em;S.criador[chaveReg(ent,id)]=r.criado_por;trocaLocal(ent,{...r.dados,id})}else{delete S.versao[chaveReg(ent,id)];S.data[ent]=S.data[ent].filter(x=>x.id!==id)}agenda()}catch(e){}}
const sbApagar=(ent,id)=>sbOk(S.sb.from('registros').delete().match({org_id:S.org,ent,id}));
async function sbRegistrar(amb,a){const r=await sbOk(S.sb.from('atividades').insert({org_id:S.org,amb,acao:a.acao,ent:a.ent||'',rotulo:a.rotulo}).select('id,quando').single());if(r)a.quando=r.quando;return r&&r.id}
async function sbGravaCfg(o){const L=await sbOk(S.sb.from('config').update({dados:o}).eq('org_id',S.org).select('org_id'));
  if(!L||!L.length)await sbOk(S.sb.from('config').insert({org_id:S.org,dados:o}))}
const sbGravaPerfil=(uid,o)=>sbOk(S.sb.from('membros').update({papel:o.papel,tecnico_id:o.tecnicoId||''}).match({org_id:S.org,user_id:uid}));

/* ---------- anexos: pasta privada da organização; o link para abrir vale 5 minutos ---------- */
const sbArquivos={async upload(file){
  if(file.size>32*1024*1024){const e=new Error(`${file.name} passa de 32 MB, o limite por arquivo.`);e.code='unsupported_type';throw e}
  const nome=file.name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\w.\-]+/g,'_').slice(-80)||'arquivo';
  /* pasta do registro: <organização>/<tipo>/<código>/arquivo — o banco só libera para quem pode ver o registro */
  const F=S.form||{},ent=F.ent==='registro'?'condicionantes':F.ent,id=F.ent==='registro'?F.ctx:(F.id||F.nid);
  if(!ent||!id||!ENTS.includes(ent)){const e=new Error('Abra o cadastro para anexar arquivos.');e.code='unsupported_type';throw e}
  const tipo=file.type||'application/octet-stream',caminho=`${S.org}/${ent}/${id}/${rid()}-${nome}`;
  await sbOk(S.sb.storage.from('anexos').upload(caminho,file,{contentType:tipo,upsert:false}));
  return{id:caminho,sizeBytes:file.size,contentType:tipo}}};
async function abrirAnexo(id){const w=window.open('','_blank');
  try{const r=await sbOk(S.sb.storage.from('anexos').createSignedUrl(id,300));if(w){w.opener=null;w.location.href=r.signedUrl}else location.href=r.signedUrl}
  catch(e){if(w)w.close();toast('Não foi possível abrir o arquivo agora.')}}

/* ---------- leitura dos dados da organização ---------- */
function aplicaMembros(L){S.membros=L||[];const P={};for(const m of S.membros){P[m.user_id]={papel:m.papel,tecnicoId:m.tecnico_id||''};S.nomes[m.user_id]=m.nome||m.email||'Usuário'}
  S.perfis=P;S.isAdmin=P[S.uid]?.papel==='Administrador';aplicaPapel()}
const sbMembros=()=>sbOk(S.sb.from('membros').select('user_id,papel,tecnico_id,nome,email').eq('org_id',S.org).order('nome'));
const sbConvites=()=>sbOk(S.sb.from('convites').select('email,papel,criado_em').eq('org_id',S.org).order('criado_em'));
async function sbCarregar(){const sb=S.sb,o=S.org;
  const[cfg,mem,conv]=await Promise.all([sbOk(sb.from('config').select('dados').eq('org_id',o).maybeSingle()),sbMembros(),sbConvites()]);
  S.cfg=(cfg&&cfg.dados)||{};aplicaMembros(mem);S.convites=conv||[];
  const D={};ENTS.forEach(e=>D[e]=[]);
  const V={},C={};
  for(let de=0;;de+=1000){const L=await sbOk(sb.from('registros').select('ent,id,dados,atualizado_em,criado_por').eq('org_id',o).order('ent').order('id').range(de,de+999));
    for(const r of L)if(D[r.ent]){D[r.ent].push({...r.dados,id:r.id});V[chaveReg(r.ent,r.id)]=r.atualizado_em;C[chaveReg(r.ent,r.id)]=r.criado_por}if(L.length<1000)break}
  S.versao=V;S.criador=C;
  ENTS.forEach(e=>S.data[e]=D[e]);
  const[al,ao]=await Promise.all(['lic','org'].map(amb=>sbOk(sb.from('atividades').select('id,quando,acao,ent,rotulo,quem').eq('org_id',o).eq('amb',amb).order('quando',{ascending:false}).limit(40))));
  S.ativ={lic:al,org:ao};juntaAtiv()}
async function sbRecarregaMembros(){try{const L=await sbMembros();
  if(!L.some(m=>m.user_id===S.uid)){toast('Seu acesso a esta organização foi removido.');try{localStorage.removeItem('av_org')}catch(x){}setTimeout(()=>location.replace(urlBase()),2500);return}
  aplicaMembros(L);if(S.isAdmin)S.convites=await sbConvites();agenda()}catch(e){}}

/* ---------- tempo real: o que outra pessoa da equipe grava aparece na hora ---------- */
function trocaLocal(ent,r){const L=S.data[ent],i=L.findIndex(x=>x.id===r.id);if(i<0)L.push(r);else L[i]=r}
function novoDoBanco(r){if(!r||r.org_id!==S.org||!S.data[r.ent])return;const k=chaveReg(r.ent,r.id);
  S.versao[k]=r.atualizado_em;S.criador[k]=r.criado_por;trocaLocal(r.ent,{...r.dados,id:r.id});agenda()}
function sbTempoReal(){const o=S.org,f=`org_id=eq.${o}`;let jaConectou=false;
  const apagado=p=>{const r=p.old||{};if(r.org_id!==o||!S.data[r.ent])return;S.data[r.ent]=S.data[r.ent].filter(x=>x.id!==r.id);agenda()};
  S.canal=S.sb.channel('org:'+o)
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'registros',filter:f},p=>novoDoBanco(p.new))
    .on('postgres_changes',{event:'UPDATE',schema:'public',table:'registros',filter:f},p=>novoDoBanco(p.new))
    .on('postgres_changes',{event:'DELETE',schema:'public',table:'registros'},apagado)
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'atividades',filter:f},p=>{const a=p.new;if(!a||a.org_id!==o||!S.ativ[a.amb])return;const L=S.ativ[a.amb];
      if(L.some(x=>String(x.id)===String(a.id)))return;L.unshift({id:a.id,quando:a.quando,acao:a.acao,ent:a.ent,rotulo:a.rotulo,quem:a.quem});
      S.ativ[a.amb]=L.sort((x,y)=>y.quando-x.quando).slice(0,40);juntaAtiv();agenda()})
    .on('postgres_changes',{event:'*',schema:'public',table:'config',filter:f},p=>{if(p.new&&p.new.org_id===o){S.cfg=p.new.dados||{};agenda()}})
    .on('postgres_changes',{event:'*',schema:'public',table:'membros'},p=>{const r=p.new&&p.new.org_id?p.new:p.old;if(r&&r.org_id===o)sbRecarregaMembros()})
    .subscribe(st=>{if(st==='SUBSCRIBED'){if(jaConectou)sbCarregar().then(agenda).catch(()=>{});jaConectou=true;S.offline=false}
      else if(st==='CHANNEL_ERROR'||st==='TIMED_OUT')S.offline=true})}

/* ---------- equipe: convites e membros (só administradores; o banco confere de novo) ---------- */
async function convidar(){const em=($('#cvEmail').value||'').trim().toLowerCase(),pa=$('#cvPapel').value;
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)){toast('Digite um e-mail válido.');return}
  if(S.membros.some(m=>m.email===em)){toast('Essa pessoa já faz parte da organização.');return}
  try{const{error}=await S.sb.from('convites').insert({org_id:S.org,email:em,papel:pa});
    if(error&&error.code==='23505')await sbOk(S.sb.from('convites').update({papel:pa}).match({org_id:S.org,email:em}));else if(error)throw sbErro(error);
    S.convites=await sbConvites();render();
    toast(`Convite registrado. Envie o endereço do site para ${em}: a pessoa cria a conta com esse e-mail e já entra na organização.`)}
  catch(e){toast(e.code==='invalid_argument'?'Somente administradores convidam pessoas.':'Não foi possível registrar o convite.')}}
function cancelarConvite(em){confirmar(`Cancelar o convite de <b>${h(em)}</b>?`,async()=>{try{await sbOk(S.sb.from('convites').delete().match({org_id:S.org,email:em}));S.convites=await sbConvites();render();toast('Convite cancelado.')}catch(e){toast('Não foi possível cancelar o convite.')}})}
function removerMembro(uid){const m=S.membros.find(x=>x.user_id===uid);if(!m)return;
  confirmar(`Remover <b>${h(m.nome||m.email)}</b> da organização? A pessoa perde o acesso aos dados na hora. Os cadastros feitos por ela continuam.`,async()=>{
    try{await sbOk(S.sb.from('membros').delete().match({org_id:S.org,user_id:uid}));await sbRecarregaMembros();render();toast('Pessoa removida.')}
    catch(e){toast(/administrador/i.test(e.message)?'A organização precisa de pelo menos um Administrador.':'Não foi possível remover agora.')}})}
function cardEquipe(){if(!S.sb||!S.org)return'';const P=Object.keys(PAPEIS);
  return`<div class="card sec" id="equipe"><h2>${ic('users')}Equipe e convites</h2>
  <p style="margin:0 0 12px;color:var(--mute)">Convide pelo e-mail. A pessoa cria a conta no site com esse mesmo e-mail e entra direto na organização, com o perfil escolhido.</p>
  <form id="formConvite" class="convite" novalidate><label class="fld"><span>E-mail</span><input id="cvEmail" type="email" autocomplete="off" placeholder="nome@empresa.com.br"></label>
  <label class="fld"><span>Perfil</span><select id="cvPapel">${P.map(k=>`<option${k==='Equipe'?' selected':''}>${k}</option>`).join('')}</select></label>
  <button class="btn pri" type="submit">${ic('plus')}Convidar</button></form>
  ${(S.convites||[]).length?`<h3 class="sub">Convites aguardando cadastro</h3><div class="list">${S.convites.map(c=>`<div class="li" style="cursor:default"><div><b>${h(c.email)}</b><small>${h(c.papel)} · desde ${h(fd(String(c.criado_em).slice(0,10)))}</small></div><button class="btn sm" type="button" data-cvdel="${h(c.email)}">${ic('x')}Cancelar</button></div>`).join('')}</div>`:''}
  ${S.orgs&&S.orgs.length>1?`<h3 class="sub">Suas organizações</h3><div class="list">${S.orgs.map(o=>`<button type="button" class="li" data-org="${h(o.id)}"${o.id===S.org?' aria-current="true" disabled':''}><div><b>${h(o.nome)}</b><small>${h(o.papel)}${o.id===S.org?' · aberta agora':''}</small></div>${o.id===S.org?'':ic('arrow')}</button>`).join('')}</div>`:''}
  <p class="dica"><button type="button" class="lnk" id="outraOrg">Criar outra organização</button></p></div>`}

/* ---------- tela de login, criar conta (2 passos) e completar cadastro ---------- */
const ATUACOES=['Técnico / consultor ambiental','Empresa (empreendedor)','Órgão público (analista ou fiscal)','Estudante / outro'];
const CONSELHOS=['CREA','CRBio','CRQ','CFT','CRT','CAU','CRMV','CRA','CRGeo','Outro','Não possuo'];
function campoLg(id,rot,tipo,auto,o={}){return`<label class="fld${o.w?' w2':''}"><span>${rot}${o.opc?' <em>(opcional)</em>':''}</span><input id="${id}" type="${tipo}" autocomplete="${auto}"${tipo==='email'?' inputmode="email" autocapitalize="off" spellcheck="false"':''}${o.mask?` data-mask="${o.mask}" inputmode="numeric"`:''}${o.ph?` placeholder="${h(o.ph)}"`:''} value="${h(o.v||'')}"></label>`}
function selLg(id,rot,L,v,o={}){return`<label class="fld${o.w?' w2':''}"><span>${rot}${o.opc?' <em>(opcional)</em>':''}</span><select id="${id}"><option value="">Selecione…</option>${L.map(x=>`<option${x===v?' selected':''}>${h(x)}</option>`).join('')}</select></label>`}
const G_ICONE='<svg class="g" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
const botaoGoogle=t=>`<div class="ou"><span>ou</span></div><button type="button" class="btn big google" id="lgGoogle">${G_ICONE}${t}</button>`;
function formPerfil(d,comNome){return`${comNome?campoLg('pfNome','Nome completo','text','name',{v:d.nome,w:1}):''}
  <fieldset class="lgrupo"><legend>Contato</legend><div class="lduas">${campoLg('pfTel','Telefone / WhatsApp','tel','tel',{mask:'tel',v:d.tel,ph:'(00) 00000-0000'})}${campoLg('pfCpf','CPF','text','off',{mask:'cpf',v:d.cpf,opc:1})}</div></fieldset>
  <fieldset class="lgrupo"><legend>Como você atua</legend>${selLg('pfAtuacao','Atuação principal',ATUACOES,d.atuacao,{w:1})}</fieldset>
  <fieldset class="lgrupo"><legend>Formação e registro profissional</legend><div class="lduas">
    ${campoLg('pfFormacao','Formação','text','off',{v:d.formacao,ph:'Ex.: Engenharia Ambiental'})}${campoLg('pfProfissao','Profissão','text','organization-title',{v:d.profissao,ph:'Ex.: Engenheira ambiental'})}
    ${campoLg('pfEspecialidade','Especialidade','text','off',{v:d.especialidade,opc:1,w:1,ph:'Ex.: Licenciamento, fauna e flora, resíduos'})}
    ${selLg('pfConselho','Conselho profissional',CONSELHOS,d.conselho)}${campoLg('pfRegistro','Nº do registro','text','off',{v:d.registro,opc:1})}
    ${selLg('pfUf','Estado do registro',UFS,d.uf_conselho,{opc:1})}</div></fieldset>
  <fieldset class="lgrupo"><legend>Empresa ou órgão</legend><div class="lduas">${campoLg('pfEmpresa','Empresa, consultoria ou órgão','text','organization',{v:d.empresa,opc:1})}${campoLg('pfCargo','Cargo','text','off',{v:d.cargo,opc:1})}</div></fieldset>
  <label class="aceite"><input type="checkbox" id="pfTermos"${d.termos_em?' checked':''}><span>Li e aceito os <a href="termos.html" target="_blank" rel="noopener">Termos de uso</a> e a <a href="privacidade.html" target="_blank" rel="noopener">Política de privacidade</a>.</span></label>`}
function lePerfil(comNome){const v=id=>(($('#'+id)||{}).value||'').trim();
  const d={tel:v('pfTel'),cpf:v('pfCpf'),atuacao:v('pfAtuacao'),formacao:v('pfFormacao'),profissao:v('pfProfissao'),especialidade:v('pfEspecialidade'),conselho:v('pfConselho'),registro:v('pfRegistro'),uf_conselho:v('pfUf'),empresa:v('pfEmpresa'),cargo:v('pfCargo')};
  if(comNome)d.nome=v('pfNome');
  if(comNome&&d.nome.length<2)return'Digite seu nome completo.';
  if(dig(d.tel).length<10)return'Digite um telefone com DDD.';
  if(d.cpf&&!cpfOk(d.cpf))return'CPF inválido. Confira os números ou deixe em branco.';
  if(!d.atuacao)return'Escolha como você atua.';
  if(!d.conselho)return'Escolha o conselho profissional (ou "Não possuo").';
  if(!$('#pfTermos').checked)return'Para continuar, aceite os Termos de uso e a Política de privacidade.';
  d.perfil_ok=1;d.termos_em=new Date().toISOString();return d}

function telaLogin(modo,msg,foco){S.lgModo=modo;const T={entrar:'Entrar na plataforma',criar:'Criar conta',criar2:'Criar conta',perfil:'Complete seu cadastro',esqueci:'Recuperar a senha',nova:'Definir nova senha',org:'Sua organização',carregando:'Entrando…'};
  $('#loginTit').textContent=T[modo]||T.entrar;const m=msg?`<p class="lmsg${msg.ok?' ok':''}" id="lgMsg" role="alert">${h(msg.t)}</p>`:'<p class="lmsg" id="lgMsg" role="alert"></p>';
  const c=S.cad||{};let html;
  if(modo==='carregando')html=`<div class="who" role="status">Carregando os dados da sua organização…</div>`;
  else if(modo==='org')html=(S.orgs.length?`<p class="lsub">Escolha qual organização abrir:</p><div class="list">${S.orgs.map(o=>`<button type="button" class="li" data-org="${h(o.id)}"><div><b>${h(o.nome)}</b><small>${h(o.papel)}</small></div>${ic('arrow')}</button>`).join('')}</div>`
      :`<div class="who">Você ainda não faz parte de nenhuma organização.<br><small>Se a sua empresa ou órgão já usa o Algoritmo Verde, peça a um administrador que convide o e-mail <b>${h(S.email||'')}</b> e entre de novo. Ou crie a sua organização:</small></div>`)
    +`<form id="formOrg" class="flogin" novalidate>${campoLg('orgNome','Nome da nova organização','text','organization',{v:S.orgs.length?'':(S.meta&&S.meta.empresa)||''})}${m}<button class="btn ${S.orgs.length?'':'pri '}big" type="submit" id="orgCriar">${ic('plus')}Criar organização</button></form>
    <div class="lalt"><button type="button" class="lnk" id="lgSair">Sair desta conta</button></div>`;
  else if(modo==='criar')html=`<p class="passo">Passo 1 de 2 · Dados de acesso</p><form id="formLogin" class="flogin" novalidate>
    ${campoLg('lgNome','Nome completo','text','name',{v:c.nome})}${campoLg('lgEmail','E-mail','email','email',{v:c.email})}
    ${campoLg('lgSenha','Senha (mínimo de 8 caracteres)','password','new-password')}${campoLg('lgSenha2','Confirme a senha','password','new-password')}${m}
    <button class="btn pri big" type="submit" id="lgEnviar">Continuar ${ic('arrow')}</button></form>${botaoGoogle('Criar conta com Google')}
    <div class="lalt"><button type="button" class="lnk" data-lg="entrar">Já tenho conta: entrar</button></div>`;
  else if(modo==='criar2'||modo==='perfil')html=`${modo==='criar2'?'<p class="passo">Passo 2 de 2 · Perfil profissional</p>':'<p class="lsub">Faltam alguns dados para concluir o seu cadastro. Eles também preenchem o seu cadastro de técnico.</p>'}
    <form id="formLogin" class="flogin largo" novalidate>${formPerfil(modo==='perfil'?(S.meta||{}):c,modo==='perfil')}${m}
    <div class="lacoes">${modo==='criar2'?`<button type="button" class="btn big" data-lg="criar">Voltar</button>`:''}<button class="btn pri big" type="submit" id="lgEnviar">${modo==='criar2'?'Criar conta':'Salvar e continuar'} ${ic('check')}</button></div></form>
    ${modo==='perfil'?'<div class="lalt"><button type="button" class="lnk" id="lgSair">Sair desta conta</button></div>':''}`;
  else html=`<form id="formLogin" class="flogin" novalidate>${modo!=='nova'?campoLg('lgEmail','E-mail','email','email'):''}
    ${modo!=='esqueci'?campoLg('lgSenha',modo==='entrar'?'Senha':'Nova senha (mínimo de 8 caracteres)','password',modo==='entrar'?'current-password':'new-password'):''}${m}
    <button class="btn pri big" type="submit" id="lgEnviar">${{entrar:'Entrar',esqueci:'Enviar link por e-mail',nova:'Salvar nova senha'}[modo]} ${ic('arrow')}</button></form>
    ${modo==='entrar'?botaoGoogle('Entrar com Google'):''}
    <div class="lalt">${modo==='entrar'?`<button type="button" class="lnk" data-lg="criar">Criar conta</button><button type="button" class="lnk" data-lg="esqueci">Esqueci minha senha</button>`:modo==='nova'?'':`<button type="button" class="lnk" data-lg="entrar">Voltar para entrar</button>`}</div>`;
  $('#loginCorpo').innerHTML=html;$('#btnDemo').hidden=modo!=='entrar';$('#login').classList.toggle('cadastro',modo==='criar2'||modo==='perfil');$('#login').classList.toggle('so-form',modo!=='entrar');
  if(foco){const i=$('#loginCorpo input,#loginCorpo select');if(i)i.focus();$('#login .box').scrollTop=0}}

async function entrarGoogle(){const b=$('#lgGoogle');if(b)b.disabled=true;
  const{error}=await S.sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:urlBase(),queryParams:{prompt:'select_account'}}});
  if(error){if(b)b.disabled=false;const p=$('#lgMsg');if(p){p.className='lmsg';p.textContent=/provider is not enabled|unsupported provider/i.test(error.message||'')?'O login com Google ainda não foi ativado no servidor. Use e-mail e senha por enquanto.':msgAuth(error)}}}

async function enviarLogin(){const m=S.lgModo,v=id=>(($('#'+id)||{}).value||'').trim(),email=v('lgEmail').toLowerCase(),senha=($('#lgSenha')||{}).value||'';
  const erro=t=>{const p=$('#lgMsg');p.className='lmsg';p.textContent=t;p.scrollIntoView({block:'nearest'})};
  if(m==='criar'){if(v('lgNome').length<2)return erro('Digite seu nome completo.');
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return erro('Digite um e-mail válido.');
    if(senha.length<8)return erro('A senha precisa ter pelo menos 8 caracteres.');
    if(senha!==$('#lgSenha2').value)return erro('As duas senhas não são iguais.');
    S.cad={...(S.cad||{}),nome:v('lgNome'),email,senha};telaLogin('criar2',null,1);return}
  if(m!=='nova'&&m!=='criar2'&&m!=='perfil'&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return erro('Digite um e-mail válido.');
  if(m==='entrar'&&!senha)return erro('Digite sua senha.');
  if(m==='nova'&&senha.length<8)return erro('A senha precisa ter pelo menos 8 caracteres.');
  let perfil=null;if(m==='criar2'||m==='perfil'){perfil=lePerfil(m==='perfil');if(typeof perfil==='string')return erro(perfil)}
  const b=$('#lgEnviar');b.disabled=true;
  try{const A=S.sb.auth;
    if(m==='entrar'){const{data,error}=await A.signInWithPassword({email,password:senha});if(error)throw error;iniciaSessao(data.session)}
    else if(m==='criar2'){const c=S.cad;Object.assign(c,perfil);
      const{data,error}=await A.signUp({email:c.email,password:c.senha,options:{data:{...perfil,nome:c.nome},emailRedirectTo:urlBase()+'?confirmado=1'}});if(error)throw error;
      const em=c.email;S.cad=null;
      if(data.session)iniciaSessao(data.session);else telaLogin('entrar',{t:`Conta criada! Enviamos um link de confirmação para ${em}. Abra o e-mail, clique no link e depois entre com sua senha. Não chegou? Veja a caixa de spam.`,ok:1})}
    else if(m==='perfil'){const{data,error}=await A.updateUser({data:perfil});if(error)throw error;S.orgs=null;iniciaSessao(data.user?{user:data.user}:(await A.getSession()).data.session)}
    else if(m==='esqueci'){const{error}=await A.resetPasswordForEmail(email,{redirectTo:urlBase()+'?recuperar=1'});if(error)throw error;
      telaLogin('entrar',{t:'Se houver uma conta com esse e-mail, enviamos um link para criar uma nova senha. Abra o link neste mesmo navegador.',ok:1})}
    else if(m==='nova'){const{error}=await A.updateUser({password:senha});if(error)throw error;S.recuperando=false;toast('Senha alterada.');
      const{data}=await A.getSession();if(data.session)iniciaSessao(data.session);else telaLogin('entrar')}
  }catch(e){erro(msgAuth(e))}finally{if(b.isConnected)b.disabled=false}}

/* cadastro de técnico criado a partir do perfil de quem criou a organização */
function tecnicoDoPerfil(){const d=S.meta||{};if(!d.perfil_ok)return null;const orgao=/^Órgão/.test(d.atuacao||'');
  const r={nome:S.nomes[S.uid]||'',cpf:d.cpf||'',formacao:d.formacao||'',profissao:d.profissao||'',especialidade:d.especialidade||'',situacao:'Ativo',tel:d.tel||'',email:S.email||''};
  if(orgao)Object.assign(r,{cargo:d.cargo||'',registro:d.registro||'',conselho:d.conselho==='Não possuo'?'':d.conselho||''});
  else Object.assign(r,{conselho:d.conselho==='Não possuo'?'':d.conselho||'',registro:[d.registro,d.uf_conselho].filter(Boolean).join('/')});
  return{ent:orgao?'org_tecnicos':'tecnicos',r}}

async function criarOrg(){const nome=(($('#orgNome')||{}).value||'').trim(),p=$('#lgMsg');
  if(nome.length<2){p.className='lmsg';p.textContent='Digite o nome da organização.';return}
  const b=$('#orgCriar');b.disabled=true;
  try{const id=await sbOk(S.sb.rpc('criar_organizacao',{nome}));S.orgs.push({id,nome,papel:'Administrador'});await abreOrg(id);
    const t=tecnicoDoPerfil();if(t&&S.org===id&&!S.data[t.ent].length){try{await salvar(t.ent,rid(),t.r);registrar('criou',t.ent,t.r.nome)}catch(e){}}}
  catch(e){p.className='lmsg';p.textContent=/limite/i.test(e.message)?'Você atingiu o limite de 5 organizações por conta.':'Não foi possível criar a organização agora.';if(b.isConnected)b.disabled=false}}

/* ---------- sessão ---------- */
async function iniciaSessao(session){if(!session||S.iniciando||S.org||(S.orgs&&S.uid===session.user.id))return;S.iniciando=true;
  try{const u=session.user,md=u.user_metadata||{};S.uid=u.id;S.email=u.email||'';S.meta={...md,nome:md.nome||md.full_name||md.name||''};S.nomes[S.uid]=S.meta.nome||S.email||'Usuário';
    if(!md.perfil_ok){S.iniciando=false;S.orgs=[];telaLogin('perfil');return}
    telaLogin('carregando');
    try{await S.sb.rpc('aceitar_convites')}catch(e){}
    const L=await sbOk(S.sb.from('membros').select('org_id,papel,organizacoes(nome)').eq('user_id',S.uid));
    S.orgs=L.map(m=>({id:m.org_id,nome:(m.organizacoes&&m.organizacoes.nome)||'Organização',papel:m.papel})).sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'));
    let esc=null,ver=false;try{esc=localStorage.getItem('av_org');ver=sessionStorage.getItem('av_escolher')==='1';sessionStorage.removeItem('av_escolher')}catch(x){}
    const o=ver?null:(S.orgs.find(x=>x.id===esc)||(S.orgs.length===1?S.orgs[0]:null));
    S.iniciando=false;
    if(o)await abreOrg(o.id);
    else telaLogin('org')}
  catch(e){S.iniciando=false;S.org=null;S.orgs=null;telaLogin('entrar',{t:'Não foi possível carregar seus dados agora. Verifique a internet e tente de novo.'})}}
async function abreOrg(id){if(S.iniciando)return;S.iniciando=true;S.org=id;try{localStorage.setItem('av_org',id)}catch(x){}
  telaLogin('carregando');S.assets=sbArquivos;S.baseWrite=true;S.isAdmin=(S.orgs.find(x=>x.id===id)||{}).papel==='Administrador';
  try{await sbCarregar();sbTempoReal();S.iniciando=false;atualizaUsuario();entrar();resolverNomes()}
  catch(e){S.iniciando=false;S.org=null;telaLogin('entrar',{t:'Não foi possível carregar os dados da organização. Tente de novo.'})}}
async function sair(){try{sessionStorage.removeItem('av_in')}catch(x){}
  if(S.sb&&S.uid){try{await S.sb.auth.signOut()}catch(e){}}location.replace(urlBase())}

function iniciaSupabase(){
  const q=new URLSearchParams(location.search),hs=new URLSearchParams(location.hash.slice(1));S.recuperando=q.has('recuperar');
  const errUrl=q.get('error_description')||hs.get('error_description')||'';
  S.sb=supabase.createClient(AV_CONFIG.supabaseUrl,AV_CONFIG.supabaseKey,{auth:{flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  let msg=null;if(q.has('confirmado'))msg={t:'E-mail confirmado! Agora entre com seu e-mail e senha.',ok:1};
  if(q.has('conta_excluida'))msg={t:'Sua conta foi excluída. Obrigado por usar o Algoritmo Verde.',ok:1};
  if(errUrl)msg={t:/expired|invalid/i.test(errUrl)?'Este link expirou ou já foi usado. Peça um novo.':'Não foi possível validar o link do e-mail.'};
  S.sb.auth.onAuthStateChange((ev,session)=>{
    if(ev==='PASSWORD_RECOVERY'){S.recuperando=true;if(S.pronto)setTimeout(()=>telaLogin('nova',null,1),0);return}
    if(ev==='SIGNED_OUT'){if(S.org)location.replace(urlBase());return}
    if(ev==='SIGNED_IN'&&session&&S.pronto&&!S.recuperando)setTimeout(()=>iniciaSessao(session),0)});
  S.sb.auth.getSession().then(({data})=>{S.pronto=true;
    if(location.search||hs.has('error_description'))history.replaceState(null,'',location.pathname+(hs.has('error_description')?'':location.hash));
    const s=data&&data.session;
    if(S.recuperando){if(s)telaLogin('nova');else telaLogin('esqueci',{t:'Abra o link no mesmo navegador em que pediu a nova senha, ou peça outro link aqui.'});return}
    if(s)iniciaSessao(s);else telaLogin('entrar',msg)}).catch(()=>telaLogin('entrar',{t:'Sem conexão com o servidor. Verifique a internet.'}))}

/* ---------- LGPD: excluir organização e excluir a própria conta ---------- */
async function sbArquivosDaOrg(o){const B=S.sb.storage.from('anexos'),todos=[];
  async function lista(pasta,nivel){for(let de=0;;de+=1000){const L=await sbOk(B.list(pasta,{limit:1000,offset:de}));
    for(const x of L){const c=pasta+'/'+x.name;if(x.id)todos.push(c);else if(nivel<3)await lista(c,nivel+1)}if(L.length<1000)break}}
  await lista(o,1);return todos}
async function sbApagaArquivosDaOrg(o){const L=await sbArquivosDaOrg(o);for(let i=0;i<L.length;i+=100)await sbOk(S.sb.storage.from('anexos').remove(L.slice(i,i+100)));return L.length}
function cardConta(){if(!S.sb||!S.org)return'';
  return`<div class="card sec" id="conta"><h2>${ic('users')}Minha conta</h2>
  <p style="margin:0 0 6px"><b>${h(S.nomes[S.uid]||'')}</b> · ${h(S.email||'')}</p>
  <p style="margin:0 0 12px;color:var(--mute)">Para corrigir seus dados profissionais, fale com um administrador da organização. Você pode excluir a sua conta a qualquer momento (LGPD): seu acesso termina na hora e os cadastros que você fez continuam na organização.</p>
  <button class="btn dang" type="button" id="excluirConta">${ic('trash')}Excluir minha conta</button></div>`}
function cardPerigo(){if(!S.sb||!S.org||!S.isAdmin)return'';const o=(S.orgs||[]).find(x=>x.id===S.org)||{};
  return`<div class="card sec perigo" id="perigo"><h2>${ic('trash')}Excluir a organização</h2>
  <p style="margin:0 0 12px;color:var(--mute)">Apaga <b>${h(o.nome||'esta organização')}</b> com todos os cadastros, anexos, atividades, convites e configurações, para todas as pessoas. Não dá para desfazer: baixe o backup antes.</p>
  <button class="btn dang" type="button" id="excluirOrg">${ic('trash')}Excluir organização</button></div>`}
function pedeConfirmacao(tit,txt,palavra,acao){modal(`<header><h2>${h(tit)}</h2></header><div class="body"><p style="margin:0 0 12px">${txt}</p>
  <label class="fld"><span>Para confirmar, digite <b>${h(palavra)}</b></span><input id="confTxt" autocomplete="off" spellcheck="false"></label></div>
  <footer><button class="btn" type="button" data-fechar>${ic('x')}Cancelar</button><button class="btn dang cheio" type="button" id="confOk" disabled>${ic('trash')}Excluir</button></footer>`,1);
  const i=$('#confTxt'),b=$('#confOk');i.focus();i.oninput=()=>{b.disabled=i.value.trim()!==palavra};
  b.onclick=async()=>{b.disabled=true;b.textContent='Excluindo…';try{await acao()}catch(e){fecharModal();toast(e&&e.message&&!/fetch/i.test(e.message)?e.message:'Não foi possível excluir agora.')}}}
function excluirOrganizacao(){const o=(S.orgs||[]).find(x=>x.id===S.org);if(!o)return;
  pedeConfirmacao('Excluir organização',`Todos os dados de <b>${h(o.nome)}</b> serão apagados para todas as pessoas. Esta ação não pode ser desfeita.`,o.nome,async()=>{
    await sbApagaArquivosDaOrg(o.id);await sbOk(S.sb.rpc('excluir_organizacao',{o:o.id,confirmacao:o.nome}));
    try{localStorage.removeItem('av_org')}catch(x){}toast('Organização excluída.');setTimeout(()=>location.replace(urlBase()),1200)})}
function excluirConta(){pedeConfirmacao('Excluir minha conta','Sua conta e seu acesso a todas as organizações serão apagados. Organizações em que você é a única pessoa também serão excluídas. Se você for o único administrador de uma organização com equipe, passe a administração para alguém antes.','EXCLUIR',async()=>{
    for(const o of (S.orgs||[]).filter(x=>x.papel==='Administrador')){const n=await sbOk(S.sb.from('membros').select('user_id').eq('org_id',o.id));if(n.length===1)await sbApagaArquivosDaOrg(o.id)}
    try{await sbOk(S.sb.rpc('excluir_minha_conta'))}catch(e){if(/pelo menos um Administrador/.test(e.message))throw new Error('Você é o único administrador de uma organização com equipe. Passe a administração para outra pessoa (ou exclua a organização) e tente de novo.');throw e}
    try{localStorage.removeItem('av_org');sessionStorage.clear()}catch(x){}try{await S.sb.auth.signOut({scope:'local'})}catch(e){}
    location.replace(urlBase()+'?conta_excluida=1')})}
