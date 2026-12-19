/* Service worker do Algoritmo Verde: permite abrir a plataforma sem internet.
   Estratégia "rede primeiro": sempre busca a versão nova; se estiver offline, usa a cópia guardada.
   Ao publicar uma versão nova, troque o número em VERSAO para limpar o cache antigo. */
const VERSAO = 'av-v0.8';
const ESSENCIAIS = [
  './', 'index.html', 'privacidade.html', 'termos.html',
  'css/estilo.css', 'css/fontes.css', 'css/impressao.css', 'js/tabela-celular.js',
  'vendor/supabase.js', 'js/00-config.js', 'js/01-base.js', 'js/02-cadastros.js', 'js/03-armazenamento.js', 'js/03-supabase.js', 'js/04-telas.js', 'js/05-formularios.js',
  'js/06-recursos.js', 'js/07-configuracoes.js', 'js/08-eventos.js', 'js/09-inicializacao.js',
  'fontes/inter-latin.woff2', 'fontes/inter-latin-ext.woff2', 'fontes/sora-latin.woff2', 'fontes/sora-latin-ext.woff2',
  'logo.png', 'logo.webp', 'logo-icone.png', 'logo-icone.webp', 'favicon.png', 'brasil.json', 'manifest.webmanifest',
  'icones/icone-192.png', 'icones/icone-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ESSENCIAIS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // banco de dados, APIs etc. passam direto
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok && !url.search) { // links do e-mail (?code=...) não vão para o cache
          const copia = res.clone();
          caches.open(VERSAO).then(c => c.put(req, copia));
        }
        return res;
      })
      .catch(() => caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())))
  );
});
