/* Algoritmo Verde · 06-recursos.js — Recursos da v0.4: perfis, busca, Excel/PDF, checklist, renovação, lote, mapa, financeiro e avisos.
   Os arquivos js/01 a js/09 são carregados em ordem pelo index.html e compartilham as mesmas variáveis. */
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
/* mesma regra do banco (pode_apagar): Técnico só exclui o que ele mesmo criou */
function podeApagar(ent,id){if(!S.canWrite)return false;if(papel()!=='Técnico'||!S.org)return true;return S.criador[chaveReg(ent,id)]===S.uid}
function aplicaPapel(){S.canWrite=S.baseWrite&&papel()!=='Consulta';atualizaUsuario();agenda()}
const ENT_RESTRITA=['financeiro','licencas','projetos','empreendimentos','pgrs','contratos','condicionantes'];
/* mesma regra do banco (pode_ver): Técnico nunca vê o financeiro; sem vínculo, não vê os cadastros restritos */
function visivel(ent,r){if(!r||papel()!=='Técnico')return true;const t=S.perfis[S.uid]?.tecnicoId;
  if(ent==='financeiro')return false;if(!t)return!ENT_RESTRITA.includes(ent);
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
