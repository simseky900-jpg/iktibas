/* İnternetsiz çalışma. Uygulama dosyaları: önce ağ, yoksa önbellek.
   Metin okuyucu (vendor/ocr, yaklaşık 6 MB) ilk fotoğrafta iner, sonra hep önbellekten gelir.
   Dosyalar değişince SURUM'ü, okuyucu değişince OKUYUCU'yu artırın. */
const SURUM = 'iktibas-v12', OKUYUCU = 'iktibas-ocr-v1', EBRU = 'iktibas-ebru-v2';
const DOSYALAR = ['./', 'index.html', 'gizlilik.html', 'manifest.webmanifest', 'css/style.css',
  'js/main.js', 'js/tema.js', 'js/depo.js', 'js/sozluk.js', 'js/oku.js', 'js/kapak.js', 'js/foto.js', 'js/renk.js', 'js/bordur.js', 'js/tasarim.js', 'js/gorsel.js', 'js/ebru-isci.js', 'js/cam.js',
  'fonts/Literata-latin.woff2', 'fonts/Literata-latin-ext.woff2', 'fonts/InstrumentSans-latin.woff2', 'fonts/InstrumentSans-latin-ext.woff2', 'fonts/Amiri-400-arabic.woff2',
  'icons/icon-180.png', 'icons/icon-192.png'];

self.addEventListener('install', e => e.waitUntil(caches.open(SURUM)
  .then(c => c.addAll(DOSYALAR.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));

self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(k => Promise.all(k.filter(x => x.startsWith('iktibas-') && x !== SURUM && x !== OKUYUCU && x !== EBRU).map(x => caches.delete(x))))
  .then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  const ocr = r.url.includes('/vendor/ocr/');
  if (ocr || /\.(woff2|png)$/.test(r.url)) {
    e.respondWith(caches.match(r).then(v => v || fetch(r).then(y => {
      if (y.ok) { const k = y.clone(); e.waitUntil(caches.open(ocr ? OKUYUCU : SURUM).then(c => c.put(r, k))); }
      return y;
    })));
    return;
  }
  const ag = fetch(r, { cache: 'no-cache' }).then(y => {
    if (y.ok) { const k = y.clone(); e.waitUntil(caches.open(SURUM).then(c => c.put(r, k))); }
    return y;
  });
  const kayitli = () => caches.match(r, { ignoreSearch: true });
  // Bağlantı zayıfsa en çok 3 sn beklenir, sonra kayıtlı kopya açılır
  const sure = new Promise(ok => setTimeout(ok, 3000)).then(kayitli).then(v => v || ag);
  e.respondWith(Promise.race([ag, sure]).catch(() => kayitli().then(v => v || (r.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
  e.waitUntil(ag.catch(() => {}));
});
