/* Algoritmo Verde · 03-armazenamento.js — Camada de armazenamento: decide onde gravar (Supabase, Claude ou demonstração neste navegador).
   Os arquivos js/01 a js/09 são carregados em ordem pelo index.html e compartilham as mesmas variáveis. */
/* ========================= armazenamento ========================= */
const ROT_EXTRA={check:'Checklist de documentos',historico:'Histórico de cumprimento',anterior:'Licença anterior',renovadaPor:'Renovação'};
async function salvar(ent,id,obj){
  const ant=by(ent,id),lab={...ROT_EXTRA};(ENT[ent]?.campos||[]).forEach(f=>lab[f.k]=f.l);
  const mud=ant?[...new Set([...Object.keys(ant),...Object.keys(obj)])].filter(k=>!['id','hist','atualizado','por','criado','exemplo'].includes(k)&&JSON.stringify(ant[k]??'')!==JSON.stringify(obj[k]??'')).map(k=>lab[k]||k):[];
  obj.hist=(!ant||mud.length)?[...((ant&&ant.hist)||[]),{q:Date.now(),u:S.uid||'',a:ant?'editou':'criou',c:mud.slice(0,12)}].slice(-25):((ant&&ant.hist)||[]);
  obj.atualizado=Date.now();if(S.uid)obj.por=S.uid;
  if(S.db){await S.db.collection(col(ent)).doc(id).set(obj)}
  else if(S.org){await sbSalvar(ent,id,obj);trocaLocal(ent,{...obj,id});agenda()}
  else{const L=S.data[ent],i=L.findIndex(x=>x.id===id);const r={id,...obj};if(i<0)L.push(r);else L[i]=r;agenda();guardaDemo()}
}
async function apagar(ent,id){
  if(S.db)await S.db.collection(col(ent)).doc(id).delete();
  else if(S.org){await sbApagar(ent,id);delete S.versao[chaveReg(ent,id)];S.data[ent]=S.data[ent].filter(x=>x.id!==id);agenda()}
  else{S.data[ent]=S.data[ent].filter(x=>x.id!==id);agenda();guardaDemo()}
}
function novoId(ent){return S.db?S.db.collection(col(ent)).doc().id:rid()}
async function registrar(acao,ent,rotulo){
  const a={quando:Date.now(),acao,ent,rotulo:String(rotulo||'').slice(0,140),quem:S.uid||''};
  const amb=String(ent).startsWith('org_')?'org':'lic';
  if(S.db){try{await S.db.collection(`amb/${amb}/atividades`).add(a)}catch(e){}}
  else if(S.org){try{const id=await sbRegistrar(amb,a);if(id!=null&&!S.ativ[amb].some(x=>String(x.id)===String(id))){S.ativ[amb].unshift({id,...a});S.ativ[amb]=S.ativ[amb].slice(0,40);juntaAtiv();agenda()}}catch(e){}}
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
  }
function limparDemo(){confirmar('Apagar todos os dados guardados neste navegador pela demonstração? Esta ação não pode ser desfeita.',async()=>{
  try{localStorage.removeItem(CHAVE_DEMO)}catch(e){}ENTS.forEach(e=>S.data[e]=[]);S.ativ={lic:[],org:[]};S.cfg={};S.perfis={};juntaAtiv();S.detalhe=null;render();toast('Dados da demonstração apagados.')})}
