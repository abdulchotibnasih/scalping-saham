// Tampilan aplikasi. Semua hitungan ada di mesin.js (objek Mesin).
{
const DI_CLAUDE = !!window.claude || /claude/.test(location.hostname); // di Claude tidak ada pemasangan dan mode offline
const $ = s => document.querySelector(s),
  $$ = s => [...document.querySelectorAll(s)],
  KUNCI = 'backtest-scalping-1'; // jangan diganti: setelan dan data lama bergantung padanya
const aman = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---------- menulis angka ----------
const nf = (x, d = 0) => {
  const s = Math.abs(x).toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });
  return (x < 0 && /[1-9]/.test(s) ? '−' : '') + s;
};
const plus = (x, d = 0) => (x > 0 && /[1-9]/.test(nf(x, d)) ? '+' : '') + nf(x, d);
const rp = x => {
  const a = Math.abs(x),
    s = a >= 999.5e6 ? nf(a / 1e9, a >= 9.95e9 ? 0 : 1) + ' M' : a >= 999.5e3 ? nf(a / 1e6, a >= 99.95e6 ? 0 : 1) + ' jt' : a >= 999.5 ? nf(a / 1e3) + ' rb' : nf(a);
  return (x < 0 && a >= 0.5 ? '−' : '') + 'Rp' + s;
};
const rpT = x => (x >= 0.5 ? '+' : '') + rp(x);
// jumlah dana ditulis lengkap: Rp1 juta, Rp2,5 juta
const juta = x => (x >= 1e9 ? `Rp${ang(bulat(x / 1e9))} miliar` : x >= 1e6 ? `Rp${ang(Math.round(x / 1e4) / 100)} juta` : `Rp${nf(x)}`);
// angka kecil yang tidak perlu teliti sampai rupiah terakhir
const kira = x => `${x >= 0.5 ? '+' : x <= -0.5 ? '−' : ''}Rp${nf(Math.abs(x) < 1e4 ? Math.round(Math.abs(x) / 10) * 10 : Math.round(Math.abs(x) / 100) * 100)}`;
const bulat = x => Math.round(x * 1e6) / 1e6;
const ang = v => nf(v, v % 1 ? (bulat(v * 10) % 1 ? 2 : 1) : 0);
const jam = m => `${String(Math.floor(m / 60)).padStart(2, '0')}.${String(m % 60).padStart(2, '0')}`;
const warna = x => (x > 0 ? 'baik' : x < 0 ? 'buruk' : '');
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'],
  HARIAN = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const tgl = (s, thn = false) => `${+s.slice(8)} ${BULAN[+s.slice(5, 7) - 1]}${thn ? ' ' + s.slice(0, 4) : ''}`;
const ALASAN = { target: 'Target', stop: 'Stop', trailing: 'Trailing stop', waktu: 'Batas waktu', istirahat: 'Istirahat siang', tutup: 'Jam jual sore', pagi: 'Dijual paginya', arb: 'Terkunci ARB' };
const PAPAN = { utama: 'Papan Utama', akselerasi: 'Papan Akselerasi', khusus: 'Papan Pemantauan Khusus' };
// kelas dari Mesin.profil: [warna pita, tanda pendek, lanjutan kalimat judul]
const KELAS = {
  layak: ['hijau', 'Layak diuji', 'layak diuji'],
  pas: ['kuning', 'Pas-pasan', 'pas-pasan untuk scalping'],
  sempit: ['merah', 'Terlalu sempit', 'terlalu sempit untuk scalping'],
  tipis: ['merah', 'Terlalu tipis', 'terlalu tipis untuk modal Anda'],
  kurang: ['kuning', 'Data kurang', 'butuh data lebih banyak'],
  sepi: ['merah', 'Terlalu sepi', 'terlalu sepi untuk scalping'],
  rawan: ['kuning', 'Rawan terkunci', 'rawan terkunci ARB'],
  khusus: ['merah', 'Tidak bisa', 'tidak bisa discalping']
};

// penilaian yang sama untuk Sore kuat, yang syaratnya lain dari scalping cepat
const KELAS_SORE = {
  layak: ['hijau', 'Layak dipantau', 'layak dipantau'],
  sempit: ['merah', 'Kurang lincah', 'kurang lincah untuk Sore kuat'],
  tick: ['merah', 'Tick mahal', 'kena tick yang terlalu mahal'],
  tinggi: ['merah', 'Harga tinggi', 'harganya terlalu tinggi untuk Sore kuat'],
  mahal: ['merah', 'Terlalu mahal', 'terlalu mahal untuk dana ini'],
  sepi: ['merah', 'Terlalu sepi', 'terlalu sepi untuk Sore kuat'],
  kurang: ['kuning', 'Data kurang', 'butuh data lebih banyak'],
  rawan: ['kuning', 'Rawan terkunci', 'rawan terkunci ARB'],
  akselerasi: ['merah', 'Tidak bisa', 'tidak ikut pra-pembukaan'],
  khusus: ['merah', 'Tidak bisa', 'tidak bisa dipakai']
};

// waktu sekarang di WIB: { d: '2027-01-04', m: menit sejak tengah malam, w: 1 = Senin }
function kini() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value])),
    d = `${p.year}-${p.month}-${p.day}`;
  return { d, m: +p.hour * 60 + +p.minute, w: new Date(Date.UTC(+p.year, +p.month - 1, +p.day)).getUTCDay() };
}

// Mengisi ulang hanya kalau isinya berubah. Tanpa ini, mengetuk tombol tepat setelah mengetik tidak berfungsi,
// karena tombolnya diganti yang baru saat isiannya ditinggalkan.
const ISI = new WeakMap();
const tulisHtml = (e, html) => {
  if (ISI.get(e) === html) return;
  ISI.set(e, html);
  e.innerHTML = html;
};

// ---------- keadaan ----------
const CONTOH = [
  { id: 'c1', nama: 'Contoh lincah', ket: 'Sering melonjak, sekitar Rp760', buat: n => Mesin.contoh(860, { nama: n, biji: 314, gerak: 3.6, vol: 2e6, lonjak: 6 }) },
  { id: 'c2', nama: 'Contoh saham besar', ket: 'Gerak sempit, sekitar Rp8.100', buat: n => Mesin.contoh(8000, { nama: n, biji: 11, gerak: 1.5, vol: 3e5, lonjak: 1 }) },
  { id: 'c3', nama: 'Contoh acak murni', ket: 'Tanpa pola, sekitar Rp1.600', buat: n => Mesin.contoh(1500, { nama: n, biji: 11, gerak: 3.4, vol: 6e5 }) }
];
let S = structuredClone(Mesin.AWAL),
  V = { view: 'saham', data: 'c1', tgl: null, gx: 'tp', gy: 'sl', saring: 'semua', tampil: 15, grup: null, papan: {}, tiket: null, bagi: null, bagiTgl: '' },
  DATA = CONTOH.map(c => ({ id: c.id, nama: c.nama, ket: c.ket, d: c.buat(c.nama) })),
  HARI = { tgl: '', hasil: [] }, // catatan tiket hari ini
  JURNAL = { buka: [], tutup: [] }, // posisi Sore kuat yang dibawa semalam, dan yang sudah dijual
  U = null, // hasil uji terakhir
  R = null, // ringkasannya
  PETA = null;
const aktif = () => DATA.find(x => x.id === V.data) || DATA[0];
const gaya = () => Mesin.gayaDari(S);
const polos = () => !!Mesin.strategi(S.strategi).polos; // Sore kuat: tanpa target dan stop, lewat dua lelang
const syarat = k => S.par.sore?.[k] ?? Mesin.strategi('sore').p[k].awal;
// Jam memasang order lelang di BEI. Di menit-menit terakhir order tidak bisa dibatalkan, jadi berhenti sebelum itu.
const LELANG = { beli: [950, 956], jual: '08.45 sampai 08.55' }; // pra-penutupan 15.50 sampai 15.55, pra-pembukaan
const kelas = () => (polos() ? KELAS_SORE : KELAS);

// batas wajar tiap isian: [nama, satuan, min, maks, langkah]
const MEDAN = {
  tp: ['Target untung', 'tick', 1, 500, 1],
  sl: ['Stop rugi', 'tick', 1, 500, 1],
  trail: ['Trailing stop', '0 = mati', 0, 500, 1],
  tahan: ['Tahan paling lama', 'menit', 1, 330, 5],
  naikMin: ['Naik minimal', '%', -35, 35, 0.5],
  naikMaks: ['Naik maksimal', '%', -35, 35, 0.5],
  antreBar: ['Batal setelah', 'bar', 1, 60, 1],
  feeB: ['Fee beli', '%', 0, 3, 0.01],
  feeJ: ['Fee jual', '%', 0, 3, 0.01],
  selip: ['Slippage', 'tick per sisi', 0, 20, 0.5],
  selipL: ['Meleset di lelang', 'tick per sisi', 0, 5, 0.25],
  modal: ['Dana', 'juta rupiah', 0.1, 1e6, 1],
  posisi: ['Dibagi ke', 'saham', 1, 5, 1],
  kas: ['Sisakan kas', '%', 0, 90, 5],
  risiko: ['Risiko per transaksi', '% modal', 0.1, 100, 0.1],
  porsi: ['Beli paling banyak', '% modal', 1, 100, 5],
  bagian: ['Beli paling banyak', '% volume', 0, 100, 1],
  maksHari: ['Transaksi sehari', 'maksimal', 1, 99, 1],
  rugiHari: ['Berhenti jika rugi', '% sehari', 0, 100, 0.5],
  rentet: ['Berhenti jika rugi', 'kali beruntun', 0, 20, 1],
  jeda: ['Jeda setelah jual', 'bar', 0, 60, 1]
};
const PERSEN = { tp: [0.1, 50, 0.1], sl: [0.1, 50, 0.1], trail: [0, 50, 0.1] };
const WAKTU = ['a1', 'b1', 'a2', 'b2', 'jamTutup', 'jamSore', 'jamPagi'];
const CENTANG = ['atasVwap', 'saringNaik', 's1', 's2', 'istirahat', 'meterai', 'tembus'];
function medan(k) {
  if (k.startsWith('par:')) {
    const [, id, q] = k.split(':'),
      p = Mesin.strategi(id).p[q];
    return { nama: p.nama.split(',')[0], satuan: (p.nama.split(',')[1] || '').trim(), min: p.min, maks: p.maks, langkah: p.langkah, baca: () => S.par[id]?.[q] ?? p.awal, tulis: v => ((S.par[id] ||= {})[q] = v) };
  }
  const [nama, satuan, a, b, c] = MEDAN[k],
    ps = S.satuan === 'persen' && PERSEN[k],
    kali = k === 'modal' ? 1e6 : 1;
  return { nama, satuan: ps ? satuan.replace('tick', '%') : satuan, min: ps ? ps[0] : a, maks: ps ? ps[1] : b, langkah: ps ? ps[2] : c, baca: () => bulat(S[k] / kali), tulis: v => (S[k] = bulat(v * kali)) };
}
const isian = k => {
  const m = medan(k),
    id = 'f-' + k.replace(/:/g, '-');
  return `<div class="medan"><label for="${id}">${m.nama} <span>${m.satuan}</span></label><div class="langkah"><button type="button" data-l="${k}" data-n="-1" aria-label="Kurangi ${m.nama}">−</button><input id="${id}" data-k="${k}" type="number" inputmode="decimal" step="any" min="${m.min}" max="${m.maks}" value="${m.baca()}"><button type="button" data-l="${k}" data-n="1" aria-label="Tambah ${m.nama}">+</button></div></div>`;
};
const parStrategi = () => Object.keys(Mesin.strategi(S.strategi).p).map(q => `par:${S.strategi}:${q}`);

// setelan dari penyimpanan diperiksa dulu satu per satu
function pulihkan(o) {
  if (!o || typeof o !== 'object') return;
  const s = { ...(o.S || {}) },
    v = o.V || {};
  // versi pertama hanya punya satu jendela beli
  if (Number.isFinite(s.jamAwal) && s.a1 === undefined) {
    if (s.jamAwal < 720) s.a1 = s.jamAwal;
    else [s.s1, s.a2] = [false, s.jamAwal];
    if (s.jamAkhir >= 810) s.b2 = s.jamAkhir;
    else [s.s2, s.b1] = [false, s.jamAkhir];
  }
  // sebelum ada pembagian dana, setelan bawaannya scalping cepat dengan modal Rp50 juta: pindahkan ke bawaan baru
  if (s.strategi !== undefined && s.posisi === undefined) {
    for (const k of ['strategi', 'selip', 'jamSore', 'jamPagi']) delete s[k];
    if (s.modal === 50e6) delete s.modal;
  }
  // syarat Sore kuat diganti setelah pasar berubah (Oktober 2026), jadi angka lama yang pernah diubah tidak dipakai lagi
  if (s.selipL === undefined && s.par) {
    s.par = { ...s.par };
    delete s.par.sore;
  }
  for (const k in Mesin.AWAL) {
    if (k === 'par' || typeof s[k] !== typeof Mesin.AWAL[k] || (typeof s[k] === 'number' && !Number.isFinite(s[k]))) continue;
    S[k] = s[k];
  }
  if (!Mesin.STRATEGI.some(x => x.id === S.strategi)) S.strategi = Mesin.AWAL.strategi;
  if (S.satuan !== 'persen') S.satuan = 'tick';
  if (S.caraBeli !== 'antre') S.caraBeli = 'haka';
  for (const q of Mesin.STRATEGI)
    for (const k in q.p) {
      const x = s.par?.[q.id]?.[k];
      if (Number.isFinite(x)) (S.par[q.id] ||= {})[k] = Math.min(q.p[k].maks, Math.max(q.p[k].min, x));
    }
  for (const k of Object.keys(MEDAN)) {
    const m = medan(k);
    m.tulis(Math.min(m.maks, Math.max(m.min, m.baca())));
  }
  for (const k of ['view', 'data', 'tgl', 'gx', 'gy', 'saring']) if (typeof v[k] === 'string') V[k] = v[k];
  if (Array.isArray(v.grup)) V.grup = v.grup.filter(x => typeof x === 'string');
  for (const [id, p] of Object.entries(v.papan || {})) if (PAPAN[p]) V.papan[id] = p;
  if (v.tiket && typeof v.tiket === 'object') V.tiket = { kode: String(v.tiket.kode || '').slice(0, 8), kemarin: +v.tiket.kemarin || 0, harga: +v.tiket.harga || 0, papan: PAPAN[v.tiket.papan] ? v.tiket.papan : 'utama', tinggi: +v.tiket.tinggi || 0, lot: +v.tiket.lot || 0 };
  if (Array.isArray(v.bagi) && v.bagiTgl === kini().d) {
    V.bagiTgl = v.bagiTgl;
    V.bagi = Array.from({ length: 5 }, (_, i) => barisKosong(v.bagi[i]));
  }
}
// satu baris di Atur dana: saham yang mau dibeli sore ini
const barisKosong = (b = {}) => ({ kode: String(b?.kode || '').slice(0, 8), kemarin: +b?.kemarin || 0, harga: +b?.harga || 0, tinggi: +b?.tinggi || 0 });
const keadaan = () => ({ S, V: { ...V, tampil: undefined } });
let tundaSimpan;
const simpan = () => {
  clearTimeout(tundaSimpan);
  tundaSimpan = setTimeout(() => {
    try {
      localStorage.setItem(KUNCI, JSON.stringify(keadaan()));
    } catch {}
  }, 300);
};
function simpanData() {
  try {
    localStorage.setItem(KUNCI + '-data', JSON.stringify(DATA.filter(x => x.mentah).map(x => ({ id: x.id, nama: x.nama, sumber: x.d.sumber, ref0: x.ref0, mentah: x.mentah }))));
    return true;
  } catch {
    return false;
  }
}
function muatData() {
  try {
    for (const x of JSON.parse(localStorage.getItem(KUNCI + '-data') || '[]')) {
      if (DATA.some(y => y.id === x.id)) continue;
      DATA.push({ id: String(x.id), nama: String(x.nama), mentah: x.mentah, ref0: x.ref0, d: Mesin.rapikan(x.mentah, x) });
    }
  } catch {}
}
function muatHari() {
  const t = kini().d;
  if (HARI.tgl === t) return;
  HARI = { tgl: t, hasil: [] };
  try {
    const o = JSON.parse(localStorage.getItem(KUNCI + '-hari') || 'null');
    if (o && o.tgl === t && Array.isArray(o.hasil)) HARI.hasil = o.hasil.filter(h => Number.isFinite(h.rp)).map(h => ({ m: +h.m || 0, kode: String(h.kode || ''), rp: h.rp, nilai: +h.nilai || 0 }));
  } catch {}
}
const simpanHari = () => {
  try {
    localStorage.setItem(KUNCI + '-hari', JSON.stringify(HARI));
  } catch {}
};

// catatan Sore kuat disimpan terus, karena dibeli hari ini dan dijual besok
function muatJurnal() {
  try {
    const o = JSON.parse(localStorage.getItem(KUNCI + '-jurnal') || 'null'),
      benar = x => x && x.beli > 0 && x.lot > 0;
    JURNAL = {
      buka: (o?.buka || []).filter(benar).map(x => ({ id: String(x.id), kode: String(x.kode || ''), lot: +x.lot, beli: +x.beli, tgl: String(x.tgl) })),
      tutup: (o?.tutup || []).filter(x => benar(x) && Number.isFinite(x.rp)).map(x => ({ id: String(x.id), kode: String(x.kode || ''), lot: +x.lot, beli: +x.beli, jual: +x.jual, tgl: String(x.tgl), tglJual: String(x.tglJual), rp: +x.rp }))
    };
  } catch {}
}
const simpanJurnal = () => {
  try {
    localStorage.setItem(KUNCI + '-jurnal', JSON.stringify(JURNAL));
  } catch {}
};

let tRoti;
const roti = t => {
  const e = $('#roti');
  e.textContent = t;
  e.hidden = false;
  clearTimeout(tRoti);
  tRoti = setTimeout(() => (e.hidden = true), 4200);
};

// ---------- menghitung dan menggambar ----------
let antre = 0,
  tUji2;
const hitungNanti = () => {
  if (!antre) antre = requestAnimationFrame(hitung);
};
function hitung() {
  antre = 0;
  U = Mesin.uji(aktif().d, S);
  R = Mesin.ringkas(U);
  pilihHari();
  gambar();
  simpan();
}
const TAMPILAN = { saham: gambarSaham, uji: gambarUji, dana: gambarDana, tiket: gambarTiket };
const gambar = () => TAMPILAN[V.view]();
const mini = (w, t) => {
  $('#mini i').className = 'w-' + w;
  $('#mini span').textContent = t;
};
const hariTrx = () => U.harian.filter(h => h.n);
function pilihHari() {
  const H = aktif().d.H;
  if (!H.some(h => h.tgl === V.tgl)) V.tgl = H[(hariTrx().at(-1) || U.harian.at(-1)).x].tgl;
}
const noHari = () => Math.max(0, aktif().d.H.findIndex(h => h.tgl === V.tgl));

// ---------- alat grafik ----------
const langkahRapi = (rentang, n) => {
  const k = rentang / n,
    p = 10 ** Math.floor(Math.log10(k || 1)),
    s = k / p;
  return (s <= 1 ? 1 : s <= 2 ? 2 : s <= 5 ? 5 : 10) * p;
};
// sorotan mengikuti penunjuk dan tombol panah. pos(i) = x dalam piksel, isi(i) = HTML yang sudah aman
function sorotan(svg, ambil) {
  const kotak = document.createElement('div');
  kotak.className = 'saji';
  kotak.hidden = true;
  svg.parentNode.append(kotak);
  let i = null;
  const tampil = k => {
    const g = ambil();
    if (!g || !g.n) return;
    i = Math.min(g.n - 1, Math.max(0, k));
    const x = g.pos(i),
      garis = svg.querySelector('.sorot');
    if (garis) {
      garis.setAttribute('transform', `translate(${x} 0)`);
      garis.style.display = '';
      if (g.titik) g.titik(garis, i);
    }
    kotak.innerHTML = g.isi(i);
    kotak.hidden = false;
    const W = svg.clientWidth,
      b = kotak.offsetWidth;
    kotak.style.left = Math.max(0, Math.min(W - b, x + 14 + b > W ? x - b - 14 : x + 14)) + 'px';
    kotak.style.top = svg.offsetTop + 4 + 'px';
  };
  const tutup = () => {
    kotak.hidden = true;
    const g = svg.querySelector('.sorot');
    if (g) g.style.display = 'none';
  };
  const dari = e => {
    const g = ambil();
    if (!g || !g.n) return 0;
    const x = e.clientX - svg.getBoundingClientRect().left;
    let a = 0,
      b = g.n - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (g.pos(m) < x) a = m;
      else b = m;
    }
    return x - g.pos(a) < g.pos(b) - x ? a : b;
  };
  svg.addEventListener('pointermove', e => tampil(dari(e)));
  svg.addEventListener('pointerdown', e => tampil(dari(e)));
  svg.addEventListener('pointerleave', tutup);
  svg.addEventListener('blur', tutup);
  svg.addEventListener('keydown', e => {
    const n = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!n) return;
    e.preventDefault();
    tampil((i ?? -1) + n);
  });
}
// batang mendatar dengan garis nol
function batang(rows, format) {
  const hi = Math.max(0, ...rows.map(r => r.v)),
    lo = Math.min(0, ...rows.map(r => r.v)),
    s = hi - lo || 1,
    nol = (-lo / s) * 100;
  return rows
    .map(r => {
      const w = (Math.abs(r.v) / s) * 100;
      return `<div style="--nol:${nol.toFixed(2)}%"><span>${r.n}${r.k ? `<small>${r.k}</small>` : ''}</span><span class="jalur"><i class="${r.v < 0 ? 'min ' : ''}${r.w || (r.v < 0 ? 'i-min' : 'i-plus')}" style="left:${(r.v < 0 ? nol - w : nol).toFixed(2)}%;width:${Math.max(w, 0.4).toFixed(2)}%"></i></span><output>${format(r.v)}${r.b ? `<small>${r.b}</small>` : ''}</output></div>`;
    })
    .join('');
}
const kotakAngka = a => a.map(([x, y, z, c]) => `<div${c ? ` class="${c}"` : ''}><dt>${x}</dt><dd>${y}</dd><small>${z}</small></div>`).join('');

// ==================== 1. pilih saham ====================
function kalimatProfil(p, d) {
  if (p.kelas === 'khusus')
    return d.papan === 'khusus'
      ? 'Saham Papan Pemantauan Khusus diperdagangkan lewat lelang berkala, hanya beberapa kali sehari. Jadi keluar masuk cepat tidak mungkin dilakukan.'
      : 'Datanya hanya berisi beberapa jam transaksi per hari, seperti saham yang memakai lelang berkala. Jadi keluar masuk cepat tidak mungkin dilakukan.';
  if (p.kelas === 'kurang') return `Datanya baru ${p.hari} hari, jadi belum bisa dinilai. Ambil minimal 5 hari, lebih baik 60 hari, supaya hasilnya bukan kebetulan.`;
  if (p.kelas === 'sepi') return `Nilai transaksinya sekitar ${rp(p.nilaiHari)} per hari dan ${nf(p.kosong)}% bar-nya kosong. Masuk mungkin bisa, tetapi sulit keluar saat dibutuhkan.`;
  if (p.kelas === 'tipis') return `Dengan batas ${nf(S.bagian)}% dari volume, Anda hanya dapat sekitar ${nf(p.lotVol)} lot dari ${nf(p.lotModal)} lot yang sanggup dibeli. Kecilkan modal per transaksi atau cari saham yang lebih ramai.`;
  if (p.kelas === 'rawan') return `Dari ${p.hari} hari, ${p.kunciArb} hari sempat terkunci ARB. Saat itu tidak ada pembeli, jadi stop Anda tidak bekerja dan sahamnya bisa terbawa ke hari berikutnya. Kecilkan ukuran belinya kalau tetap mau diuji.`;
  const a = `Kalau membeli kapan saja di jam Anda, ${nf(p.peluang)}% kesempatan harga sempat naik ${p.perlu} tick dalam ${nf(S.tahan)} menit. Sejauh itu yang dibutuhkan supaya impas setelah biaya.`;
  return a + { layak: ' Ruang geraknya cukup, tinggal mencari sinyal yang tepat.', pas: ' Bisa diuji, tetapi sinyalnya harus benar-benar bagus.', sempit: ' Kebanyakan kesempatan sudah kalah oleh biaya sejak awal.' }[p.kelas];
}
function kalimatSore(p, d) {
  const g = nf(p.rentang, 1);
  return {
    khusus: 'Saham ini diperdagangkan lewat lelang berkala dan tidak ikut pra-pembukaan biasa. Anda tidak bisa keluar cepat kalau harganya berbalik.',
    akselerasi: 'Papan Akselerasi tidak ikut lelang pra-pembukaan, padahal di situlah Sore kuat dijual.',
    tinggi: `Harganya Rp${nf(p.harga)}, sedangkan batasnya di bawah Rp${nf(syarat('h'))}. Dalam dua tahun terakhir, kandidat semahal ini rata-rata tidak memberi hasil.`,
    kurang: `Datanya baru ${p.hari} hari. Rentang harian rata-rata baru bisa dihitung setelah 7 hari.`,
    sepi: `Nilai transaksinya sekitar ${rp(p.nilaiHari)} per hari dan ${nf(p.kosong)}% bar-nya kosong. Syaratnya minimal Rp1 miliar supaya bisa keluar besok pagi.`,
    tick: `1 tick-nya ${nf(p.tickPersen, 2)}% dari harga, sedangkan batasnya ${ang(syarat('t'))}%. Selisih beli dan jualnya saja sudah memakan keunggulannya.`,
    sempit: `Rentang hariannya rata-rata ${g}%, di bawah syarat ${ang(syarat('r'))}%. Sejak Oktober 2026, kandidat yang biasa bergerak sesempit ini rata-rata tidak memberi hasil.`,
    mahal: `1 lot butuh ${rp(p.harga * Mesin.LOT)}, sedangkan jatah tiap saham ${rp((S.modal * Mesin.porsiDari(S)) / 100)}. Ubah pembagiannya di Atur dana, atau cari harga yang lebih rendah.`,
    rawan: `Dari ${p.hari} hari, ${p.kunciArb} hari sempat terkunci ARB. Saat itu tidak ada pembeli, jadi Anda bisa tidak keluar besok paginya.`,
    layak: `Rentang hariannya rata-rata ${g}% dan 1 tick ${nf(p.tickPersen, 2)}% dari harga, jadi syarat dasarnya terpenuhi. Belinya tetap menunggu hari saat saham ini naik ${ang(syarat('k'))}% sampai ${ang(syarat('n'))}%, dan dalam seminggu sudah naik minimal ${ang(syarat('m'))}%.`
  }[p.kelas];
}
function gambarSaham() {
  const x = aktif(),
    d = x.d,
    p = Mesin.profil(d, S),
    ps = polos(),
    K = kelas(),
    [w, , j] = K[p.kelas];
  $('#ps').className = 'pita w-' + w;
  $('#ps-asal').textContent = `Rp${nf(p.harga)}, ${PAPAN[d.papan]}, ${p.hari} hari data`;
  $('#ps-judul').textContent = `${x.nama} ${j}`;
  $('#ps-teks').textContent = ps ? kalimatSore(p, d) : kalimatProfil(p, d);
  $('#ps-lanjut').textContent = ps ? 'Atur dananya' : 'Uji strateginya';
  $('#ps-lanjut').hash = ps ? '#dana' : '#uji';
  $('#kandidat').hidden = !ps;
  if (ps) gambarKandidat();
  $('#ps-contoh').hidden = d.sumber !== 'contoh';
  mini(w, `${x.nama}: ${K[p.kelas][1].toLowerCase()}`);
  $('#ps-angka').innerHTML = kotakAngka([
    ['1 tick', `Rp${p.f}`, `${nf(p.tickPersen, 2)}% dari harga`],
    ps ? ['Rentang harian', p.rentang >= 0 ? nf(p.rentang, 1) + '%' : 'belum ada', `rata-rata 14 hari, syarat ${ang(syarat('r'))}%`] : ['Biaya beli dan jual', nf(p.biaya, 2) + '%', `impas butuh naik ${p.perlu} tick`],
    ['Nilai transaksi', p.nilaiHari ? rp(p.nilaiHari) : 'tidak ada', 'per hari, nilai tengah'],
    ['Terkunci ARA dan ARB', `${p.kunciAra} dan ${p.kunciArb}`, `hari, tersentuh ${p.ara} dan ${p.arb} hari`],
    ['Loncatan saat buka', nf(p.gap, 1) + '%', `bar kosong ${nf(p.kosong)}%`]
  ]);
  gambarGerak(p);
  // daftar saham
  $('#l-saham').innerHTML =
    '<div class="kpl"><span></span><span>Saham</span><span>Penilaian</span><span>' + (ps ? 'Rentang harian' : 'Peluang menutup biaya') + '</span><span style="text-align:right">1 tick</span><span style="text-align:right">Nilai per hari</span><span></span></div>' +
    DATA.map(q => {
      const r = Mesin.profil(q.d, S),
        k = K[r.kelas],
        isi = ps ? (r.rentang >= 0 ? [Math.min(100, (r.rentang / 12) * 100), nf(r.rentang, 1) + '%'] : [0, '–']) : r.kelas === 'khusus' ? [0, '0%'] : [r.peluang, nf(r.peluang) + '%'];
      return `<div data-pilih="${aman(q.id)}"><input type="radio" class="radio" name="saham" id="s-${aman(q.id)}" value="${aman(q.id)}"${q === x ? ' checked' : ''}><label for="s-${aman(q.id)}"><b>${aman(q.nama)}</b><small>${q.ket ? aman(q.ket) : `Bar ${q.d.menit} menit, ${q.d.H.length} hari`}</small></label><span><span class="tanda w-${k[0]}">${k[1]}</span></span><span class="meter" aria-label="${ps ? 'Rentang harian' : 'Peluang menutup biaya'}"><span><i style="width:${isi[0].toFixed(1)}%"></i></span>${isi[1]}</span><span class="kn a" data-l="1 tick">${nf(r.tickPersen, 2)}%</span><span class="kn b" data-l="Nilai">${r.nilaiHari ? rp(r.nilaiHari) : '–'}</span>${q.mentah ? `<button type="button" class="hapus" data-hapus="${aman(q.id)}" aria-label="Hapus ${aman(q.nama)}">×</button>` : ''}</div>`;
    }).join('');
  $('#lb-papan').textContent = `Papan pencatatan ${x.nama}`;
  $('#f-papan').value = d.papan;
  // biaya menurut harga
  const B = setelanBiaya(),
    k = Mesin.slipBeli(B) + B.selip,
    b = h => nf(Mesin.biayaPersen(h, B), 2) + '%';
  $('#t-gergaji').textContent = ps
    ? `Di lelang, semua order yang bertemu mendapat satu harga, jadi biayanya hanya fee ${nf(S.feeB + S.feeJ, 2)}%. Grafik ini biayanya kalau membeli dan menjual di luar lelang, lalu meleset ${ang(S.selip)} tick di tiap sisi: ${b(1995)} di Rp1.995, dan ${b(200)} di Rp200. Karena itu Sore kuat hanya lewat dua lelang.`
    : `Sekali beli dan jual memakan fee ${nf(S.feeB + S.feeJ, 2)}% ditambah ${ang(k)} tick slippage. Di Rp1.995 totalnya ${b(1995)}, tetapi begitu masuk Rp2.000 menjadi ${b(2000)}. Harga yang sedikit di bawah batas fraksi selalu paling ringan.`;
  gambarGergaji();
  // jam ramai
  const top = p.jam.reduce((a, z) => (z.gerak > a.gerak ? z : a), p.jam[0]),
    isiJam = z => ({ n: z.nama });
  $('#t-jam').textContent = `Paling bergerak mulai ${top.nama}, rata-rata ${nf(top.gerak, 1)} tick per bar ${d.menit} menit. ${ps ? 'Sore kuat dibeli setelah itu, di pra-penutupan pukul 15.50 sampai 15.55.' : `Jam beli Anda sekarang: ${teksJendela()}.`}`;
  $('#g-gerak').innerHTML = batang(p.jam.map(z => ({ ...isiJam(z), v: z.gerak, w: 'i-biasa' })), v => nf(v, 1) + ' tick');
  $('#g-nilai').innerHTML = batang(p.jam.map(z => ({ ...isiJam(z), v: z.bagian, w: 'i-biasa' })), v => nf(v) + '%');
}
const teksJendela = () => [S.s1 && `sesi 1 pukul ${jam(S.a1)} sampai ${jam(S.b1)}`, S.s2 && `sesi 2 pukul ${jam(S.a2)} sampai ${jam(S.b2)}`].filter(Boolean).join(', ') || 'tidak ada';

// Grafik biaya menurut harga: untuk Sore kuat yang digambar adalah biaya kalau TIDAK lewat lelang
const setelanBiaya = () => (polos() ? { ...S, strategi: 'breakout', caraBeli: 'haka' } : S);

// syarat mencari kandidat, mengikuti angka yang sedang dipakai. Nama metriknya ditulis persis seperti di Screener Stockbit.
function gambarKandidat() {
  const [k, n, m, b, r, h, j, t] = ['k', 'n', 'm', 'b', 'r', 'h', 'j', 't'].map(syarat),
    jatah = (S.modal * Mesin.porsiDari(S)) / 100,
    ramai = Math.max(1e9, Math.ceil((jatah * 100) / 5e8) * 5e8), // order paling banyak 1% dari transaksi sehari
    us = v => v.toLocaleString('en-US'), // Stockbit menulis angkanya dengan koma
    // harga yang tick-nya terlalu mahal: dari awal kelompok fraksi sampai tick / batas
    mahal = [[0, 200, 1], [200, 500, 2], [500, 2000, 5], [2000, 5000, 10], [5000, Infinity, 25]]
      .map(([a, b, f]) => [a, Math.min(b, h, Math.ceil(f / (t / 100) / f - 1e-9) * f), f])
      .filter(([a, b]) => b > a)
      .map(([a, b, f]) => (a ? `Rp${nf(a)} sampai Rp${nf(b - f)}` : `di bawah Rp${nf(b)}`));
  $('#l-syarat').innerHTML = [
    [`Naik ${ang(k)}% sampai ${ang(n)}% hari ini`, '1 Day Price Returns (%)', 'Range', `${k}\u00a0to\u00a0${n}`],
    [`Naik minimal ${ang(m)}% dalam seminggu`, '1 Week Price Returns (%)', '≥', m],
    ...(b < 1000 ? [[`Naik paling banyak ${ang(b)}% dalam sebulan`, '1 Month Price Returns (%)', '≤', b]] : []),
    [`Harganya di bawah Rp${nf(h)}`, 'Current Price', '<', us(h)],
    [`Ramai, minimal ${juta(ramai)} sehari`, 'Value (Today)', '≥', us(ramai)],
    [`Biasa bergerak jauh, rata-rata minimal ${ang(r)}% sehari`, 'Previous Average Daily Range 14', '≥', `${bulat(r / 100)} x Previous Price`],
    [`Sudah turun minimal ${ang(j)}% dari puncaknya hari ini`, 'Current Price', '≤', `${bulat(1 - j / 100)} x High Price`]
  ].map(([a, b, c, d]) => `<li><b>${a}</b><span><span>${b}</span> <i>${c}</i> <span>${d}</span></span></li>`).join('');
  $('#l-cek').innerHTML = [
    [`1 tick paling besar ${ang(t)}% dari harga.`, mahal.length ? `Lewati harga ${mahal.length > 1 ? mahal.slice(0, -1).join(', ') + ', dan ' + mahal.at(-1) : mahal[0]}.` : 'Semua harga memenuhi syarat ini.'],
    ['Belum ARA, dan tidak ada suspensi, UMA, atau notasi khusus.', 'Saham seperti ini bisa tidak terjual besok paginya.'],
    ['Bukan papan Pemantauan Khusus atau Akselerasi.', 'Dua papan itu tidak ikut lelang pra-pembukaan, tempat sahamnya dijual.']
  ].map(([a, b]) => `<li><b>${a}</b> ${b}</li>`).join('');
}

let GR = null,
  GB = null;
const gambarGerak = p => (polos() ? gambarRentang(p) : gambarRuang(p));
// rentang harian 20 hari terakhir, dengan garis syarat minimal
function gambarRentang(p) {
  const el = $('#g-ruang'),
    W = el.clientWidth,
    T = el.clientHeight,
    a = p.rentangHari,
    batas = syarat('r');
  $('#ps-ket').textContent = 'Jarak harga terendah ke tertinggi tiap hari, 20 hari bursa terakhir';
  if (!W) return;
  const hi = Math.max(...a, batas * 1.6) * 1.04,
    at = 20,
    bw = T - 24,
    u = W / a.length,
    y = v => bw - (v / hi) * (bw - at),
    n = a.filter(v => v >= batas).length;
  let g = a.map((v, i) => `<rect x="${(i * u + 2).toFixed(1)}" y="${y(v).toFixed(1)}" width="${(u - 4).toFixed(1)}" height="${(bw - y(v)).toFixed(1)}" rx="3" fill="currentColor" fill-opacity="${v >= batas ? 1 : 0.38}"/>`).join('');
  const teks = `syarat ${ang(batas)}%`;
  g += `<path d="M0 ${bw}H${W}" stroke="currentColor" stroke-opacity=".5"/><path d="M0 ${y(batas).toFixed(1)}H${W}" stroke="currentColor" stroke-width="2" stroke-dasharray="6 5"/><text x="0" y="13" style="font-size:15px;font-weight:800">${n} dari ${a.length} hari di atas ${teks}</text><text x="0" y="${T - 5}">${a.length} hari lalu</text><text x="${W}" y="${T - 5}" text-anchor="end">hari terakhir</text>`;
  el.setAttribute('viewBox', `0 0 ${W} ${T}`);
  el.setAttribute('aria-label', `Rentang harian rata-rata ${nf(p.rentang, 1)} persen, ${n} dari ${a.length} hari terakhir di atas ${teks}.`);
  el.innerHTML = g;
  GR = { n: a.length, pos: i => (i + 0.5) * u, isi: i => `<b>${nf(a[i], 1)}%</b><span>${i === a.length - 1 ? 'hari terakhir' : `${a.length - 1 - i} hari sebelumnya`}</span><span>${a[i] >= batas ? 'memenuhi syarat' : 'di bawah syarat'}</span>` };
}
// sebaran kenaikan tertinggi setelah membeli di waktu mana pun
function gambarRuang(p) {
  const el = $('#g-ruang'),
    W = el.clientWidth,
    T = el.clientHeight;
  $('#ps-ket').textContent = `Setinggi apa harga sempat naik dalam ${nf(S.tahan)} menit setelah membeli, dalam tick`;
  if (!W) return;
  const M = Math.min(W < 420 ? 12 : 18, Math.max(10, p.perlu * 2 + 4)),
    b = new Array(M + 1).fill(0);
  for (const t of p.naik) b[Math.min(M, Math.max(0, Math.round(t)))]++;
  const n = p.naik.length || 1,
    m = Math.max(...b, 1),
    at = 34,
    bw = T - 24,
    u = W / (M + 1);
  let g = b.map((c, i) => `<rect x="${(i * u + 1.5).toFixed(1)}" y="${(bw - (c / m) * (bw - at)).toFixed(1)}" width="${(u - 3).toFixed(1)}" height="${Math.max(c ? 2 : 0, (c / m) * (bw - at)).toFixed(1)}" rx="3" fill="currentColor" fill-opacity="${i >= p.perlu ? 1 : 0.38}"/>`).join('');
  for (let i = 0; i <= M; i++) if (u > 26 || i % 2 === 0) g += `<text x="${((i + 0.5) * u).toFixed(1)}" y="${T - 5}" text-anchor="middle">${i}${i === M ? '+' : ''}</text>`;
  const X = p.perlu * u;
  if (p.perlu <= M) g += `<path d="M${X.toFixed(1)} 4V${bw}" stroke="currentColor" stroke-width="2"/><text x="${(X + 9).toFixed(1)}" y="15" style="font-size:15px;font-weight:800">${nf(p.peluang)}% menutup biaya</text><text x="${(X - 9).toFixed(1)}" y="15" text-anchor="end">${W > 380 ? 'belum impas' : ''}</text>`;
  g += `<path d="M0 ${bw}H${W}" stroke="currentColor" stroke-opacity=".5"/>`;
  el.setAttribute('viewBox', `0 0 ${W} ${T}`);
  el.setAttribute('aria-label', `${nf(p.peluang)} persen kesempatan harga sempat naik minimal ${p.perlu} tick.`);
  el.innerHTML = g;
  GR = { n: M + 1, pos: i => (i + 0.5) * u, isi: i => `<b>${i === M ? `${i} tick atau lebih` : `${i} tick`}</b><span>${nf((b[i] / n) * 100)}% kesempatan</span><span>${i >= p.perlu ? 'menutup biaya' : 'belum menutup biaya'}</span>` };
}
// biaya beli dan jual menurut harga saham: bentuk gergaji karena fraksi bertingkat
function gambarGergaji() {
  const el = $('#g-gergaji'),
    W = el.clientWidth,
    T = el.clientHeight;
  if (!W) return;
  const kiri = 60,
    kanan = 12000,
    L = 44,
    K = 12,
    at = 26,
    bw = T - 26,
    lx = Math.log(kanan / kiri),
    x = p => L + (Math.log(p / kiri) / lx) * (W - L - K),
    sb = setelanBiaya(),
    B = p => Mesin.biayaPersen(p, sb),
    hi = Math.max(B(kiri), B(200), B(500)) * 1.04,
    y = v => at + (1 - v / hi) * (bw - at),
    st = langkahRapi(hi, 4),
    blok = [[kiri, 200, 1], [200, 500, 2], [500, 2000, 5], [2000, 5000, 10], [5000, kanan, 25]],
    jejak = []; // titik-titik garis, supaya label tidak menimpanya
  let g = '';
  for (let v = 0; v <= hi; v += st) g += `<path d="M${L} ${y(v).toFixed(1)}H${W - K}" stroke="var(--garis)"/><text x="${L - 8}" y="${(y(v) + 4.5).toFixed(1)}" text-anchor="end">${nf(v, st % 1 ? 1 : 0)}%</text>`;
  for (const [a, b, f] of blok) {
    let d = '';
    for (let i = 0; i <= 30; i++) {
      const p = a * (b / a) ** (i / 30),
        t = [x(p), y(Mesin.biayaPersen(p, sb, f))];
      jejak.push(t);
      d += `${i ? 'L' : 'M'}${t[0].toFixed(1)} ${t[1].toFixed(1)}`;
    }
    if (a > kiri) g += `<path d="M${x(a).toFixed(1)} ${at - 8}V${bw}" stroke="var(--garis)"/>`;
    g += `<path d="${d}" fill="none" stroke="var(--ink)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
    const lebar = x(b) - x(a);
    if (lebar > 36) g += `<text x="${((x(a) + x(b)) / 2).toFixed(1)}" y="13" text-anchor="middle">${lebar > 84 ? 'tick ' : ''}Rp${f}</text>`;
  }
  for (const p of W < 560 ? [100, 200, 500, 2000, 5000] : [100, 200, 500, 1000, 2000, 5000, 10000]) g += `<text x="${x(p).toFixed(1)}" y="${T - 5}" text-anchor="middle">${W < 560 && p >= 1000 ? nf(p / 1000) + ' rb' : nf(p)}</text>`;
  // saham yang dimuat; yang aktif digambar terakhir supaya selalu terlihat
  const A = aktif(),
    kotak = [];
  for (const q of [A, ...DATA.filter(z => z !== A)]) {
    const p = q.d.c[q.d.n - 1];
    if (p < kiri || p > kanan) continue;
    const X = x(p),
      Y = y(Mesin.biayaPersen(p, sb, q.d.f)),
      w = q.nama.length * 7.4 + 8;
    q.titik = `<circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${q === A ? 8 : 5.5}" fill="var(${q === A ? '--merah' : '--redup'})" stroke="var(--bg)" stroke-width="2"/>`;
    jejak.push([X, Y]);
    if (q !== A && W < 560) continue;
    // empat tempat di sekitar titik; yang pertama kosong dipakai
    const bebas = ([a, b]) => a >= L && a + w <= W && b > at + 6 && b < bw - 4 && !jejak.some(t => t[0] > a - 5 && t[0] < a + w + 5 && t[1] > b - 15 && t[1] < b + 6) && !kotak.some(k => a < k[0] + k[2] && a + w > k[0] && Math.abs(b - k[1]) < 18),
      pilih = [[X + 12, Y - 10], [X - 12 - w, Y + 21], [X - w / 2, Y + 27], [X - w / 2, Y - 18]],
      t = pilih.find(bebas) || (q === A && pilih[2]);
    if (t) {
      const a = Math.min(W - w, Math.max(L, t[0]));
      kotak.push([a, t[1], w]);
      q.titik += `<text x="${(a + w / 2).toFixed(1)}" y="${t[1].toFixed(1)}" text-anchor="middle" style="fill:var(--ink);font-weight:${q === A ? 800 : 600};paint-order:stroke;stroke:var(--bg);stroke-width:4px">${aman(q.nama)}</text>`;
    }
  }
  g += DATA.filter(z => z !== A).map(z => z.titik || '').join('') + (A.titik || '');
  for (const q of DATA) delete q.titik;
  g += `<g class="sorot" style="display:none"><path d="M0 ${at - 8}V${bw}" stroke="var(--redup)"/></g>`;
  el.setAttribute('viewBox', `0 0 ${W} ${T}`);
  el.setAttribute('aria-label', `Biaya sekali beli dan jual menurut harga saham. Di harga Rp100 ${nf(B(100), 1)} persen, di Rp1.995 ${nf(B(1995), 1)} persen, di Rp2.000 ${nf(B(2000), 1)} persen.`);
  el.innerHTML = g;
  const harga = [];
  for (let i = 0; i <= 220; i++) {
    const p = kiri * (kanan / kiri) ** (i / 220),
      f = Mesin.fraksi(p),
      z = Math.round(p / f) * f;
    if (z !== harga.at(-1)) harga.push(z);
  }
  GB = { n: harga.length, pos: i => x(harga[i]), isi: i => { const p = harga[i], f = Mesin.fraksi(p); return `<b>Rp${nf(p)}</b><span>1 tick <b>Rp${f}, ${nf((f / p) * 100, 2)}%</b></span><span>Biaya beli dan jual <b>${nf(B(p), 2)}%</b></span>`; } };
}

// ==================== 2. uji strategi ====================
function gambarUji() {
  gambarRapor();
  gambarPita();
  gambarSetelan();
  gambarBiaya();
  gambarHari();
  gambarPecahan();
  gambarTrx();
  clearTimeout(tUji2);
  tUji2 = setTimeout(hitungKetahanan, 140);
}
// hasil riset di data asli: rata-rata bersih per transaksi sejak Oktober 2026
function gambarRapor() {
  const a = Riset.lama,
    b = Riset.strategi.sore;
  $('#t-ritme').textContent = `Beli sore tidak semudah dulu. Sebelum Oktober, ${a.lalu.naik} dari 100 saham yang naik kuat sampai sore dibuka lebih tinggi besoknya. Sejak Oktober tinggal ${a.kini.naik}. Dengan syarat yang sekarang lebih ketat, angkanya ${b.kini.naik}, dan rata-rata bersihnya ${plus(b.kini.bersih, 2)}% per transaksi.`;
  gambarRitme();
  $('#t-rapor').textContent = `Rata-rata per transaksi setelah biaya. Sore kuat dan BSJP memakai harga penutupan dan pembukaan resmi dari semua saham BEI, dengan fee 0,40%. Strategi lain memakai data per menit 20 saham besar sejak 20 Oktober, ditambah selisih harga setengah tick di tiap sisi.`;
  $('#g-rapor').innerHTML = batang(
    Mesin.STRATEGI.map(q => {
      const u = Riset.strategi[q.id].kini;
      return { n: q.nama, k: `${nf(u.n)} transaksi`, v: u.bersih, b: `menang ${u.menang}%` };
    }).sort((a, b) => b.v - a.v),
    v => plus(v, 2) + '%'
  );
}
// berapa persen kandidat yang besoknya dibuka naik, per kuartal: syarat lama dan syarat sekarang
let GT = null;
function gambarRitme() {
  const el = $('#g-ritme'),
    W = el.clientWidth,
    T = el.clientHeight,
    K = Riset.kuartal,
    n = K.length;
  if (!W) return;
  const sempit = W < 560,
    L = 42,
    kanan = sempit ? 20 : 132,
    at = 14,
    bw = T - 46,
    lo = 40,
    hi = 70,
    x = i => L + 14 + (i / (n - 1)) * (W - L - 14 - kanan),
    y = v => at + ((hi - v) / (hi - lo)) * (bw - at),
    jalur = k => K.map((q, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(q[k]).toFixed(1)}`).join('');
  let g = '';
  for (let v = lo; v <= hi; v += 10) g += `<path d="M${L} ${y(v).toFixed(1)}H${W - kanan + 14}" stroke="var(--garis)"/><text x="${L - 8}" y="${(y(v) + 4.5).toFixed(1)}" text-anchor="end">${v}%</text>`;
  K.forEach(([nama, thn], i) => {
    if (!sempit || i % 2) g += `<text x="${x(i).toFixed(1)}" y="${T - 24}" text-anchor="${sempit && i === n - 1 ? 'end' : 'middle'}"${sempit && i === n - 1 ? ' dx="16"' : ''}>${nama}</text>`;
    if (!i || K[i - 1][1] !== thn) g += `<text x="${(x(i) - (sempit ? 0 : 24)).toFixed(1)}" y="${T - 5}" style="font-weight:800;fill:var(--ink)">${thn}</text>`;
  });
  g += `<g class="sorot" style="display:none"><path d="M0 ${at}V${bw}" stroke="var(--redup)"/></g><path d="${jalur(2)}" fill="none" stroke="var(--redup)" stroke-width="2" stroke-linejoin="round"/><path d="${jalur(3)}" fill="none" stroke="var(--tekshijau)" stroke-width="3" stroke-linejoin="round"/>`;
  for (const [k, c] of [[2, '--redup'], [3, '--tekshijau']])
    K.forEach((q, i) => {
      const akhir = i === n - 1;
      g += `<circle cx="${x(i).toFixed(1)}" cy="${y(q[k]).toFixed(1)}" r="${akhir ? 6.5 : 4.5}" fill="var(${akhir && k === 2 ? '--merah' : c})" stroke="var(--bg)" stroke-width="2"/>`;
    });
  const [, , a, b] = K[n - 1];
  for (const [v, t] of [[b, 'Syarat sekarang'], [a, 'Syarat lama']])
    g += sempit
      ? `<text x="${(x(n - 1) + 8).toFixed(1)}" y="${(y(v) + (v === a ? 24 : -13)).toFixed(1)}" text-anchor="end" style="fill:var(--ink);font-weight:800;font-size:16px;paint-order:stroke;stroke:var(--bg);stroke-width:4px">${v}%</text>`
      : `<text x="${(x(n - 1) + 15).toFixed(1)}" y="${(y(v) + 1).toFixed(1)}" style="fill:var(--ink);font-weight:800;font-size:18px">${v}%</text><text x="${(x(n - 1) + 15).toFixed(1)}" y="${(y(v) + 18).toFixed(1)}">${t}</text>`;
  el.setAttribute('viewBox', `0 0 ${W} ${T}`);
  el.setAttribute('aria-label', `Persen kandidat yang besoknya dibuka naik. Syarat lama: ${K.map(q => q[2]).join(', ')}. Syarat sekarang: ${K.map(q => q[3]).join(', ')}.`);
  el.innerHTML = g;
  $('#k-ritme').hidden = !sempit;
  GT = { n, pos: x, isi: i => `<b>${K[i][0]} ${K[i][1]}</b><span>Syarat sekarang <b>${K[i][3]}%</b></span><span>Syarat lama <b>${K[i][2]}%</b></span>` };
}
const namaBiaya = () => (R.meterai ? 'fee, slippage, dan meterai' : 'fee dan slippage');
function putusan() {
  const r = R,
    l = U.lewat;
  if (r.khusus) return ['merah', 'Saham ini tidak bisa discalping', 'Papan Pemantauan Khusus memakai lelang berkala, jadi tidak ada jual beli terus-menerus untuk diuji. Pilih saham lain, atau ganti papannya di Pilih saham kalau salah.'];
  if (!r.n) {
    const sebab = l.lelang ? `Ada ${l.lelang} sinyal, tetapi penutupannya lewat harga limit, jadi tidak dapat.` : l.antre ? `Ada ${l.antre} sinyal, tetapi antrean bid-nya tidak pernah dapat barang. Coba HAKA atau tunggu lebih lama.` : l.volume ? `Ada ${l.volume} sinyal, tetapi volumenya terlalu kecil untuk batas ${nf(S.bagian)}% dari volume.` : l.modal ? 'Ada sinyal, tetapi modalnya tidak cukup untuk membeli 1 lot dengan batas risiko ini.' : l.ara ? 'Semua sinyalnya muncul terlalu dekat dengan ARA.' : polos() ? 'Syaratnya belum pernah terpenuhi di data ini.' : 'Dengan setelan ini, sinyal belinya tidak pernah muncul di jam yang diizinkan.';
    return ['kuning', polos() ? 'Sinyalnya belum muncul di saham ini' : 'Belum ada transaksi', polos() ? `${sebab} ${jarangSore()}` : sebab + ' Longgarkan syarat membeli atau jam transaksinya.'];
  }
  if (r.n < 30 && polos()) return ['kuning', `Baru ${r.n} transaksi di saham ini`, `Hasil bersihnya ${rpT(r.bersih)}, belum bisa dinilai. ${jarangSore()}`];
  if (r.n < 30) return ['kuning', `Baru ${r.n} transaksi, belum bisa dinilai`, `Hasil bersihnya ${rpT(r.bersih)}. Dengan transaksi sesedikit ini, untung atau rugi masih mudah terjadi karena kebetulan. Tambah hari data atau longgarkan syarat membeli.`];
  if (r.bersih <= 0) return ['merah', `Rugi ${rp(-r.bersih)} setelah biaya`, r.kotor > 0 ? `Sinyalnya sendiri untung ${rp(r.kotor)}, tapi ${namaBiaya()} memakan ${rp(r.biaya)}.` : `Sinyalnya sudah rugi ${rp(-r.kotor)} sebelum biaya, lalu ${namaBiaya()} menambah ${rp(r.biaya)}.`];
  if (r.p > 0.05) return ['kuning', `Untung ${rp(r.bersih)}, tapi belum meyakinkan`, `Kalau strategi ini sebenarnya impas, hasil sebagus ini masih muncul sekitar 1 dari ${nf(Math.max(2, Math.round(1 / r.p)))} kali karena kebetulan. Uji lagi dengan hari atau saham lain.`];
  return ['hijau', `Untung ${rp(r.bersih)} setelah biaya`, `Sinyalnya menghasilkan ${rp(r.kotor)}, ${namaBiaya()} memakan ${rp(r.biaya)}. Cek dulu uji ketahanannya di bawah sebelum percaya angka ini.`];
}
// peluang sinyal Sore kuat muncul di satu saham pada satu hari, menurut riset
const jarangSore = () => `Di satu saham, sinyalnya memang hanya muncul rata-rata sekali dalam ${nf(Riset.hariSaham / (Riset.strategi.sore.lalu.n + Riset.strategi.sore.kini.n))} hari. Jadi buktinya dikumpulkan dari ${nf(Riset.saham)} saham, di bawah ini.`;
function gambarPita() {
  const x = aktif(),
    r = R,
    [w, j, t] = putusan();
  $('#pita').className = 'pita w-' + w;
  $('#p-asal').textContent = `${x.nama}, bar ${x.d.menit} menit, ${x.d.H.length} hari bursa. ${Mesin.strategi(S.strategi).nama}, ${polos() ? 'lewat dua lelang' : S.caraBeli === 'antre' ? 'antre di bid' : 'HAKA'}.`;
  $('#p-judul').textContent = j;
  $('#p-teks').textContent = t;
  $('#p-contoh').hidden = x.d.sumber !== 'contoh';
  mini(w, r.n ? `${rpT(r.bersih)}, ${r.n} transaksi` : 'Belum ada transaksi');
  const impas = r.rataMenang + r.rataKalah > 0 ? (r.rataKalah / (r.rataMenang + r.rataKalah)) * 100 : 0;
  $('#angka').innerHTML = kotakAngka([
    ['Transaksi', nf(r.n), `${nf(r.n / Math.max(1, r.hari), 1)} per hari, ditahan ${Number.isFinite(r.lama) && gaya() !== 'inap' ? nf(r.lama) + ' menit' : 'semalam'}`],
    ['Menang', nf(r.win) + '%', r.menang && r.kalah ? `impas butuh ${nf(impas)}%` : 'dari semua transaksi'],
    ['Profit factor', r.pf === Infinity ? 'tanpa rugi' : nf(r.pf, 2), 'impas = 1'],
    ['Turun terdalam', nf(r.dd, 1) + '%', r.rentet ? `rugi beruntun terpanjang ${r.rentet} kali` : 'dari puncak modal'],
    ['Hasil terhadap modal', plus(r.persen, 1) + '%', `rata-rata ${rpT(r.rataRp)} per transaksi`]
  ]);
  gambarModal();
}

let GM = null;
function gambarModal() {
  const el = $('#g-modal'),
    W = el.clientWidth,
    T = el.clientHeight;
  if (!W) return;
  const A = [0],
    B = [0];
  for (const h of U.harian) {
    A.push(A.at(-1) + h.bersih);
    B.push(B.at(-1) + h.kotor);
  }
  const n = A.length,
    lebar = W >= 520,
    L = 58,
    K = lebar ? 138 : 8,
    at = 12,
    bw = T - 24;
  let hi = Math.max(...A, ...B),
    lo = Math.min(...A, ...B);
  const sempit = S.modal * 0.004; // supaya hasil yang hampir nol tidak terlihat seperti lonjakan
  if (hi - lo < sempit) {
    const m = (hi + lo) / 2;
    hi = m + sempit / 2;
    lo = m - sempit / 2;
  }
  const pad = (hi - lo) * 0.06;
  hi += pad;
  lo -= pad;
  const x = i => L + (i / (n - 1)) * (W - L - K),
    y = v => at + ((hi - v) / (hi - lo)) * (bw - at),
    st = langkahRapi(hi - lo, 4),
    jalur = a => a.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  let g = '';
  for (let v = Math.ceil(lo / st) * st; v <= hi; v += st) {
    const nol = Math.abs(v) < st / 2;
    g += `<path d="M${L} ${y(v).toFixed(1)}H${W - K}" stroke="currentColor" stroke-opacity="${nol ? 0.75 : 0.25}"/><text x="0" y="${(y(v) + 4.5).toFixed(1)}" opacity=".9">${nol ? 'Impas' : rpT(v).replace('Rp', '').replace(',0', '')}</text>`;
  }
  const nk = Math.min(lebar ? 5 : 4, n - 1),
    H = aktif().d.H;
  for (let q = 0; q < nk; q++) {
    const i = nk > 1 ? Math.round((q / (nk - 1)) * (n - 2)) + 1 : n - 1;
    g += `<text x="${x(i).toFixed(1)}" y="${T - 4}" text-anchor="${q === nk - 1 ? 'end' : q === 0 ? 'start' : 'middle'}" opacity=".85">${tgl(H[i - 1].tgl)}</text>`;
  }
  // ruang di antara dua garis = biaya
  g += `<path d="${jalur(B)}${A.map((v, i) => `L${x(n - 1 - i).toFixed(1)} ${y(A[n - 1 - i]).toFixed(1)}`).join('')}Z" fill="currentColor" fill-opacity=".16"/><path d="${jalur(B)}" fill="none" stroke="currentColor" stroke-width="2" stroke-opacity=".75" stroke-linejoin="round"/><path d="${jalur(A)}" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`;
  if (lebar) {
    let a = y(A[n - 1]),
      b = y(B[n - 1]);
    if (Math.abs(a - b) < 42) {
      const m = (a + b) / 2;
      b = m - 21;
      a = m + 21;
    }
    if (a > bw - 12) {
      b = Math.min(b, bw - 54);
      a = bw - 12;
    }
    b = Math.max(b, 14);
    a = Math.max(a, b + 42);
    const tx = W - K + 12;
    g += `<text x="${tx}" y="${b.toFixed(1)}">Sebelum biaya</text><text x="${tx}" y="${(b + 17).toFixed(1)}" style="font-size:16px;font-weight:800">${rpT(B[n - 1])}</text><text x="${tx}" y="${a.toFixed(1)}">Setelah biaya</text><text x="${tx}" y="${(a + 17).toFixed(1)}" style="font-size:16px;font-weight:800">${rpT(A[n - 1])}</text>`;
  }
  g += `<g class="sorot" style="display:none"><path d="M0 ${at}V${bw}" stroke="currentColor"/><circle r="5" fill="currentColor"/></g>`;
  el.setAttribute('viewBox', `0 0 ${W} ${T}`);
  el.setAttribute('aria-label', `Hasil dari hari ke hari. Sebelum biaya ${rpT(B[n - 1])}, setelah biaya ${rpT(A[n - 1])}.`);
  el.innerHTML = g;
  $('#k-modal').innerHTML = lebar ? '' : `<span><i></i>Sebelum biaya <b>${rpT(B[n - 1])}</b></span><span class="tebal"><i></i>Setelah biaya <b>${rpT(A[n - 1])}</b></span>`;
  $('#k-modal').hidden = lebar;
  GM = {
    n: n - 1,
    pos: i => x(i + 1),
    titik: (e, i) => e.querySelector('circle').setAttribute('cy', y(A[i + 1])),
    isi: i => {
      const h = U.harian[i];
      return `<b>${HARIAN[H[i].w]}, ${tgl(H[i].tgl)}</b><span>Setelah biaya <b>${rpT(A[i + 1])}</b></span><span>Sebelum biaya <b>${rpT(B[i + 1])}</b></span><span>Hari itu <b>${h.n ? `${h.n} transaksi, ${rpT(h.bersih)}` : 'tanpa transaksi'}</b></span>`;
    }
  };
}

// ---------- panel setelan ----------
// syarat membeli dalam satu kalimat pendek
const singkatan = () => {
  const st = Mesin.strategi(S.strategi);
  return st.singkat(Object.fromEntries(Object.keys(st.p).map(q => [q, ang(medan(`par:${st.id}:${q}`).baca())])));
};
function gambarSetelan() {
  const x = aktif(),
    d = x.d,
    st = Mesin.strategi(S.strategi),
    gy = gaya(),
    unit = S.satuan === 'persen' ? '%' : ' tick';
  const hasil = r => (r.n ? `<span class="${warna(r.persen)}">${plus(r.persen, 1)}%</span><small>${r.n} trx</small>` : '<small>0 trx</small>');
  const coba = (q, s) => Mesin.ringkas(Mesin.uji(q, s));
  for (const q of DATA) {
    const o = document.getElementById('o-' + q.id);
    if (o) o.innerHTML = hasil(q === x ? R : coba(q.d, S));
  }
  for (const q of Mesin.STRATEGI) $('#os-' + q.id).innerHTML = hasil(q.id === S.strategi ? R : coba(d, { ...S, strategi: q.id }));
  $('#r-data').textContent = `${x.nama}, ${d.H.length} hari`;
  $('#r-masuk').textContent = `${st.nama}: ${singkatan()}`;
  const ps = polos();
  $('#r-cara').textContent = S.caraBeli === 'antre' ? `Antre di bid, batal setelah ${S.antreBar} bar` : 'HAKA, langsung ambil offer';
  $('#r-keluar').textContent = ps ? 'Di lelang pembukaan hari bursa berikutnya' : `Target ${ang(S.tp)}${unit}, stop ${ang(S.sl)}${unit}${gy === 'cepat' ? `, paling lama ${S.tahan} menit` : ''}`;
  $('#r-jam').textContent = ps ? 'Pasang beli 15.50, pasang jual besok 08.45' : gy === 'inap' ? `Beli mulai ${jam(S.jamSore)}, jual besok paling lambat ${jam(S.jamPagi)}` : `${[S.s1 && `${jam(S.a1)} sampai ${jam(S.b1)}`, S.s2 && `${jam(S.a2)} sampai ${jam(S.b2)}`].filter(Boolean).join(', ') || 'Tidak ada jam beli'}, dijual ${jam(S.jamTutup)}`;
  $('#r-biaya').textContent = `Beli ${nf(S.feeB, 2)}%, jual ${nf(S.feeJ, 2)}%, ${ps ? `meleset di lelang ${ang(S.selipL)}` : `slippage ${ang(S.selip)}`} tick${S.meterai ? ', meterai' : ''}`;
  $('#r-modal').textContent = ps ? `${juta(S.modal)} dibagi ke ${S.posisi} saham` : `${rp(S.modal)}, risiko ${ang(S.risiko)}% per transaksi`;
  // dua cara membeli dibandingkan langsung. Sore kuat selalu lewat lelang
  if (!ps) {
    const lain = coba(d, { ...S, caraBeli: S.caraBeli === 'antre' ? 'haka' : 'antre' }),
      [haka, bid] = S.caraBeli === 'antre' ? [lain, R] : [R, lain];
    $('#ket-cara').innerHTML = `${S.caraBeli === 'antre' ? 'Order dipasang di harga terakhir lalu menunggu. Tanpa slippage saat membeli, tetapi tidak dapat barang kalau harga langsung naik.' : `Hajar kanan: langsung mengambil offer. Pasti dapat, tetapi kena slippage ${ang(S.selip)} tick saat membeli.`} <b>Di saham ini HAKA ${plus(haka.persen, 1)}% dari ${haka.n} transaksi, antre ${plus(bid.persen, 1)}% dari ${bid.n} transaksi.</b>`;
  }
  const i = Mesin.impas(d.c[d.n - 1], d.f, S),
    awal = `Di harga Rp${nf(d.c[d.n - 1])}, 1 tick = Rp${d.f} (${nf((d.f / d.c[d.n - 1]) * 100, 2)}%).`;
  $('#ket-impas').innerHTML = ps
    ? `${awal} Strategi ini tidak memakai target dan stop, karena harga yang loncat semalam melewati keduanya. Semuanya dijual di satu harga pembukaan. Jangan menunggu harga naik dulu: sejak Oktober 2026, kandidatnya rata-rata turun ${nf(-Riset.ditahan, 1)}% dari pembukaan sampai penutupan. <b>Pengamannya adalah ukuran: bagi ke beberapa saham.</b>`
    : (i.menang === null
      ? `${awal} <b>Target ini terlalu dekat:</b> walau kena target, hasilnya tetap rugi karena fee. Harga harus naik minimal ${i.tick} tick dari harga beli supaya impas.`
      : `${awal} Kena target untung bersih ${nf(i.untung, 1)} tick, kena stop rugi bersih ${nf(i.rugi, 1)} tick. <b>Butuh menang ${nf(i.menang)}% supaya impas.</b>`) + { cepat: '', harian: ' BPJS ditahan sampai jam jual sore, jadi batas waktu dan istirahat siang tidak dipakai.', inap: ' BSJP dibawa semalam. Kalau besok dibuka jauh di bawah stop, ruginya lebih besar dari angka ini.' }[gy];
  // catatan mutu data
  const c = d.cat,
    k = [];
  if (d.sumber !== 'contoh') {
    k.push(`${tgl(d.H[0].tgl, true)} sampai ${tgl(d.H.at(-1).tgl, true)}, ${nf(d.n)} bar.`);
    if (d.isi < 0.8) k.push(`${nf((1 - d.isi) * 100)}% bar kosong: saham ini sering tidak ada transaksi, jadi hasil aslinya bisa lebih buruk.`);
    if (!d.v.some(v => v > 0)) k.push('Datanya tidak memuat volume. Isi batas volume dengan 0 supaya tetap bisa membeli.');
    if (c.utc) k.push('Jamnya ditulis dalam UTC dan sudah diubah ke WIB.');
    if (c.lompat) k.push(`${c.lompat} hari bergerak di luar ARA/ARB. Kemungkinan ada aksi korporasi, atau papannya belum sesuai.`);
    if (d.menit > 15) k.push('Bar lebih dari 15 menit terlalu kasar untuk scalping.');
  }
  $('#catatan').innerHTML = k.length ? `<p class="pesan">${k.join(' ')}</p>` : '';
}
function gambarDaftar() {
  $('#l-data').innerHTML = DATA.map(x => `<div class="baris-opsi"><label class="opsi"><input type="radio" name="data" id="d-${aman(x.id)}" value="${aman(x.id)}"${x.id === aktif().id ? ' checked' : ''}><span><b>${aman(x.nama)}</b><small>${x.ket ? aman(x.ket) : `Bar ${x.d.menit} menit, ${x.d.H.length} hari`}</small></span><output id="o-${aman(x.id)}"></output></label>${x.mentah ? `<button type="button" class="hapus" data-hapus="${aman(x.id)}" aria-label="Hapus ${aman(x.nama)}">×</button>` : ''}</div>`).join('');
}
function gambarIsian() {
  const st = Mesin.strategi(S.strategi),
    gy = gaya();
  $('#ket-strategi').textContent = st.ket;
  $('#m-par').innerHTML = parStrategi().map(isian).join('');
  $('#m-naik').innerHTML = S.saringNaik ? ['naikMin', 'naikMaks'].map(isian).join('') : '';
  $('#m-cara').innerHTML = S.caraBeli === 'antre' ? isian('antreBar') : '';
  const ps = polos();
  $('#m-keluar').innerHTML = ps ? '' : ['tp', 'sl', 'trail', ...(gy === 'cepat' ? ['tahan'] : [])].map(isian).join('');
  $('#w-satuan').hidden = ps;
  $('#m-biaya').innerHTML = ['feeB', 'feeJ', ps ? 'selipL' : 'selip'].map(isian).join('');
  $('#w-tembus').hidden = ps;
  $('#m-modal').innerHTML = (ps ? ['modal', 'posisi', 'kas', 'bagian'] : ['modal', 'risiko', 'porsi', 'bagian', 'maksHari', 'rugiHari', 'rentet', 'jeda']).map(isian).join('');
  for (const k of WAKTU) $('#f-' + k).value = jam(S[k]).replace('.', ':');
  for (const k of CENTANG) $('#f-' + k).checked = S[k];
  $('#jam-cepat').hidden = gy === 'inap';
  $('#jam-inap').hidden = gy !== 'inap' || ps;
  $('#jam-lelang').hidden = !ps;
  $('[data-g=cara]').hidden = ps;
  $('#w-istirahat').hidden = gy !== 'cepat';
  $('#w-s1').hidden = !S.s1;
  $('#w-s2').hidden = !S.s2;
  for (const b of $$('[data-satuan]')) b.setAttribute('aria-pressed', b.dataset.satuan === S.satuan);
  for (const b of $$('[data-cara]')) b.setAttribute('aria-pressed', b.dataset.cara === S.caraBeli);
  for (const q of Mesin.STRATEGI) $('#st-' + q.id).checked = q.id === S.strategi;
  gambarSumbu();
}

function gambarBiaya() {
  const r = R;
  if (!r.n) {
    $('#t-biaya').textContent = 'Belum ada transaksi untuk dihitung.';
    $('#g-biaya').innerHTML = '';
    return;
  }
  const per = v => v / r.unit,
    b = [['fee', r.fee], ['selisih harga', r.selip], ['bea meterai', r.meterai]].sort((a, z) => z[1] - a[1])[0];
  $('#t-biaya').textContent = `Rata-rata per transaksi, sinyalnya ${r.tickKotor >= 0 ? 'menghasilkan' : 'merugi'} ${nf(Math.abs(r.tickKotor), 1)} tick, sedangkan biayanya ${nf(r.tickBiaya, 1)} tick. Yang paling besar ${b[0]}, ${nf((b[1] / (r.biaya || 1)) * 100)}% dari semua biaya.`;
  $('#g-biaya').innerHTML = batang(
    [
      { n: 'Hasil sinyal', v: r.tickKotor, b: rpT(r.kotor) },
      { n: 'Fee', v: -per(r.fee), w: 'i-biasa', b: rp(-r.fee) },
      ...(r.selip ? [{ n: 'Selisih harga', v: -per(r.selip), w: 'i-biasa', b: rp(-r.selip) }] : []),
      ...(r.meterai ? [{ n: 'Bea meterai', k: `${nf(r.meterai / Mesin.METERAI.tarif)} hari`, v: -per(r.meterai), w: 'i-biasa', b: rp(-r.meterai) }] : []),
      { n: '<b>Sisa untuk Anda</b>', v: per(r.bersih), b: rpT(r.bersih) }
    ],
    v => plus(v, 1) + ' tick'
  );
}
// Sore kuat dibeli di lelang penutupan pukul 16.00, bukan di jam bar sinyalnya
const jamBeli = t => jam(polos() ? 960 : aktif().d.m[t.i]);
function gambarPecahan() {
  $('#s-pecahan').hidden = polos(); // jam beli dan cara keluarnya selalu sama
  if (polos()) return;
  const T = U.trx,
    d = aktif().d,
    J = new Map();
  for (const t of T) {
    const h = Math.floor(d.m[t.i] / 60),
      z = J.get(h) || { n: 0, v: 0, w: 0 };
    z.n++;
    z.v += t.bersih;
    if (t.bersih > 0) z.w++;
    J.set(h, z);
  }
  const kosong = '<p class="redup">Belum ada transaksi.</p>';
  $('#g-jam').innerHTML = T.length ? batang([...J].sort((a, b) => a[0] - b[0]).map(([h, z]) => ({ n: `${jam(h * 60)}`, k: `${z.n} trx`, v: z.v, b: `menang ${nf((z.w / z.n) * 100)}%` })), rpT) : kosong;
  $('#g-alasan').innerHTML = T.length ? batang(Object.keys(ALASAN).filter(k => R.alasan[k]).map(k => { const a = R.alasan[k]; return { n: ALASAN[k], k: `${a.n} trx`, v: a.bersih, b: `menang ${nf((a.menang / a.n) * 100)}%` }; }), rpT) : kosong;
}

// ---------- satu hari ----------
let GH = null;
function garisStrategi(d, H, x) {
  const p = {},
    st = Mesin.strategi(S.strategi);
  for (const k in st.p) p[k] = S.par[st.id]?.[k] ?? st.p[k].awal;
  const G = [],
    datar = (nama, v, dari = 0) => G.push({ n: nama, a: { get: i => (d.m[i] >= dari ? v : NaN) }, w: '--oranye' });
  if (!['ema', 'sore'].includes(st.id) || S.atasVwap) G.push({ n: 'VWAP', a: Mesin.vwap(d), w: '--biru' });
  if (st.id === 'breakout') G.push({ n: `Tertinggi ${p.n} bar`, a: Mesin.puncak(d, p.n), w: '--oranye' });
  if (st.id === 'orb') datar(`Tertinggi ${p.n} menit awal`, Mesin.puncakAwal(d, p.n)[x], 540 + p.n);
  if (st.id === 'vwap') G.push({ n: `EMA ${p.n}`, a: Mesin.ema(d, p.n), w: '--oranye' });
  if (st.id === 'ema') G.push({ n: `EMA ${p.n}`, a: Mesin.ema(d, p.n), w: '--oranye' }, { n: `EMA ${p.k}`, a: Mesin.ema(d, p.k), w: '--redup' });
  if (st.id === 'openlow') datar('Harga pembukaan', d.o[H.a]);
  if (st.id === 'bpjs' || st.id === 'bsjp' || st.id === 'sore') datar('Penutupan kemarin', H.ref);
  if (st.id === 'sore') G.push({ n: `Naik ${ang(p.k)}%`, a: { get: () => H.ref * (1 + p.k / 100) }, w: '--redup' });
  return G.map(g => ({ ...g, nilai: i => (g.a.get ? g.a.get(i) : g.a[i]) }));
}
function gambarHari() {
  const d = aktif().d,
    x = noHari(),
    H = d.H[x],
    h = U.harian[x],
    T = U.trx.filter(t => t.x === x || t.xj === x),
    el = $('#g-hari'),
    W = el.clientWidth,
    Z = el.clientHeight;
  $('#h-nama').innerHTML = `${HARIAN[H.w]}, ${tgl(H.tgl, true)}<small>Hari ${x + 1} dari ${d.H.length}. ${h.n ? `${h.n} transaksi, ${rpT(h.bersih)}` : 'Tanpa transaksi'}</small>`;
  $('[data-a=mundur]').disabled = x === 0;
  $('[data-a=maju]').disabled = x === d.H.length - 1;
  for (const b of ['terbaik', 'terburuk']) $(`[data-a=${b}]`).disabled = !R.n;
  if (!W) return;
  const n = H.b - H.a,
    K = 60,
    at = 12,
    bawah = 24,
    vol = 44,
    bw = Z - bawah - vol - 10,
    ada2 = d.ses[H.b - 1] === 1 && d.ses[H.a] === 0,
    jeda = ada2 ? Math.max(1.4, n * 0.022) : 0,
    u = (W - K) / (n + jeda),
    sx = i => (i - H.a + (ada2 && d.ses[i] ? jeda : 0) + 0.5) * u;
  let hi = 0,
    lo = Infinity,
    vm = 1;
  for (let i = H.a; i < H.b; i++) {
    hi = Math.max(hi, d.h[i]);
    lo = Math.min(lo, d.l[i]);
    vm = Math.max(vm, d.v[i]);
  }
  const rg = Math.max(hi - lo, 4 * H.f);
  for (const t of T) {
    if (!Number.isFinite(t.tp)) continue; // tanpa target dan stop
    hi = Math.max(hi, Math.min(t.tp, hi + rg * 0.35));
    lo = Math.min(lo, Math.max(t.sl, lo - rg * 0.35));
  }
  hi += rg * 0.09;
  lo -= rg * 0.11;
  const y = v => at + ((hi - v) / (hi - lo)) * (bw - at),
    G = garisStrategi(d, H, x),
    st = [1, 2, 4, 5, 10, 20, 40, 50, 100, 200, 400, 500, 1000].map(k => k * H.f).find(k => (hi - lo) / k <= 7) || (hi - lo) / 5;
  let g = '';
  for (let v = Math.ceil(lo / st) * st; v <= hi; v += st) g += `<path d="M0 ${y(v).toFixed(1)}H${W - K}" stroke="var(--garis)"/><text x="${W - K + 8}" y="${(y(v) + 4.5).toFixed(1)}">${nf(v)}</text>`;
  // jam
  let akhir = -99;
  for (let i = H.a; i < H.b; i++) {
    const m = d.m[i],
      awalSesi = i === H.a || d.ses[i] !== d.ses[i - 1];
    if ((m % 60 === 0 || awalSesi) && sx(i) - akhir > 46) {
      g += `<text x="${sx(i).toFixed(1)}" y="${Z - 5}" text-anchor="${i === H.a ? 'start' : 'middle'}"${i === H.a ? ` dx="${(-sx(i)).toFixed(1)}"` : ''}>${jam(m)}</text>`;
      akhir = i === H.a ? 20 : sx(i); // label pertama rata kiri, jadi lebih lebar ke kanan
    }
  }
  const cw = Math.max(1.2, Math.min(11, u * 0.64)),
    rapat = cw < 4; // lilin setipis ini diisi penuh supaya tetap terbaca
  let naikS = '',
    naikB = '',
    turunS = '',
    turunB = '',
    vs = '';
  for (let i = H.a; i < H.b; i++) {
    const X = sx(i),
      a = y(Math.max(d.o[i], d.c[i])),
      b = y(Math.min(d.o[i], d.c[i])),
      up = d.c[i] >= d.o[i],
      tb = Math.max(1.4, b - a),
      sumbu = `M${X.toFixed(1)} ${y(d.h[i]).toFixed(1)}V${a.toFixed(1)}M${X.toFixed(1)} ${(a + tb).toFixed(1)}V${Math.max(a + tb, y(d.l[i])).toFixed(1)}`,
      badan = `M${(X - cw / 2).toFixed(1)} ${a.toFixed(1)}h${cw.toFixed(1)}v${tb.toFixed(1)}h${(-cw).toFixed(1)}z`;
    if (up) {
      naikS += sumbu;
      naikB += badan;
    } else {
      turunS += sumbu;
      turunB += badan;
    }
    const vt = (d.v[i] / vm) * vol;
    vs += `M${(X - cw / 2).toFixed(1)} ${Z - bawah}h${cw.toFixed(1)}v${(-vt).toFixed(1)}h${(-cw).toFixed(1)}z`;
  }
  g += `<path d="${vs}" fill="var(--garis)"/><text x="${W - K + 8}" y="${Z - bawah - 2}">Volume</text>`;
  g += `<path d="${naikS}" stroke="var(--tekshijau)" fill="none"/><path d="${naikB}" ${rapat ? 'fill="var(--tekshijau)"' : 'stroke="var(--tekshijau)" stroke-width="1.5" fill="var(--bg)"'}/><path d="${turunS}" stroke="var(--merah)" fill="none"/><path d="${turunB}" fill="var(--merah)"${rapat ? '' : ' stroke="var(--merah)"'}/>`;
  for (const q of G) {
    let p = '',
      pena = false;
    for (let i = H.a; i < H.b; i++) {
      const v = q.nilai(i);
      if (!Number.isFinite(v) || v > hi || v < lo) {
        pena = false;
        continue;
      }
      if (pena && d.ses[i] !== d.ses[i - 1]) pena = false;
      p += `${pena ? 'L' : 'M'}${sx(i).toFixed(1)} ${y(v).toFixed(1)}`;
      pena = true;
    }
    g += `<path d="${p}" fill="none" stroke="var(${q.w})" stroke-width="2" stroke-linejoin="round"/>`;
  }
  T.forEach((t, k) => {
    const a = t.x === x ? sx(t.i) : 0,
      b = t.xj === x ? sx(t.j) : W - K,
      w = t.bersih > 0 ? '--tekshijau' : '--merah',
      b2 = Math.max(b, a + 6);
    for (const [v, c] of [[t.tp, '--tekshijau'], [t.sl, '--merah']]) if (v <= hi && v >= lo) g += `<path d="M${Math.max(0, a - u / 2).toFixed(1)} ${y(v).toFixed(1)}H${Math.min(W - K, b2 + u / 2).toFixed(1)}" stroke="var(${c})" stroke-width="1.5" stroke-dasharray="5 4"/>`;
    // posisi BSJP digambar sampai tepi, lanjutannya ada di hari berikutnya
    const Y1 = t.x === x ? y(t.masuk) : y(Math.min(hi, Math.max(lo, t.masuk))),
      Y2 = t.xj === x ? y(t.keluar) : y(Math.min(hi, Math.max(lo, d.c[H.b - 1])));
    g += `<path d="M${a.toFixed(1)} ${Y1.toFixed(1)}L${b2.toFixed(1)} ${Y2.toFixed(1)}" stroke="var(${w})" stroke-width="2.5"/>`;
    const segi = (X, Y, n) => `<path d="M${X.toFixed(1)} ${Y.toFixed(1)}l7 ${12 * n}h-14z" fill="var(--ink)" stroke="var(--bg)" stroke-width="2" paint-order="stroke"/>`;
    if (t.x === x) {
      const Y = y(d.l[t.i]) + 5;
      g += segi(a, Y, 1) + `<text x="${a.toFixed(1)}" y="${(Y + 26).toFixed(1)}" text-anchor="middle" style="fill:var(--ink);font-weight:800;paint-order:stroke;stroke:var(--bg);stroke-width:3px">${k + 1}</text>`;
    }
    if (t.xj === x) g += segi(b, y(d.h[t.j]) - 5, -1);
  });
  g += `<g class="sorot" style="display:none"><path d="M0 ${at}V${Z - bawah}" stroke="var(--redup)"/></g>`;
  el.setAttribute('viewBox', `0 0 ${W} ${Z}`);
  el.setAttribute('aria-label', `Candlestick ${tgl(H.tgl, true)}, ${T.length} transaksi. Rinciannya ada di daftar di bawah grafik.`);
  el.innerHTML = g;
  $('#k-hari').innerHTML = G.map(q => `<span><i style="border-top-width:3px;border-color:var(${q.w})"></i>${q.n}</span>`).join('') + (T.length ? '<span><i class="segi"></i>Beli</span><span><i class="segi balik"></i>Jual</span>' + (polos() ? '' : '<span><i style="border-top-style:dashed;border-color:var(--redup)"></i>Target dan stop</span>') : '');
  GH = {
    n,
    pos: i => sx(H.a + i),
    isi: k => {
      const i = H.a + k;
      return `<b>${jam(d.m[i])}</b><span>Buka <b>${nf(d.o[i])}</b></span><span>Tertinggi <b>${nf(d.h[i])}</b></span><span>Terendah <b>${nf(d.l[i])}</b></span><span>Tutup <b>${nf(d.c[i])}</b></span><span>Volume <b>${d.v[i] >= 1e6 ? nf(d.v[i] / 1e6, 1) + ' jt' : nf(d.v[i])}</b></span>`;
    }
  };
  $('#l-hari').innerHTML = T.length
    ? T.map((t, k) => `<li><b>${k + 1}</b><span>Beli ${t.x === x ? '' : tgl(d.H[t.x].tgl) + ' '}${jamBeli(t)} di ${ang(t.masuk)}, jual ${t.xj === x ? '' : tgl(d.H[t.xj].tgl) + ' '}${jam(d.m[t.j])} di ${ang(t.keluar)}. ${ALASAN[t.alasan]}, ${nf(t.lembar / 100)} lot.</span><b class="${warna(t.bersih)}">${rpT(t.bersih)}</b></li>`).join('')
    : '<li style="grid-template-columns:1fr"><span class="redup">Tidak ada transaksi di hari ini.</span></li>';
}

// ---------- uji ketahanan ----------
const SUMBU = {
  tp: () => (S.satuan === 'persen' ? [0.5, 1, 1.5, 2, 2.5, 3, 4] : [3, 4, 6, 8, 10, 12, 16]),
  sl: () => (S.satuan === 'persen' ? [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5] : [2, 3, 4, 5, 6, 8, 10]),
  tahan: () => [10, 20, 30, 45, 60, 90, 120],
  trail: () => (S.satuan === 'persen' ? [0, 0.5, 0.75, 1, 1.25, 1.5, 2] : [0, 2, 3, 4, 5, 6, 8])
};
const pilihanSumbu = () => [...(polos() ? [] : Object.keys(SUMBU).filter(k => k !== 'tahan' || gaya() === 'cepat')), ...parStrategi()];
function gambarSumbu() {
  const P = pilihanSumbu();
  if (!P.includes(V.gx)) V.gx = P[0];
  if (!P.includes(V.gy) || V.gy === V.gx) V.gy = P.find(k => k !== V.gx);
  for (const [id, k] of [['#f-gx', V.gx], ['#f-gy', V.gy]]) $(id).innerHTML = P.map(p => { const m = medan(p); return `<option value="${p}"${p === k ? ' selected' : ''}>${m.nama}${m.satuan ? ', ' + m.satuan : ''}</option>`; }).join('');
}
function nilaiSumbu(k) {
  const a = k.startsWith('par:') ? [...Mesin.strategi(k.split(':')[1]).p[k.split(':')[2]].uji] : SUMBU[k](),
    v = medan(k).baca();
  // setelan sekarang selalu ada di peta: gantikan angka terdekat
  if (!a.includes(v)) {
    let t = 0;
    a.forEach((q, i) => Math.abs(q - v) < Math.abs(a[t] - v) && (t = i));
    a[t] = v;
  }
  return a.sort((p, q) => p - q);
}
function ganti(s, k, v) {
  if (!k.startsWith('par:')) return { ...s, [k]: v };
  const [, id, q] = k.split(':');
  return { ...s, par: { ...s.par, [id]: { ...s.par[id], [q]: v } } };
}
function hitungKetahanan() {
  const d = aktif().d,
    r = R;
  // 1. dibanding masuk acak
  const ta = $('#t-acak'),
    ga = $('#g-acak');
  if (r.n < 5) {
    ta.textContent = 'Butuh minimal 5 transaksi untuk dibandingkan.';
    ga.innerHTML = '';
    ga.style.display = 'none';
  } else {
    const f = Mesin.pengacak(d, S, r.n),
      a = [];
    for (let i = 0; i < 300; i++) {
      const v = f();
      if (Number.isFinite(v)) a.push(v);
    }
    const p = (a.filter(v => v < r.rataPersen).length / a.length) * 100,
      rata = a.reduce((m, v) => m + v, 0) / a.length;
    ta.textContent = `Mesin membeli di ${gaya() === 'inap' ? 'sore' : 'waktu'} acak 300 kali, dengan aturan jual dan biaya yang sama. Strategi Anda lebih baik daripada ${p > 99.5 ? 'hampir semua' : nf(p) + '%'} percobaan itu. ${p >= 95 ? `Sinyalnya memang lebih baik daripada menebak${r.bersih <= 0 ? ', hanya saja belum cukup untuk menutup biaya' : ''}.` : p >= 80 ? 'Ada tanda sinyalnya berguna, tapi belum kuat.' : 'Sinyalnya belum terbukti lebih baik daripada menebak.'}${r.n < 30 ? ` Transaksinya baru ${r.n}, jadi angka ini masih mudah berubah.` : ''}`;
    ga.style.display = '';
    gambarAcak(ga, a, r.rataPersen, rata);
  }
  // 2. peta setelan: latih dan uji
  const n = d.H.length,
    h = Math.round(n * 0.7);
  if (n < 5 || r.khusus) {
    $('#t-peta').textContent = r.khusus ? 'Saham ini tidak bisa diuji.' : 'Butuh minimal 5 hari data supaya bisa dibagi menjadi periode latih dan uji.';
    $('#g-peta').innerHTML = '';
    $('#rinci').hidden = true;
    PETA = null;
  } else {
    const X = nilaiSumbu(V.gx),
      Y = nilaiSumbu(V.gy),
      sel = [];
    for (const b of Y)
      for (const a of X) {
        const s = ganti(ganti(S, V.gx, a), V.gy, b),
          q = Mesin.sinyal(d, s);
        sel.push({ a, b, s, l: Mesin.ringkas(Mesin.uji(d, s, q, 0, h)), u: Mesin.ringkas(Mesin.uji(d, s, q, h)) });
      }
    PETA = { X, Y, sel, h, n, pilih: null };
    const jadi = sel.filter(c => c.l.n),
      top = jadi.reduce((m, c) => (!m || c.l.persen > m.l.persen ? c : m), null),
      plusL = sel.filter(c => c.l.persen > 0),
      tetap = plusL.filter(c => c.u.persen > 0).length,
      mx = medan(V.gx),
      my = medan(V.gy);
    PETA.top = top;
    const pembuka = `Setelan dicari di ${h} hari pertama, lalu diuji di ${n - h} hari terakhir yang belum pernah dilihat. Strategi yang kuat tetap untung di keduanya. `;
    $('#t-peta').textContent = pembuka + (!top ? 'Belum ada transaksi di periode latih.' : !plusL.length ? `Dari ${sel.length} setelan, tidak satu pun yang untung di periode latih.` : `Dari ${sel.length} setelan, ${plusL.length} untung di periode latih, dan ${tetap === plusL.length ? 'semuanya' : tetap ? tetap + ' di antaranya' : 'tidak satu pun'} tetap untung di periode uji.`);
    gambarPeta(mx, my);
    rinci(top || sel[0]);
  }
  // 3. urutan diundi ulang
  const tu = $('#t-undi');
  if (r.n < 10) tu.textContent = 'Butuh minimal 10 transaksi.';
  else {
    const a = Mesin.undiUrutan(U.trx, r.meterai);
    tu.textContent = `Di uji ini modal sempat turun ${nf(r.dd, 1)}% dari puncaknya. Setelah urutan transaksinya diundi ulang 1.000 kali, separuhnya turun lebih dari ${nf(a[500], 1)}%, dan 1 dari 20 turun lebih dari ${nf(a[950], 1)}%. Siapkan modal dan mental untuk angka terakhir itu.`;
  }
}
function gambarAcak(el, a, kita, rata) {
  const W = el.clientWidth,
    T = el.clientHeight;
  if (!W) return;
  let lo = Math.min(...a, kita),
    hi = Math.max(...a, kita);
  const pad = (hi - lo) * 0.05 || 0.1;
  lo -= pad;
  hi += pad;
  const k = Math.min(36, Math.max(16, Math.floor(W / 18))),
    b = new Array(k).fill(0);
  for (const v of a) b[Math.min(k - 1, Math.floor(((v - lo) / (hi - lo)) * k))]++;
  const m = Math.max(...b),
    x = v => ((v - lo) / (hi - lo)) * W,
    at = 30,
    bw = T - 24,
    w = W / k;
  let g = b.map((c, i) => (c ? `<rect x="${(i * w + 1).toFixed(1)}" y="${(bw - (c / m) * (bw - at)).toFixed(1)}" width="${(w - 2).toFixed(1)}" height="${((c / m) * (bw - at)).toFixed(1)}" rx="2" fill="var(--redup)" opacity=".55"/>` : '')).join('');
  g += `<path d="M0 ${bw}H${W}" stroke="var(--garis)"/>`;
  const st = langkahRapi(hi - lo, 4);
  for (let v = Math.ceil(lo / st) * st; v <= hi; v += st) {
    const X = x(v);
    if (X > 26 && X < W - 26) g += `<text x="${X.toFixed(1)}" y="${T - 5}" text-anchor="middle" style="fill:var(--redup)">${plus(v, st < 0.1 ? 2 : 1)}%</text>`;
  }
  const X = x(kita),
    kiri = X > W / 2;
  g += `<path d="M${X.toFixed(1)} ${at - 14}V${bw}" stroke="var(--ink)" stroke-width="3"/><text x="${(X + (kiri ? -8 : 8)).toFixed(1)}" y="${at - 8}" text-anchor="${kiri ? 'end' : 'start'}" style="font-weight:800">Strategi Anda ${plus(kita, 2)}% per transaksi</text>`;
  el.setAttribute('viewBox', `0 0 ${W} ${T}`);
  el.setAttribute('aria-label', `Rata-rata hasil membeli di waktu acak ${plus(rata, 2)}% per transaksi, strategi Anda ${plus(kita, 2)}%.`);
  el.innerHTML = g;
}
const isiPeta = (v, maks) => (Math.abs(v) < 0.005 ? 'background:var(--papan)' : `background:color-mix(in srgb,var(${v > 0 ? '--hijau' : '--merah'}) ${Math.round(8 + 40 * Math.min(1, Math.abs(v) / maks))}%,var(--papan))`);
const pend = v => (Math.abs(v) >= 9.95 ? plus(v, 0) : plus(v, 1));
function gambarPeta(mx, my) {
  const P = PETA,
    maks = Math.max(0.5, ...P.sel.flatMap(c => [Math.abs(c.l.persen), Math.abs(c.u.persen)])),
    nx = medan(V.gx).baca(),
    ny = medan(V.gy).baca(),
    ket = m => `${m.nama.toLowerCase()}${m.satuan ? ` (${m.satuan})` : ''}`;
  $('#g-peta').innerHTML = [['l', `Periode latih, ${P.h} hari pertama`], ['u', `Periode uji, ${P.n - P.h} hari terakhir`]]
    .map(
      ([k, j]) =>
        `<div class="peta"><h4>${j}</h4><div class="kisi" style="--k:${P.X.length}"><span aria-hidden="true"></span>${P.X.map(v => `<span>${ang(v)}</span>`).join('')}${P.Y.map((b, r) => `<span>${ang(b)}</span>${P.X.map((a, c) => { const i = r * P.X.length + c, q = P.sel[i][k]; return `<button type="button" data-sel="${i}" aria-pressed="${a === nx && b === ny}" style="${isiPeta(q.n ? q.persen : 0, maks)}" aria-label="${mx.nama} ${ang(a)}, ${my.nama.toLowerCase()} ${ang(b)}: ${q.n ? plus(q.persen, 1) + ' persen' : 'tanpa transaksi'}">${q.n ? pend(q.persen) : '·'}</button>`; }).join('')}`).join('')}</div></div>`
    )
    .join('') + `<p class="kecil redup" style="grid-column:1/-1">Angka di kotak adalah hasil dalam persen modal. Ke kanan: ${ket(mx)}. Ke bawah: ${ket(my)}. Bingkai biru menandai kotak yang rinciannya tampil di bawah, bingkai lainnya setelan Anda sekarang.</p>`;
}
function rinci(c) {
  const e = $('#rinci');
  e.hidden = !c;
  if (!c) return;
  PETA.pilih = c;
  const i = PETA.sel.indexOf(c),
    mx = medan(V.gx),
    my = medan(V.gy),
    sama = c.a === mx.baca() && c.b === my.baca(),
    t = q => (q.n ? `${plus(q.persen, 1)}% dari ${q.n} transaksi` : 'tanpa transaksi');
  for (const b of $$('#g-peta [data-sel]')) b.classList.toggle('pilih', +b.dataset.sel === i);
  e.innerHTML = `<span><b>${c === PETA.top ? 'Terbaik di periode latih: ' : ''}${mx.nama.toLowerCase()} ${ang(c.a)}, ${my.nama.toLowerCase()} ${ang(c.b)}.</b> Latih ${t(c.l)}, uji ${t(c.u)}.</span>${sama ? '<span style="flex:0 1 auto" class="redup">Sedang dipakai</span>' : '<button type="button" data-a="pakai">Pakai setelan ini</button>'}`;
}

// ---------- daftar transaksi ----------
const tersaring = () => U.trx.filter(t => V.saring === 'semua' || (V.saring === 'untung') === t.bersih > 0);
function gambarTrx() {
  const d = aktif().d,
    T = tersaring(),
    l = U.lewat,
    c = [];
  if (R.meterai) c.push(`Bea meterai ${rp(R.meterai)} dipotong per hari, jadi tidak tercantum di tiap transaksi.`);
  if (R.ganda) c.push(`${R.ganda} transaksi menyentuh target dan stop di bar yang sama, dan dihitung rugi.${d.menit > 1 && R.ganda > R.n * 0.1 ? ' Data 1 menit akan memberi jawaban yang lebih pasti.' : ''}`);
  if (l.antre) c.push(`${l.antre} antrean bid batal karena tidak dapat barang.`);
  if (l.lelang) c.push(`${l.lelang} sinyal tidak dapat karena penutupannya lewat harga limit.`);
  if (l.ara) c.push(`${l.ara} sinyal dilewati karena terlalu dekat dengan ARA.`);
  if (l.volume) c.push(`${l.volume} sinyal dilewati karena volumenya terlalu tipis.`);
  if (l.modal) c.push(`${l.modal} sinyal dilewati karena modalnya tidak cukup untuk 1 lot.`);
  if (R.arb) c.push(`${R.arb} posisi sempat terkunci ARB.`);
  $('#t-lewat').textContent = c.join(' ') || 'Ketuk tanggalnya untuk melihat transaksi itu di grafik hariannya.';
  for (const b of $$('[data-saring]')) b.setAttribute('aria-pressed', b.dataset.saring === V.saring);
  $('#l-trx').innerHTML =
    T.slice(0, V.tampil)
      .map(t => `<tr><td data-l="Tanggal"><button type="button" data-hari="${d.H[t.x].tgl}">${tgl(d.H[t.x].tgl, true)}</button></td><td data-l="Beli">${jamBeli(t)} di ${ang(t.masuk)}</td><td data-l="${t.x === t.xj ? 'Jual' : 'Jual besok'}">${t.x === t.xj ? '' : '<span class="bsk">besok </span>'}${jam(d.m[t.j])} di ${ang(t.keluar)}</td><td class="ki" data-l="Keluar karena">${ALASAN[t.alasan]}</td><td data-l="Lot">${nf(t.lembar / 100)}</td><td data-l="Sebelum biaya">${rpT(t.kotor)}</td><td data-l="Setelah fee"><b class="${warna(t.bersih)}">${rpT(t.bersih)}</b></td></tr>`)
      .join('') || '<tr><td colspan="7" class="redup">Tidak ada transaksi.</td></tr>';
  $('#lagi').hidden = T.length <= V.tampil;
  $('#lagi').textContent = `Tampilkan ${Math.min(25, T.length - V.tampil)} lagi dari ${T.length}`;
  $('[data-a=unduh]').disabled = !U.trx.length;
  $('#l-harian').innerHTML = U.harian.map(h => `<tr><td>${tgl(d.H[h.x].tgl, true)}</td><td>${h.n}</td><td class="${warna(h.bersih)}">${h.n || h.meterai ? rpT(h.bersih) : '0'}</td><td>Rp${nf(h.eq)}</td></tr>`).join('');
}
async function unduh() {
  const d = aktif().d,
    b = x => Math.round(x),
    isi = [['No', 'Tanggal beli', 'Jam beli', 'Harga beli', 'Tanggal jual', 'Jam jual', 'Harga jual', 'Lot', 'Keluar karena', 'Sebelum biaya', 'Fee', 'Slippage', 'Setelah fee dan slippage']];
  U.trx.forEach((t, i) => isi.push([i + 1, d.H[t.x].tgl, jamBeli(t).replace('.', ':'), t.masuk, d.H[t.xj].tgl, jam(d.m[t.j]).replace('.', ':'), t.keluar, t.lembar / 100, ALASAN[t.alasan], b(t.kotor), b(t.fee), b(t.selip), b(t.bersih)]));
  const teks = '\uFEFF' + isi.map(r => r.join(';')).join('\r\n'),
    nama = `backtest-${aktif().nama}-${S.strategi}.csv`.replace(/[^\p{L}\p{N}._ -]/gu, '').replace(/\s+/g, '-');
  try {
    if (unduhan) await unduhan.save({ filename: nama, data: teks });
    else if (!DI_CLAUDE) {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([teks], { type: 'text/csv' }));
      a.download = nama;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5e3);
    } else {
      await navigator.clipboard.writeText(isi.map(r => r.join('\t')).join('\n'));
      roti('Unduhan tidak tersedia di sini, jadi tabelnya disalin. Tempel di Excel.');
    }
  } catch (e) {
    if (e?.code !== 'declined') roti('Berkasnya gagal dibuat. Coba lagi sebentar lagi.');
  }
}
let unduhan = null;
window.claude?.use?.('downloads').then(x => (unduhan = x)).catch(() => {});

// ==================== 3. atur dana ====================
const DANA = [1e6, 5e6, 10e6, 25e6, 50e6, 100e6];
// Tiga keadaan yang dibandingkan, semuanya dari hari-hari sejak Oktober 2026.
// susut: bagian keunggulan yang hilang. meleset: selisih harga tiap sisi dalam tick
const SKENARIO = [
  { nama: 'Sejak Oktober', ket: 'pasarnya tetap seperti Oktober sampai Desember 2026, beli dan jual lewat dua lelang' },
  { nama: 'Untung separuh', ket: 'sama, tetapi rata-rata untungnya menyusut separuh. Pola yang ditemukan dari data lama biasanya memang mengecil setelah dipakai', susut: 0.5 },
  { nama: 'Tanpa lelang', ket: 'pasarnya sama, tetapi beli sebelum 15.50 dan jual setelah bursa buka, jadi meleset setengah tick di tiap sisi', meleset: 0.5 }
];
// kejadian buruk jarang, jadi untuk menilai risiko kedua masa digabung supaya contohnya cukup banyak
const HARI_SEMUA = [...Riset.hari.lalu, ...Riset.hari.kini];
const undiHari = (hari, s, { meleset = s.selipL, susut = 0 } = {}) =>
  Mesin.perkiraan(susut ? hari.map(h => h.map(([p, f, g]) => [p, f, g - susut * rataRiset()])) : hari, s, { masuk: meleset, keluar: meleset });
// contoh isian, hanya ditampilkan abu-abu sampai Anda mengetik
const CONTOH_BAGI = [
  { kode: 'SAHAM A', kemarin: 680, harga: 730, tinggi: 745 },
  { kode: 'SAHAM B', kemarin: 1240, harga: 1385, tinggi: 1420 },
  { kode: 'SAHAM C', kemarin: 322, harga: 344, tinggi: 356 },
  { kode: 'SAHAM D', kemarin: 1650, harga: 1785, tinggi: 1830 },
  { kode: 'SAHAM E', kemarin: 158, harga: 172, tinggi: 178 }
];
// hasil bersih satu kandidat di riset, dengan fee Anda sekarang
const bersihKandidat = ([p, f, g]) => ((p * (1 + g / 100) - S.selipL * f) * (1 - S.feeJ / 100)) / ((p + S.selipL * f) * (1 + S.feeB / 100)) - 1;
// rata-rata bersih per transaksi sejak Oktober 2026, %
const rataRiset = (() => {
  let simpanan = '',
    hasil = 0;
  return () => {
    const k = `${S.feeB}|${S.feeJ}|${S.selipL}`;
    if (k !== simpanan) {
      const a = Riset.hari.kini.flat();
      hasil = (a.reduce((m, q) => m + bersihKandidat(q), 0) / a.length) * 100;
      simpanan = k;
    }
    return hasil;
  };
})();
// kuantilRiset(0.05) = 1 dari 20 terburuk
const bersihRiset = () => HARI_SEMUA.flat().map(bersihKandidat).sort((x, y) => x - y);
const kuantilRiset = x => {
  const a = bersihRiset();
  return a[Math.floor(x * a.length)];
};
// rata-rata jumlah saham yang benar-benar bisa dibeli sehari, karena tidak tiap hari ada kandidat
const rataDibeli = n => Riset.hari.kini.reduce((a, h) => a + Math.min(n, h.length), 0) / Riset.hari.kini.length;
// harga limit paling tinggi di pra-penutupan supaya syaratnya tetap terpenuhi
function batasBeli(q) {
  const f = Mesin.fraksi(q.kemarin),
    [atas] = Mesin.batas(q.kemarin, kini().d, f);
  return q.tinggi > 0 ? Mesin.batasLelang(q.kemarin, q.tinggi, atas, f, Mesin.nilaiPar(S, Mesin.strategi('sore')), q.harga) : q.harga;
}
// apakah saham ini memenuhi syarat Sore kuat: [warna, tanda pendek, penjelasan].
// Kenaikan seminggu dan sebulan, rentang harian, dan nilai transaksinya sudah disaring di Screener.
function syaratSore(q) {
  const papan = q.papan || 'utama';
  if (papan !== 'utama') return ['merah', 'Tidak bisa', `${PAPAN[papan]} tidak ikut lelang pra-pembukaan biasa, tempat saham ini harus dijual.`];
  const f = Mesin.fraksi(q.kemarin),
    [atas, bawah] = Mesin.batas(q.kemarin, kini().d, f),
    naik = (q.harga / q.kemarin - 1) * 100,
    tick = (f / q.harga) * 100,
    pas = v => Math.abs(v / f - Math.round(v / f)) < 1e-9,
    [k, n, h, j, t] = ['k', 'n', 'h', 'j', 't'].map(syarat);
  if (q.harga > atas || q.harga < bawah) return ['merah', 'Cek harganya', `Dengan penutupan ${nf(q.kemarin)}, harga hari ini hanya bisa ${nf(bawah)} sampai ${nf(atas)}.`];
  if (!pas(q.harga)) return ['merah', 'Cek harganya', `Fraksinya Rp${f}, jadi harganya harus kelipatan ${f}.`];
  if (q.harga >= atas) return ['merah', 'Sudah ARA', 'Hampir tidak ada yang menjual di harga ini.'];
  if (naik < k - 1e-9) return ['merah', 'Belum kuat', `Baru ${naik < 0 ? 'berubah' : 'naik'} ${nf(naik, 1)}%, syaratnya minimal ${ang(k)}%.`];
  if (naik > n + 1e-9) return ['merah', 'Naik berlebihan', `Sudah naik ${nf(naik, 1)}%, batasnya ${ang(n)}%.`];
  if (q.harga >= h) return ['merah', 'Harga tinggi', `Harganya ${nf(q.harga)}, syaratnya di bawah ${nf(h)}. Dalam dua tahun terakhir, kandidat semahal ini rata-rata tidak memberi hasil.`];
  if (tick > t + 1e-9) return ['merah', 'Tick mahal', `1 tick ${nf(tick, 2)}% dari harga, batasnya ${ang(t)}%.`];
  if (!(q.tinggi > 0)) return ['kuning', 'Isi tertingginya', `Naik ${nf(naik, 1)}%. Isi harga tertinggi hari ini supaya limitnya bisa dihitung.`];
  if (q.tinggi < q.harga || q.tinggi > atas || !pas(q.tinggi)) return ['merah', 'Cek harganya', `Harga tertinggi hari ini harus di antara ${nf(q.harga)} dan ${nf(atas)}, kelipatan ${f}.`];
  const batas = batasBeli(q);
  if (q.harga > batas) return ['merah', 'Menempel di puncak', `Syaratnya minimal ${ang(j)}% di bawah harga tertinggi hari ini, jadi paling mahal ${nf(batas)}. Tunggu sampai mendekati 15.50, siapa tahu harganya turun.`];
  return ['hijau', 'Masuk', `Naik ${nf(naik, 1)}% hari ini, ${nf(((q.tinggi - q.harga) / q.kemarin) * 100, 1)}% di bawah tertingginya.`];
}
// dana dibagi ke baris yang lolos; baris merah tidak mendapat jatah
function hitungBagi() {
  if (V.bagi && V.bagiTgl !== kini().d) V.bagi = null; // harga kemarin tidak berlaku lagi
  const isi = V.bagi && V.bagi.some(b => b.kode || b.kemarin || b.harga || b.tinggi) ? V.bagi : null,
    // lot dihitung dari harga limit, supaya dananya pasti cukup berapa pun harga penutupannya
    B = (isi || CONTOH_BAGI).slice(0, S.posisi).map(b => (b.kemarin > 0 && b.harga > 0 ? { ...b, nilai: syaratSore(b), batas: batasBeli(b) } : { ...b })),
    { jatah } = Mesin.bagiDana([], S),
    mahal = b => ['merah', 'Terlalu mahal', `1 lot Rp${nf(b.batas * Mesin.LOT)}, jatahnya Rp${nf(jatah)}.`];
  for (const b of B) if (b.nilai && b.nilai[0] !== 'merah' && b.batas * Mesin.LOT * (1 + S.feeB / 100) > jatah * 1.25) b.nilai = mahal(b);
  const lolos = B.filter(b => b.nilai && b.nilai[0] !== 'merah'),
    D = Mesin.bagiDana(lolos.map(b => b.batas), S);
  lolos.forEach((b, i) => {
    b.lot = D.lot[i];
    b.rupiah = D.nilai[i];
    if (!b.lot) b.nilai = mahal(b);
  });
  return { contoh: !isi, B, D, dapat: lolos.filter(b => b.lot).length };
}
// bea meterai per hari kalau tiap hari menjual yang kemarin dan membeli lagi
const putaran = () => 2 * S.modal * (1 - S.kas / 100);
const kenaMeterai = () => S.meterai && putaran() > Mesin.METERAI.batas;
const sumberKira = () => [S.modal, S.posisi, S.kas, S.feeB, S.feeJ, S.selipL, S.meterai].join('|');

let tKira,
  KIRA = null;
function gambarDana() {
  // isian tidak ditimpa saat sedang diketik
  if (document.activeElement !== $('#d-dana')) $('#d-dana').value = nf(S.modal);
  for (const b of $$('#dana [data-dana]')) b.setAttribute('aria-pressed', +b.dataset.dana === S.modal);
  for (const k of ['posisi', 'kas']) if (document.activeElement !== $('#d-' + k)) $('#d-' + k).value = S[k];
  gambarBagi();
  const e = rataRiset(),
    pakai = S.modal * (1 - S.kas / 100),
    jatah = pakai / S.posisi,
    // harga tertinggi yang 1 lot-nya masih muat di jatah, sudah dibulatkan ke fraksinya
    muat = jatah / Mesin.LOT / (1 + S.feeB / 100),
    h = syarat('h'),
    maks = muat >= h ? h - Mesin.fraksi(h - 1) : Mesin.turun(muat, Mesin.fraksi(muat)),
    calon = Riset.hari.kini.flat(),
    terjangkau = calon.filter(([p]) => p <= muat).length / calon.length, // kandidat sejak Oktober yang 1 lot-nya muat
    makan = kenaMeterai() ? Mesin.METERAI.tarif / (Math.max(0.01, e) / 100 * pakai) : 0,
    terbukti = catatanTerbukti(),
    // hijau baru dipakai kalau catatan transaksi Anda sendiri sudah membuktikannya
    w = terjangkau < 0.5 ? 'merah' : terbukti && S.posisi > 1 && makan <= 1 / 3 && terjangkau >= 0.7 ? 'hijau' : 'kuning';
  $('#pd').className = 'pita w-' + w;
  $('#pd-asal').textContent = 'Semua jatah untuk Sore kuat. Strategi lain belum diberi dana karena rugi di riset.';
  const judul = `${juta(S.modal)} untuk ${S.posisi} saham`;
  $('#pd-judul').textContent = judul;
  $('#pd-teks').textContent =
    w === 'merah'
      ? `Jatah tiap saham hanya Rp${nf(jatah)}. Sejak Oktober, ${nf((1 - terjangkau) * 100)}% kandidatnya terlalu mahal untuk 1 lot. Kurangi jumlah sahamnya atau tambah dana.`
      : `Tiap saham dapat jatah Rp${nf(jatah)}, dan Rp${nf(S.modal - pakai)} tetap jadi kas. ${
          S.posisi < 2
            ? 'Satu saham berarti satu kabar buruk langsung kena ke semua dana. Lebih aman dibagi ke minimal 3.'
            : makan > 1 / 3
              ? `Hati-hati: bea meterai memakan ${nf(makan * 100)}% dari perkiraan hasilnya.`
              : S.modal >= 10e6 && !terbukti
                ? `Mulai dulu dari sebagian kecil. Keunggulannya sejak Oktober masih tipis, dan baru terlihat di ${nf(Riset.hari.kini.length)} hari bursa.`
                : terjangkau < 0.7
                  ? `Jatah ini kecil: ${nf((1 - terjangkau) * 100)}% kandidat sejak Oktober terlalu mahal untuk 1 lot.`
                  : 'Kalau yang lolos syarat lebih sedikit, sisanya biarkan jadi kas.'
        }`;
  mini(w, judul);
  $('#pd-angka').innerHTML = kotakAngka([
    ['Harga paling mahal', maks >= 1 ? `Rp${nf(maks)}` : '–', `muat ${nf(terjangkau * 100)}% kandidat sejak Oktober`],
    ['Rata-rata per saham', kira((e / 100) * jatah), `${plus(e, 2)}% setelah fee, sejak Oktober`],
    ['Biaya sekali putar', `Rp${nf((pakai * (S.feeB + S.feeJ)) / 100)}`, `fee ${nf(S.feeB + S.feeJ, 2)}% dari semua jatah`],
    ['Bea meterai', kenaMeterai() ? 'Rp10.000' : 'tidak kena', kenaMeterai() ? `sehari, ${nf(makan * 100)}% dari perkiraan hasil` : `putaran ${rp(putaran())} sehari`]
  ]);
  gambarRisiko(pakai, jatah);
  const { suspensi, terburuk } = Riset.terlaluTinggi;
  $('#t-suspensi').innerHTML = `<b>Jangan melonggarkan batas naik ${ang(syarat('b'))}% sebulan.</b> Dari saham yang melewatinya, ${suspensi} dari 100 disuspensi BEI besoknya. Saat dibuka lagi bisa terkunci ARB berhari-hari, dan ruginya pernah ${-terburuk}%.`;
  gambarNaik();
  clearTimeout(tKira);
  if (KIRA?.kunci === sumberKira()) gambarKira();
  else {
    $('#t-kira').textContent = 'Menghitung…';
    $('#meterai').hidden = true;
    tKira = setTimeout(hitungKira, 60);
  }
}
const kosongkanMeterai = () => Math.ceil(100 - (4.9e6 / S.modal) * 100);
function hitungKira() {
  const q = S.meterai && kenaMeterai() ? kosongkanMeterai() : 0;
  KIRA = {
    kunci: sumberKira(),
    hasil: SKENARIO.map(x => undiHari(Riset.hari.kini, S, x)),
    jumlah: [1, 2, 3, 4, 5].map(n => undiHari(HARI_SEMUA, { ...S, posisi: n })),
    hemat: q > S.kas && q <= 90 ? { kas: q, r: undiHari(Riset.hari.kini, { ...S, kas: q }) } : null
  };
  if (V.view === 'dana') gambarKira();
}
let GK = null;
function gambarKira() {
  const [wajar, separuh, haka] = KIRA.hasil,
    dari = x => `${nf(x / 10)} dari 10`;
  $('#t-kira').textContent = `Hari-hari sejak Oktober diundi ulang 1.000 kali dengan pembagian dana Anda. Hasil tengahnya ${rpT(wajar.tengah)}, dan ${dari(wajar.rugi)} bulan berakhir rugi. Kalau untungnya menyusut separuh, hasil tengahnya ${rpT(separuh.tengah)}, dan ${dari(separuh.rugi)} bulan rugi. ${haka.tengah <= 0 && wajar.tengah > 0 ? 'Tanpa lelang, selisih harganya memakan semua keunggulan itu.' : `Tanpa lelang, hasil tengahnya ${rpT(haka.tengah)}.`}`;
  const el = $('#g-kira'),
    W = el.clientWidth,
    T = el.clientHeight;
  if (W) {
    const sempit = W < 620,
      L = sempit ? 0 : 142,
      pad = 34,
      lo = Math.min(0, ...KIRA.hasil.map(r => r.p5)),
      hi = Math.max(0, ...KIRA.hasil.map(r => r.p95)),
      x = v => L + pad + ((v - lo) / (hi - lo || 1)) * (W - L - 2 * pad),
      baris = (T - 26) / 3,
      st = langkahRapi(hi - lo, sempit ? 4 : 7),
      pendek = v => (Math.abs(v) < st / 2 ? '0' : rpT(v).replace('Rp', '').replace(',0', ''));
    let g = '';
    for (let v = Math.ceil(lo / st) * st; v <= hi + st * 0.01; v += st) {
      const nol = Math.abs(v) < st / 2;
      g += `<path d="M${x(v).toFixed(1)} 0V${T - 24}" stroke="var(${nol ? '--redup' : '--garis'})"${nol ? ' stroke-width="1.5"' : ''}/><text x="${x(v).toFixed(1)}" y="${T - 6}" text-anchor="middle">${pendek(v)}</text>`;
    }
    KIRA.hasil.forEach((r, i) => {
      const y = i * baris + (sempit ? 56 : baris / 2 + 4),
        latar = 'paint-order:stroke;stroke:var(--bg);stroke-width:5px',
        c = r.tengah >= 0 ? '--hijau' : '--merah',
        t = (v, dy, a, tebal) => `<text x="${x(v).toFixed(1)}" y="${(y + dy).toFixed(1)}" text-anchor="${a}" style="fill:var(--ink)${tebal ? ';font-weight:800;font-size:15px' : ''};paint-order:stroke;stroke:var(--bg);stroke-width:4px">${rpT(v)}</text>`;
      g += sempit
        ? `<text x="0" y="${(y - 38).toFixed(1)}" style="fill:var(--ink);font-weight:800;font-size:15px;${latar}">${SKENARIO[i].nama}</text><text x="${W}" y="${(y - 38).toFixed(1)}" text-anchor="end" style="${latar}">rugi ${dari(r.rugi)}</text>`
        : `<text x="0" y="${(y + 1).toFixed(1)}" style="fill:var(--ink);font-weight:800;font-size:16px">${SKENARIO[i].nama}</text><text x="0" y="${(y + 18).toFixed(1)}">rugi ${dari(r.rugi)}</text>`;
      g += `<path d="M${x(r.p5).toFixed(1)} ${y}H${x(r.p95).toFixed(1)}" stroke="var(${c})" stroke-opacity=".32" stroke-width="12" stroke-linecap="round"/><path d="M${x(r.p25).toFixed(1)} ${y}H${x(r.p75).toFixed(1)}" stroke="var(${c})" stroke-width="12" stroke-linecap="round"/><circle cx="${x(r.tengah).toFixed(1)}" cy="${y}" r="8" fill="var(--ink)" stroke="var(--bg)" stroke-width="2.5"/>${t(r.p5, 26, 'middle')}${t(r.tengah, -14, 'middle', true)}${t(r.p95, 26, 'middle')}`;
    });
    el.setAttribute('viewBox', `0 0 ${W} ${T}`);
    el.setAttribute('aria-label', KIRA.hasil.map((r, i) => `${SKENARIO[i].nama}: hasil tengah ${rpT(r.tengah)}, 9 dari 10 kali di antara ${rpT(r.p5)} dan ${rpT(r.p95)}`).join('. '));
    el.innerHTML = g;
  }
  $('#l-eksekusi').innerHTML = SKENARIO.map(x => `<li><b>${x.nama}:</b> ${x.ket}.</li>`).join('');
  const jatuh = KIRA.jumlah[S.posisi - 1].turun10;
  $('#t-berhenti').innerHTML = `<b>Berhenti dulu kalau dana turun ke Rp${nf(S.modal * 0.9)}.</b> ${jatuh <= 20 ? `Selama aturannya masih bekerja, turun 10% dalam sebulan ${jatuh < 0.5 ? 'hampir tidak pernah terjadi' : `hanya terjadi ${nf(jatuh)} dari 100 kali undian`}. Jadi kalau sampai terjadi, cari penyebabnya: pasarnya berubah lagi, atau harga beli dan jual Anda terlalu jauh meleset.` : `Dengan ${S.posisi} saham, turun 10% dalam sebulan terjadi ${nf(jatuh)} dari 100 kali undian. Bagi ke lebih banyak saham supaya lebih jarang.`}`;
  // jumlah saham
  tulisHtml(
    $('#l-jumlah'),
    KIRA.jumlah
    .map((r, i) => {
      const n = i + 1;
      return `<tr${n === S.posisi ? ' class="ini"' : ''}><td><button type="button" data-posisi="${n}" aria-pressed="${n === S.posisi}">${n} saham</button></td><td>Rp${nf((S.modal * (1 - S.kas / 100)) / n)}</td><td>${nf(r.rugi)}%</td><td>${r.turun10 > 0 && r.turun10 < 1 ? '&lt;1' : nf(r.turun10)}%</td><td>−${nf(r.dd95)}%</td></tr>`;
    })
    .join('')
  );
  const satu = KIRA.jumlah[0],
    ini = KIRA.jumlah[S.posisi - 1];
  $('#t-jumlah').textContent = `Makin banyak saham, makin kecil pengaruh satu kejutan buruk. Kejutan seperti itu jarang, jadi tabel ini memakai semua hari sejak Desember 2024. ${S.posisi > 1 ? `Dibagi ke ${S.posisi} saham, peluang dana turun 10% dalam sebulan ${nf(ini.turun10)}%. Kalau hanya 1 saham, ${nf(satu.turun10)}%.` : `Dengan 1 saham, peluang dana turun 10% dalam sebulan ${nf(satu.turun10)}%. Dibagi ke 3 saham, tinggal ${nf(KIRA.jumlah[2].turun10)}%.`}`;
  // meterai: disarankan membatasi pemakaian hanya kalau hasilnya tidak jauh berkurang
  const h = KIRA.hemat,
    m = $('#meterai');
  m.hidden = !h || h.r.tengah < wajar.tengah * 0.85;
  if (!m.hidden)
    tulisHtml(m, `<h3>Bea meterai bisa dihindari</h3><p>Menjual saham kemarin dan membeli yang baru berarti putaran sekitar ${rp(putaran())} sehari. Di atas Rp10 juta, kena meterai Rp10.000. Kalau yang dipakai dibatasi Rp4,9 juta sehari, hasil tengah 20 hari ${h.r.tengah >= wajar.tengah ? 'naik' : 'turun sedikit'} dari ${rpT(wajar.tengah)} menjadi ${rpT(h.r.tengah)}, padahal uang yang berisiko lebih sedikit.</p><button type="button" class="utama" data-kas="${h.kas}">Batasi pemakaiannya</button>`);
}
// baris isian saham: kerangkanya hanya dibuat ulang kalau jumlahnya berubah, supaya ketikan tidak hilang
function gambarBagi() {
  const H = hitungBagi(),
    el = $('#l-bagi');
  if (el.children.length !== S.posisi || !el.children.length) {
    const m = (i, k, nama, mode, ph) => `<label>${nama}<input type="text" data-b="${i}" data-bk="${k}" inputmode="${mode}" placeholder="${ph}"${k === 'kode' ? ' class="huruf-besar" maxlength="8" autocapitalize="characters" spellcheck="false"' : ''}></label>`;
    el.innerHTML = Array.from({ length: S.posisi }, (_, i) => {
      const c = CONTOH_BAGI[i];
      return `<li><b class="no">${i + 1}</b>${m(i, 'kode', 'Kode', 'text', c.kode)}${m(i, 'kemarin', 'Penutupan kemarin', 'numeric', nf(c.kemarin))}${m(i, 'harga', 'Harga sekarang', 'numeric', nf(c.harga))}${m(i, 'tinggi', 'Tertinggi hari ini', 'numeric', nf(c.tinggi))}<div class="dapat" aria-live="polite"></div></li>`;
    }).join('');
  }
  [...el.children].forEach((li, i) => {
    const b = H.B[i],
      isi = V.bagi?.[i] || barisKosong();
    for (const e of li.querySelectorAll('input')) {
      if (document.activeElement === e) continue;
      const v = isi[e.dataset.bk];
      e.value = e.dataset.bk === 'kode' ? v : v ? nf(v) : '';
    }
    const [w, t, k] = b.nilai || ['', '', ''];
    tulisHtml(
      li.querySelector('.dapat'),
      b.nilai
      ? `<span class="tanda w-${w}">${t}</span><b>${b.lot ? `${nf(b.lot)} lot, limit ${nf(b.batas)}` : 'Tidak diberi dana'}</b><small>${k}${b.lot ? ` Paling banyak Rp${nf(b.rupiah)}.` : ''}</small>${b.lot && !H.contoh ? `<button type="button" data-tiket="${i}">Buat tiket</button>` : ''}`
      : '<small>Isi penutupan kemarin, harga sekarang, dan harga tertinggi hari ini.</small>'
    );
  });
  const { D } = H,
    kurang = S.posisi - H.dapat;
  $('#t-bagi').textContent = `${H.contoh ? 'Angka abu-abu ini contoh. Ketik saham Anda untuk menggantinya. ' : ''}Terpakai paling banyak Rp${nf(D.pakai)}, kas Rp${nf(D.sisa)}.${!H.contoh && kurang > 0 && H.dapat ? ` Jatah untuk ${kurang} saham lagi belum terpakai. Kalau tidak ada yang lolos, biarkan jadi kas.` : ''}`;
  $('#kosongkan').hidden = H.contoh;
  // gambar pembagian di pita
  const jatah = D.jatah,
    isi = H.contoh ? Array.from({ length: S.posisi }, (_, i) => [`Saham ${i + 1}`, jatah]) : H.B.map((b, i) => [b.kode || `Saham ${i + 1}`, b.lot ? b.rupiah : 0, b.lot ? `${nf(b.lot)} lot` : 'belum ada']),
    kas = H.contoh ? S.modal - D.boleh : D.sisa;
  $('#g-bagi').innerHTML = [...isi, ['Kas', kas], ['Scalping cepat', 0, 'rugi di riset']]
    .map(([n, v, k]) => `<li style="--isi:${((v / S.modal) * 100).toFixed(1)}%"><span>${aman(n)}</span><b>Rp${nf(v)}</b><small>${k || nf((v / S.modal) * 100) + '%'}</small></li>`)
    .join('');
}
function gambarRisiko(pakai, jatah) {
  const a = bersihRiset(),
    q = x => a[Math.floor(x * a.length)];
  $('#l-risiko').innerHTML = [
    ['Satu saham, hari yang buruk', '1 dari 20 transaksi', q(0.05), jatah],
    ['Satu saham, hari yang sangat buruk', '1 dari 100 transaksi', q(0.01), jatah],
    ['Satu saham, yang terburuk di riset', `dari ${nf(a.length)} transaksi`, a[0], jatah],
    ['Semua saham dibuka di ARB', 'dan bisa berlanjut keesokannya', -0.07 - (S.feeB + S.feeJ) / 100, pakai]
  ]
    .map(([n, k, r, d]) => `<tr><td>${n}<small>${k}</small></td><td>${nf(r * 100, 1)}%</td><td><b class="buruk">${kira(r * d)}</b></td></tr>`)
    .join('');
}
// kapan dana boleh ditambah: memakai catatan transaksi sendiri
const CUKUP = 200; // paling sedikit sebanyak ini, dan hasilnya juga harus meyakinkan (peluang kebetulan di bawah 5%)
const catatanTerbukti = (c = nilaiCatatan()) => c.n >= CUKUP && c.t >= 1.645;
function nilaiCatatan() {
  const T = JURNAL.tutup,
    n = T.length,
    total = T.reduce((a, t) => a + t.rp, 0),
    nilai = T.reduce((a, t) => a + t.beli * t.lot * Mesin.LOT, 0),
    sd = n > 1 ? Math.sqrt(T.reduce((a, t) => a + (t.rp - total / n) ** 2, 0) / (n - 1)) : 0;
  return { n, total, rata: nilai ? (total / nilai) * 100 : 0, menang: n ? (T.filter(t => t.rp > 0).length / n) * 100 : 0, t: sd > 0 ? total / n / (sd / Math.sqrt(n)) : 0 };
}
const danaTurun = c => c.n > 0 && c.total <= -0.1 * S.modal;
function gambarNaik() {
  const c = nilaiCatatan(),
    bulan = Math.max(1, Math.round(CUKUP / rataDibeli(S.posisi) / 20));
  $('#g-naik').style.width = Math.min(100, (c.n / CUKUP) * 100).toFixed(1) + '%';
  $('#t-naik').innerHTML = danaTurun(c)
    ? `<b>Catatan Anda turun ${rp(-c.total)}, sudah lewat 10% dari dana.</b> Jangan ditambah. Berhenti dulu dan periksa penyebabnya.`
    : c.n === 0
      ? `Belum ada transaksi yang tercatat. Catat tiap beli dan jual di Tiket order. Kandidatnya tidak muncul tiap hari, jadi ${CUKUP} transaksi baru tercapai dalam sekitar ${bulan} bulan.`
      : catatanTerbukti(c)
        ? `<b>${nf(c.n)} transaksi, rata-rata ${plus(c.rata, 2)}%.</b> Hasil sebagus ini kecil kemungkinannya kebetulan. Dana boleh dinaikkan, paling banyak dua kali lipat, lalu dinilai lagi.`
        : `<b>${nf(c.n)} dari ${CUKUP} transaksi, rata-rata ${plus(c.rata, 2)}%, total ${rpT(c.total)}.</b> ${c.n >= CUKUP ? 'Jumlahnya cukup, tetapi hasilnya belum meyakinkan. Tetap di dana sekarang.' : 'Belum cukup untuk dinilai. Tetap di dana sekarang.'}`;
}

// ==================== 4. tiket order ====================
// Tanpa isian sendiri: saham contoh memakai harga contoh, saham lain hanya mengisi kodenya.
// Harga dari data tidak dipakai karena bisa sudah berhari-hari.
function tiket() {
  if (V.tiket) return V.tiket;
  const x = aktif(),
    p = x.d.c[x.d.n - 1];
  if (polos() && !x.mentah) {
    const c = CONTOH_BAGI[0];
    return { ...c, papan: 'utama', contoh: true };
  }
  return x.mentah
    ? { kode: x.nama.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 8), kemarin: 0, harga: 0, papan: x.d.papan }
    : { kode: x.nama, kemarin: p, harga: p + (S.caraBeli === 'antre' ? 0 : x.d.f), papan: x.d.papan, contoh: true };
}
// hasil uji saham di tiket dengan setelan sekarang: [sudah terbukti, kalimat, ringkasan]
function ujiTiket(t) {
  const x = t.contoh ? aktif() : DATA.find(y => y.mentah && y.nama.toUpperCase() === t.kode);
  if (!x) return [false, `${t.kode || 'Saham ini'} belum pernah diuji di sini.`, null];
  const r = x === aktif() ? R : Mesin.ringkas(Mesin.uji(x.d, S)),
    a = `Hasil uji ${x.nama}`;
  if (!r.n) return [false, `Sinyalnya belum pernah muncul di data ${x.nama}.`, r];
  if (r.n < 30) return [false, `${a} baru ${r.n} transaksi, belum bisa dinilai.`, r];
  if (r.bersih <= 0) return [false, `${a} masih rugi ${nf(-r.persen, 1)}%.`, r];
  return r.p > 0.05 ? [false, `${a} untung ${nf(r.persen, 1)}%, tapi belum meyakinkan.`, r] : [true, `${a} untung ${nf(r.persen, 1)}% setelah biaya.`, r];
}
function hitungTiket() {
  const t = tiket(),
    w = kini(),
    o = { ...t, w };
  if (!(t.kemarin > 0 && t.harga > 0) || t.papan === 'khusus') return o;
  const f = Mesin.fraksi(t.kemarin),
    [atas, bawah] = Mesin.batas(t.kemarin, w.d, f, t.papan),
    fb = S.feeB / 100,
    fj = S.feeJ / 100,
    p = t.harga,
    [sl, tp] = Mesin.level(p, f, S),
    im = Mesin.impas(p - Mesin.slipBeli(S) * f, f, S);
  if (polos()) {
    // lot dari Atur dana dipakai kalau tiketnya dibuat dari sana
    const batas = batasBeli(t),
      satu = batas * Mesin.LOT * (1 + fb),
      jatah = (S.modal * Mesin.porsiDari(S)) / 100,
      lot = t.lot || Math.floor(jatah / satu + 1e-9);
    return Object.assign(o, { ada: true, f, atas, bawah, im, lot, batas, nilai: satu * lot, jatah });
  }
  const rugi = p * (1 + fb) - Math.max(sl - Mesin.slipJual(S) * f, 0) * (1 - fj),
    untung = tp * (1 - fj) - p * (1 + fb),
    lot = Math.max(0, Math.floor(Math.min((S.modal * S.risiko) / 100 / rugi, (S.modal * S.porsi) / 100 / (p * (1 + fb))) / Mesin.LOT + 1e-9)),
    q = lot * Mesin.LOT;
  return Object.assign(o, { ada: true, f, atas, bawah, sl, tp, im, lot, rugi: rugi * q, untung: untung * q, nilai: p * q, impas: p + im.tick * f, pas: Math.abs(p / f - Math.round(p / f)) < 1e-9 });
}
function hariIni() {
  muatHari();
  const h = HARI.hasil,
    nilai = h.reduce((a, x) => a + x.nilai, 0),
    meterai = S.meterai && nilai > Mesin.METERAI.batas ? Mesin.METERAI.tarif : 0,
    total = h.reduce((a, x) => a + x.rp, 0) - meterai,
    batas = (S.modal * S.rugiHari) / 100;
  let rentet = 0;
  for (const x of h) rentet = x.rp > 0 ? 0 : rentet + 1;
  const henti = S.rugiHari > 0 && total <= -batas ? `Rugi hari ini sudah ${rp(-total)}, sedangkan batas Anda ${rp(batas)}.` : S.rentet > 0 && rentet >= S.rentet ? `Sudah rugi ${rentet} kali berturut-turut.` : h.length >= S.maksHari ? `Sudah ${h.length} transaksi, sesuai batas harian Anda.` : '';
  return { h, total, meterai, rentet, batas, henti };
}
// Kapan saham yang dibeli di tanggal d dijual: pra-pembukaan hari bursa berikutnya, melompati akhir pekan dan libur
const hariJual = d => {
  const b = Mesin.bursaBerikut(d);
  return { ...b, nama: `${HARIAN[b.w]} ${tgl(b.tgl)}` };
};
const rencanaJual = d => {
  const j = hariJual(d);
  return `Jualnya ${j.nama} pukul ${LELANG.jual}, di pra-pembukaan.${j.jeda > 1 ? ` Bursa libur di antaranya, jadi sahamnya dibawa ${j.jeda} malam.` : ''}`;
};
function putusanSore(o) {
  const { w } = o,
    c = nilaiCatatan();
  if (danaTurun(c)) return ['merah', 'Berhenti dulu', `Catatan Anda turun ${rp(-c.total)}, sudah lewat 10% dari dana. Periksa dulu penyebabnya sebelum membeli lagi.`];
  if (!o.ada && o.papan === 'utama') return ['kuning', 'Isi harga dulu', 'Isi penutupan kemarin, harga sekarang, dan harga tertinggi hari ini. Pakai saham yang keluar dari Screener Anda.'];
  const [warna, tanda, ket] = syaratSore(o);
  if (warna === 'merah')
    return [
      'merah',
      { 'Tidak bisa': 'Jangan: papannya tidak cocok', 'Cek harganya': 'Cek harganya dulu', 'Sudah ARA': 'Jangan: sudah di ARA', 'Tick mahal': 'Jangan: tick-nya terlalu mahal', 'Harga tinggi': 'Jangan: harganya terlalu tinggi', 'Menempel di puncak': 'Belum: masih menempel di puncak' }[tanda] || `Jangan: ${tanda.toLowerCase()}`,
      ket
    ];
  if (!o.lot) return ['merah', 'Jatahnya tidak cukup untuk 1 lot', `1 lot butuh Rp${nf(o.batas * Mesin.LOT)}, sedangkan jatah tiap saham Rp${nf(o.jatah)}. Cari harga yang lebih rendah, atau ubah pembagiannya di Atur dana.`];
  if (warna === 'kuning') return ['kuning', 'Isi harga tertingginya', ket];
  const bursa = Mesin.adaBursa(w.d, w.w),
    rencana = `${nf(o.lot)}\u00a0lot, limit\u00a0${nf(o.batas)}`,
    [buka, tutup] = LELANG.beli;
  if (!bursa) return ['kuning', 'Bursa tutup hari ini', `${ket} Hitung lagi ${hariJual(w.d).nama} sekitar pukul 15.40 dengan harga hari itu. Dengan harga ini, rencananya ${rencana}.`];
  if (w.m < buka - 20) return ['kuning', 'Belum jamnya', `${ket} Cek lagi sekitar pukul 15.40, karena kenaikannya bisa hilang. Rencananya ${rencana}.`];
  if (w.m >= tutup) return ['kuning', 'Sudah lewat jam belinya', `Mulai 15.56 order tidak bisa diubah atau dibatalkan. Kalau order Anda dapat, catat harga belinya di bawah. ${rencanaJual(w.d)}`];
  const rugi = `Sejak Oktober, ${100 - Riset.strategi.sore.kini.menang} dari 100 transaksi seperti ini rugi.`;
  if (w.m < buka) return ['kuning', `Siapkan ${rencana}`, `${ket} Pasang pukul 15.50 sampai 15.55, saat pra-penutupan. ${rencanaJual(w.d)} ${rugi}`];
  return [catatanTerbukti(c) ? 'hijau' : 'kuning', `Pasang beli ${rencana}`, `${ket} Pasang sebelum 15.56. ${rencanaJual(w.d)} ${rugi}`];
}
function putusanTiket(o, H, [terbukti, hasilUji]) {
  if (polos()) return putusanSore(o);
  const { w } = o;
  if (H.henti) return ['merah', 'Berhenti hari ini', `${H.henti} Batas ini Anda buat saat kepala dingin. Besok mulai lagi dari nol.`];
  if (o.papan === 'khusus') return ['merah', 'Jangan: saham lelang berkala', 'Papan Pemantauan Khusus hanya bertransaksi beberapa kali sehari. Anda tidak bisa keluar cepat saat harga berbalik.'];
  if (!o.ada) return ['kuning', 'Isi harga dulu', `Isi penutupan kemarin dan harga ${S.caraBeli === 'antre' ? 'bid' : 'offer'} sekarang. Fraksi, ARA, dan ARB mengikuti penutupan kemarin.`];
  if (o.harga > o.atas || o.harga < o.bawah) return ['merah', 'Harganya di luar batas hari ini', `Dengan penutupan ${nf(o.kemarin)}, harga hari ini hanya bisa ${nf(o.bawah)} sampai ${nf(o.atas)}. Cek lagi angkanya.`];
  if (!o.pas) return ['merah', 'Harganya tidak sesuai fraksi', `Fraksi saham ini Rp${o.f}, jadi harga harus kelipatan ${o.f}. Yang terdekat ${nf(Math.round(o.harga / o.f) * o.f)}.`];
  if (o.harga >= o.atas) return ['merah', 'Jangan: sudah di ARA', 'Tidak ada ruang naik lagi hari ini, dan belum tentu dapat barang.'];
  if (o.tp > o.atas) return ['merah', 'Jangan: target di atas ARA', `ARA hari ini ${nf(o.atas)}, target Anda ${nf(o.tp)}. Target itu tidak mungkin kena hari ini.`];
  if (o.sl < o.bawah) return ['merah', 'Jangan: terlalu dekat dengan ARB', `ARB hari ini ${nf(o.bawah)}, sedangkan stop Anda ${nf(o.sl)}. Kalau turun sampai terkunci, Anda tidak bisa keluar.`];
  if (o.im.menang === null) return ['merah', 'Jangan: target terlalu dekat', `Kena target pun tetap rugi karena fee. Targetnya minimal ${nf(o.impas + o.f)}.`];
  if (!o.lot) return ['merah', 'Modalnya tidak cukup untuk 1 lot', `Dengan risiko ${ang(S.risiko)}% dan batas beli ${ang(S.porsi)}% dari ${rp(S.modal)}, saham ini terlalu mahal. Cari harga yang lebih rendah.`];
  const ss = Mesin.sesiHari(w.w),
    bursa = Mesin.adaBursa(w.d, w.w),
    boleh = bursa && (gaya() === 'inap' ? w.m >= S.jamSore && w.m < ss[1][1] : ss.some(([a, b], i) => (i ? S.s2 : S.s1) && w.m >= Math.max(a, i ? S.a2 : S.a1) && w.m <= Math.min(b - 1, i ? S.b2 : S.b1)) && w.m < S.jamTutup),
    sampai = { cepat: `paling lama ${nf(S.tahan)} menit`, harian: `sampai pukul ${jam(S.jamTutup)}`, inap: `paling lambat pukul ${jam(S.jamPagi)} di hari bursa berikutnya` }[gaya()],
    isi = `Pasang jual di ${nf(o.tp)} begitu barangnya dapat. Keluar tanpa menawar kalau menyentuh ${nf(o.sl)}. Tahan ${sampai}.`;
  if (!boleh) return ['kuning', bursa ? 'Di luar jam beli Anda' : 'Bursa tutup hari ini', `${bursa ? `Sekarang pukul ${jam(w.m)} WIB.` : 'Tidak ada perdagangan hari ini.'} Jam beli Anda: ${gaya() === 'inap' ? `mulai pukul ${jam(S.jamSore)}` : teksJendela()}. Rencananya: ${nf(o.lot)} lot di ${nf(o.harga)}.`];
  // satu saham yang untung belum cukup kalau strateginya rugi di ratusan saham lain
  const u = Riset.strategi[S.strategi].kini.bersih,
    yakin = terbukti && u > 0;
  return [yakin ? 'hijau' : 'kuning', `${S.caraBeli === 'antre' ? 'Antre' : 'Beli'} ${nf(o.lot)} lot di ${nf(o.harga)}`, `${yakin ? '' : 'Hati-hati. '}${hasilUji} ${u < 0 ? `Sejak Oktober, strategi ini rugi rata-rata ${nf(-u, 2)}% per transaksi. ` : ''}${isi}`];
}
function gambarTiket() {
  const o = hitungTiket(),
    H = hariIni(),
    ps = polos(),
    diuji = ps ? [true, '', null] : ujiTiket(o),
    [w, j, t] = putusanTiket(o, H, diuji),
    st = Mesin.strategi(S.strategi);
  $('#pt').className = 'pita w-' + w;
  $('#pt-asal').textContent = `${o.kode || 'Tanpa kode'}, ${PAPAN[o.papan]}. ${st.nama}.`;
  $('#pt-contoh').hidden = !o.contoh;
  $('#pt-aturan').hidden = o.w.d <= Mesin.BERLAKU;
  $('#pt-judul').textContent = j;
  $('#pt-teks').textContent = t;
  mini(w, j);
  // isian tidak ditimpa saat sedang diketik
  const tulis = (id, v) => document.activeElement !== $(id) && ($(id).value = v);
  tulis('#t-kode', o.contoh ? '' : o.kode);
  tulis('#t-kemarin', o.kemarin ? nf(o.kemarin) : '');
  tulis('#t-harga', o.harga ? nf(o.harga) : '');
  tulis('#t-papan', o.papan);
  tulis('#t-tinggi', o.tinggi ? nf(o.tinggi) : '');
  $('#t-kode').placeholder = ps && o.contoh ? o.kode : 'BBCA';
  $('#w-tinggi').hidden = !ps;
  $('#w-cara').hidden = ps;
  $('#tiket-cepat').hidden = ps;
  $('#tiket-sore').hidden = !ps;
  $('#lb-harga').textContent = ps ? 'Harga sekarang' : S.caraBeli === 'antre' ? 'Harga bid sekarang' : 'Harga offer sekarang';
  if (o.ada) {
    const tk = p => `${plus(Math.round((p - o.harga) / o.f))} tick`,
      baris = [
        [o.atas, 'ARA', `${plus((o.atas / o.kemarin - 1) * 100, 1)}%`, 'batas'],
        ...(ps
          ? [
              ...(o.tinggi > o.harga ? [[o.tinggi, 'Tertinggi', 'hari ini', '']] : []),
              ...(o.batas > o.harga ? [[o.batas, 'Limit beli', `${nf(o.lot)} lot, ${tk(o.batas)}`, 'inti']] : []),
              [o.harga, 'Sekarang', `${plus((o.harga / o.kemarin - 1) * 100, 1)}%${o.batas > o.harga ? '' : ', limit beli'}`, 'inti'],
              [o.kemarin, 'Kemarin', 'penutupan', '']
            ]
          : [
              [o.tp, 'Target', `${tk(o.tp)}, ${rpT(o.untung)}`, 'inti'],
              [o.impas, 'Impas', tk(o.impas), ''],
              [o.harga, S.caraBeli === 'antre' ? 'Antre' : 'Beli', `${nf(o.lot)} lot`, 'inti'],
              [o.sl, 'Stop', `${tk(o.sl)}, ${rp(-o.rugi)}`, 'inti']
            ]),
        [o.bawah, 'ARB', `${plus((o.bawah / o.kemarin - 1) * 100, 1)}%`, 'batas']
      ].sort((a, b) => b[0] - a[0]);
    $('#tangga').innerHTML = baris.map(([p, n, k, c]) => `<li class="${c}"><span>${n}</span><b>${nf(p)}</b><small>${k}</small></li>`).join('');
  } else $('#tangga').innerHTML = '';
  $('#pt-angka').innerHTML = !o.ada
    ? ''
    : ps
      ? kotakAngka([
          ['Nilai beli', `Rp${nf(o.nilai)}`, `paling banyak, ${nf((o.nilai / S.modal) * 100)}% dari dana`],
          ['Impas besok', `naik ${o.im.tick} tick`, 'dari harga beli, karena fee'],
          // angka riset hanya berlaku untuk saham yang memenuhi syaratnya
          ...(w === 'merah'
            ? []
            : [
                ['Rata-rata hasil', kira((rataRiset() / 100) * o.nilai), `${plus(rataRiset(), 2)}% sejak Oktober`],
                ['Hari yang buruk', kira(kuantilRiset(0.05) * o.nilai), '1 dari 20 transaksi']
              ]),
          ['1 tick', `Rp${o.f}`, `${nf((o.f / o.harga) * 100, 2)}% dari harga`, 'lebar-saja']
        ])
      : kotakAngka([
        ['Nilai beli', rp(o.nilai), `${nf((o.nilai / S.modal) * 100)}% dari modal`],
        ['Rugi kalau kena stop', rp(o.rugi), `${nf((o.rugi / S.modal) * 100, 1)}% dari modal, sudah dengan biaya`, 'lebar-saja'],
        ['Untung kalau kena target', rp(o.untung), 'sudah dipotong biaya', 'lebar-saja'],
        ['Butuh menang', o.im.menang === null ? 'mustahil' : nf(o.im.menang) + '%', diuji[2]?.n ? `hasil uji ${nf(diuji[2].win)}% dari ${diuji[2].n} transaksi` : 'belum ada hasil uji'],
        ['1 tick', `Rp${o.f}`, `${nf((o.f / o.harga) * 100, 2)}% dari harga`, 'lebar-saja']
      ]);
  const unit = S.satuan === 'persen' ? '%' : ' tick';
  $('#t-setelan').innerHTML = ps ? `Dana ${juta(S.modal)} dibagi ke ${S.posisi} saham. <a href="#dana">Ubah pembagian</a>` : `Target ${ang(S.tp)}${unit}, stop ${ang(S.sl)}${unit}, risiko ${ang(S.risiko)}% dari ${rp(S.modal)}. <a href="#uji">Ubah setelan</a>`;
  $('#t-sinyal').textContent = `Sinyal ${st.nama} sudah muncul di bar ${aktif().d.menit} menit yang selesai: ${singkatan()}.`;
  if (ps) return gambarJurnal(o);
  // hasil hari ini
  const meter = (n, v, p, ket) => `<div><span>${n}</span><b>${v}</b><span class="meter${p >= 1 ? ' bahaya' : ''}"><span><i style="width:${Math.min(100, Math.max(0, p * 100)).toFixed(0)}%"></i></span></span><small class="redup">${ket}</small></div>`;
  $('#t-hari').textContent = H.h.length ? `Total ${rpT(H.total)} dari ${H.h.length} transaksi${H.meterai ? ', sudah dikurangi bea meterai Rp10.000' : ''}.` : 'Catat setiap transaksi begitu selesai. Aplikasi menyuruh berhenti saat salah satu batas tercapai.';
  $('#g-sisa').innerHTML = [
    S.rugiHari > 0 ? meter('Rugi hari ini', rp(Math.max(0, -H.total)), -H.total / H.batas, `batas ${rp(H.batas)}`) : '',
    meter('Transaksi', nf(H.h.length), H.h.length / S.maksHari, `batas ${S.maksHari} sehari`),
    S.rentet > 0 ? meter('Rugi beruntun', nf(H.rentet), H.rentet / S.rentet, `batas ${S.rentet} kali`) : ''
  ].join('');
  const mati = !o.ada || !o.lot || o.contoh || H.henti ? ' disabled' : '';
  tulisHtml($('#g-catat'), `<button type="button" class="jadi" data-a="kenaTarget"${mati}>Kena target<small>${o.ada ? rpT(o.untung) : ''}</small></button><button type="button" class="aksen" data-a="kenaStop"${mati}>Kena stop<small>${o.ada ? rp(-o.rugi) : ''}</small></button><button type="button" data-a="hasilLain"${H.henti ? ' disabled' : ''}>Hasil lain<small>isi sendiri</small></button>`);
  if (H.henti) $('#lain').hidden = true;
  $('#l-hasil').innerHTML = H.h.map((x, i) => `<li><span class="redup">${jam(x.m)}</span><span>${aman(x.kode || 'Tanpa kode')}</span><b class="${warna(x.rp)}">${rpT(x.rp)}</b><button type="button" class="hapus" data-batal="${i}" aria-label="Hapus catatan ${jam(x.m)}">×</button></li>`).join('');
}
// posisi yang dibawa semalam dan catatan yang sudah dijual
const hasilJual = (p, jual) => p.lot * Mesin.LOT * (jual * (1 - S.feeJ / 100) - p.beli * (1 + S.feeB / 100));
function gambarJurnal(o) {
  const mati = !o.ada || !o.lot || o.contoh || syaratSore(o)[0] === 'merah' ? ' disabled' : '';
  tulisHtml($('#g-beli'), `<input type="text" inputmode="numeric" id="t-beli" placeholder="Harga beli" aria-label="Harga beli Anda"${mati}><button type="button" class="utama" data-a="sudahBeli"${mati}>Simpan pembelian${mati ? '' : ` ${nf(o.lot)} lot`}</button>`);
  const el = $('#l-buka'),
    kunci = JURNAL.buka.map(p => p.id).join();
  if (el.dataset.kunci !== kunci) {
    el.dataset.kunci = kunci;
    el.innerHTML = JURNAL.buka.map(p => `<li><span><b>${aman(p.kode || 'Tanpa kode')}</b><small>${nf(p.lot)} lot di ${nf(p.beli)}. Dibeli ${tgl(p.tgl)}, jual ${hariJual(p.tgl).nama}</small></span><input type="text" inputmode="numeric" data-jual="${aman(p.id)}" placeholder="Harga jual" aria-label="Harga jual ${aman(p.kode)}"><button type="button" class="utama" data-terjual="${aman(p.id)}">Simpan</button><button type="button" class="hapus" data-buang="${aman(p.id)}" aria-label="Hapus posisi ${aman(p.kode)}">×</button></li>`).join('');
  }
  $('#t-buka').textContent = JURNAL.buka.length ? 'Begitu terjual, isi harganya. Hasilnya dihitung setelah fee.' : 'Setelah pukul 16.00, isi harga beli dari aplikasi sekuritas Anda. Posisinya lalu muncul di sini, supaya besok pagi tidak lupa dijual.';
  const c = nilaiCatatan();
  $('#t-jurnal').innerHTML = c.n ? `<b>${nf(c.n)} transaksi, total ${rpT(c.total)}.</b> Rata-rata ${plus(c.rata, 2)}% per transaksi, menang ${nf(c.menang)}%. Sejak Oktober, rata-rata di riset ${plus(rataRiset(), 2)}%. Belum termasuk bea meterai.` : 'Hasil jual yang Anda simpan terkumpul di sini, dan dipakai Atur dana untuk menilai kapan dana boleh ditambah.';
  $('#l-tutup').innerHTML = [...JURNAL.tutup].reverse().slice(0, V.tampil)
    .map(x => `<li><span class="redup">${tgl(x.tglJual)}</span><span>${aman(x.kode || 'Tanpa kode')}<small>${nf(x.beli)} ke ${nf(x.jual)}, ${nf(x.lot)} lot</small></span><b class="${warna(x.rp)}">${rpT(x.rp)}</b><button type="button" class="hapus" data-hapusjurnal="${aman(x.id)}" aria-label="Hapus catatan ${aman(x.kode)} ${tgl(x.tglJual)}">×</button></li>`)
    .join('');
  $('#lagi-jurnal').hidden = JURNAL.tutup.length <= V.tampil;
}
function catat(nominal, nilai) {
  const t = tiket();
  muatHari();
  HARI.hasil.push({ m: kini().m, kode: t.contoh ? '' : t.kode, rp: Math.round(nominal), nilai: Math.round(nilai) });
  simpanHari();
  gambarTiket();
}

// ---------- memasukkan data ----------
const galat = t => {
  const e = $('#galat');
  e.textContent = t || '';
  e.hidden = !t;
  if (t) e.scrollIntoView({ block: 'nearest' });
};
function tautan() {
  const k = $('#i-kode').value.trim().toUpperCase().replace(/\.JK$/, '').replace(/[^A-Z0-9-]/g, ''),
    [a, b] = $('#i-jarak').value.split(','),
    e = $('#i-tautan');
  e.href = `https://query1.finance.yahoo.com/v8/finance/chart/${k || 'BBCA'}.JK?interval=${a}&range=${b}`;
  e.textContent = `Buka data ${k || 'BBCA'}`;
}
// -> pesan singkat; melempar galat kalau tidak ada yang bisa dipakai
function masukkan(teks, namaBerkas, lot) {
  const hasil = [],
    gagal = [];
  for (const x of Mesin.bacaTeks(teks, namaBerkas)) {
    try {
      const mentah = lot ? x.mentah.map(r => [...r.slice(0, 5), r[5] * 100]) : x.mentah,
        d = Mesin.rapikan(mentah, x),
        bersih = mentah.filter(r => Number.isFinite(r[0]) && r[1] > 0 && r[4] > 0).map(r => [...r.slice(0, 5), r[5] > 0 ? r[5] : 0]);
      const lama = DATA.find(y => y.mentah && y.nama === d.nama && y.d.menit === d.menit);
      if (lama) {
        // data baru menimpa menit yang sama, karena bar terakhir yang lama bisa belum selesai
        const m = new Map(lama.mentah.map(r => [r[0], r]));
        for (const r of bersih) m.set(r[0], r);
        const semua = [...m.values()].sort((p, q) => p[0] - q[0]);
        if (!(lama.ref0 > 0) || bersih[0][0] < lama.mentah[0][0]) lama.ref0 = x.ref0;
        lama.mentah = semua;
        lama.d = Mesin.rapikan(semua, { ...x, ref0: lama.ref0, papan: V.papan[lama.id] });
        hasil.push(`${d.nama} digabung, sekarang ${lama.d.H.length} hari`);
        V.data = lama.id;
      } else {
        const id = 'u' + Date.now().toString(36) + hasil.length;
        DATA.push({ id, nama: d.nama, mentah: bersih, ref0: x.ref0, d });
        hasil.push(`${d.nama} masuk, ${d.H.length} hari`);
        V.data = id;
      }
    } catch (e) {
      gagal.push(`${x.nama}: ${e.message}`);
    }
  }
  if (!hasil.length) throw new Error(gagal[0] || 'Datanya tidak bisa dibaca.');
  return hasil.length > 3 ? `${hasil.length} saham masuk` : hasil.join('. ');
}
function gantiSaham(id) {
  V.data = id;
  V.tgl = null;
  V.tampil = 15;
  V.tiket = null;
  for (const e of $$('[name=data]')) e.checked = e.value === id;
}
function selesaiImpor(pesan) {
  const tersimpan = simpanData();
  gantiSaham(V.data);
  $('#i-tempel').value = '';
  $('#i-berkas').value = '';
  $('#impor').close();
  gambarDaftar();
  hitung();
  scrollTo({ top: 0 });
  roti(pesan + (tersimpan ? '.' : '. Datanya terlalu besar untuk disimpan, jadi hilang kalau halaman ditutup.'));
}
function dariTeks(teks) {
  galat('');
  try {
    selesaiImpor(masukkan(teks, 'Data tempel', false));
  } catch (e) {
    galat(e.message);
  }
}
async function dariBerkas(daftar) {
  galat('');
  const pesan = [];
  let salah = '';
  for (const f of daftar) {
    try {
      pesan.push(masukkan(await f.text(), f.name, $('#i-lot').checked));
    } catch (e) {
      salah = `${f.name}: ${e.message}`;
    }
  }
  if (pesan.length) selesaiImpor(pesan.length > 3 ? `${pesan.length} berkas masuk` : pesan.join('. '));
  if (salah) pesan.length ? roti(salah) : galat(salah);
}

// ---------- tindakan ----------
const gulirKe = s => $(s).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' });
function keHari(t) {
  V.tgl = t;
  gambarHari();
  simpan();
}
function ubah(k, v, tulisUlang = true) {
  const m = medan(k);
  v = bulat(Math.min(m.maks, Math.max(m.min, v)));
  m.tulis(v);
  const e = document.getElementById('f-' + k.replace(/:/g, '-'));
  if (e) {
    e.removeAttribute('aria-invalid');
    if (tulisUlang) e.value = v;
  }
  hitungNanti();
}
const tiketKosong = () => ({ kode: '', kemarin: 0, harga: 0, tinggi: 0, papan: 'utama', lot: 0 });
const AKSI = {
  impor() {
    galat('');
    tautan();
    $('#impor').showModal();
  },
  tutup: () => $('#impor').close(),
  awal() {
    S = structuredClone(Mesin.AWAL);
    V.gx = 'tp';
    V.gy = 'sl';
    gambarIsian();
    hitung();
    roti('Setelan kembali seperti awal.');
  },
  mundur: () => keHari(aktif().d.H[noHari() - 1].tgl),
  maju: () => keHari(aktif().d.H[noHari() + 1].tgl),
  terbaik: () => keHari(aktif().d.H[U.harian.reduce((a, b) => (b.bersih > a.bersih ? b : a)).x].tgl),
  terburuk: () => keHari(aktif().d.H[U.harian.reduce((a, b) => (b.bersih < a.bersih ? b : a)).x].tgl),
  lagi() {
    V.tampil += 25;
    gambarTrx();
  },
  unduh,
  pakai() {
    const c = PETA.pilih;
    medan(V.gx).tulis(c.a);
    medan(V.gy).tulis(c.b);
    gambarIsian();
    hitung();
    roti('Setelan dipakai.');
  },
  kenaTarget() {
    const o = hitungTiket();
    catat(o.untung, o.nilai + o.tp * o.lot * Mesin.LOT);
  },
  kenaStop() {
    const o = hitungTiket();
    catat(-o.rugi, o.nilai + o.sl * o.lot * Mesin.LOT);
  },
  hasilLain() {
    $('#lain').hidden = false;
    $('#t-lain').focus();
  },
  kosongkan() {
    V.bagi = null;
    hitungNanti();
  },
  sudahBeli() {
    const o = hitungTiket(),
      e = $('#t-beli'),
      beli = Mesin.angka(e.value);
    if (!(beli > 0)) {
      e.focus();
      return roti('Isi harga belinya dulu.');
    }
    if (beli > o.atas || beli < o.bawah) return roti(`Harga beli ${nf(beli)} di luar batas hari ini, ${nf(o.bawah)} sampai ${nf(o.atas)}. Cek lagi angkanya.`);
    JURNAL.buka.push({ id: 'p' + Date.now().toString(36), kode: o.kode, lot: o.lot, beli, tgl: kini().d });
    simpanJurnal();
    V.tiket = tiketKosong();
    e.value = '';
    gambarTiket();
    simpan();
    roti(`${o.kode || 'Posisi'} tercatat. Jual ${hariJual(kini().d).nama} pukul ${LELANG.jual}.`);
  },
  lagiJurnal() {
    V.tampil += 25;
    gambarTiket();
  }
};
// menyimpan harga jual satu posisi semalam
function terjual(id) {
  const p = JURNAL.buka.find(x => x.id === id),
    e = $(`[data-jual="${CSS.escape(id)}"]`),
    jual = Mesin.angka(e.value);
  if (!(jual > 0)) {
    e.focus();
    return roti('Isi harga jualnya dulu.');
  }
  // salah ketik satu nol akan merusak rata-rata, jadi harga yang mustahil ditolak
  if (jual > p.beli * 1.6 || jual < p.beli * 0.5) return roti(`Harga jual ${nf(jual)} terlalu jauh dari harga beli ${nf(p.beli)}. Cek lagi angkanya.`);
  const rupiah = Math.round(hasilJual(p, jual));
  JURNAL.buka = JURNAL.buka.filter(x => x !== p);
  JURNAL.tutup.push({ ...p, jual, tglJual: kini().d, rp: rupiah });
  simpanJurnal();
  gambarTiket();
  roti(`${p.kode || 'Posisi'} terjual, ${rpT(rupiah)} setelah fee.`);
}
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) {
    if (e.target.id === 'impor') e.target.close();
    const r = e.target.closest('[data-pilih]');
    if (r && !e.target.closest('label,input')) $('#s-' + CSS.escape(r.dataset.pilih)).click();
    return;
  }
  const s = b.dataset;
  if (s.a) AKSI[s.a]();
  else if (s.l) {
    const m = medan(s.l),
      v = m.baca();
    // langkah bulat: 12 menit + 5 menjadi 15, bukan 17
    ubah(s.l, +s.n > 0 ? Math.floor(v / m.langkah + 1 + 1e-9) * m.langkah : Math.ceil(v / m.langkah - 1 - 1e-9) * m.langkah);
  } else if (s.cara && s.cara !== S.caraBeli) {
    S.caraBeli = s.cara;
    gambarIsian();
    hitung();
  } else if (s.satuan && s.satuan !== S.satuan) {
    const d = aktif().d,
      p = (d.f / d.c[d.n - 1]) * 100;
    for (const k of ['tp', 'sl', 'trail']) S[k] = s.satuan === 'persen' ? Math.round(S[k] * p * 10) / 10 : Math.round(S[k] / p);
    S.satuan = s.satuan;
    for (const k of ['tp', 'sl', 'trail']) {
      const m = medan(k);
      m.tulis(Math.min(m.maks, Math.max(m.min, m.baca())));
    }
    gambarIsian();
    hitung();
  } else if (s.hapus) {
    const x = DATA.find(y => y.id === s.hapus);
    DATA = DATA.filter(y => y !== x);
    delete V.papan[x.id];
    if (V.data === x.id) gantiSaham('c1');
    simpanData();
    gambarDaftar();
    hitung();
    roti(`${x.nama} dihapus.`);
  } else if (s.posisi) ubah('posisi', +s.posisi);
  else if (s.kas) ubah('kas', +s.kas);
  else if (s.dana) ubah('modal', +s.dana / 1e6);
  else if (s.tiket) {
    const b = hitungBagi().B[+s.tiket];
    if (!polos()) {
      S.strategi = 'sore'; // pembagian dana ini dibuat untuk Sore kuat
      gambarIsian();
      hitungNanti();
    }
    V.tiket = { kode: b.kode, kemarin: b.kemarin, harga: b.harga, tinggi: b.tinggi || 0, papan: 'utama', lot: b.lot };
    location.hash = '#tiket';
  } else if (s.terjual) terjual(s.terjual);
  else if (s.buang) {
    JURNAL.buka = JURNAL.buka.filter(x => x.id !== s.buang);
    simpanJurnal();
    gambarTiket();
  } else if (s.hapusjurnal) {
    JURNAL.tutup = JURNAL.tutup.filter(x => x.id !== s.hapusjurnal);
    simpanJurnal();
    gambarTiket();
  } else if (s.batal) {
    HARI.hasil.splice(+s.batal, 1);
    simpanHari();
    gambarTiket();
  } else if (s.sel) rinci(PETA.sel[+s.sel]);
  else if (s.saring) {
    V.saring = s.saring;
    V.tampil = 15;
    gambarTrx();
    simpan();
  } else if (s.hari) {
    keHari(s.hari);
    gulirKe('#s-hari');
  }
});
$('#setelan').addEventListener('submit', e => e.preventDefault());
$('#setelan').addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.k) {
    const m = medan(t.dataset.k),
      v = t.valueAsNumber;
    if (Number.isFinite(v) && v >= m.min && v <= m.maks) ubah(t.dataset.k, v, false);
    else t.setAttribute('aria-invalid', 'true');
  } else if (t.type === 'time') {
    const m = t.value.match(/^(\d\d):(\d\d)/);
    if (m) {
      S[t.id.slice(2)] = +m[1] * 60 + +m[2];
      hitungNanti();
    }
  } else if (t.type === 'checkbox') {
    S[t.id.slice(2)] = t.checked;
    if (['saringNaik', 's1', 's2'].includes(t.id.slice(2))) gambarIsian();
    hitungNanti();
  } else if (t.name === 'data') {
    gantiSaham(t.value);
    hitungNanti();
  } else if (t.name === 'strategi') {
    S.strategi = t.value;
    gambarIsian();
    hitungNanti();
  }
});
$('#setelan').addEventListener('change', e => {
  const k = e.target.dataset.k;
  if (k && e.target.getAttribute('aria-invalid')) ubah(k, Number.isFinite(e.target.valueAsNumber) ? e.target.valueAsNumber : medan(k).baca());
});
for (const [id, k] of [['#f-gx', 'gx'], ['#f-gy', 'gy']])
  $(id).addEventListener('change', e => {
    const lama = V[k],
      lain = k === 'gx' ? 'gy' : 'gx';
    V[k] = e.target.value;
    if (V[lain] === V[k]) V[lain] = lama;
    gambarSumbu();
    hitungKetahanan();
    simpan();
  });
$('#g-peta').addEventListener('pointerover', e => {
  const b = e.target.closest('[data-sel]');
  if (b && e.pointerType === 'mouse') rinci(PETA.sel[+b.dataset.sel]);
});
for (const g of $$('#setelan details'))
  g.addEventListener('toggle', () => {
    V.grup = $$('#setelan details[open]').map(x => x.dataset.g);
    simpan();
  });
// pilih saham
$('#l-saham').addEventListener('change', e => {
  if (e.target.name !== 'saham') return;
  gantiSaham(e.target.value);
  hitung();
  $('#s-' + CSS.escape(V.data))?.focus();
});
$('#f-papan').addEventListener('change', e => {
  const x = aktif();
  V.papan[x.id] = e.target.value;
  Mesin.aturPapan(x.d, e.target.value);
  hitung();
});
// tiket
$('#tiket').addEventListener('submit', e => e.preventDefault());
$('#tiket').addEventListener('input', e => {
  const t = tiket(),
    isi = t.contoh ? tiketKosong() : { ...t }, // harga contoh tidak ikut terbawa
    v = e.target.value;
  if (e.target.id === 't-kode') isi.kode = v.toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (e.target.id === 't-papan') isi.papan = v;
  for (const k of ['kemarin', 'harga', 'tinggi']) if (e.target.id === 't-' + k) isi[k] = Math.max(0, Mesin.angka(v) || 0);
  isi.lot = 0; // isian berubah, jadi lotnya dihitung ulang
  V.tiket = isi;
  gambarTiket();
  simpan();
});
$('#tiket').addEventListener('change', () => gambarTiket());
// harga sering diganti, jadi sekali ketuk langsung siap ditimpa
for (const s of ['#t-kemarin', '#t-harga', '#t-tinggi', '#d-dana']) $(s).addEventListener('focus', e => e.target.select());
$('#l-buka').addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.dataset.jual) terjual(e.target.dataset.jual);
});
$('#g-beli').addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.id === 't-beli') AKSI.sudahBeli();
});
// atur dana
$('#dana').addEventListener('submit', e => e.preventDefault());
$('#dana').addEventListener('input', e => {
  const t = e.target,
    k = { 'd-dana': 'modal', 'd-posisi': 'posisi', 'd-kas': 'kas' }[t.id],
    m = medan(k),
    v = Mesin.angka(t.value.replace(/\s*juta/i, 'jt').replace(/\s*ribu/i, 'rb')) / (k === 'modal' ? 1e6 : 1),
    sah = v >= m.min && v <= m.maks && (k !== 'posisi' || v % 1 === 0);
  t.toggleAttribute('aria-invalid', !sah);
  if (sah) ubah(k, v, false);
});
$('#dana').addEventListener('change', e => {
  e.target.removeAttribute('aria-invalid');
  setTimeout(gambarDana); // isian yang tidak sah kembali ke angka terakhir
});
$('#l-bagi').addEventListener('input', e => {
  const t = e.target,
    k = t.dataset.bk;
  if (!k) return;
  if (!V.bagi) V.bagi = Array.from({ length: 5 }, () => barisKosong());
  V.bagiTgl = kini().d;
  V.bagi[+t.dataset.b][k] = k === 'kode' ? t.value.toUpperCase().replace(/[^A-Z0-9-]/g, '') : Math.max(0, Mesin.angka(t.value) || 0);
  gambarBagi();
  simpan();
});
$('#l-bagi').addEventListener('change', () => gambarBagi());
$('#lain').addEventListener('submit', e => {
  e.preventDefault();
  const v = Mesin.angka($('#t-lain').value.replace(/[−–]/g, '-').replace(/^([+-]?)\s*rp\.?\s*/i, '$1').replace(/^\+/, ''));
  if (!Number.isFinite(v)) return roti('Isi dengan angka rupiah, misalnya -150.000.');
  const o = hitungTiket();
  $('#t-lain').value = '';
  $('#lain').hidden = true;
  catat(v, o.ada && o.lot ? 2 * o.nilai : 0);
});
// impor
$('#i-kode').addEventListener('input', tautan);
$('#i-jarak').addEventListener('change', tautan);
$('#i-tempel').addEventListener('paste', e => {
  const t = e.clipboardData?.getData('text');
  if (!t) return;
  e.preventDefault();
  dariTeks(t);
});
$('#i-tempel').addEventListener('change', e => e.target.value.trim() && dariTeks(e.target.value));
$('#i-berkas').addEventListener('change', e => dariBerkas(e.target.files));
for (const j of ['dragenter', 'dragover', 'dragleave', 'drop'])
  $('#jatuh').addEventListener(j, e => {
    e.preventDefault();
    $('#jatuh').classList.toggle('siap', j === 'dragenter' || j === 'dragover');
    if (j === 'drop' && e.dataTransfer.files.length) dariBerkas(e.dataTransfer.files);
  });

// ---------- berpindah langkah ----------
let tuju = '';
$('#t-setelan').addEventListener('click', e => {
  if (!e.target.closest('a')) return;
  for (const g of ['keluar', 'modal']) $(`[data-g=${g}]`).open = true;
  tuju = '[data-g=keluar]';
});
const pengamat = new IntersectionObserver(([x]) => document.body.classList.toggle('lewat-pita', !x.isIntersecting && x.boundingClientRect.top < 0), { rootMargin: '-60px 0px 0px' });
function pindah() {
  const h = location.hash.slice(1);
  if (TAMPILAN[h]) V.view = h;
  else if (!TAMPILAN[V.view]) V.view = 'saham';
  for (const k in TAMPILAN) $('#v-' + k).hidden = k !== V.view;
  for (const a of $$('#nav a')) a.hash === '#' + V.view ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  document.body.classList.remove('lewat-pita');
  pengamat.disconnect();
  pengamat.observe($(`#v-${V.view} h1`));
  gambar();
  simpan();
}

// ---------- mulai ----------
function mulai(titip) {
  let o = null;
  try {
    o = JSON.parse(localStorage.getItem(KUNCI) || 'null');
  } catch {}
  muatData();
  muatJurnal();
  pulihkan(o);
  if (titip && titip.S) pulihkan(titip);
  for (const x of DATA) if (V.papan[x.id] && V.papan[x.id] !== 'utama') Mesin.aturPapan(x.d, V.papan[x.id]);
  if (!DATA.some(x => x.id === V.data)) V.data = 'c1';
  const opsi = q => `<label class="opsi"><input type="radio" name="strategi" id="st-${q.id}" value="${q.id}"><span><b>${q.nama}</b><small>Sejak Oktober ${plus(Riset.strategi[q.id].kini.bersih, 2)}%</small></span><output id="os-${q.id}"></output></label>`,
    grup = (judul, saring) => `<h4>${judul}</h4>` + Mesin.STRATEGI.filter(saring).map(opsi).join('');
  $('#l-strategi').innerHTML = grup('Masih untung di riset', q => q.polos) + grup('Scalping cepat, rugi di riset', q => !q.gaya) + grup('Ditahan lebih lama, rugi di riset', q => q.gaya && !q.polos);
  const buka = V.grup || (innerWidth >= 960 ? ['data', 'masuk', 'keluar'] : []);
  for (const g of $$('#setelan details')) g.open = buka.includes(g.dataset.g);
  gambarDaftar();
  gambarIsian();
  U = Mesin.uji(aktif().d, S);
  R = Mesin.ringkas(U);
  pilihHari();
  pindah();
  addEventListener('hashchange', () => {
    pindah();
    scrollTo({ top: 0 });
    if (tuju) gulirKe(tuju);
    tuju = '';
  });
  sorotan($('#g-modal'), () => GM);
  sorotan($('#g-hari'), () => GH);
  sorotan($('#g-ruang'), () => GR);
  sorotan($('#g-gergaji'), () => GB);
  sorotan($('#g-ritme'), () => GT);
  let lebar = innerWidth;
  const ro = new ResizeObserver(() => {
    if (!U) return;
    const berubah = innerWidth !== lebar;
    lebar = innerWidth;
    if (V.view === 'saham') {
      gambarGerak(Mesin.profil(aktif().d, S));
      gambarGergaji();
    } else if (V.view === 'dana') {
      if (KIRA) gambarKira();
    } else if (V.view === 'uji') {
      gambarRitme();
      gambarModal();
      gambarHari();
      if (berubah) {
        clearTimeout(tUji2);
        tUji2 = setTimeout(hitungKetahanan, 200);
      }
    }
  });
  for (const g of ['#g-hari', '#g-modal', '#g-ruang', '#g-gergaji', '#g-kira', '#g-ritme']) ro.observe($(g));
  addEventListener('storage', e => {
    // catatan diubah di tab lain: pakai yang terbaru supaya tidak saling menimpa
    if (e.key === KUNCI + '-jurnal') {
      muatJurnal();
      if (V.view === 'tiket' || V.view === 'dana') gambar();
    }
  });
  // jam beli di tiket ikut berjalan
  setInterval(() => V.view === 'tiket' && !document.hidden && gambarTiket(), 30e3);
  window.claude?.hot?.snapshot?.(keadaan);
  if (!DI_CLAUDE && location.protocol === 'https:' && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
window.claude?.hot?.ready ? window.claude.hot.ready(mulai) : mulai(window.claude?.hot?.data);
}
