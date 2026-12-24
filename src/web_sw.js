// 逐鹿网页版的离线缓存。a/ 里的文件名就是内容指纹，内容变了名字就变，所以可以一直用缓存；主页每次先问网络，4 秒没回应再用旧的
const PAGE = 'zhulu-p', ASSET = 'zhulu-a';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(PAGE).then(c => c.addAll(['./', 'manifest.webmanifest', 'icon-192.png']))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin) return;
  const root = new URL('./', location.href).pathname;
  if (u.pathname.startsWith(root + 'a/') && !u.pathname.endsWith('.json')) {
    e.respondWith(caches.open(ASSET).then(async c => { const h = await c.match(r.url); if (h) return h; const n = await fetch(r.url); if (n.ok) c.put(r.url, n.clone()); return n; })); return;
  }
  if (u.pathname === root || u.pathname === root + 'index.html') {
    e.respondWith((async () => { const c = await caches.open(PAGE), old = await c.match('./'), net = fetch(u.href, { cache: 'no-cache' }).then(n => { if (n.ok) c.put('./', n.clone()); return n; });
      if (!old) return net; return Promise.race([net.catch(() => old), new Promise(s => setTimeout(() => s(old), 4000))]); })()); return;
  }
  if (/manifest|icon-/.test(u.pathname)) e.respondWith(fetch(r).catch(() => caches.match(r)));
});
