/* Algoritmo Verde · 09-inicializacao.js — Login e inicialização: escolhe o modo (Supabase, Claude ou demonstração) e carrega os dados.
   Os arquivos js/01 a js/09 são carregados em ordem pelo index.html e compartilham as mesmas variáveis. */
/* ========================= login ========================= */
function mostraLogin(){const l=$('#login');l.hidden=false;$('#app').hidden=true;const a=l.querySelector('.art');if(!a.querySelector('svg'))a.prepend($('#paisagem').content.cloneNode(true))}
function entrar(){S.entrou=true;if(!S.demo&&!S.org)try{sessionStorage.setItem('av_in','1')}catch(x){}$('#login').hidden=true;$('#app').hidden=false;render()}
function atualizaUsuario(){const n=S.nomes[S.uid]||'Usuário';$('#meNome').textContent=n.split(' ').slice(0,2).join(' ');$('#meAv').textContent=ini(n);
  $('#mePapel').textContent=(S.demo?'Demonstração · ':'')+papel()+(S.canWrite?'':' · leitura');
  $('#loginWho').innerHTML=S.uid||S.nomes[S.uid]?`<b>${h(n)}</b><br><small style="color:var(--mute)">${S.canWrite?'Acesso com permissão de edição':'Acesso somente para leitura'}</small>`:'<b>Visitante</b><br><small style="color:var(--mute)">Conta não identificada nesta visualização</small>'}

async function resolverNomes(){const ids=[...new Set(S.atividades.map(a=>a.quem).concat(S.data.condicionantes.flatMap(c=>(c.historico||[]).map(x=>x.quem))).concat(ENTS.flatMap(e=>S.data[e].flatMap(r=>(r.hist||[]).map(x=>x.u)))).concat(Object.keys(S.perfis)).filter(x=>x&&!(x in S.nomes)))];
  if(!ids.length||!S.user)return;try{const ps=await S.user.profiles(ids);let mud=0;for(const id of ids){S.nomes[id]=ps?.[id]?.name||'';mud=1}if(mud)agenda()}catch(e){}}

/* ========================= inicialização ========================= */
const rotaIni=location.hash.slice(1);if(ROTAS[rotaIni]){S.rota=rotaIni;abreGrupos(rotaIni)}
const hot=window.claude?.hot;
if(hot){hot.snapshot(()=>({rota:S.rota,detalhe:S.detalhe,ui:S.ui}));hot.ready(d=>{if(d&&d.rota&&ROTAS[d.rota]){S.rota=d.rota;abreGrupos(d.rota);S.detalhe=d.detalhe||null;S.ui=d.ui||{};agenda()}})}
let modoSalvo='';try{modoSalvo=sessionStorage.getItem('av_in')||''}catch(x){}
const temClaude=!!(window.claude&&window.claude.use),temSupabase=!temClaude&&!!(window.supabase&&AV_CONFIG.supabaseUrl&&AV_CONFIG.supabaseKey);
if(temClaude){$('#loginWho').hidden=false;$('#btnEntrar').hidden=false;$('#loginNota').textContent='O acesso usa sua conta Claude. Quem pode abrir a plataforma e quem pode editar os dados é definido no menu de compartilhamento desta página.';
  if(modoSalvo==='1'){S.entrou=true;$('#app').hidden=false;render()}else mostraLogin()}
else if(temSupabase&&modoSalvo!=='demo'){mostraLogin();$('#loginNota').textContent='Ou conheça a plataforma pela demonstração: os dados ficam só neste navegador.';iniciaSupabase()}
else{if(modoSalvo==='demo'){S.entrou=true;$('#app').hidden=false}else{mostraLogin();$('#btnDemo').hidden=false;$('#btnDemo').classList.add('pri');
  $('#loginNota').textContent='Modo demonstração: o que você cadastrar fica guardado só neste navegador.'}
  iniciaDemo()}
/* PWA: funciona offline quando hospedado no próprio domínio (não dentro do Claude) */
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)&&!window.claude)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));

if(temClaude)(async()=>{
  const cl=window.claude;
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
