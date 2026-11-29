// Increment the release when changing the app shell or bundled illustrations.
const prefix = 'swipelook-shell:' + self.registration.scope + ':';
const cacheName = prefix + '4';
const illustrationNames = [
  'top-1', 'top-2', 'top-3', 'bottom-1', 'bottom-2', 'bottom-3',
  'shoe-1', 'shoe-2', 'shoe-3', 'bag', 'socks', 'coat', 'shades', 'bunny', 'beret', 'pearls', 'vest', 'jacket', 'scarf'
];
const files = [
  'index.html', 'style.css', 'app.js', 'photo.js', 'store.js', 'manifest.webmanifest', 'studio.js', 'studio.css', 'avatar.js', 'avatar.css', 'catalog.js',
  'art/mannequin.svg','wardrobe/credits.html',
  ...['dress-demo','top-1','top-2','top-3','bottom-1','bottom-2','bottom-3','shoe-1','shoe-2','shoe-3','coat','socks','bag','shades','scarf','blouse-demo','jacket','vest','pearls','beret'].map(id=>'wardrobe/'+id+'.webp'),
  ...illustrationNames.map(name => 'art/' + name + '.svg'),
  ...[180, 192, 512].map(size => 'art/rabbit-' + size + '.png')
];
const localURL = path => new URL(path, self.registration.scope).href;
const shellURLs = new Set(files.map(localURL));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(files.map(path => new Request(localURL(path), { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(prefix) && name !== cacheName)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const {request} = event;
  if (request.method !== 'GET') return;
  const isStart = request.mode === 'navigate' &&
    [localURL('./'), localURL('index.html')].includes(request.url.split('?')[0]);
  const key = isStart ? localURL('index.html') : request.url;
  if (!shellURLs.has(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(key) || fetch(request);
  })());
});
