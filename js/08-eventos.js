/* Algoritmo Verde · 08-eventos.js — Eventos: cliques, teclado, digitação e navegação.
   Os arquivos js/01 a js/09 são carregados em ordem pelo index.html e compartilham as mesmas variáveis. */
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
  if(t.id==='btnDemo'){try{sessionStorage.setItem('av_in','demo')}catch(x){}iniciaDemo();entrar();return}
  if(d.lg){telaLogin(d.lg,null,1);return}
  if(t.id==='lgSair'){sair();return}
  if(t.id==='lgGoogle'){entrarGoogle();return}
  if(d.org){if(S.org){try{localStorage.setItem('av_org',d.org)}catch(x){}location.reload()}else abreOrg(d.org);return}
  if(t.id==='outraOrg'){try{sessionStorage.setItem('av_escolher','1')}catch(x){}location.reload();return}
  if(d.anexo){e.preventDefault();abrirAnexo(d.anexo);return}
  if(d.cvdel){cancelarConvite(d.cvdel);return}
  if(d.rmembro){removerMembro(d.rmembro);return}
  if(t.id==='excluirOrg'){excluirOrganizacao();return}
  if(t.id==='excluirConta'){excluirConta();return}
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
  if(t.id==='sair'){if(window.claude&&window.claude.use){try{sessionStorage.removeItem('av_in')}catch(x){}S.entrou=false;mostraLogin()}else sair();return}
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
document.addEventListener('submit',e=>{const id=e.target.id;
  if(id==='frm'){e.preventDefault();enviarForm()}
  else if(id==='formLogin'){e.preventDefault();enviarLogin()}
  else if(id==='formOrg'){e.preventDefault();criarOrg()}
  else if(id==='formConvite'){e.preventDefault();convidar()}});
addEventListener('hashchange',()=>{const r=location.hash.slice(1);if(ROTAS[r]){abreGrupos(r);S.rota=r;if(S.detalhe&&rotaDe(S.detalhe.ent,by(S.detalhe.ent,S.detalhe.id))!==r)S.detalhe=null;render();scrollTo(0,0);$('#main').focus({preventScroll:true})}});
