// Service worker: deixa o site abrir sem internet.
// Arquivos do próprio site: pergunta ao servidor se há versão nova ('no-cache', sem confiar na cópia de 10 minutos do navegador)
// e cai no cache se estiver offline.
// A API e o resto (outros domínios) passam direto
// (a lista de livros já é guardada pelo common.js em localStorage).
// Ao adicionar ou renomear arquivos, atualize ARQUIVOS e aumente VERSAO.
const VERSAO = 'v73';
const CACHE = 'biblioteca-' + VERSAO;
const ARQUIVOS = [
    'index.html', 'acervo.html', 'fichario.html', 'admin.html', 'manifest.json',
    'common.js', 'capas.json', 'estatisticas.js', 'faltantes.js', 'qualidade.js', 'lixeira.js', 'album.js', 'salas.js', 'colecoes.js', 'fita.js', 'fichario.js', 'cartas.js', 'paginas.js', 'recortes.js', 'berninho.js',
    'tailwind.css', 'temas.css', 'estatisticas.css',
    'FAVCON.jpg', 'bibliofundo.jpg', 'fundo-banca.jpg', 'fundo-locadora.jpg', 'fundo-tcg.jpg', 'fundo-discoteca.jpg', 'fundo-escritorio.jpg', 'fundo-escritorio-em-pe.jpg', 'entrada-deitada.jpg', 'entrada-em-pe.jpg', 'AREARESTRITA.jpg', 'VISITANTE.jpg',
    'moveis/estante-topo.jpg', 'moveis/estante-prateleira.jpg', 'moveis/estante-base.jpg',
    'moveis/banca-topo.jpg', 'moveis/banca-prateleira.jpg', 'moveis/banca-base.jpg',
    'moveis/locadora-topo.jpg', 'moveis/locadora-prateleira.jpg', 'moveis/locadora-base.jpg', 'moveis/fichario.webp',
    'moveis/discoteca-topo.webp', 'moveis/discoteca-prateleira.webp', 'moveis/discoteca-base.webp',
    'berninho/biblioteca.webp', 'berninho/banca.webp', 'berninho/locadora.webp', 'berninho/tcg.webp', 'berninho/discoteca.webp', 'berninho/admin.webp', 'berninho/vendedor.webp',
    'fontes/charm.woff2', 'fontes/sacramento.woff2', 'fontes/luckiest-guy.woff2', 'fontes/metamorphous.woff2', 'textura-couro.jpg', 'icon-192.png'
];

self.addEventListener('install', e => {
    e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS.map(a => new Request(a, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
    e.waitUntil(
        caches.keys()
            .then(nomes => Promise.all(nomes.filter(n => n.startsWith('biblioteca-') && n !== CACHE).map(n => caches.delete(n))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', e => {
    const req = e.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);

    if (url.origin === location.origin) {
        e.respondWith(
            fetch(req, { cache: 'no-cache' })
                .then(res => {
                    if (res.ok) { const copia = res.clone(); caches.open(CACHE).then(c => c.put(req, copia)); }
                    return res;
                })
                .catch(() => caches.match(req, { ignoreSearch: true })
                    .then(hit => hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())))
        );
    }
});
