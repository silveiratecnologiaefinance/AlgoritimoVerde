/* Service worker do Algoritmo Verde: permite abrir a plataforma sem internet.
   Estratégia "rede primeiro": sempre busca a versão nova; se estiver offline, usa a cópia guardada.
   Ao publicar uma versão nova, troque o número em VERSAO para limpar o cache antigo. */
const VERSAO = 'av-v0.5';
const ESSENCIAIS = [
  './', 'index.html', 'css/estilo.css', 'js/app.js', 'js/tabela-celular.js',
  'logo.png', 'logo-icone.png', 'favicon.png', 'brasil.json', 'manifest.webmanifest',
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
  const fonte = url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com';
  if (url.origin !== self.location.origin && !fonte) return; // banco de dados, APIs etc. passam direto
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok || res.type === 'opaque') {
          const copia = res.clone();
          caches.open(VERSAO).then(c => c.put(req, copia));
        }
        return res;
      })
      .catch(() => caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())))
  );
});
