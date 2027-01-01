// Uji mesin scalping. Jalankan: node uji/uji.js
// Setiap angka harapan di sini dihitung tangan dari aturannya, bukan disalin dari keluaran mesin.
const fs = require('fs'), path = require('path'), A = require('assert');
const M = new Function(fs.readFileSync(path.join(__dirname, '../mesin.js'), 'utf8') + '\nreturn Mesin;')();
const Riset = new Function(fs.readFileSync(path.join(__dirname, '../riset.js'), 'utf8') + '\nreturn Riset;')();
let n = 0, gagal = 0;
const uji = (nama, f) => { n++; try { f(); console.log('ok   ', nama); } catch (e) { gagal++; console.log('GAGAL', nama, '\n      ', e.message.split('\n').slice(0, 8).join('\n       ')); } };
const sama = A.deepStrictEqual, dekat = (a, b, e = 1e-6) => A.ok(Math.abs(a - b) <= e, `${a} != ${b}`);

// ---------- aturan bursa ----------
uji('fraksi harga di batas kelompok', () => sama([1,199,200,499,500,1999,2000,4999,5000,90000].map(M.fraksi), [1,1,2,2,5,5,10,10,25,25]));
uji('ARA/ARB 2027 per kelompok harga', () => {
  const t = '2027-01-04';
  sama(M.batas(5, t), [6, 4]); sama(M.batas(10, t), [11, 9]); sama(M.batas(1, t), [2, 1]);
  sama(M.batas(12, t), [16, 11]);           // 35% = 16,2 ; ARB Rp1
  sama(M.batas(100, t), [135, 93]); sama(M.batas(200, t), [270, 186]);
  sama(M.batas(1000, t), [1250, 930]); sama(M.batas(5000, t), [6250, 4650]);
  sama(M.batas(5975, t), [7150, 5575]);     // 20% = 7.170 ; 7% = 5.556,75
});
uji('ARB mengikuti tanggal data', () => {
  sama(M.batas(1000, '2026-10-16')[1], 850); sama(M.batas(1000, '2026-10-19')[1], 930); sama(M.batas(12, '2026-10-19'), [16, 12]); sama(M.batas(12, '2026-10-20'), [16, 11]);
  sama(M.batas(1000, '2024-06-03')[1], 750); sama(M.batas(52, '2026-09-25')[1], 50);
});

// ---------- kasus hitung tangan ----------
// satu hari bar 5 menit dari 09.00; tiap bar [buka, tinggi, rendah, tutup, volume]
const hr = Date.parse('2026-12-14') / 864e5; // Senin
const jamBar = []; for (const [a, b] of [[540,720],[810,950]]) for (let m = a; m < b; m += 5) jamBar.push(m);
jamBar.push(960); // bar ke-65: harga lelang pra-penutupan
const buat = (hari, ref0 = 1000) => M.rapikan(hari.flatMap((bars, x) => bars.map((b, i) => [(hr + x) * 1440 + jamBar[i], ...b])), { nama: 'T', ref0 });
const datar = (k, p = 1000, v = 1e6) => Array.from({ length: k }, () => [p, p, p, p, v]);
const CEPAT = { ...M.AWAL, strategi: 'breakout', selip: 1, modal: 50e6, jamSore: 940, jamPagi: 570 }; // setelan scalping cepat untuk kasus hitung tangan
const S = (o = {}) => ({ ...CEPAT, tp: 4, sl: 2, tahan: 9999, rugiHari: 0, rentet: 0, maksHari: 99, jeda: 0, meterai: false, b1: 715, a2: 540, ...o });
const sin = (d, ...i) => { const s = new Uint8Array(d.n); i.forEach(x => (s[x] = 1)); return s; };

uji('fraksi Rp5, sesi, dan jumlah bar', () => { const d = buat([datar(64)]); sama([d.menit, d.n, d.H[0].f, d.H[0].atas, d.H[0].bawah], [5, 64, 5, 1250, 930]); });
uji('kena target: harga, lot, fee, dan laba bersih', () => {
  const b = datar(64); b[22] = [1000, 1030, 1000, 1030, 1e6];
  const d = buat([b]), u = M.uji(d, S(), sin(d, 20));
  // beli bar 21 di 1.000 + 1 tick = 1.005; target 1.025 harus tembus 1.030; stop 995
  const t = u.trx[0]; sama([t.i, t.j, t.masuk, t.keluar, t.alasan], [21, 22, 1005, 1025, 'target']);
  // risiko per lembar = 1005*1,0015 - (995-5)*0,9975 = 1006,5075 - 987,525 = 18,9825
  // risiko 1% x 50 jt = 500.000 / 18,9825 = 26.340 lembar ; porsi 50% = 25 jt / 1006,5075 = 24.838 ; batas volume 10% x 1 jt = 100.000
  sama(t.lembar, 24800);
  dekat(t.kotor, 25 * 24800); dekat(t.selip, 5 * 24800); dekat(t.fee, 24800 * (1005 * .0015 + 1025 * .0025));
  dekat(t.bersih, 24800 * (1025 * .9975 - 1005 * 1.0015));
});
uji('target baru kena kalau ditembus 1 tick', () => {
  const b = datar(64); b[22] = [1000, 1025, 1000, 1000, 1e6];
  const d = buat([b]);
  sama(M.uji(d, S({ istirahat: false }), sin(d, 20)).trx[0].alasan, 'tutup');
  sama(M.uji(d, S({ tembus: false }), sin(d, 20)).trx[0].alasan, 'target');
});
uji('kena stop: harga stop dikurangi slippage', () => {
  const b = datar(64); b[23] = [1000, 1000, 990, 990, 1e6];
  const d = buat([b]), t = M.uji(d, S(), sin(d, 20)).trx[0];
  sama([t.j, t.keluar0, t.keluar, t.alasan], [23, 995, 990, 'stop']);
});
uji('dibuka jauh di bawah stop: keluar di harga buka', () => {
  const b = datar(64); b[23] = [980, 985, 975, 980, 1e6];
  const d = buat([b]), t = M.uji(d, S(), sin(d, 20)).trx[0];
  sama([t.keluar0, t.keluar, t.alasan], [980, 975, 'stop']);
});
uji('target dan stop di bar yang sama dihitung stop', () => {
  const b = datar(64); b[21] = [1000, 1040, 990, 1000, 1e6];
  const d = buat([b]), t = M.uji(d, S(), sin(d, 20)).trx[0];
  sama([t.i, t.j, t.alasan, t.ganda], [21, 21, 'stop', true]);
});
uji('batas waktu tahan', () => {
  const d = buat([datar(64)]), t = M.uji(d, S({ tahan: 30 }), sin(d, 20)).trx[0];
  sama([t.i, t.j, t.alasan, t.lama, t.keluar], [21, 27, 'waktu', 30, 995]);
});
uji('tutup sebelum istirahat siang, atau dibawa ke sesi 2', () => {
  const d = buat([datar(64)]), t = M.uji(d, S(), sin(d, 30)).trx[0];
  sama([t.i, t.j, d.m[t.j], t.alasan], [31, 35, 715, 'istirahat']);
  const q = M.uji(d, S({ istirahat: false }), sin(d, 30)).trx[0];
  sama([d.m[q.j], q.alasan], [940, 'tutup']);
});
uji('sinyal di akhir sesi 1 tidak dibawa ke sesi 2', () => { const d = buat([datar(64)]); sama(M.uji(d, S({ istirahat: false }), sin(d, 35)).trx.length, 0); });
uji('papan Akselerasi: 10% dua arah, atau Rp1 untuk harga sampai Rp10', () => {
  const t = '2027-01-04';
  sama(M.batas(1000, t, 5, 'akselerasi'), [1100, 900]); sama(M.batas(8, t, 1, 'akselerasi'), [9, 7]); sama(M.batas(1, t, 1, 'akselerasi'), [2, 1]);
  sama(M.batas(55, t, 1, 'khusus'), [60, 50]); // 10% = 60,5 dan 49,5
  const d = buat([datar(64)]); M.aturPapan(d, 'akselerasi'); sama([d.H[0].atas, d.H[0].bawah], [1100, 900]); M.aturPapan(d, 'utama'); sama([d.H[0].atas, d.H[0].bawah], [1250, 930]);
});
uji('papan Pemantauan Khusus tidak bisa discalping', () => {
  const d = buat([datar(64)]); M.aturPapan(d, 'khusus'); const u = M.uji(d, S(), sin(d, 20)); sama([u.trx.length, u.khusus, M.profil(d, S()).kelas], [0, true, 'khusus']);
});
uji('bea meterai: sekali sehari kalau beli dan jual lebih dari Rp10 juta', () => {
  const d = buat([datar(64)]), a = M.uji(d, S({ meterai: true, tahan: 10 }), sin(d, 21, 40)), r = M.ringkas(a);
  sama([a.trx.length, r.meterai, a.harian[0].meterai], [2, 10000, 10000]); dekat(a.eq, 50e6 + r.bersih); dekat(r.bersih, a.trx.reduce((x, t) => x + t.bersih, 0) - 10000);
  // modal Rp9,9 juta, porsi 50%: beli 4.900 lembar x 1.005 = 4,92 juta, jual x 995 = 4,88 juta, total 9,8 juta: bebas meterai
  const b = M.uji(d, S({ meterai: true, tahan: 10, modal: 9.9e6, risiko: 100 }), sin(d, 21)); sama([b.trx[0].lembar, M.ringkas(b).meterai], [4900, 0]);
});
uji('antre di bid: dapat kalau ditembus 1 tick, tanpa slippage, target mulai bar berikutnya', () => {
  const b = datar(64); b[22] = [1000, 1030, 995, 1030, 1e6]; b[23] = [1030, 1035, 1020, 1030, 1e6];
  const d = buat([b]), t = M.uji(d, S({ caraBeli: 'antre' }), sin(d, 20)).trx[0];
  // antre di 1.000 (harga tutup bar sinyal); bar 21 tidak turun; bar 22 menyentuh 995: dapat di 1.000, stop 990, target 1.020
  sama([t.i, t.masuk, t.masuk0, t.sl, t.tp], [22, 1000, 1000, 990, 1020]); sama([t.j, t.keluar, t.alasan, t.selip], [23, 1020, 'target', 0]);
});
uji('antre di bid: hanya tersentuh tidak dapat, lalu batal setelah beberapa bar', () => {
  const d = buat([datar(64)]), u = M.uji(d, S({ caraBeli: 'antre', antreBar: 3 }), sin(d, 20)); sama([u.trx.length, u.lewat.antre], [0, 1]);
  sama(M.uji(d, S({ caraBeli: 'antre', tembus: false }), sin(d, 20)).trx[0].masuk, 1000);
  const b = datar(64); b[24] = [1000, 1000, 995, 1000, 1e6]; const e = buat([b]); // bar 24 = bar keempat setelah sinyal
  sama(M.uji(e, S({ caraBeli: 'antre', antreBar: 3 }), sin(e, 20)).trx.length, 0); sama(M.uji(e, S({ caraBeli: 'antre', antreBar: 4 }), sin(e, 20)).trx[0].i, 24);
});
uji('antre di bid: dibuka di bawah antrean langsung dapat, tidak lebih mahal dari antrean', () => {
  const b = datar(64); b[21] = [985, 990, 985, 985, 1e6]; const d = buat([b]), t = M.uji(d, S({ caraBeli: 'antre' }), sin(d, 20)).trx[0]; sama([t.i, t.masuk0, t.masuk], [21, 985, 990]);
});
uji('jendela sesi 1 dan sesi 2 bisa diatur terpisah', () => {
  const d = buat([datar(64)]), semua = new Uint8Array(d.n).fill(1), jamBeli = o => M.uji(d, S({ tahan: 5, ...o }), semua).trx.map(t => d.m[t.i]);
  A.ok(jamBeli({ s1: false, a2: 840, b2: 870 }).every(m => m >= 840 && m <= 870)); A.ok(jamBeli({ s2: false, a1: 560, b1: 600 }).every(m => m >= 560 && m <= 600)); sama(jamBeli({ s1: false, s2: false }).length, 0);
});
uji('saring kenaikan hari ini memakai penutupan kemarin', () => {
  const b = datar(64); for (let i = 10; i < 20; i++) b[i] = [1030, 1030, 1030, 1030, 1e6]; for (let i = 20; i < 64; i++) b[i] = [1120, 1120, 1120, 1120, 1e6];
  const d = buat([b]), s = S({ strategi: 'breakout', par: { breakout: { n: 2, k: 0 } } }), dasar = [...M.sinyal(d, s)].reduce((a, x) => a + x, 0);
  // harga datar tidak memberi sinyal karena tutup = buka; pakai sinyal buatan lewat bar naik
  b[10] = [1000, 1030, 1000, 1030, 1e6]; b[20] = [1030, 1120, 1030, 1120, 1e6]; const e = buat([b]), k = o => [...M.sinyal(e, { ...s, ...o })].flatMap((x, i) => (x ? [i] : []));
  sama(k({}), [10, 20]); sama(k({ saringNaik: true, naikMin: 1, naikMaks: 10 }), [10]); sama(k({ saringNaik: true, naikMin: 5, naikMaks: 15 }), [20]); sama(dasar, 0);
});
uji('target di atas ARA: tidak dibeli', () => {
  const b = datar(64, 1235); const d = buat([b]), u = M.uji(d, S(), sin(d, 20)); sama([d.H[0].atas, u.trx.length, u.lewat.ara], [1250, 0, 1]); // beli 1.240, target 1.260
});
uji('Open = Low', () => {
  const par = { openlow: { n: 15, k: 0.5 } }, s = S({ strategi: 'openlow', par }), k = b => { const d = buat([b]); return [...M.sinyal(d, s)].flatMap((x, i) => (x ? [i] : [])); };
  const naik = datar(64); naik[1] = [1000, 1005, 1000, 1005, 1e6]; naik[2] = [1005, 1010, 1000, 1010, 1e6]; sama(k(naik), [2]); // bar 09.10 selesai 09.15
  const turun = naik.map(x => [...x]); turun[1] = [1000, 1005, 995, 1005, 1e6]; sama(k(turun), []); const kurang = naik.map(x => [...x]); kurang[2] = [1005, 1005, 1000, 1000, 1e6]; sama(k(kurang), []);
});
uji('BPJS: dibeli pagi, melewati istirahat siang, dijual sore', () => {
  const b = datar(64, 1020); b[0] = [1010, 1020, 1010, 1020, 1e6]; const d = buat([datar(64), b]), u = M.uji(d, S({ strategi: 'bpjs', par: { bpjs: { n: 30, k: 1 } }, tahan: 15 })); // 1.020 = naik 2%
  sama(u.trx.length, 1); sama([d.m[u.trx[0].i], d.m[u.trx[0].j], u.trx[0].alasan], [570, 940, 'tutup']);
});
const sore = (besok, o = {}) => {
  // hari pertama naik 3% dan tutup di puncak; beli 15.40 di 1.030 + 1 tick = 1.035, stop 2 tick 1.025, target 4 tick 1.055
  const a = datar(64, 1030); a[0] = [1000, 1030, 1000, 1030, 1e6]; const d = buat([a, besok]);
  return [d, M.uji(d, S({ strategi: 'bsjp', par: { bsjp: { k: 1, n: 80 } }, ...o })).trx];
};
uji('BSJP: dijual paling lambat 09.30 besok', () => {
  const [d, T] = sore(datar(64, 1040)); sama(T.length, 1); const t = T[0]; sama([d.m[t.i], t.masuk, t.x, t.xj, d.m[t.j], t.keluar, t.alasan], [940, 1035, 0, 1, 570, 1035, 'pagi']); sama(Number.isNaN(t.lama), true);
});
uji('BSJP: dibuka di atas target, terjual di harga buka', () => { const [d, T] = sore(datar(64, 1070)); sama([d.m[T[0].j], T[0].keluar, T[0].alasan, T[0].xj], [540, 1070, 'target', 1]); });
uji('BSJP: dibuka jatuh di bawah stop, terjual di harga buka dikurangi slippage', () => { const [d, T] = sore(datar(64, 1000)); sama([d.m[T[0].j], T[0].keluar0, T[0].keluar, T[0].alasan], [540, 1000, 995, 'stop']); });
uji('BSJP: tidak beli di hari terakhir data, dan meterai kena di dua hari', () => {
  const a = datar(64, 1030); a[0] = [1000, 1030, 1000, 1030, 1e6]; const d = buat([a]); sama(M.uji(d, S({ strategi: 'bsjp' })).trx.length, 0);
  const e = buat([a, datar(64, 1040)]), u = M.uji(e, S({ strategi: 'bsjp', meterai: true })); sama(u.harian.map(h => h.meterai), [10000, 10000]); // beli 24 juta hari ini, jual 24 juta besok
});
uji('profil: peluang menutup biaya dihitung dari harga yang benar-benar tercapai', () => {
  // harga 1.000, tick 5: beli 1.005, impas butuh 1 tick di atas harga beli, harus ditembus 1 tick lagi: 3 tick di atas harga pasar
  const s = S({ tahan: 30 }), d = buat([1, 2, 3, 4, 5].map(() => datar(64))); sama([M.profil(d, s).perlu, M.profil(d, s).peluang, M.profil(d, s).kelas], [3, 0, 'sempit']);
  // satu lonjakan ke 1.015 di bar 30 (11.30): hanya pembelian di bar 25 sampai 30 yang sempat melihatnya dalam 30 menit
  const b = datar(64); b[30] = [1000, 1015, 1000, 1000, 1e6]; const e = buat([b]), p = M.profil(e, s);
  const boleh = e.m.reduce((a, _, i) => a + M.bolehBeli(e, s, i, 'cepat'), 0); dekat(p.peluang, (6 / boleh) * 100);
  sama([p.nilaiHari, p.lotModal, p.lotVol], [64e9, 250, 1000]); // 64 bar x 1 juta lembar x 1.000; 25 juta / 100.000; 10% dari 1 juta lembar
  dekat(p.biaya, 0.4 + 2 * 0.5);
});
uji('nomor versi di index.html sama dengan di sw.js', () => {
  const baca = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), v = baca('sw.js').match(/const VERSI = (\d+);/)[1];
  const skrip = ['mesin.js', 'riset.js', 'aplikasi.js'];
  sama([...baca('index.html').matchAll(/<script src="(\w+\.js)\?v=(\d+)">/g)].map(m => [m[1], m[2]]), skrip.map(f => [f, v]));
  for (const f of skrip) A.ok(baca('sw.js').includes('`' + f + '?v=${VERSI}`'), `${f} belum disimpan untuk mode offline`);
});
uji('hari bursa: Sabtu, Minggu, dan libur BEI tutup', () => {
  sama(['2027-01-01', '2027-01-04', '2027-01-05', '2027-01-09', '2027-03-26'].map(t => M.adaBursa(t, new Date(t).getUTCDay())), [false, true, false, false, false]);
});
uji('profil: data di bawah 5 hari belum dinilai', () => {
  const d = M.contoh(4200, { nama: 'x', biji: 95, gerak: 3.2, vol: 5e5, lonjak: 6 }), ambil = n => { const H = d.H[n - 1].b; return M.rapikan(Array.from({ length: H }, (_, i) => { const x = d.H.findIndex(h => i < h.b); return [Date.parse(d.H[x].tgl) / 60000 + d.m[i], d.o[i], d.h[i], d.l[i], d.c[i], d.v[i]]; }), { ref0: d.H[0].tutup0 }); };
  sama(M.profil(ambil(4), CEPAT).kelas, 'kurang'); A.notStrictEqual(M.profil(ambil(5), CEPAT).kelas, 'kurang');
  sama(M.profil(ambil(6), M.AWAL).kelas, 'kurang'); A.notStrictEqual(M.profil(ambil(7), M.AWAL).kelas, 'kurang'); // Sore kuat butuh rentang 7 hari
});
uji('profil: saham yang sering terkunci ARB ditandai rawan', () => {
  const d = M.contoh(4200, { nama: 'x', biji: 95, gerak: 3.2, vol: 5e5, lonjak: 6 }), p = M.profil(d, CEPAT); sama([p.kelas, p.kunciArb], ['layak', 1]);
  // lima hari berselang-seling dikunci: semua harga setelah bar ke-50 sama dengan ARB hari itu
  const m = d.H.flatMap((H, x) => { const t0 = Date.parse(H.tgl) / 60000, w = H.bawah, kunci = x >= 50 && x % 2 === 0, akhir = kunci ? w : H.tutup; return [...Array.from({ length: H.b - H.a }, (_, z) => { const i = H.a + z; return [t0 + d.m[i], ...(kunci && z >= 50 ? [w, w, w, w] : [d.o[i], d.h[i], d.l[i], d.c[i]]), d.v[i]]; }), [t0 + 960, akhir, akhir, akhir, akhir, 100]]; }), e = M.rapikan(m, { ref0: d.H[0].tutup0 }), q = M.profil(e, CEPAT);
  sama([q.kunciArb, q.kelas], [6, 'rawan']); // 1 dari data aslinya ditambah 5
});
uji('biaya melonjak saat harga masuk kelompok fraksi baru', () => { dekat(M.biayaPersen(498, CEPAT), 0.4 + 400 / 498); dekat(M.biayaPersen(500, CEPAT), 0.4 + 1000 / 500); dekat(M.biayaPersen(500, { ...CEPAT, caraBeli: 'antre' }), 0.4 + 500 / 500); dekat(M.biayaPersen(500, { ...CEPAT, selip: 0.5 }), 0.4 + 500 / 500); });
uji('tidak beli di luar jam masuk', () => {
  const d = buat([datar(64)]); // jendela sesi 2 berakhir 15.10: bar 56 = 15.10, bar 57 = 15.15
  sama(d.m[56], 910); sama(M.uji(d, S(), sin(d, 55)).trx.length, 1); sama(M.uji(d, S(), sin(d, 56)).trx.length, 0);
});
uji('terkunci ARA: tidak dapat barang', () => {
  const b = datar(64); for (let i = 21; i < 64; i++) b[i] = [1250, 1250, 1250, 1250, 1e6];
  const d = buat([b]), u = M.uji(d, S(), sin(d, 20)); sama([u.trx.length, u.lewat.ara], [0, 1]);
});
uji('terkunci ARB: terbawa ke hari berikutnya', () => {
  const b = datar(64); for (let i = 23; i < 64; i++) b[i] = [930, 930, 930, 930, 1e6];
  const e = datar(64, 900); const d = buat([b, e]), t = M.uji(d, S(), sin(d, 20)).trx;
  sama(t.length, 1); sama([t[0].x, t[0].xj, t[0].keluar0, t[0].keluar, t[0].alasan], [0, 1, 900, 895, 'arb']);
});
uji('trailing stop naik dan baru berlaku di bar berikutnya', () => {
  const b = datar(64); b[22] = [1000, 1020, 1000, 1020, 1e6]; b[23] = [1020, 1020, 1005, 1005, 1e6];
  const d = buat([b]), t = M.uji(d, S({ tp: 40, trail: 2 }), sin(d, 20)).trx[0];
  sama([t.j, t.keluar0, t.keluar, t.alasan], [23, 1010, 1005, 'trailing']);
});
uji('satuan persen dibulatkan ke fraksi', () => {
  // beli 1.005: target 1,5% = 1.020,075 -> 1.025 ; stop 1% = 994,95 -> 990
  const d = buat([datar(64)]), t = M.uji(d, S({ satuan: 'persen', tp: 1.5, sl: 1 }), sin(d, 20)).trx[0]; sama([t.sl, t.tp], [990, 1025]);
});
uji('batas volume membatasi lot', () => {
  const d = buat([datar(64, 1000, 5000)]), u = M.uji(d, S(), sin(d, 30)); sama(u.trx[0].lembar, 500); // 10% x 5.000
  const e = buat([datar(64, 1000, 500)]), w = M.uji(e, S(), sin(e, 30)); sama([w.trx.length, w.lewat.volume], [0, 1]);
});
uji('berhenti setelah rugi beruntun dan batas transaksi harian', () => {
  const d = buat([datar(64)]), semua = new Uint8Array(d.n).fill(1);
  sama(M.uji(d, S({ tahan: 5, rentet: 3 }), semua).trx.length, 3);
  sama(M.uji(d, S({ tahan: 5, maksHari: 7 }), semua).trx.length, 7);
});
uji('berhenti setelah batas rugi harian', () => {
  const d = buat([datar(64)]), semua = new Uint8Array(d.n).fill(1), u = M.uji(d, S({ tahan: 5, rugiHari: 1 }), semua);
  // tiap transaksi datar rugi sekitar 0,69% modal (2 tick + fee) pada porsi 50%, jadi berhenti setelah transaksi kedua
  sama(u.trx.length, 2); A.ok(-u.trx.reduce((a, t) => a + t.bersih, 0) >= 5e5);
});
uji('jeda setelah keluar', () => {
  const d = buat([datar(64)]), semua = new Uint8Array(d.n).fill(1), T = M.uji(d, S({ tahan: 5, jeda: 3, istirahat: false }), semua).trx;
  sama(T[1].i - T[0].j, 4);
});

// ---------- kalender ----------
uji('hari bursa berikutnya melompati akhir pekan dan libur', () => {
  sama(M.bursaBerikut('2027-01-04'), { tgl: '2027-01-06', w: 3, jeda: 2 }); // Selasa 5 Januari libur
  sama(M.bursaBerikut('2027-01-08'), { tgl: '2027-01-11', w: 1, jeda: 3 }); sama(M.bursaBerikut('2027-01-06').tgl, '2027-01-07');
  sama(M.bursaBerikut('2027-03-05').tgl, '2027-03-16'); // libur panjang Nyepi dan Lebaran
});

// ---------- Sore kuat ----------
// tujuh hari datar di 1.000 dengan rentang 80 (8%), lalu satu hari naik sejak 14.30 dengan puncak lebih tinggi dari harga akhirnya
const tujuh = () => Array.from({ length: 7 }, () => { const b = datar(64); b[3] = [1000, 1060, 980, 1000, 1e6]; return b; });
const hariNaik = (p = 1100, puncak = p + 30, lelang = null) => { const b = datar(64); for (let i = 48; i < 64; i++) b[i] = [p, p, p, p, 1e6]; b[50] = [p, puncak, p, p, 1e6]; if (lelang) b.push([lelang, lelang, lelang, lelang, 1e6]); return b; }; // bar 48 = 14.30
const P = (o = {}) => ({ par: { sore: { b: 1000, ...o } } }); // contohnya hanya beberapa hari, jadi batas kenaikan sebulan dimatikan kecuali diuji
const K = (o = {}) => ({ ...M.AWAL, ...P(), meterai: false, bagian: 0, ...o });
uji('rentang harian: rata-rata rupiah 14 hari sebelumnya dibagi penutupan kemarin, minimal 7 hari', () => {
  const d = buat([...tujuh(), hariNaik(1100, 1130), datar(64, 1100)]), r = M.rentangHari(d);
  sama(r.hari.map(x => Math.round(x * 1e6) / 1e6), [8, 8, 8, 8, 8, 8, 8, 13, 0]); // hari ke-8: 1.130 - 1.000 = 130
  sama(r.rata.map(x => (Number.isNaN(x) ? null : Math.round(x * 1e4) / 1e4)), [null, null, null, null, null, null, null, 8, 7.8409]); // (7 x 80 + 130) / 8 = 86,25 dibagi 1.100
  dekat(r.kini, (7 * 80 + 130 + 0) / 9 / 1100 * 100);
  const e = buat([...Array.from({ length: 10 }, () => datar(64)), ...tujuh(), datar(64)]); dekat(M.rentangHari(e).rata[17], 7 * 80 / 14 / 1000 * 100); // hanya 14 hari terakhir yang dihitung
});
uji('kenaikan seminggu: dasarnya penutupan 7 hari kalender sebelumnya', () => {
  const d = buat(Array.from({ length: 10 }, (_, x) => datar(64, 1000 + 5 * x))), m = M.mingguLalu(d);
  sama(m.map(x => (Number.isNaN(x) ? null : x)), [null, null, null, null, null, null, null, 1000, 1005, 1010]);
  // ada hari tanpa data: hari bursa terakhir sebelum batas yang dipakai
  const e = M.rapikan([0, 1, 2, 5, 9].flatMap(x => datar(64, 1000 + 5 * x).map((b, i) => [(hr + x) * 1440 + jamBar[i], ...b])), { ref0: 1000 }); sama(M.mingguLalu(e).at(-1), 1010); // hari 9 - 7 = hari 2
});
uji('kenaikan sebulan: dasarnya tanggal yang sama bulan lalu', () => {
  const pada = tgl => M.rapikan(tgl.flatMap((t, x) => datar(64, 1000 + 5 * x).map((b, i) => [Date.parse(t) / 6e4 + jamBar[i], ...b])), { ref0: 1000 });
  sama(M.bulanLalu(pada(['2026-11-27', '2026-11-30', '2026-12-01', '2026-12-30'])).at(-1), 1005); // 30 Nov
  sama(M.bulanLalu(pada(['2026-11-27', '2026-12-01', '2026-12-30'])).at(-1), 1000); // 30 Nov tidak ada, jadi 27 Nov
  sama(M.bulanLalu(pada(['2027-02-25', '2027-02-26', '2027-03-01', '2027-03-31'])).at(-1), 1005); // 31 Mar -> 28 Feb, hari bursa terakhirnya 26 Feb
  sama(M.bulanLalu(pada(['2026-12-15', '2026-12-16', '2027-01-15'])).at(-1), 1000); A.ok(Number.isNaN(M.bulanLalu(pada(['2026-12-16', '2027-01-15'])).at(-1)));
});
uji('Sore kuat: yang naik terlalu jauh dalam sebulan dilewati', () => {
  // 18 hari datar di harga awal, 14 hari di 1.000, lalu hari kenaikan ke 1.100. Sebulan sebelumnya masih di harga awal
  const k = (awal, o) => { const h = [...Array.from({ length: 18 }, () => datar(64, awal)), ...tujuh(), ...tujuh(), hariNaik()], d = buat(h); return [...M.sinyal(d, { ...K(), par: { sore: { ...o } } })].some((x, i) => x && i >= d.H.at(-1).a); };
  sama([k(690), k(685)], [true, false]); // 1.100 / 690 = +59,4% ; 1.100 / 685 = +60,6%
  sama(k(685, { b: 61 }), true); sama(k(300, { b: 1000 }), true);
  const d = buat([...tujuh(), hariNaik()]); sama([...M.sinyal(d, { ...K(), par: {} })].some(Boolean), false); // datanya belum sebulan, jadi belum bisa dinilai
});
uji('Sore kuat: dinilai sekali di bar terakhir, dan semua syaratnya harus terpenuhi', () => {
  const k = (hari, o = {}) => { const d = buat([...tujuh(), hari]); return [...M.sinyal(d, K(P(o)))].flatMap((x, i) => (x ? [i - d.H[7].a] : [])); };
  sama(k(hariNaik()), [63]); sama(k(hariNaik(1095)), []); sama(k(hariNaik(1095), { m: 9.5 }), [63]); // naik seminggu 10%
  sama(k(hariNaik(1200)), [63]); sama(k(hariNaik(1205)), []); sama(k(hariNaik(1045), { m: 0 }), []); sama(k(hariNaik(1050), { m: 0 }), [63]);
  sama(k(hariNaik(1100, 1110)), [63]); sama(k(hariNaik(1100, 1105)), []); sama(k(hariNaik(1100, 1105), { j: 0.5 }), [63]); // 10 dari 1.000 = 1% di bawah tertinggi
  sama(k(hariNaik(), { r: 8 }), [63]); sama(k(hariNaik(), { r: 8.5 }), []); // rentang rata-ratanya tepat 8%
  sama(k(hariNaik(), { t: 0.5 }), [63]); sama(k(hariNaik(), { t: 0.4 }), []); // 1 tick = 5 / 1.100 = 0,45%
  sama(k(hariNaik(), { h: 1105 }), [63]); sama(k(hariNaik(), { h: 1100 }), []); // harganya harus di bawah batas
  const pagi = datar(64); for (let i = 10; i < 30; i++) pagi[i] = [1100, 1130, 1100, 1100, 1e6]; sama(k(pagi), []); // naiknya hilang lagi sebelum sore
  const d = buat([...tujuh().slice(0, 6), hariNaik()]); sama([...M.sinyal(d, K(P({ m: -50 })))].some(Boolean), false); // baru 6 hari
});
uji('Sore kuat: beli di harga penutupan, jual di harga pembukaan besok, tanpa slippage', () => {
  const d = buat([...tujuh(), hariNaik(1100, 1130, 1105), datar(65, 1150)]), u = M.uji(d, K()), t = u.trx[0];
  sama(d.H[7].tutup, 1105); sama(d.H[8].ref, 1105);
  sama(u.trx.length, 1); sama([t.i - d.H[7].a, t.x, t.xj, t.j - d.H[8].a, t.masuk0, t.masuk, t.keluar0, t.keluar, t.alasan], [63, 7, 8, 0, 1105, 1105, 1150, 1150, 'pagi']);
  // dana 1 juta, kas 10%, 3 saham: jatah 300.000 / (1.105 x 1,0015 x 100) = 2,71 lot
  sama(t.lembar, 200); dekat(t.bersih, 200 * (1150 * .9975 - 1105 * 1.0015)); dekat(u.eq, 1e6 + t.bersih); sama(Number.isNaN(t.lama), true);
  sama(M.uji(d, K({ posisi: 1, kas: 0 })).trx[0].lembar, 900); sama(M.porsiDari(K({ posisi: 4, kas: 20 })), 20); sama(M.porsiDari(S({ porsi: 35 })), 35);
  sama(M.uji(d, K({ posisi: 1, kas: 0, risiko: 0.1, rugiHari: 0.1, trail: 1, selip: 5 })).trx[0].bersih, M.uji(d, K({ posisi: 1, kas: 0 })).trx[0].bersih); // batas risiko, batas harian, trailing, dan slippage biasa hanya untuk strategi lain
  const q = M.uji(d, K({ selipL: 0.5 })).trx[0]; sama([q.masuk, q.keluar], [1107.5, 1147.5]);
});
uji('Sore kuat: tidak dapat kalau penutupannya lewat harga limit', () => {
  // limit: tertinggi 1.130 - 1% dari 1.000 = 1.120
  const L = (tinggi, atas, harga) => M.batasLelang(1000, tinggi, atas, 5, M.nilaiPar(K()), harga);
  sama(L(1130, 1250, 1100), 1120); sama(L(1300, 1250, 1180), 1200); sama(L(1300, 1190, 1180), 1185); sama(L(1128, 1250, 1100), 1115); sama(L(1300, 1250, 1100), 1125); // naik paling banyak 20%, di bawah ARA, dan paling jauh 5 tick dari harga terakhir
  const H = h => M.batasLelang(1000, 1300, 1250, 5, M.nilaiPar(K(P({ h }))), 1100); sama([H(1110), H(1112), H(2000)], [1105, 1110, 1125]); // tetap di bawah batas harga
  const coba = lelang => { const d = buat([...tujuh(), hariNaik(1100, 1130, lelang), datar(64, 1150)]), u = M.uji(d, K()); return [u.trx.length, u.lewat.lelang, u.lewat.ara]; };
  sama(coba(1120), [1, 0, 0]); sama(coba(1125), [0, 1, 0]); sama(coba(1250), [0, 0, 1]); sama(coba(1020), [1, 0, 0]); // penutupan lebih rendah tetap dapat
  const jauh = lelang => { const d = buat([...tujuh(), hariNaik(1100, 1200, lelang), datar(64, 1150)]); return M.uji(d, K()).trx.length; };
  sama([jauh(1125), jauh(1130)], [1, 0]); // paling jauh 5 tick dari harga terakhir 1.100
  const d = buat([...tujuh(), hariNaik()]); sama(M.uji(d, K()).trx.length, 0); // hari terakhir data: tidak ada hari untuk menjual
});
uji('Sore kuat: dibuka terkunci ARB, baru terjual setelah ada pembeli', () => {
  const b = hariNaik(), besok = datar(64, 1025); for (let i = 20; i < 64; i++) besok[i] = [1035, 1035, 1035, 1035, 1e6]; // ARB dari 1.100 = 1.023 -> 1.025
  const d = buat([...tujuh(), b, besok]), t = M.uji(d, K()).trx[0]; sama([d.H[8].bawah, t.xj, t.j - d.H[8].a, t.keluar0, t.keluar, t.alasan], [1025, 8, 20, 1035, 1032.5, 'arb']); // keluarnya di perdagangan biasa, jadi kena slippage setengah tick
});
uji('Sore kuat: pembanding acak membeli di sore mana pun', () => {
  const d = buat([...tujuh(), hariNaik(), datar(64, 1100), datar(64, 1100)]), f = M.pengacak(d, K(), 1); for (let q = 0; q < 20; q++) A.ok(Number.isFinite(f()));
});
uji('biaya di lelang hanya fee', () => { dekat(M.biayaPersen(1000, K()), .4); dekat(M.biayaPersen(1000, S({ selip: .5 })), .9); dekat(M.biayaPersen(1000, S({ selip: .5, caraBeli: 'antre' })), .65); dekat(M.biayaPersen(1000, K({ selipL: .25, caraBeli: 'antre' })), .65); });
uji('penilaian saham untuk Sore kuat', () => {
  const p = (o = {}, papan) => { const d = buat([...tujuh(), datar(64)]); if (papan) M.aturPapan(d, papan); return M.profil(d, K(o)); };
  dekat(p().rentang, 560 / 8 / 1000 * 100); sama(p().kelas, 'layak'); sama(p(P({ r: 7.5 })).kelas, 'sempit'); sama(p(P({ t: 0.4 })).kelas, 'tick'); sama(p(P({ h: 1000 })).kelas, 'tinggi');
  sama(p({ modal: 3e5 }).kelas, 'mahal'); // jatah 90.000, 1 lot 100.000
  sama(p({}, 'akselerasi').kelas, 'akselerasi'); sama(p({}, 'khusus').kelas, 'khusus');
  const sepi = buat([...tujuh(), datar(64)].map(h => h.map(x => [...x.slice(0, 4), 1000]))); sama(M.profil(sepi, K()).kelas, 'sepi'); // 64 juta sehari
});

// ---------- pembagian dana ----------
uji('dana Rp1 juta dibagi ke tiga saham', () => {
  // jatah 300.000. Lot pertama: 4 x 73.109,5 ; 2 x 138.707,75 ; 8 x 34.451,6. Sisa 54.533,7 cukup untuk 1 lot lagi di saham ketiga
  const a = M.bagiDana([730, 1385, 344], K()); sama([a.boleh, a.jatah, a.lot], [900000, 300000, [4, 2, 9]]); dekat(a.pakai, 4 * 73109.5 + 2 * 138707.75 + 9 * 34451.6); dekat(a.sisa, 1e6 - a.pakai);
});
uji('satu saham tidak boleh lewat 125% jatah, dan kas tidak ikut terpakai', () => {
  sama(M.bagiDana([3600, 1000, 100], K()).lot, [1, 2, 33]); // 360.540 di bawah 375.000, dan sisa 900.000 - 200.300 - 290.435 cukup
  sama(M.bagiDana([3750, 1000, 100], K()).lot, [0, 3, 37]); // 375.562 lewat 125% jatah; sisanya ke saham lain: 3 x 100.150 dan 37 x 10.015
  sama(M.bagiDana([730], K()).lot, [4]); sama(M.bagiDana([3600], K()).lot, [0]); // baru satu saham: jatah dua saham lain tetap jadi kas
  for (const s of [K(), K({ modal: 7.3e6, posisi: 5, kas: 35 }), K({ modal: 2e5, posisi: 1, kas: 0 })]) for (const h of [[150, 1200, 5600, 92, 430], [61, 62, 63], [2450]]) {
    const a = M.bagiDana(h.slice(0, s.posisi), s); A.ok(a.pakai <= a.boleh + 1e-6); a.nilai.forEach(v => A.ok(v <= a.jatah * 1.25 + 1e-6));
  }
  sama(M.bagiDana([], K()).pakai, 0);
});
uji('perkiraan: satu kandidat yang selalu sama bisa dihitung tangan', () => {
  // beli 1.000, kotor +2%: 9 lot, laba 900 x (1.020 x 0,9975 - 1.000 x 1,0015) = 14.355
  const h = [[[1000, 5, 2]]], o = { masuk: 0, keluar: 0, panjang: 1, kali: 20 }, a = M.perkiraan(h, K({ posisi: 1, kas: 0 }), o);
  dekat(a.tengah, 14355); dekat(a.p5, 14355); sama([a.rugi, a.dd95, a.turun10], [0, 0, 0]);
  // selisih 1 tick tiap sisi: beli 1.005 (9 lot), jual 1.015
  dekat(M.perkiraan(h, K({ posisi: 1, kas: 0 }), { ...o, masuk: 1, keluar: 1 }).tengah, 900 * (1015 * .9975 - 1005 * 1.0015));
  // dana 20 juta: 199 lot, meterai kena di hari beli dan di hari jual
  dekat(M.perkiraan(h, K({ posisi: 1, kas: 0, modal: 20e6, meterai: true }), o).tengah, 19900 * 15.95 - 20000);
  // dua hari: hari kedua menjual yang kemarin dan membeli lagi, jadi tetap satu meterai per hari
  const dua = M.perkiraan(h, K({ posisi: 1, kas: 0, modal: 20e6, meterai: true }), { ...o, panjang: 2 }).tengah; A.ok(dua > 2 * 19900 * 15.95 - 30000 - 1 && dua < 2 * 20300 * 15.95 - 30000);
  sama(M.perkiraan([[]], K(), o).tengah, 0);
});
uji('ringkasan riset: jumlahnya utuh dan rata-ratanya cocok dengan yang ditulis', () => {
  const f = (a, m) => (a.reduce((t, [p, tk, g]) => t + ((p * (1 + g / 100) - m * tk) * .9975) / ((p + m * tk) * 1.0015) - 1, 0) / a.length) * 100;
  sama([Riset.hari.lalu.length, Riset.hari.kini.length], [426, 62]); // hari bursa 9 Des 2024 sampai 30 Sep 2026, dan 1 Okt sampai 29 Des 2026
  for (const e of ['lalu', 'kini']) {
    const a = Riset.hari[e].flat(), q = Riset.strategi.sore[e]; sama(a.length, q.n); dekat(f(a, 0), q.bersih, .03); A.ok(f(a, 0) > f(a, .25) && f(a, .25) > f(a, .5));
    A.ok(a.every(([p, t, g]) => p >= 120 && p <= 2000 && [1, 2, 5].includes(t) && g > -40 && g < 60 && t / p <= .0085)); // 1 tick paling besar 0,8%, harganya dibulatkan
    dekat((a.filter(([, , g]) => (1 + g / 100) * .9975 / 1.0015 > 1).length / a.length) * 100, q.menang, 2.5); // hasilnya dibulatkan ke 0,1%, jadi yang pas di titik impas bisa bergeser
  }
  sama(Object.keys(Riset.strategi).sort(), M.STRATEGI.map(q => q.id).sort()); for (const k in Riset.strategi) A.strictEqual(Riset.strategi[k].kini.bersih > 0, k === 'sore');
  A.ok(Riset.terlaluTinggi.suspensi > 10 && Riset.terlaluTinggi.terburuk < -30 && Riset.ditahan < 0); // dipakai di teks aplikasi
});

// ---------- sifat umum pada data acak ----------
const C = [
  M.contoh(1500, { nama: 'B', biji: 21 }), M.contoh(300, { nama: 'A', biji: 4, gerak: 3, vol: 3e6 }), M.contoh(8000, { nama: 'C', biji: 9, gerak: 1.7, vol: 2e5 })
];
const R = (() => { let s = 99; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const acakSetelan = () => {
  const pil = a => a[(R() * a.length) | 0], st = pil(M.STRATEGI), par = {};
  for (const k in st.p) par[k] = pil(st.p[k].uji);
  const persen = R() < .3;
  return { ...M.AWAL, strategi: st.id, par: { [st.id]: par }, atasVwap: R() < .3, satuan: persen ? 'persen' : 'tick', tp: persen ? pil([.5,1,1.5,2.5]) : pil([1,2,4,6,9]), sl: persen ? pil([.5,1,2]) : pil([1,2,3,5]),
    trail: R() < .4 ? (persen ? pil([.5,1]) : pil([1,2,4])) : 0, tahan: pil([5,15,30,60,200]), istirahat: R() < .6, caraBeli: pil(['haka','antre']), antreBar: pil([1,3,6]), meterai: R() < .7, s1: R() < .85, s2: R() < .85, a1: pil([545,570]), b1: pil([630,690]), a2: pil([815,840]), b2: pil([870,910]), saringNaik: R() < .25, naikMin: pil([-3,0,1]), naikMaks: pil([4,12]), jamPagi: pil([545,570,600]), selip: pil([0,.5,1,2]), posisi: pil([1,3,5]), kas: pil([0,10,40]), jeda: pil([0,1,4]), maksHari: pil([1,3,10]), rugiHari: pil([0,1,2]), rentet: pil([0,2,3]), selipL: pil([0,.25,.5]),
    tembus: R() < .7, risiko: pil([.5,1,3]), porsi: pil([20,50,100]), bagian: pil([0,5,20]) };
};
uji('kotor - slippage - fee = bersih, modal akhir cocok, harga sesuai fraksi, tidak menginap', () => {
  let k = 0;
  for (let q = 0; q < 300; q++) {
    const d = C[q % 3], s = acakSetelan(), u = M.uji(d, s), r = M.ringkas(u);
    for (const t of u.trx) {
      k++; dekat(t.kotor - t.selip - t.fee, t.bersih, 1e-4); A.ok(t.j >= t.i); A.ok(t.nilai * (1 + s.feeB / 100) <= (t.eq0 + 10000) * M.porsiDari(s) / 100 + 1); // dibawa semalam: meterai hari beli sudah memotong modal
      const sore = s.strategi === 'sore', w = t.f * (sore ? .25 : s.selip % 1 ? .5 : 1); // slippage pecahan tick memberi harga rata-rata di antara dua tick
      A.ok(Math.abs(t.masuk / w - Math.round(t.masuk / w)) < 1e-9 && Math.abs(t.keluar / w - Math.round(t.keluar / w)) < 1e-9);
      const inap = M.gayaDari(s) === 'inap';
      A.ok(t.lembar % 100 === 0); if (t.alasan !== 'arb' && !inap) A.strictEqual(t.x, t.xj); if (inap && t.alasan !== 'arb') A.ok(t.xj - t.x <= 1); if (sore) A.ok(['pagi', 'arb'].includes(t.alasan) && t.masuk0 === d.H[t.x].tutup && t.i === d.H[t.x].b - 1);
      else if (s.caraBeli === 'haka') A.ok(t.masuk0 === d.o[t.i]); else A.ok(t.masuk <= d.o[t.i] + s.selip * t.f && t.masuk >= d.l[t.i]); if (!inap) A.ok(d.ses[t.i] ? s.s2 && d.m[t.i] >= s.a2 && d.m[t.i] <= s.b2 : s.s1 && d.m[t.i] >= s.a1 && d.m[t.i] <= s.b1);
    }
    dekat(u.eq, s.modal + r.bersih, 1e-3); dekat(u.harian.reduce((a, h) => a + h.bersih, 0), r.bersih, 1e-3);
    for (let i = 1; i < u.trx.length; i++) A.ok(u.trx[i].i >= u.trx[i - 1].j, 'posisi bertumpuk');
  }
  console.log('       ', k, 'transaksi diperiksa');
});
uji('tidak mengintip masa depan: data dipotong di tengah, transaksi sebelumnya tetap sama', () => {
  let k = 0;
  const mentah = d => d.H.flatMap(H => [...Array.from({ length: H.b - H.a }, (_, z) => { const i = H.a + z; return [Date.parse(H.tgl) / 60000 + d.m[i], d.o[i], d.h[i], d.l[i], d.c[i], d.v[i]]; }), [Date.parse(H.tgl) / 60000 + 960, H.tutup, H.tutup, H.tutup, H.tutup, 100]]);
  for (let q = 0; q < 120; q++) {
    const d = C[q % 3], s = acakSetelan(), m = mentah(d), pot = 400 + ((R() * (m.length - 500)) | 0);
    const e = M.rapikan(m.slice(0, pot), { ref0: d.H[0].ref }), a = M.uji(d, s).trx, b = M.uji(e, s).trx;
    // transaksi yang selesai sebelum bar terakhir potongan harus identik
    const akhir = e.H[e.H.length - 1].a; // gaya inap tidak membeli di hari terakhir data, jadi bandingkan sampai hari sebelumnya
    const batas = M.gayaDari(s) === 'inap' ? akhir : e.n - 1, ka = a.filter(t => t.j < batas), kb = b.filter(t => t.j < batas);
    sama(kb.map(t => [t.i, t.j, t.masuk, t.keluar, t.lembar, t.alasan]), ka.map(t => [t.i, t.j, t.masuk, t.keluar, t.lembar, t.alasan])); k += ka.length;
  }
  console.log('       ', k, 'transaksi dibandingkan');
});
uji('peluang impas cocok dengan laba target dan stop', () => {
  const s = S({ tp: 4, sl: 2 }), x = M.impas(1000, 5, s), W = 1025 * .9975 - 1005 * 1.0015, L = 1005 * 1.0015 - 990 * .9975;
  dekat(x.untung * 5, W); dekat(x.rugi * 5, L); dekat(x.menang, L / (L + W) * 100); sama(x.tick, 1); // 1005*(1,0015/0,9975)-1005 = 4,03 -> 1 tick
  sama(M.impas(8500, 25, S({ tp: 1, sl: 2 })).menang, null); // 1 tick tidak menutup fee di harga Rp8.500
});

// ---------- pembaca data ----------
uji('Yahoo: salinan halaman, dengan bar kosong dan sesi penutupan', () => {
  const [x] = M.bacaTeks(fs.readFileSync(path.join(__dirname, 'contoh-yahoo.json'), 'utf8')), d = M.rapikan(x.mentah, x);
  sama([x.nama, x.ref0, d.menit, d.n, d.H.length, d.H[0].tgl, d.H[0].w, d.H[0].f], ['CNTH', 1500, 5, 64, 1, '2026-12-30', 3, 5]);
  sama([d.m[0], d.m[35], d.m[36], d.m[63]], [540, 715, 810, 945]); sama([d.cat.luar, d.cat.kosong, d.v[0]], [3, 20, 0]);
});
uji('Yahoo: pesan galat', () => A.throws(() => M.bacaTeks('{"chart":{"result":null,"error":{"code":"Not Found","description":"No data found, symbol may be delisted"}}}'), /No data found/));
uji('Yahoo: terpotong', () => A.throws(() => M.bacaTeks('{"chart":{"result":[{"meta":{"sym'), /terpotong/));
const csv = { // baris yang sama dalam berbagai format: 14 Des 2026 09.00 dan 09.05
  'TradingView unix': 'time,open,high,low,close,Volume\n1797213600,1000,1010,995,1005,20000\n1797213900,1005,1015,1000,1010,30000\n1797214200,1010,1010,1005,1005,1000',
  'TradingView ISO': 'time,open,high,low,close,Volume\n2026-12-14T09:00:00+07:00,1000,1010,995,1005,20000\n2026-12-14T09:05:00+07:00,1005,1015,1000,1010,30000\n2026-12-14T09:10:00+07:00,1010,1010,1005,1005,1000',
  'ISO UTC': 'datetime,open,high,low,close,volume\n2026-12-14T02:00:00Z,1000,1010,995,1005,20000\n2026-12-14T02:05:00Z,1005,1015,1000,1010,30000\n2026-12-14T02:10:00Z,1010,1010,1005,1005,1000',
  'jam UTC tanpa penanda': 'Datetime,Open,High,Low,Close,Volume\n2026-12-14 02:00:00,1000,1010,995,1005,20000\n2026-12-14 02:05:00,1005,1015,1000,1010,30000\n2026-12-14 02:10:00,1010,1010,1005,1005,1000',
  'yfinance': 'Price,Close,High,Low,Open,Volume\nTicker,TEST.JK,TEST.JK,TEST.JK,TEST.JK,TEST.JK\nDatetime,,,,,\n2026-12-14 02:00:00+00:00,1005.0,1010.0,995.0,1000.0,20000\n2026-12-14 02:05:00+00:00,1010.0,1015.0,1000.0,1005.0,30000\n2026-12-14 02:10:00+00:00,1005.0,1010.0,1005.0,1010.0,1000',
  'AmiBroker': 'Ticker,Date/Time,Open,High,Low,Close,Volume\nTEST,14/12/2026 09:00:00,1000,1010,995,1005,20000\nTEST,14/12/2026 09:05:00,1005,1015,1000,1010,30000\nTEST,14/12/2026 09:10:00,1010,1010,1005,1005,1000',
  'MetaStock': '<TICKER>,<PER>,<DTYYYYMMDD>,<TIME>,<OPEN>,<HIGH>,<LOW>,<CLOSE>,<VOL>,<OPENINT>\nTEST,I,20261214,090000,1000,1010,995,1005,20000,0\nTEST,I,20261214,090500,1005,1015,1000,1010,30000,0\nTEST,I,20261214,091000,1010,1010,1005,1005,1000,0',
  'MetaTrader tab': '<DATE>\t<TIME>\t<OPEN>\t<HIGH>\t<LOW>\t<CLOSE>\t<VOL>\n2026.12.14\t09:00:00\t1000\t1010\t995\t1005\t20000\n2026.12.14\t09:05:00\t1005\t1015\t1000\t1010\t30000\n2026.12.14\t09:10:00\t1010\t1010\t1005\t1005\t1000',
  'Excel Indonesia': 'Tanggal;Jam;Pembukaan;Tertinggi;Terendah;Penutupan;Volume\n14/12/2026;09.00;1.000;1.010;995;1.005;20.000\n14/12/2026;09.05;1.005;1.015;1.000;1.010;30.000\n14/12/2026;09.10;1.010;1.010;1.005;1.005;1.000',
  'format AS': 'Date,Time,Open,High,Low,Close,Volume\n12/14/2026,9:00 AM,"1,000.00","1,010.00",995.00,"1,005.00","20,000"\n12/14/2026,9:05 AM,"1,005.00","1,015.00","1,000.00","1,010.00","30,000"\n12/14/2026,9:10 AM,"1,010.00","1,010.00","1,005.00","1,005.00","1,000"',
  'tanpa judul': 'TEST,20261214,0900,1000,1010,995,1005,20000\nTEST,20261214,0905,1005,1015,1000,1010,30000\nTEST,20261214,0910,1010,1010,1005,1005,1000'
};
for (const [nama, teks] of Object.entries(csv)) uji('CSV ' + nama, () => {
  const [x] = M.bacaTeks(teks, 'TEST.csv'), d = M.rapikan(x.mentah, x);
  sama([x.nama, d.H[0].tgl, d.m[0], d.m[1], d.menit, d.o[0], d.h[0], d.l[0], d.c[0], d.v[0], d.h[1], d.v[1]], ['TEST', '2026-12-14', 540, 545, 5, 1000, 1010, 995, 1005, 20000, 1015, 30000]);
});
uji('CSV banyak kode dipisah per saham', () => sama(M.bacaTeks('Ticker,Date,Time,Open,High,Low,Close,Volume\nAAAA,20261214,0900,100,101,99,100,5\nBBBB,20261214,0900,200,202,198,200,5\nAAAA,20261214,0905,100,101,99,100,5').map(x => [x.nama, x.mentah.length]), [['AAAA', 2], ['BBBB', 1]]));
uji('data harian ditolak dengan alasan', () => { const [x] = M.bacaTeks('Date,Open,High,Low,Close,Volume\n2026-12-14,1,2,1,2,5\n2026-12-15,1,2,1,2,5\n2026-12-16,1,2,1,2,5'); A.throws(() => M.rapikan(x.mentah, x), /harian/); });
uji('lot diubah ke lembar', () => { const [x] = M.bacaTeks(csv['TradingView unix']); sama(M.rapikan(x.mentah, { ...x, lot: true }).v[0], 2000000); });
uji('data per detik digabung jadi bar 1 menit', () => {
  const t = Date.parse('2026-12-14T02:00:00Z') / 1000, b = []; for (let k = 0; k < 40; k++) b.push(`${t + k * 15},${100 + k % 4},${100 + k % 4},${100 + k % 4},${100 + k % 4},100`);
  const [x] = M.bacaTeks('time,open,high,low,close,volume\n' + b.join('\n')), d = M.rapikan(x.mentah, x); sama([d.menit, d.n, d.o[0], d.h[0], d.l[0], d.c[0], d.v[0]], [1, 10, 100, 103, 100, 103, 400]);
});

uji('saham lelang berkala dikenali dari jumlah bar yang sangat sedikit', () => {
  const m = []; for (let x = 0; x < 5; x++) for (const t of [600, 605, 660, 900]) m.push([(hr + x) * 1440 + t, 100, 101, 99, 100, 1e5]); const d = M.rapikan(m, { ref0: 100 }); sama([d.cat.lelang, M.profil(d, S()).kelas], [true, 'khusus']);
});

console.log(`\n${n - gagal} dari ${n} lolos`); process.exit(gagal ? 1 : 0);
