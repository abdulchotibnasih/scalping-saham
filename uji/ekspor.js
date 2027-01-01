// Membuat ribuan transaksi dengan setelan acak dari mesin JS, untuk dicocokkan oleh pembanding.py.
// Pembagian dana dan perkiraan 20 hari ikut dicocokkan.
// Jalankan: node uji/ekspor.js && python3 uji/pembanding.py
const fs = require('fs'), path = require('path'), os = require('os');
const M = new Function(fs.readFileSync(path.join(__dirname, '../mesin.js'), 'utf8') + '\nreturn Mesin;')();
let sd = 4242;
const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, pil = a => a[(R() * a.length) | 0];
const mentah = d => d.H.map(H => Array.from({ length: H.b - H.a }, (_, z) => { const i = H.a + z; return [Date.parse(H.tgl) / 60000 + d.m[i], d.o[i], d.h[i], d.l[i], d.c[i], d.v[i]]; }));
// harga lelang pra-penutupan tiap hari ditempel lagi sebagai bar pukul 16.00
const lelang = (b, p) => [...b, [Math.floor(b[0][0] / 1440) * 1440 + 960, p, p, p, p, 100]];
// sebagian hari dikunci di ARB atau ARA mulai bar acak sampai tutup
const kunci = (h0, papan, o) => {
  let ref = h0;
  const d = M.contoh(h0, o), m = mentah(d).map((b, x) => {
    const f = M.fraksi(ref), [a, w] = M.batas(ref, d.H[x].tgl, f, papan), sk = ref / b[0][1], u = R();
    b = b.map(r => [r[0], ...r.slice(1, 5).map(p => Math.min(a, Math.max(w, Math.round((p * sk) / f) * f))), r[5]]);
    if (u < 0.5) { const k = 3 + ((R() * 50) | 0), p = u < 0.35 ? w : a; b = b.map((r, i) => (i < k ? r : [r[0], p, p, p, p, r[5]])); }
    const c = b[b.length - 1][4], t = Math.min(a, Math.max(w, c + pil([-3, -1, 0, 0, 1, 2, 5, 6, 9]) * f));
    ref = t;
    return lelang(b, t);
  });
  return M.rapikan(m.flat(), { nama: o.nama, ref0: h0, papan });
};
// sebagian bar dibuang, seperti saham yang jarang bertransaksi
const bolong = d => M.rapikan(mentah(d).flatMap((b, x) => lelang(b.filter(() => R() > 0.25), d.H[x].tutup)), { nama: d.nama, ref0: d.H[0].ref });
const D = [
  M.contoh(1850, { nama: 'A', biji: 1, gerak: 2.8, vol: 9e5, lonjak: 6 }),
  M.contoh(300, { nama: 'B', biji: 4, gerak: 3, vol: 3e6 }),
  M.contoh(8000, { nama: 'C', biji: 9, gerak: 1.7, vol: 2e5, lonjak: 2 }),
  M.contoh(196, { nama: 'D', biji: 5, gerak: 6, vol: 2e4 }),
  M.contoh(60, { nama: 'E', biji: 8, gerak: 9, vol: 2e5 }),
  kunci(900, 'utama', { nama: 'F', biji: 31, gerak: 3, vol: 8e5 }),
  kunci(2600, 'akselerasi', { nama: 'G', biji: 32, gerak: 2.5, vol: 8e5 }),
  bolong(M.contoh(1200, { nama: 'H', biji: 12, gerak: 4, vol: 5e5, lonjak: 5 })),
  M.contoh(740, { nama: 'I', biji: 95, gerak: 6, vol: 2e6, lonjak: 9, hari: 120 }),
  kunci(430, 'utama', { nama: 'J', biji: 33, gerak: 7, vol: 2e6, hari: 120 })
];
const hasil = { data: D.map(d => ({ papan: d.papan, ref0: d.H[0].tutup0, lelang: d.H.map(H => [H.tgl, H.tutup]), bar: d.H.flatMap(H => Array.from({ length: H.b - H.a }, (_, z) => { const i = H.a + z; return [H.tgl, d.m[i], d.o[i], d.h[i], d.l[i], d.c[i], d.v[i]]; })) })), kasus: [] };
const jumlah = +process.argv[2] || 1000;
for (let q = 0; q < jumlah; q++) {
  const st = R() < 0.3 ? M.strategi('sore') : pil(M.STRATEGI), par = {}, ps = R() < 0.3;
  for (const k in st.p) par[k] = pil(st.p[k].uji);
  const s = {
    ...M.AWAL, strategi: st.id, par: { [st.id]: par }, atasVwap: R() < 0.25, satuan: ps ? 'persen' : 'tick', tp: ps ? pil([0.5, 1, 1.5, 2.5, 5]) : pil([1, 2, 4, 6, 9, 20]), sl: ps ? pil([0.5, 1, 2]) : pil([1, 2, 3, 5]),
    trail: R() < 0.4 ? (ps ? pil([0.5, 1]) : pil([1, 2, 4])) : 0, tahan: pil([5, 15, 30, 60, 200]), istirahat: R() < 0.6, selip: pil([0, 0.5, 1, 2]), selipL: pil([0, 0.25, 0.5, 1]), posisi: pil([1, 2, 3, 5]), kas: pil([0, 10, 35]), jeda: pil([0, 1, 4]), maksHari: pil([1, 3, 10]), rugiHari: pil([0, 1, 2]), rentet: pil([0, 2, 3]),
    tembus: R() < 0.7, risiko: pil([0.5, 1, 3]), porsi: pil([20, 50, 100]), bagian: pil([0, 5, 20]), modal: pil([5e6, 20e6, 50e6]), caraBeli: pil(['haka', 'antre']), antreBar: pil([1, 2, 3, 6]), meterai: R() < 0.8,
    s1: R() < 0.85, s2: R() < 0.85, a1: pil([545, 570]), b1: pil([630, 690]), a2: pil([815, 840]), b2: pil([870, 910]), jamTutup: pil([900, 940]), jamSore: pil([930, 940]), jamPagi: pil([540, 545, 570, 600, 700]), saringNaik: R() < 0.25, naikMin: pil([-3, 0, 1]), naikMaks: pil([4, 12])
  };
  const x = q % D.length, u = M.uji(D[x], s), r = M.ringkas(u);
  hasil.kasus.push({ x, s, par, trx: u.trx.map(t => [t.i, t.j, t.masuk, t.keluar, t.lembar, t.alasan, t.bersih]), eq: u.eq, meterai: r.meterai, dd: r.dd, lewat: u.lewat });
}
// pembagian dana acak, dan perkiraan dengan undian yang sama
hasil.bagi = [];
for (let q = 0; q < 600; q++) {
  const s = { ...M.AWAL, modal: pil([2e5, 1e6, 3.7e6, 1e7, 8e7]), posisi: pil([1, 2, 3, 4, 5]), kas: pil([0, 5, 10, 35]), feeB: pil([0, 0.15, 0.19]) },
    harga = Array.from({ length: (R() * (s.posisi + 1)) | 0 }, () => { const p = 60 * 150 ** R(), f = M.fraksi(p); return Math.round(p / f) * f; }), b = M.bagiDana(harga, s);
  hasil.bagi.push({ s: [s.modal, s.posisi, s.kas, s.feeB], harga, lot: b.lot, sisa: b.sisa });
}
const Riset = new Function(fs.readFileSync(path.join(__dirname, '../riset.js'), 'utf8') + '\nreturn Riset;')();
hasil.riset = Riset.hari;
hasil.kira = [['kini', 1e6, 3, 10, 0, 0, true], ['lalu', 1e7, 5, 0, 1, 1, true], ['kini', 6.4e6, 2, 20, 0.5, 0, true], ['lalu', 3e5, 1, 10, 0, 0, false]].map(([era, modal, posisi, kas, masuk, keluar, meterai], i) => {
  const o = { masuk, keluar, panjang: 20, kali: 200, biji: 7 + i };
  return { era, modal, posisi, kas, meterai, ...o, hasil: M.perkiraan(Riset.hari[era], { ...M.AWAL, modal, posisi, kas, meterai }, o) };
});
const tujuan = path.join(os.tmpdir(), 'scalping-ekspor.json');
fs.writeFileSync(tujuan, JSON.stringify(hasil));
console.log(hasil.kasus.length, 'setelan,', hasil.kasus.reduce((a, k) => a + k.trx.length, 0), 'transaksi ->', tujuan);
