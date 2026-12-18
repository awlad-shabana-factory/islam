/* نور — service worker */
const CORE = 'nour-core-v19';
const AUDIO = 'nour-audio';
const CORE_FILES = [
  './', 'index.html', 'app.css', 'manifest.webmanifest', 'icons/icon.svg',
  'vendor/adhan.min.js', 'fonts/amiri-400.woff2', 'fonts/amiri-700.woff2',
  'js/core.js', 'js/quran.js', 'js/adhkar.js', 'js/prayer.js', 'js/library.js', 'js/kids.js', 'js/adhan.js', 'js/radio.js', 'js/downloads.js', 'js/mp3.js', 'js/search.js', 'js/main.js',
  'data/quran.json', 'data/quran-audio.json', 'data/meta.json', 'data/adhkar.json', 'data/adhkar-audio.json', 'data/names.json', 'data/duas.json',
  'data/hadith/riyad.json', 'data/hadith/nawawi.json', 'data/hadith/qudsi.json',
  'data/kids.json', 'audio/adhan/adhan-alafasy.mp3', 'audio/adhan/takbir.mp3', 'audio/silence.mp3', 'data/fiqh.json', 'data/stories/prophets.json', 'data/stories/sahaba.json', 'data/stories/quran.json',
];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CORE);
    for (const f of CORE_FILES) {
      try { await c.add(new Request(f, { cache: 'reload' })); } catch (err) {}
    }
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CORE && k !== AUDIO).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // الصوت: من الكاش الأول، وإلا نجيب ونحفظ
  if (/\.mp3($|\?)/.test(url.pathname)) {
    e.respondWith((async () => {
      const c = await caches.open(AUDIO);
      const hit = await c.match(req);
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res.ok) c.put(req, res.clone());
        return res;
      } catch (err) { return new Response('', { status: 504 }); }
    })());
    return;
  }

  if (url.origin !== location.origin) return;

  // الصفحة والسكربتات والستايل: من الشبكة الأول عشان التحديثات توصل، وبعدين الكاش
  const isShell = req.mode === 'navigate' || /\.(html|js|css)$/.test(url.pathname) || url.pathname.endsWith('/');
  if (isShell) {
    e.respondWith((async () => {
      const c = await caches.open(CORE);
      try {
        const res = await fetch(req);
        if (res && res.ok) c.put(req, res.clone());
        return res;
      } catch (err) {
        const hit = await c.match(req, { ignoreSearch: true }) || await c.match('index.html');
        return hit || new Response('أوفلاين', { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      }
    })());
    return;
  }

  // البيانات والخطوط والأيقونات: من الكاش الأول
  e.respondWith((async () => {
    const c = await caches.open(CORE);
    const hit = await c.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res && res.ok) c.put(req, res.clone());
      return res;
    } catch (err) {
      return new Response('أوفلاين', { status: 503 });
    }
  })());
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(clients.openWindow('./'));
});
