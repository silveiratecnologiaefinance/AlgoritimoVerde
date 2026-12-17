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
    await p.click('#btnEntrar'); await ate(() => !document.querySelector('#app').hidden);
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
