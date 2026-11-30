// Offline support. Bump VERSION whenever any file changes so phones pick up the update.
const VERSION = 'wt-v4';
const CORE = [
  './',
  'index.html',
  'runtime.js',
  'boot.js',
  'vendor/preact.js',
  'fonts.css',
  'fonts/fredoka.woff2',
  'fonts/nunito.woff2',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png'
];
const CLIPS = ['idle', 'happy', 'excited', 'sleepy', 'thirsty', 'recovering', 'curious'].map((n) => 'clips/drip-' + n + '.mp4');

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)));
    await self.clients.claim();
    // Fetch Drip's clips in the background so they play offline later.
    const c = await caches.open(VERSION);
    for (const url of CLIPS) {
      try { if (!(await c.match(url))) { const r = await fetch(url); if (r.ok) await c.put(url, r); } } catch (err) {}
    }
  })());
});

// Safari asks for videos in byte ranges, so answer those from the cached file with a 206 slice.
async function rangeResponse(req, full) {
  const buf = await full.arrayBuffer();
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
  let start = m && m[1] ? +m[1] : 0;
  let end = m && m[2] ? +m[2] : buf.byteLength - 1;
  if (m && !m[1] && m[2]) { start = buf.byteLength - +m[2]; end = buf.byteLength - 1; }
  end = Math.min(end, buf.byteLength - 1);
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': 'video/mp4',
      'Content-Range': 'bytes ' + start + '-' + end + '/' + buf.byteLength,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes'
    }
  });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const url = new URL(req.url);
  if (url.pathname.endsWith('.mp4')) {
    e.respondWith((async () => {
      const c = await caches.open(VERSION);
      let full = await c.match(url.pathname.slice(url.pathname.lastIndexOf('clips/')));
      if (!full) {
        try {
          const r = await fetch(url.href);
          if (r.ok && r.status === 200) { await c.put(url.pathname.slice(url.pathname.lastIndexOf('clips/')), r.clone()); full = r; }
          else return r;
        } catch (err) { return Response.error(); }
      }
      return req.headers.get('range') ? rangeResponse(req, full.clone()) : full;
    })());
    return;
  }
  // Everything else: cached copy first, refreshed from the network when online.
  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then((r) => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => null);
    return hit || (await net) || (req.mode === 'navigate' ? c.match('index.html') : Response.error());
  })());
});

// Tapping a reminder opens the app.
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((list) => (list[0] ? list[0].focus() : self.clients.openWindow('./'))));
});
