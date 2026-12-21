/* برنامج الفواتير — خدمة العمل أوفلاين */
const CACHE = 'sianco-v59z5';
const ASSETS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './icon-180.png', './vendor/pdf.min.js', './vendor/pdf.worker.min.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

/* التنقل بين الصفحات: شبكة الأول (مع كسر الكاش) — الكاش بس لو مفيش نت */
function isDoc(req){
  return req.mode === 'navigate' || req.destination === 'document' ||
         (req.headers.get('accept') || '').indexOf('text/html') >= 0;
}
function saveInCache(req, res){
  if(!res || !res.ok) return;
  const copy = res.clone();
  caches.open(CACHE).then(c => { c.put('./index.html', copy.clone()); return c.put(req, copy); }).catch(() => {});
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  if (isDoc(req)) {
    e.respondWith(
      fetch(req, { cache: 'reload' }).then(res => {
        saveInCache(req, res);
        return res;
      }).catch(() => caches.match(req, { ignoreSearch: true })
        .then(hit => hit || caches.match('./index.html')))
    );
    return;
  }

  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit => {
      if (hit) {
        fetch(req, { cache: 'reload' })
          .then(r => { if (r && r.ok) caches.open(CACHE).then(c => c.put(req, r)); })
          .catch(() => {});
        return hit;
      }
      return fetch(req, { cache: 'reload' }).then(r => {
        if (r && r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return r;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
