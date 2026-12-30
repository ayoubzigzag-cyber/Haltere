// Garde toute l'app sur le téléphone : elle s'ouvre sans réseau. Une nouvelle version se télécharge en fond et sert à l'ouverture suivante.
const V = 'serie-1104631749', F = ["./","style.css","app.js","coach.js","figures.js","nutrition.js","nutrition-vues.js","gestes.js","traits.js","lumiere.js","programme.js","manifest.webmanifest","decor/banc.webp","decor/escalier.webp","decor/halteres.webp","decor/dips.webp","decor/violet.webp","decor/orange.webp","decor/vert.webp","logos.webp","icone-180.png","icone-192.png","icone-512.png"];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(F.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('serie-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then(async c => await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true }) || fetch(e.request)));
});
