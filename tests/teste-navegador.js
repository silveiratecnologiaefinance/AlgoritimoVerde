/* Testes de ponta a ponta do Algoritmo Verde, num Chrome sem janela.
   Rodar:  npm install  e depois  npm test
   O Chrome é procurado em CHROME_PATH ou nos lugares de costume (Windows, macOS, Linux). */
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const puppeteer = require('puppeteer-core');

const RAIZ = path.resolve(__dirname, '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };

function chrome() {
  const lista = [process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
  const achado = lista.find(p => p && fs.existsSync(p));
  if (!achado) throw new Error('Chrome não encontrado. Defina a variável CHROME_PATH.');
  return achado;
}

function servidor() {
  const s = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const arq = path.join(RAIZ, p);
    if (!arq.startsWith(RAIZ) || !fs.existsSync(arq) || fs.statSync(arq).isDirectory()) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(arq)] || 'application/octet-stream' });
    fs.createReadStream(arq).pipe(res);
  });
  return new Promise(ok => s.listen(0, '127.0.0.1', () => ok(s)));
}

const espera = ms => new Promise(r => setTimeout(r, ms));
let falhas = 0, total = 0;
function confere(nome, ok, detalhe = '') {
  total++;
  if (ok) console.log('  ✓ ' + nome);
  else { falhas++; console.log('  ✗ ' + nome + (detalhe ? ' — ' + detalhe : '')); }
}
async function aguardaArquivo(dir, filtro, ms = 20000) {
  const fim = Date.now() + ms;
  while (Date.now() < fim) {
    const a = fs.readdirSync(dir).filter(f => filtro.test(f) && !f.endsWith('.crdownload'));
    if (a.length) return path.join(dir, a[0]);
    await espera(200);
  }
  return null;
}

/* Simula as respostas do Supabase (login, organização, dados) para testar o site sem acessar o servidor real. */
async function supabaseSimulado(b, BASE) {
  const ctx = await b.createBrowserContext();
  const q = await ctx.newPage();
  await q.setBypassServiceWorker(true);
  const U = '11111111-1111-1111-1111-111111111111', O = '22222222-2222-2222-2222-222222222222';
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const agora = Math.floor(Date.now() / 1000);
  const token = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: U, role: 'authenticated', exp: agora + 3600, email: 'ana@teste.com' })}.assinatura`;
  const usuario = { id: U, aud: 'authenticated', role: 'authenticated', email: 'ana@teste.com', email_confirmed_at: new Date().toISOString(), user_metadata: { nome: 'Ana Teste', perfil_ok: 1 }, app_metadata: {} };
  const gravados = [], errosQ = []; let conflito = false;
  q.on('pageerror', e => errosQ.push(e.message));
  await q.setRequestInterception(true);
  q.on('request', r => {
    const u = new URL(r.url()), m = r.method();
    if (u.pathname === '/js/00-config.js')
      return r.respond({ status: 200, contentType: 'text/javascript', body: `const AV_CONFIG={supabaseUrl:'${BASE}sb',supabaseKey:'sb_publishable_teste'};` });
    if (!u.pathname.startsWith('/sb/')) return r.continue();
    const json = (corpo, status = 200) => r.respond({ status, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(corpo) });
    const rota = u.pathname.slice(3), sel = u.searchParams.get('select') || '';
    if (m === 'OPTIONS') return r.respond({ status: 204, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' } });
    if (rota === '/auth/v1/token') return json({ access_token: token, token_type: 'bearer', expires_in: 3600, expires_at: agora + 3600, refresh_token: 'renovar', user: usuario });
    if (rota === '/auth/v1/user') return json(usuario);
    if (process.env.DEPURAR) console.log('    ·', m, rota);
    if (rota === '/auth/v1/logout') { gravados.push({ rota, m, corpo: '' }); return r.respond({ status: 204 }); }
    if (rota === '/auth/v1/signup') { gravados.push({ rota, m, corpo: r.postData() || '' }); return json({ ...usuario, id: '33333333-3333-3333-3333-333333333333', email: 'novo@teste.com', email_confirmed_at: null }); }
    if (rota === '/rest/v1/rpc/aceitar_convites') return json(0);
    if (rota === '/rest/v1/membros' && sel.includes('organizacoes')) return json([{ org_id: O, papel: 'Administrador', organizacoes: { nome: 'Organização Teste' } }]);
    if (rota === '/rest/v1/membros') return json([{ user_id: U, papel: 'Administrador', tecnico_id: '', nome: 'Ana Teste', email: 'ana@teste.com' }]);
    if (rota === '/rest/v1/convites' && m === 'GET') return json([]);
    if (rota === '/rest/v1/config' && m === 'GET') return json({ dados: { orgaoNome: 'Órgão Simulado' } });
    if (rota === '/rest/v1/registros' && m === 'GET') return json(u.searchParams.get('offset') && u.searchParams.get('offset') !== '0' ? [] : [{ ent: 'clientes', id: 'c1', dados: { nome: 'Cliente do Banco', tipo: 'Pessoa Jurídica' }, atualizado_em: '2026-12-18T10:00:00.000001+00:00', criado_por: U },
      { ent: 'tecnicos', id: 't1', dados: { nome: 'Técnico do Banco' }, atualizado_em: '2026-12-18T10:00:00.000002+00:00', criado_por: U }]);
    if (rota === '/rest/v1/atividades' && m === 'GET') return json([]);
    if (rota.startsWith('/storage/v1/object/anexos/')) { gravados.push({ rota, m, corpo: '', url: r.url() }); return json({ Key: rota.slice(19) }); }
    if (m === 'POST' || m === 'PATCH' || m === 'DELETE') {
      gravados.push({ rota, m, corpo: r.postData() || '', url: r.url() });
      if (rota === '/rest/v1/registros' && m === 'PATCH' && conflito) { conflito = false; return json([]); }
      if (rota === '/rest/v1/atividades') return json({ id: 1, quando: Date.now() }, 201);
      if (rota === '/rest/v1/config' && m === 'PATCH') return json([{ org_id: O }]);
      if (rota === '/rest/v1/registros') return json([{ atualizado_em: new Date().toISOString(), criado_por: U }], 201);
      return json([], 201);
    }
    return json([]);
  });
  try {
    await q.setViewport({ width: 1366, height: 860 });
    await q.goto(BASE, { waitUntil: 'networkidle0' });
    await q.waitForSelector('#lgEmail');
    await q.type('#lgEmail', 'ana@teste.com'); await q.type('#lgSenha', 'senha-de-teste');
    await q.click('#lgEnviar');
    await q.waitForFunction(() => !document.querySelector('#app').hidden, { timeout: 20000 });
    confere('entra com e-mail e senha', true);
    confere('mostra o nome e o perfil de quem entrou', await q.$eval('#meNome', e => e.textContent === 'Ana Teste') && await q.$eval('#mePapel', e => /Administrador/.test(e.textContent)));
    await q.goto(BASE + '#lic-clientes', { waitUntil: 'networkidle0' });
    await q.waitForFunction(() => /Cliente do Banco/.test(document.querySelector('main').innerText), { timeout: 10000 }).catch(() => {});
    confere('carrega os cadastros do banco', /Cliente do Banco/.test(await q.$eval('main', e => e.innerText)));
    await q.goto(BASE + '#config', { waitUntil: 'networkidle0' });
    confere('configurações mostram convite por e-mail', !!(await q.$('#formConvite')));
    confere('configurações vêm do banco', await q.$eval('#cfg_orgaoNome', e => e.value === 'Órgão Simulado'));
    await q.click('#cfgSalvar');
    await q.waitForFunction(() => /Configurações salvas/.test(document.body.innerText), { timeout: 10000 }).catch(() => {});
    const cfg = gravados.find(g => g.rota === '/rest/v1/config');
    confere('salva as configurações no banco da organização', !!cfg && (cfg.corpo + cfg.url).includes(O));
    await q.waitForFunction(() => !!document.querySelector('#cvEmail'));
    await espera(500); // a tela é redesenhada depois de salvar
    await q.evaluate(() => { document.querySelector('#cvEmail').value = 'Bia@Teste.com'; document.querySelector('#formConvite').requestSubmit(); });
    await q.waitForFunction(() => /Convite registrado/.test(document.body.innerText), { timeout: 10000 }).catch(() => {});
    const cv = gravados.find(g => g.rota === '/rest/v1/convites');
    confere('registra convite com e-mail em minúsculas', !!cv && cv.corpo.includes('bia@teste.com'));
    confere('mostra Minha conta e Excluir organização (LGPD)', !!(await q.$('#excluirConta')) && !!(await q.$('#excluirOrg')));
    await q.$eval('#excluirOrg', b => b.click()); // (um aviso na tela pode cobrir o botão)
    await q.waitForSelector('#confOk');
    await q.type('#confTxt', 'nome errado');
    confere('excluir organização exige digitar o nome exato', await q.$eval('#confOk', b => b.disabled));
    await q.keyboard.press('Escape'); await q.waitForFunction(() => document.querySelector('#modal').hidden);
    // anexo vai para a pasta do registro
    await q.evaluate(() => abrirForm('tecnicos', 't1')); await q.waitForSelector('input[data-up="anexos"]');
    const arq = path.join(os.tmpdir(), 'av-anexo-teste.pdf'); fs.writeFileSync(arq, '%PDF-1.4 teste');
    await (await q.$('input[data-up="anexos"]')).uploadFile(arq);
    await q.waitForFunction(() => !document.querySelector('#f_anexos')?.innerText.includes('Enviando'), { timeout: 10000 }).catch(() => {});
    await espera(500);
    const up = gravados.find(g => g.rota.startsWith('/storage/v1/object/anexos/'));
    confere('anexo vai para a pasta do registro (organização/tipo/código)', !!up && up.rota.includes(`/anexos/${O}/tecnicos/t1/`), up && up.rota);
    fs.rmSync(arq, { force: true });
    await q.keyboard.press('Escape'); await q.waitForFunction(() => document.querySelector('#modal').hidden);
    // edição protegida contra conflito
    await q.evaluate(() => abrirForm('clientes', 'c1')); await q.waitForSelector('#frm');
    await q.evaluate(() => document.querySelector('#frm').requestSubmit());
    await q.waitForFunction(() => document.querySelector('#modal').hidden, { timeout: 10000 }).catch(() => {});
    const ed = gravados.filter(g => g.rota === '/rest/v1/registros' && g.m === 'PATCH').pop();
    confere('edição só grava se ninguém mudou o registro (confere a versão)', !!ed && /atualizado_em=eq\./.test(decodeURIComponent(ed.url)), ed && ed.url);
    conflito = true;
    await q.evaluate(() => abrirForm('clientes', 'c1')); await q.waitForSelector('#frm');
    await q.evaluate(() => document.querySelector('#frm').requestSubmit());
    await q.waitForFunction(() => /Outra pessoa alterou/.test(document.body.innerText), { timeout: 10000 }).catch(() => {});
    confere('avisa quando outra pessoa alterou o registro', /Outra pessoa alterou/.test(await q.evaluate(() => document.body.innerText)));
    await q.keyboard.press('Escape'); await espera(300);
    await q.click('#sair');
    await q.waitForFunction(() => !document.querySelector('#login').hidden && !!document.querySelector('#lgEmail'), { timeout: 10000 }).catch(() => {});
    confere('sair volta para o login', await q.$eval('#login', e => !e.hidden) && gravados.some(g => g.rota === '/auth/v1/logout'));
    await q.click('[data-lg="criar"]'); await q.waitForSelector('#lgSenha2');
    await q.type('#lgNome', 'Novo Técnico'); await q.type('#lgEmail', 'novo@teste.com'); await q.type('#lgSenha', 'senha-forte-1'); await q.type('#lgSenha2', 'senha-forte-1');
    await q.click('#lgEnviar'); await q.waitForSelector('#pfAtuacao');
    await q.type('#pfTel', '62999998888'); await q.select('#pfAtuacao', 'Técnico / consultor ambiental'); await q.type('#pfFormacao', 'Biologia');
    await q.select('#pfConselho', 'CRBio'); await q.type('#pfRegistro', '12345'); await q.click('#pfTermos');
    await q.click('#lgEnviar');
    await q.waitForFunction(() => /Conta criada/.test(document.querySelector('#loginCorpo').innerText), { timeout: 10000 }).catch(() => {});
    const cad = gravados.find(g => g.rota === '/auth/v1/signup');
    const md = cad ? (JSON.parse(cad.corpo).data || {}) : {};
    confere('cria a conta com os dados do técnico', md.nome === 'Novo Técnico' && md.conselho === 'CRBio' && md.registro === '12345' && md.tel === '(62) 99999-8888' && md.perfil_ok === 1, JSON.stringify(md).slice(0, 200));
    confere('pede para confirmar o e-mail', /Conta criada/.test(await q.$eval('#loginCorpo', e => e.innerText)));
    confere('nenhum erro de JavaScript no modo online', errosQ.length === 0, errosQ.slice(0, 3).join(' | '));
  } finally { await ctx.close(); }
}

(async () => {
  const srv = await servidor();
  const URL = `http://127.0.0.1:${srv.address().port}/`;
  const dl = fs.mkdtempSync(path.join(os.tmpdir(), 'av-testes-'));
  const b = await puppeteer.launch({ executablePath: chrome(), headless: true, args: ['--no-sandbox'] });
  const p = await b.newPage();
  const erros = [], externas = [];
  p.on('pageerror', e => erros.push(e.message));
  p.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
  p.on('request', r => { if (!r.url().startsWith(URL) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) externas.push(r.url()); });
  // registra qualquer bloqueio da política de segurança (CSP)
  await p.evaluateOnNewDocument(() => { window.__csp = []; document.addEventListener('securitypolicyviolation', e => window.__csp.push(e.violatedDirective + ' ' + e.blockedURI)); });
  const bloqueios = [];
  const coletaCsp = async () => { try { bloqueios.push(...await p.evaluate(() => window.__csp || [])); } catch (e) {} };
  const cdp = await p.createCDPSession();
  await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dl });
  const linhas = () => p.$$eval('main tbody tr', t => t.length);
  // espera uma condição na página em vez de um tempo fixo (computadores lentos, como os do GitHub, também passam)
  const ate = (fn, ms = 20000, ...args) => p.waitForFunction(fn, { timeout: ms, polling: 100 }, ...args);
  const modalFechado = () => ate(() => document.querySelector('#modal').hidden);
  const vai = async rota => { await coletaCsp(); await p.goto(URL + '#' + rota, { waitUntil: 'networkidle0' }); await espera(300); };

  try {
    console.log('Computador (1366 px)');
    await p.setViewport({ width: 1366, height: 860 });
    await p.goto(URL, { waitUntil: 'networkidle0' });
    await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
    await p.reload({ waitUntil: 'networkidle0' });
    confere('tela de login aparece', await p.$eval('#login', e => !e.hidden));
    confere('login tem links de termos e privacidade', await p.$$eval('#login .legal a', a => a.length === 2));
    console.log('Login por e-mail (sem acessar o servidor)');
    await ate(() => !!document.querySelector('#lgEmail'));
    confere('formulário de login com e-mail e senha', !!(await p.$('#lgEmail')) && !!(await p.$('#lgSenha')));
    await p.click('#lgEnviar'); await ate(() => /e-mail válido/.test(document.querySelector('#lgMsg').textContent));
    confere('avisa e-mail inválido sem chamar o servidor', externas.length === 0);
    await p.click('[data-lg="criar"]'); await ate(() => !!document.querySelector('#lgNome'));
    await p.type('#lgNome', 'Ana'); await p.type('#lgEmail', 'ana@exemplo.com'); await p.type('#lgSenha', '123');
    await p.click('#lgEnviar'); await ate(() => /8 caracteres/.test(document.querySelector('#lgMsg').textContent));
    confere('criar conta exige senha de 8 caracteres', externas.length === 0);
    const limpa = sel => p.$eval(sel, e => { e.value = ''; });
    await limpa('#lgSenha'); await p.type('#lgSenha', 'senha-forte-1'); await p.type('#lgSenha2', 'outra-senha');
    await p.click('#lgEnviar'); await ate(() => /não são iguais/.test(document.querySelector('#lgMsg').textContent));
    confere('confere se as duas senhas são iguais', true);
    await limpa('#lgSenha2'); await p.type('#lgSenha2', 'senha-forte-1');
    await p.click('#lgEnviar'); await ate(() => !!document.querySelector('#pfAtuacao'));
    confere('passo 2 pede o perfil profissional', !!(await p.$('#pfConselho')) && !!(await p.$('#pfRegistro')) && !!(await p.$('#pfTermos')));
    await p.click('#lgEnviar'); await ate(() => /telefone/.test(document.querySelector('#lgMsg').textContent));
    await p.type('#pfTel', '62999998888'); await p.type('#pfCpf', '11111111111');
    await p.click('#lgEnviar'); await ate(() => /CPF inválido/.test(document.querySelector('#lgMsg').textContent));
    confere('valida telefone e CPF do cadastro', (await p.$eval('#pfTel', e => e.value)) === '(62) 99999-8888');
    await p.click('[data-lg="criar"]'); await ate(() => !!document.querySelector('#lgSenha2'));
    confere('voltar ao passo 1 mantém nome e e-mail', (await p.$eval('#lgEmail', e => e.value)) === 'ana@exemplo.com');
    confere('botão Entrar com Google', !!(await p.$('#lgGoogle')));
    await p.click('[data-lg="entrar"]'); await ate(() => !!document.querySelector('[data-lg="esqueci"]'));
    await p.click('[data-lg="esqueci"]'); await ate(() => !document.querySelector('#lgSenha') && !!document.querySelector('#lgEmail'));
    confere('tela de recuperar a senha', /Recuperar/.test(await p.$eval('#loginTit', e => e.textContent)));
    await p.click('[data-lg="entrar"]'); await ate(() => !!document.querySelector('#lgSenha'));
    await p.click('#btnDemo'); await ate(() => !document.querySelector('#app').hidden);
    confere('entra na plataforma', await p.$eval('#app', e => !e.hidden));
    confere('fontes locais carregadas', await p.evaluate(async () => { await document.fonts.ready; return document.fonts.check('600 16px Sora') && document.fonts.check('16px Inter'); }));

    await p.click('#seed'); await ate(() => /Dados de exemplo carregados/.test(document.body.innerText), 40000);
    await vai('lic-licencas');
    const n1 = await linhas();
    confere('dados de exemplo carregados', n1 > 0, `${n1} licenças`);
    await p.reload({ waitUntil: 'networkidle0' }); await ate(() => document.querySelectorAll('main tbody tr').length > 0).catch(() => {});
    confere('dados continuam após recarregar (modo demonstração)', (await linhas()) === n1);

    await p.click('[data-exp="xlsx"]');
    confere('exporta Excel', !!(await aguardaArquivo(dl, /\.xlsx$/)));
    await p.click('[data-exp="pdf"]');
    confere('exporta PDF da lista', !!(await aguardaArquivo(dl, /^Acompanhamento.*\.pdf$/)));
    await p.click('main tbody tr[data-open]'); await ate(() => !!document.querySelector('[data-ficha]'));
    await p.click('[data-ficha]');
    const ficha = await aguardaArquivo(dl, /^Ficha.*\.pdf$/);
    confere('gera ficha da licença em PDF', !!ficha);
    if (ficha) confere('ficha em PDF com menos de 400 KB', fs.statSync(ficha).size < 400e3, `${Math.round(fs.statSync(ficha).size / 1024)} KB`);

    await vai('lic-clientes');
    const novo = await p.$('[data-new="clientes"]');
    await novo.focus(); await p.keyboard.press('Enter'); await ate(() => { const m = document.querySelector('#modal'); return !m.hidden && m.contains(document.activeElement); });
    let fora = 0;
    for (let i = 0; i < 40; i++) { await p.keyboard.press('Tab'); if (!(await p.evaluate(() => document.querySelector('#modal').contains(document.activeElement)))) fora++; }
    confere('Tab não sai da janela de cadastro', fora === 0, `${fora} vezes fora`);
    await p.keyboard.press('Escape'); await modalFechado();
    confere('Esc fecha e devolve o foco ao botão', await p.evaluate(() => document.activeElement?.dataset?.new === 'clientes'));

    console.log('Backup');
    await vai('config');
    await p.click('#bkpExp');
    const bkp = await aguardaArquivo(dl, /^Backup_.*\.json$/);
    confere('baixa o backup', !!bkp);
    const dados = bkp ? JSON.parse(fs.readFileSync(bkp, 'utf8')) : {};
    confere('backup tem formato e licenças', dados.app === 'algoritmo-verde' && (dados.dados?.licencas || []).length === n1);
    await p.click('#limpaDemo'); await p.waitForSelector('#btnOk'); await p.click('#btnOk'); await modalFechado();
    await vai('lic-licencas');
    confere('apaga os dados da demonstração', (await linhas()) === 0 || !!(await p.$('main .empty')));
    await vai('config');
    const inp = await p.$('#bkpArq');
    await inp.uploadFile(bkp); await p.waitForSelector('#bkpOk');
    await p.click('#bkpOk'); await modalFechado();
    await vai('lic-licencas');
    confere('importa o backup de volta', (await linhas()) === n1);
    const lixo = path.join(dl, 'invalido.json'); fs.writeFileSync(lixo, '{"oi":1}');
    await vai('config');
    await (await p.$('#bkpArq')).uploadFile(lixo); await ate(() => /não é um backup/.test(document.body.innerText)).catch(() => {});
    confere('recusa arquivo que não é backup', !(await p.$('#bkpOk')) && /não é um backup/.test(await p.evaluate(() => document.body.innerText)));

    console.log('Páginas legais e PWA');
    for (const pg of ['privacidade.html', 'termos.html']) {
      const r = await p.goto(URL + pg, { waitUntil: 'networkidle0' });
      confere(`${pg} abre`, r.status() === 200 && (await p.$eval('h1', e => e.textContent.length > 5)));
    }
    await p.goto(URL, { waitUntil: 'networkidle0' });
    confere('service worker registrado', await p.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())));

    console.log('Celular (390 px)');
    await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
    for (const r of ['inicio', 'lic-painel', 'lic-licencas', 'config']) {
      await vai(r);
      const w = await p.evaluate(() => document.documentElement.scrollWidth);
      confere(`#${r} não passa da largura da tela`, w <= 390, `${w}px`);
    }
    await p.click('#menuBtn'); await espera(300);
    await p.mouse.click(370, 500); await espera(300);
    confere('menu fecha ao tocar fora', await p.evaluate(() => !document.getElementById('app').classList.contains('open')));

    console.log('Banco de dados online (Supabase simulado)');
    await supabaseSimulado(b, URL);

    console.log('Geral');
    confere('nenhum erro de JavaScript', erros.length === 0, erros.slice(0, 3).join(' | '));
    confere('nenhum acesso a sites externos', externas.length === 0, externas.slice(0, 3).join(' | '));
    await coletaCsp();
    confere('política de segurança (CSP) ativa e sem bloqueios', (await p.$('meta[http-equiv="Content-Security-Policy"]')) !== null && bloqueios.length === 0, bloqueios.slice(0, 3).join(' | '));
  } catch (e) {
    falhas++; console.log('  ✗ teste interrompido: ' + e.message);
  } finally {
    await b.close(); srv.close();
    fs.rmSync(dl, { recursive: true, force: true });
  }
  console.log(`\n${total - falhas} de ${total} verificações passaram.`);
  process.exit(falhas ? 1 : 0);
})();
