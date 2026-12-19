/* Algoritmo Verde · 01-base.js — Utilidades, estado da aplicação e consultas.
   Os arquivos js/01 a js/09 são carregados em ordem pelo index.html e compartilham as mesmas variáveis. */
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
S.abertos=new Set();S.ativ={lic:[],org:[]};S.cfg={};S.perfis={};S.sel={};S.extraUsers=[];S.baseWrite=true;S.isAdmin=false;S.dl=null;S.versao={};S.criador={};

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
