// Membuat aplikasi bisa dibuka tanpa internet. Setelan, data saham, dan catatan tidak lewat sini.
// Naikkan VERSI setiap kali isi repo berubah, dan samakan dengan ?v= di tiga baris skrip terakhir index.html (diperiksa uji/uji.js).
const VERSI = 5;
const SIMPANAN = `scalping-saham-${VERSI}`;
const BERKAS = ['./', `mesin.js?v=${VERSI}`, `riset.js?v=${VERSI}`, `aplikasi.js?v=${VERSI}`, 'font.woff2', 'manifest.webmanifest', 'icon.svg', 'icon-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SIMPANAN).then(c => c.addAll(BERKAS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

// Hanya membuang simpanan lama milik aplikasi ini, karena aplikasi lain di alamat yang sama punya simpanan sendiri.
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('scalping-saham-') && n !== SIMPANAN).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});

// Versi terbaru dari internet lebih dulu. Kalau lewat 4 detik atau sedang offline, pakai simpanan.
async function ambil(alamat, kunci) {
  const c = await caches.open(SIMPANAN),
    ada = await c.match(kunci);
  const jaring = fetch(alamat, { cache: 'no-cache' }).then(async r => {
    if (r.ok) await c.put(kunci, r.clone());
    return r;
  });
  jaring.catch(() => {});
  try {
    return await (ada ? Promise.race([jaring, new Promise((_, no) => setTimeout(() => no(new Error('lambat')), 4000))]) : jaring);
  } catch (x) {
    if (ada) return ada;
    throw x;
  }
}

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope)) return;
  e.respondWith(r.mode === 'navigate' ? ambil('./', './') : ambil(r.url, r.url));
});
