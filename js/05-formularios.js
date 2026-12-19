/* Algoritmo Verde · 05-formularios.js — Formulários, exclusão e dados de exemplo.
   Os arquivos js/01 a js/09 são carregados em ordem pelo index.html e compartilham as mesmas variáveis. */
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
  S.form={ent,id,nid:id?null:novoId(ent),files:{},ctx,extra:id?{}:preset};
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
    const nid=id||S.form.nid||novoId(ent);
    if(ctx&&ctx.renovar)novoReg.anterior=ctx.renovar;
    await salvar(ent,nid,novoReg);
    if(ctx&&ctx.renovar){const ant=by('licencas',ctx.renovar);for(const c of S.data.condicionantes.filter(c=>c.licId===ctx.renovar)){const n=semId(c);delete n.hist;await salvar('condicionantes',novoId('condicionantes'),{...n,licId:nid,situacao:'Pendente',prazo:'',historico:[],comprovante:[],criado:Date.now()})}if(ant)await salvar('licencas',ant.id,{...semId(ant),situacaoManual:'Renovada',renovadaPor:nid});registrar('criou','licencas',`Renovação de ${ant?rotLic(ant):''}`)}
    else registrar(id?'editou':'criou',ent,ENT[ent].rot({...novoReg,id:nid}));
    fecharModal();toast(ctx&&ctx.renovar?'Licença renovada. Condicionantes copiadas como pendentes.':`${ENT[ent].sing} ${id?'atualizado':'salvo'}.`);
    if(ctx&&ctx.wiz){if(ctx.wiz===1)return abrirForm('empreendimentos',null,{clienteId:nid,municipio:novoReg.municipio||'',uf:novoReg.uf||''},{wiz:2});if(ctx.wiz===2)return abrirForm('licencas',null,{empId:nid,situacaoManual:'Automática (pelas datas)'},{wiz:3});toast('Pronto! Primeiro cadastro concluído.')}
    if(ctx&&ctx.renovar){S.detalhe={ent:'licencas',id:nid};render();scrollTo(0,0);return}
    if(!id&&['clientes','empreendimentos','licencas','pgrs','tecnicos','projetos','org_analises','org_tecnicos'].includes(ent)&&!S.detalhe){S.detalhe={ent,id:nid};render();scrollTo(0,0)}
  }catch(e){btn.disabled=false;btn.textContent='Salvar';$('#frmErr').textContent=msgErro(e)}}
function msgErro(e){const c=e&&e.code;if(c==='conflito')return'Outra pessoa alterou este registro enquanto você editava. A versão dela já está na tela: confira e faça a sua alteração de novo.';return c==='quota_exceeded'?'O limite de armazenamento do banco foi atingido. Exclua registros antigos para continuar.':c==='invalid_argument'?'Você não tem permissão para gravar dados nesta página, ou o registro é grande demais.':'Não foi possível salvar agora. Tente novamente.'}
function erroEscrita(e){toast(msgErro(e))}

async function enviarArquivos(k,lista){
  for(const file of lista){const item={nome:file.name,tipo:file.type,tam:file.size,enviando:true};S.form.files[k].push(item);atualizaFiles(k);
    try{const a=await S.assets.upload(file);Object.assign(item,{id:a.id,tam:a.sizeBytes,tipo:a.contentType});delete item.enviando}
    catch(e){S.form.files[k]=S.form.files[k].filter(x=>x!==item);toast(e&&e.code==='unsupported_type'?String(e.message||'Tipo de arquivo não aceito.'):`Falha ao enviar ${file.name}.`)}
    if(S.form)atualizaFiles(k)}}
function atualizaFiles(k){const el=document.getElementById('f_'+k);if(el)el.innerHTML=filesHTML(k)}

/* ========================= exclusão ========================= */
function excluir(ent,id){const r=by(ent,id);if(!r)return;const E=ENT[ent];
  if(!podeApagar(ent,id)){toast('Seu perfil só exclui registros que você mesmo cadastrou.');return}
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
