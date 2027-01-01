// Mesin scalping saham BEI: aturan bursa, pembaca data, strategi, simulasi, dan profil saham.
// Tidak menyentuh halaman, jadi bisa diuji terpisah (lihat folder uji).
const Mesin = (() => {
  'use strict';

  // ---------- aturan BEI ----------
  const LOT = 100;
  const METERAI = { tarif: 10000, batas: 10e6 }; // per hari, kalau total beli dan jual hari itu lebih dari Rp10 juta
  const BERLAKU = '2027-06-30'; // batas ARB 7% ditetapkan sampai tanggal ini (Kep-00186/BEI/12-2026), jadi cek lagi setelahnya
  const EPS = 1e-9; // selisih relatif di bawah ini hanya pembulatan komputer
  const HARI = 1440;
  // fraksi dan batas harga mengikuti harga penutupan kemarin dan berlaku sehari penuh
  const fraksi = p => (p < 200 ? 1 : p < 500 ? 2 : p < 2000 ? 5 : p < 5000 ? 10 : 25);
  const turun = (p, f) => Math.floor(p / f + 1e-9) * f;
  const naik = (p, f) => Math.ceil(p / f - 1e-9) * f;
  const persenAra = ref => (ref <= 200 ? 35 : ref <= 5000 ? 25 : 20);
  // batas ARB beberapa kali berubah, jadi mengikuti tanggal datanya
  const persenArb = (ref, tgl) =>
    tgl >= '2026-10-19' ? 7 : tgl >= '2025-04-08' ? 15 : tgl >= '2023-09-04' ? persenAra(ref) : tgl >= '2023-06-05' ? 15 : 7;
  // papan: 'utama' (Utama, Pengembangan, Ekonomi Baru), 'akselerasi', atau 'khusus' (Pemantauan Khusus).
  // Papan khusus memakai lelang berkala, jadi ditolak untuk scalping dan batas harganya tidak pernah ditampilkan.
  function batas(ref, tgl, f = fraksi(ref), papan = 'utama') {
    if (papan !== 'utama') return ref <= 10 ? [ref + 1, Math.max(1, ref - 1)] : [turun(ref * 1.1, f), Math.max(1, naik(ref * 0.9, f))];
    const baru = tgl >= '2026-09-28', // harga minimum Rp1
      atas = baru && ref <= 10 ? ref + 1 : turun(ref * (1 + persenAra(ref) / 100), f),
      kecil = baru && ref <= (tgl >= '2026-10-20' ? 14 : 10), // Rp11 sampai Rp14 menyusul sehari setelah ARB 7%
      bawah = kecil ? ref - 1 : naik(ref * (1 - persenArb(ref, tgl) / 100), f);
    return [atas, Math.max(baru ? 1 : 50, bawah)];
  }
  // perdagangan berkelanjutan. Pra-penutupan mulai 15.50 hanya dipakai strategi yang membeli di lelang (Sore kuat)
  const sesiHari = w => (w === 5 ? [[540, 690], [840, 950]] : [[540, 720], [810, 950]]);

  // hari bursa tutup menurut kalender BEI 2027; Sabtu dan Minggu tidak ditulis. Tambahkan tahun berikutnya setiap akhir tahun
  const LIBUR =
    '2027-01-01 2027-01-05 2027-02-05 2027-03-08 2027-03-09 2027-03-10 2027-03-11 2027-03-12 2027-03-15 2027-03-25 2027-03-26 2027-05-06 2027-05-17 2027-05-18 2027-05-19 2027-05-20 2027-06-01 2027-08-17 2027-12-24 2027-12-31'.split(' ');
  const adaBursa = (tgl, w) => w > 0 && w < 6 && !LIBUR.includes(tgl);
  // hari bursa berikutnya setelah tgl: { tgl, w, jeda } dengan jeda = jarak dalam hari kalender
  function bursaBerikut(tgl) {
    for (let t = Date.parse(tgl) / 6e4 + HARI, jeda = 1; ; t += HARI, jeda++) {
      const d = tglDari(t),
        w = pekan(Math.floor(t / HARI));
      if (adaBursa(d, w)) return { tgl: d, w, jeda };
    }
  }

  // ---------- waktu: menit WIB sejak 1 Januari 1970 ----------
  const tglDari = t => new Date(Math.floor(t / HARI) * 864e5).toISOString().slice(0, 10);
  const pekan = hr => (((hr + 4) % 7) + 7) % 7; // 0 = Minggu, 5 = Jumat
  const median = a => (a.length ? [...a].sort((p, q) => p - q)[a.length >> 1] : NaN);

  function acakBiji(a) {
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------- merapikan data mentah ----------
  // mentah: [[menitWIB, buka, tinggi, rendah, tutup, volume], ...]
  function rapikan(mentah, { nama = 'Data', sumber = 'csv', ref0 = null, lot = false, papan = 'utama' } = {}) {
    const cat = { mentah: mentah.length, kosong: 0, rusak: 0, ganda: 0, luar: 0, utc: false, lompat: 0 };
    let r = [];
    for (const [t, o, h, l, c, v] of mentah) {
      if (!Number.isFinite(t) || !(o > 0 && h > 0 && l > 0 && c > 0)) {
        cat.kosong++;
        continue;
      }
      const a = Math.max(o, h, l, c),
        b = Math.min(o, h, l, c);
      if (a !== h || b !== l) cat.rusak++;
      r.push([t, o, a, b, c, v > 0 ? v * (lot ? LOT : 1) : 0]);
    }
    if (!r.length) throw new Error('Tidak ada baris harga yang bisa dibaca.');
    r.sort((p, q) => p[0] - q[0]);
    // baris dengan menit yang sama: kembar dibuang, yang berbeda digabung jadi satu bar
    const g = [];
    for (const x of r) {
      const z = g[g.length - 1];
      if (!z || z[0] !== x[0]) {
        g.push(x);
        continue;
      }
      cat.ganda++;
      if (z[1] === x[1] && z[2] === x[2] && z[3] === x[3] && z[4] === x[4] && z[5] === x[5]) continue;
      z[2] = Math.max(z[2], x[2]);
      z[3] = Math.min(z[3], x[3]);
      z[4] = x[4];
      z[5] += x[5];
    }
    r = g;

    const awal = [],
      beda = new Map();
    for (let i = 0; i < r.length; i++) {
      const hr = Math.floor(r[i][0] / HARI);
      if (!i || Math.floor(r[i - 1][0] / HARI) !== hr) awal.push(((r[i][0] % HARI) + HARI) % HARI);
      else {
        const s = r[i][0] - r[i - 1][0];
        beda.set(s, (beda.get(s) || 0) + 1);
      }
    }
    if (!beda.size) throw new Error('Ini data harian. Scalping butuh data per menit, misalnya 1, 5, atau 15 menit.');
    const menit = [...beda].sort((p, q) => q[1] - p[1] || p[0] - q[0])[0][0];
    if (menit > 60) throw new Error(`Jarak antar bar ${menit} menit terlalu lebar untuk scalping. Pakai data 1 sampai 15 menit.`);
    // bar pertama sekitar 02.00 berarti jamnya masih UTC
    const m0 = median(awal);
    if (m0 >= 90 && m0 < 180) {
      cat.utc = true;
      for (const x of r) x[0] += 420;
    }

    const H = [],
      B = [];
    let ref = ref0 > 0 ? ref0 : null,
      harap = 0;
    for (let i = 0; i < r.length;) {
      const hr = Math.floor(r[i][0] / HARI),
        w = pekan(hr),
        ss = sesiHari(w),
        a = B.length;
      let j = i;
      for (; j < r.length && Math.floor(r[j][0] / HARI) === hr; j++) {
        const m = r[j][0] - hr * HARI,
          s = m >= ss[0][0] && m < ss[0][1] ? 0 : m >= ss[1][0] && m < ss[1][1] ? 1 : -1;
        if (s < 0) {
          cat.luar++;
          continue;
        }
        const mb = s ? ss[0][1] - ss[0][0] + m - ss[1][0] : m - ss[0][0];
        B.push([r[j][1], r[j][2], r[j][3], r[j][4], r[j][5], m, mb, s, !s && m >= ss[0][1] - menit ? 1 : 0]);
      }
      if (B.length > a) {
        // tutup = harga penutupan, termasuk hasil lelang pra-penutupan kalau ada di datanya
        H.push({ tgl: tglDari(r[i][0]), w, a, b: B.length, tutup0: ref, tutup: r[j - 1][4] });
        harap += (ss[0][1] - ss[0][0] + ss[1][1] - ss[1][0]) / menit;
      }
      ref = r[j - 1][4];
      i = j;
    }
    if (!H.length) throw new Error('Jam datanya tidak cocok dengan jam bursa BEI (09.00 sampai 15.49 WIB).');

    const n = B.length,
      kol = (k, T) => T.from(B, x => x[k]),
      d = {
        nama,
        sumber,
        menit,
        n,
        o: kol(0, Float64Array),
        h: kol(1, Float64Array),
        l: kol(2, Float64Array),
        c: kol(3, Float64Array),
        v: kol(4, Float64Array),
        m: kol(5, Int16Array),
        mb: kol(6, Int16Array),
        ses: kol(7, Uint8Array),
        akhir1: kol(8, Uint8Array),
        H,
        cat,
        isi: Math.min(1, n / harap)
      };
    d.harga = median(d.c);
    // saham Pemantauan Khusus hanya bertransaksi di beberapa jam lelang
    cat.lelang = menit <= 15 && median(H.map(h => h.b - h.a)) <= 6;
    return aturPapan(d, papan);
  }

  // fraksi, ARA, dan ARB tiap hari menurut papan pencatatannya
  function aturPapan(d, papan = 'utama') {
    d.papan = papan;
    d.cat.lompat = 0;
    d.memo = null;
    for (const H of d.H) {
      let hi = 0,
        lo = Infinity,
        ref = H.tutup0 ?? d.o[H.a];
      for (let i = H.a; i < H.b; i++) {
        hi = Math.max(hi, d.h[i]);
        lo = Math.min(lo, d.l[i]);
      }
      H.f = fraksi(ref);
      [H.atas, H.bawah] = batas(ref, H.tgl, H.f, papan);
      // lompatan di luar ARA/ARB: aksi korporasi atau papan yang salah dipilih
      if (hi > H.atas * 1.01 || lo < H.bawah * 0.99) {
        if (H.tutup0 !== null) d.cat.lompat++;
        ref = d.o[H.a];
        H.f = fraksi(ref);
        const [a, b] = batas(ref, H.tgl, H.f, papan);
        H.atas = Math.max(a, hi);
        H.bawah = Math.min(b, lo);
      }
      H.ref = ref;
    }
    d.f = d.H[d.H.length - 1].f;
    return d;
  }

  // ---------- membaca teks: JSON Yahoo atau CSV ----------
  const angka = x => {
    if (typeof x === 'number') return x;
    let s = String(x ?? '')
      .trim()
      .replace(/^rp\.?\s*/i, '')
      .replace(/\s/g, '');
    const k = s.match(/^(.*\d)(k|rb|m|jt|b)$/i),
      kali = k ? { k: 1e3, rb: 1e3, m: 1e6, jt: 1e6, b: 1e9 }[k[2].toLowerCase()] : 1;
    if (k) s = k[1];
    const t = s.lastIndexOf('.'),
      q = s.lastIndexOf(',');
    if (t >= 0 && q >= 0) s = t > q ? s.replace(/,/g, '') : s.replace(/\./g, '').replace(',', '.');
    else if (/^-?\d{1,3}([.,]\d{3})+$/.test(s)) s = s.replace(/[.,]/g, '');
    else s = s.replace(',', '.');
    return s === '' ? NaN : Number(s) * kali;
  };

  // -> menit WIB sejak 1970. dmy: tanggal ditulis hari/bulan/tahun
  function waktu(tgl, jam, dmy = true) {
    let s = String(tgl ?? '').trim();
    if (jam != null && String(jam).trim() !== '') s += ' ' + String(jam).trim();
    if (/^\d{9,10}(\.\d+)?$/.test(s)) return Math.floor(+s / 60) + 420;
    if (/^\d{13}$/.test(s)) return Math.floor(+s / 60000) + 420;
    let y, b, h, sisa;
    let m = s.match(/^(\d{4})(\d{2})(\d{2})(\d{4}|\d{6})$/) || s.match(/^(\d{4})[-/.]?(\d{1,2})[-/.]?(\d{1,2})(?:[T\s]+(.+))?$/);
    if (m) [, y, b, h, sisa] = m;
    else if ((m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})(?:[T\s,]+(.+))?$/))) {
      y = m[3].length === 2 ? '20' + m[3] : m[3];
      [h, b] = dmy ? [m[1], m[2]] : [m[2], m[1]];
      sisa = m[4];
    } else return NaN;
    if (+b < 1 || +b > 12 || +h < 1 || +h > 31) return NaN;
    let mnt = 0,
      geser = 0;
    if (sisa) {
      if (/^\d{3,6}$/.test(sisa)) sisa = sisa.length <= 4 ? sisa.padStart(4, '0') : sisa.padStart(6, '0');
      const q = sisa.match(/^(\d{1,2})[:.]?(\d{2})(?:[:.]?(\d{2})(?:[.,]\d+)?)?\s*(am|pm)?\s*(z|utc|gmt|wib|[+-]\d{2}:?\d{2})?$/i);
      if (!q) return NaN;
      let jj = +q[1];
      if (q[4]) jj = (jj % 12) + (/pm/i.test(q[4]) ? 12 : 0);
      if (jj > 23 || +q[2] > 59) return NaN;
      mnt = jj * 60 + +q[2];
      if (q[5] && !/wib/i.test(q[5])) {
        const z = q[5].match(/^([+-])(\d{2}):?(\d{2})$/);
        geser = 420 - (z ? (z[1] === '-' ? -1 : 1) * (+z[2] * 60 + +z[3]) : 0);
      }
    }
    return Date.UTC(+y, +b - 1, +h) / 60000 + mnt + geser;
  }

  function pecah(baris, pemisah) {
    if (!baris.includes('"')) return baris.split(pemisah).map(x => x.trim());
    const a = [];
    let s = '',
      kutip = false;
    for (const ch of baris) {
      if (ch === '"') kutip = !kutip;
      else if (ch === pemisah && !kutip) {
        a.push(s.trim());
        s = '';
      } else s += ch;
    }
    a.push(s.trim());
    return a;
  }

  const KOLOM = {
    kode: /^(ticker|symbol|kode|kode saham|saham|stock|code)$/,
    waktu: /^(datetime|date ?time|timestamp|date\/time|tanggal ?waktu|tanggal ?jam|waktu ?transaksi)$/,
    tgl: /^(date|tanggal|tgl|dtyyyymmdd|yyyymmdd|price)$/,
    jam: /^(time|jam|waktu|hour|hhmmss|hhmm)$/,
    o: /^(open|buka|pembukaan|o)$/,
    h: /^(high|tertinggi|tinggi|max|h)$/,
    l: /^(low|terendah|rendah|min|l)$/,
    c: /^(close|last|tutup|penutupan|terakhir|c)$/,
    v: /^(volume|vol|vol\.|tickvol|v)$/
  };

  // -> [{ nama, mentah, ref0 }]
  function bacaTeks(teks, namaFile = 'Data') {
    teks = String(teks).replace(/^\uFEFF/, '').trim();
    if (!teks) throw new Error('Teksnya masih kosong.');
    if (/too many requests/i.test(teks.slice(0, 400))) throw new Error('Yahoo sedang membatasi permintaan. Tunggu beberapa menit, lalu buka lagi tautannya.');
    const polos = namaFile.replace(/\.[a-z0-9]{2,5}$/i, '');
    if (/"chart"\s*:/.test(teks)) {
      let j;
      try {
        j = JSON.parse(teks.slice(teks.indexOf('{'), teks.lastIndexOf('}') + 1));
      } catch {
        throw new Error('Data Yahoo terpotong atau berubah saat disalin. Simpan halamannya dengan Ctrl+S, lalu pilih berkasnya di bagian bawah.');
      }
      const r = j.chart && j.chart.result && j.chart.result[0];
      if (!r || !r.timestamp) {
        const e = j.chart && j.chart.error;
        throw new Error('Yahoo tidak memberi data' + (e ? `: ${e.description || e.code}` : ' untuk kode dan rentang ini') + '.');
      }
      const q = r.indicators.quote[0];
      return [
        {
          nama: String(r.meta.symbol || polos).replace(/\.JK$/i, ''),
          ref0: +r.meta.chartPreviousClose || null,
          sumber: 'yahoo',
          mentah: r.timestamp.map((t, i) => [Math.floor(t / 60) + 420, q.open[i], q.high[i], q.low[i], q.close[i], q.volume[i]])
        }
      ];
    }
    const baris = teks.split(/\r\n|\n|\r/).filter(x => x.trim());
    if (baris.length < 3) throw new Error('Isinya terlalu pendek. Tempel seluruh data, bukan hanya satu baris.');
    const contoh = baris.slice(0, 6),
      pemisah = ['\t', ';', '|', ','].find(p => contoh.every(x => x.split(p).length >= 5)) || ',';
    const kepala = pecah(baris[0], pemisah).map(x => x.toLowerCase().replace(/[<>]/g, '').trim());
    let K = {},
      mulai = 0,
      kodeTetap = null;
    if (kepala.some(x => KOLOM.c.test(x)) && kepala.some(x => KOLOM.h.test(x))) {
      for (const [k, re] of Object.entries(KOLOM)) {
        const i = kepala.findIndex(x => re.test(x));
        if (i >= 0) K[k] = i;
      }
      mulai = 1;
      // berkas yfinance punya baris "Ticker" dan "Datetime" di bawah judul kolom
      while (mulai < 4 && /^(ticker|datetime|date)$/i.test(pecah(baris[mulai] || '', pemisah)[0])) {
        const x = pecah(baris[mulai], pemisah);
        if (/^ticker$/i.test(x[0]) && x[1]) kodeTetap = x[1];
        mulai++;
      }
    } else {
      // tanpa judul kolom: [kode,] tanggal, [jam,] buka, tinggi, rendah, tutup, volume
      const x = pecah(baris[0], pemisah);
      let i = 0;
      if (/^[a-z]/i.test(x[0])) K.kode = i++;
      K.tgl = i++;
      if (x.length - i >= 6 || /^\d{1,2}:\d{2}/.test(x[i])) K.jam = i++;
      for (const k of ['o', 'h', 'l', 'c', 'v']) K[k] = i++;
    }
    if (K.waktu == null && K.tgl == null && K.jam != null) {
      K.waktu = K.jam; // TradingView menamai kolom tanggal dan jam "time"
      delete K.jam;
    }
    const kt = K.waktu ?? K.tgl;
    if (kt == null || ['o', 'h', 'l', 'c'].some(k => K[k] == null))
      throw new Error('Kolomnya belum lengkap. Yang dibutuhkan: tanggal dan jam, open, high, low, close, volume.');
    const isi = baris.slice(mulai).map(x => pecah(x, pemisah));
    let dmy = true;
    for (const x of isi) {
      const m = (x[kt] || '').match(/^(\d{1,2})[-/.](\d{1,2})[-/.]\d{2,4}/);
      if (!m) break;
      if (+m[1] > 12) break;
      if (+m[2] > 12) {
        dmy = false;
        break;
      }
    }
    const per = new Map();
    for (const x of isi) {
      const kode = (K.kode != null ? x[K.kode] : kodeTetap) || polos;
      if (!per.has(kode)) per.set(kode, []);
      per.get(kode).push([
        waktu(x[kt], K.waktu == null && K.jam != null ? x[K.jam] : null, dmy),
        angka(x[K.o]),
        angka(x[K.h]),
        angka(x[K.l]),
        angka(x[K.c]),
        K.v != null ? angka(x[K.v]) : 0
      ]);
    }
    return [...per].slice(0, 30).map(([k, mentah]) => ({ nama: k.replace(/^IDX:/i, '').replace(/\.JK$/i, ''), ref0: null, sumber: 'csv', mentah }));
  }

  // ---------- data contoh: harga buatan komputer, bukan saham sungguhan ----------
  // gerak: gerak harian dalam %. lonjak: rata-rata lonjakan bertren per hari, sebagian di antaranya gagal
  function contoh(harga, { nama, biji, gerak = 2.2, vol = 4e5, hari = 60, menit = 5, lonjak = 0, akhir = '2026-12-30' }) {
    const R = acakBiji(biji),
      L = acakBiji(biji + 1000), // khusus harga lelang
      normal = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R()),
      libur = ['2026-12-24', '2026-12-25'],
      tgl = [];
    for (let hr = Date.parse(akhir) / 864e5; tgl.length < hari; hr--) {
      const w = pekan(hr);
      if (w > 0 && w < 6 && !libur.includes(tglDari(hr * HARI))) tgl.unshift(hr);
    }
    const mentah = [];
    let p = harga,
      tutup = harga;
    for (const hr of tgl) {
      let sisa = 0,
        dorong = 0,
        ikut = 1;
      const ss = sesiHari(pekan(hr)),
        f = fraksi(tutup),
        [atas, bawah] = batas(tutup, tglDari(hr * HARI), f),
        sigma = ((gerak / 100) * Math.exp(0.35 * normal() - 0.06)) / Math.sqrt(64 * 12 * (5 / menit)),
        total = ss[0][1] - ss[0][0] + ss[1][1] - ss[1][0];
      // harga buka: loncat kecil, sedikit tertarik kembali ke harga awal
      p *= Math.exp(Math.max(-0.04, Math.min(0.04, normal() * (gerak / 100) * 0.3 - 0.12 * Math.log(p / harga))));
      for (const [a, b] of ss)
        for (let m = a; m < b; m += menit) {
          const mb = m - a + (a > 720 ? ss[0][1] - ss[0][0] : 0),
            x = mb / total,
            ramai = 0.72 + 1.05 * Math.exp(-x * 9) + 0.5 * Math.exp(-(1 - x) * 10);
          if (lonjak > 0) {
            if (sisa > 0) {
              sisa--;
              ikut = 1 + (ikut - 1) * 0.8;
            } else {
              dorong = 0;
              ikut = 1;
              if (R() < (lonjak * menit) / total) {
                sisa = 4 + ((R() * 9) | 0);
                dorong = R() < 0.5 ? 0 : (R() < 0.5 ? 1 : -1) * (0.8 + 0.8 * R());
                ikut = 2.6 + 2.4 * R();
              }
            }
          }
          let o = 0,
            h = 0,
            l = Infinity,
            c = 0;
          for (let k = 0; k < 12; k++) {
            p = Math.min(atas, Math.max(bawah, p * Math.exp((normal() + dorong / Math.sqrt(12)) * sigma * ramai)));
            const z = Math.min(atas, Math.max(bawah, R() < 0.5 ? turun(p, f) : naik(p, f)));
            if (!k) o = z;
            h = Math.max(h, z);
            l = Math.min(l, z);
            c = z;
          }
          const v = Math.round((vol * (menit / 5) * ramai ** 1.6 * ikut * Math.exp(0.45 * normal()) * (0.6 + 0.3 * ((h - l) / f))) / LOT) * LOT;
          mentah.push([hr * HARI + m, o, h, l, c, v]);
          tutup = c;
        }
      // lelang pra-penutupan: satu harga, beberapa tick dari harga terakhir
      const u = L();
      tutup = Math.min(atas, Math.max(bawah, tutup + (u < 0.25 ? -1 : u < 0.6 ? 0 : u < 0.88 ? 1 : 2) * f));
      mentah.push([hr * HARI + 960, tutup, tutup, tutup, tutup, Math.round((vol * 2) / LOT) * LOT]);
    }
    return rapikan(mentah, { nama, sumber: 'contoh', ref0: harga });
  }

  // ---------- indikator: nilai di bar i hanya memakai bar 0 sampai i ----------
  const simpan = (d, k, buat) => {
    const m = d.memo || (d.memo = new Map());
    if (!m.has(k)) {
      if (m.size > 400) m.clear();
      m.set(k, buat());
    }
    return m.get(k);
  };
  const ema = (d, n) =>
    simpan(d, `ema${n}`, () => {
      const a = new Float64Array(d.n),
        k = 2 / (n + 1);
      a[0] = d.c[0];
      for (let i = 1; i < d.n; i++) a[i] = a[i - 1] + k * (d.c[i] - a[i - 1]);
      return a;
    });
  const vwap = d =>
    simpan(d, 'vwap', () => {
      const a = new Float64Array(d.n);
      for (const H of d.H) {
        let pv = 0,
          vv = 0;
        for (let i = H.a; i < H.b; i++) {
          const t = (d.h[i] + d.l[i] + d.c[i]) / 3;
          pv += t * d.v[i];
          vv += d.v[i];
          a[i] = vv > 0 ? pv / vv : t;
        }
      }
      return a;
    });
  const rsi = (d, n) =>
    simpan(d, `rsi${n}`, () => {
      const a = new Float64Array(d.n).fill(NaN);
      let u = 0,
        t = 0;
      for (let i = 1; i < d.n; i++) {
        const s = d.c[i] - d.c[i - 1],
          x = Math.max(s, 0),
          y = Math.max(-s, 0);
        if (i <= n) {
          u += x / n;
          t += y / n;
        } else {
          u = (u * (n - 1) + x) / n;
          t = (t * (n - 1) + y) / n;
        }
        if (i >= n) a[i] = u + t === 0 ? 50 : (100 * u) / (u + t);
      }
      return a;
    });
  // rata-rata volume n bar sebelum bar i
  const rataVol = (d, n) =>
    simpan(d, `rv${n}`, () => {
      const a = new Float64Array(d.n).fill(NaN);
      let s = 0;
      for (let i = 0; i < d.n; i++) {
        if (i >= n) a[i] = s / n;
        s += d.v[i];
        if (i >= n) s -= d.v[i - n];
      }
      return a;
    });
  // harga tertinggi n bar sebelum bar i, di hari yang sama
  const puncak = (d, n) =>
    simpan(d, `pk${n}`, () => {
      const a = new Float64Array(d.n).fill(NaN);
      for (const H of d.H)
        for (let i = H.a + n; i < H.b; i++) {
          let x = 0;
          for (let k = i - n; k < i; k++) if (d.h[k] > x) x = d.h[k];
          a[i] = x;
        }
      return a;
    });
  const puncakAwal = (d, mnt) => d.H.map(H => {
    let x = 0;
    for (let i = H.a; i < H.b && d.m[i] < 540 + mnt; i++) x = Math.max(x, d.h[i]);
    return x;
  });

  // tertinggi dan terendah tiap hari di perdagangan berkelanjutan
  const tepi = d =>
    simpan(d, 'tepi', () =>
      d.H.map(H => {
        let hi = 0,
          lo = Infinity;
        for (let i = H.a; i < H.b; i++) {
          if (d.h[i] > hi) hi = d.h[i];
          if (d.l[i] < lo) lo = d.l[i];
        }
        return [hi, lo];
      })
    );
  // hari[x] = jarak tertinggi ke terendah hari x, dalam % penutupan kemarinnya.
  // rata[x] = rata-rata jarak itu dalam rupiah selama 14 hari SEBELUM hari x, dibagi penutupan kemarin. Sama dengan
  // Previous Average Daily Range 14 dibagi Previous Price di Stockbit. NaN kalau datanya belum sampai 7 hari.
  const rentangHari = d =>
    simpan(d, 'rentang', () => {
      const rupiah = tepi(d).map(([hi, lo]) => hi - lo),
        rata = (x, harga) => {
          const a = rupiah.slice(Math.max(0, x - 14), x);
          return a.length < 7 ? NaN : (a.reduce((p, q) => p + q, 0) / a.length / harga) * 100;
        };
      return { hari: d.H.map((H, x) => (rupiah[x] / H.ref) * 100), rata: d.H.map((H, x) => rata(x, H.ref)), kini: rata(d.H.length, d.H[d.H.length - 1].tutup) };
    });
  // Dasar 1 Week dan 1 Month Price Returns di Stockbit: penutupan 7 hari kalender atau sebulan kalender sebelum hari x,
  // atau hari bursa terakhir sebelum itu. NaN kalau datanya belum sejauh itu.
  const sebulanLalu = tgl => {
    const [y, m, h] = tgl.split('-').map(Number),
      akhir = new Date(Date.UTC(y, m - 1, 0)).getUTCDate(); // tanggal terakhir bulan sebelumnya
    return new Date(Date.UTC(y, m - 2, Math.min(h, akhir))).toISOString().slice(0, 10);
  };
  const penutupanLama = (d, kunci, batas) =>
    simpan(d, kunci, () =>
      d.H.map((H, x) => {
        const t = batas(H.tgl);
        let y = x - 1;
        while (y >= 0 && d.H[y].tgl > t) y--;
        return y >= 0 ? d.H[y].tutup : NaN;
      })
    );
  const mingguLalu = d => penutupanLama(d, 'minggu', t => tglDari(Date.parse(t) / 6e4 - 7 * HARI));
  const bulanLalu = d => penutupanLama(d, 'bulan', sebulanLalu);

  // bar yang selesai tepat n menit setelah pembukaan, atau -1
  function barKe(d, H, n) {
    for (let i = H.a; i < H.b; i++) if (d.m[i] + d.menit >= 540 + n) return i;
    return -1;
  }

  // ---------- strategi masuk ----------
  // gaya kosong = scalping, 'harian' = ditahan sampai sore, 'inap' = dibawa sampai besok pagi
  // polos = tanpa target dan stop: dijual di jam yang sudah ditentukan, ukurannya diatur lewat pembagian dana
  const STRATEGI = [
    {
      id: 'sore',
      nama: 'Sore kuat',
      gaya: 'inap',
      polos: true,
      lelang: true, // beli di harga penutupan (pra-penutupan), jual di harga pembukaan besok (pra-pembukaan)
      ket: 'Beli di lelang pra-penutupan kalau sahamnya sedang lari: naik banyak hari ini, naik banyak dalam seminggu, dan memang biasa bergerak jauh. Lalu jual di lelang pra-pembukaan hari bursa berikutnya. Tanpa target dan tanpa stop.',
      singkat: p => `naik ${p.k}% sampai ${p.n}% hari ini, minimal ${p.m}% seminggu dan paling banyak ${p.b}% sebulan, rentang minimal ${p.r}%, harga di bawah Rp${p.h}, minimal ${p.j}% di bawah tertinggi, 1 tick paling besar ${p.t}%`,
      p: {
        k: { nama: 'Naik hari ini minimal, %', awal: 5, min: 0, maks: 35, langkah: 1, uji: [0, 2, 3, 5, 6, 8, 10] },
        n: { nama: 'Naik hari ini maksimal, %', awal: 20, min: 1, maks: 35, langkah: 1, uji: [8, 10, 12, 15, 20, 25, 34] },
        m: { nama: 'Naik seminggu minimal, %', awal: 10, min: -50, maks: 200, langkah: 1, uji: [-50, 0, 5, 8, 10, 15, 20] },
        // yang naik lebih dari ini sering disuspensi BEI, lalu dibuka terkunci ARB berhari-hari. 1000 = tanpa batas
        b: { nama: 'Naik sebulan maksimal, %', awal: 60, min: 0, maks: 1000, langkah: 5, uji: [20, 30, 40, 50, 60, 80, 1000] },
        r: { nama: 'Rentang harian minimal, %', awal: 7, min: 0, maks: 30, langkah: 0.5, uji: [0, 3, 5, 6, 7, 8, 10] },
        h: { nama: 'Harga di bawah, Rp', awal: 2000, min: 50, maks: 200000, langkah: 100, uji: [500, 1000, 1500, 2000, 3000, 5000, 200000] },
        j: { nama: 'Di bawah tertinggi minimal, %', awal: 1, min: 0, maks: 20, langkah: 0.5, uji: [0, 0.5, 1, 1.5, 2, 3, 5] },
        t: { nama: '1 tick paling besar, % harga', awal: 0.8, min: 0.1, maks: 5, langkah: 0.1, uji: [0.3, 0.4, 0.5, 0.6, 0.8, 1, 2] }
      },
      // dinilai sekali sehari, di bar terakhir sebelum pra-penutupan
      cari(d, p, s) {
        const { rata } = rentangHari(d),
          minggu = mingguLalu(d),
          bulan = bulanLalu(d),
          T = tepi(d);
        d.H.forEach((H, x) => {
          const i = H.b - 1,
            c = d.c[i],
            g = (c / H.ref - 1) * 100;
          if (d.ses[i] && rata[x] >= p.r - EPS && c < p.h && g >= p.k - EPS && g <= p.n + EPS && (c / minggu[x] - 1) * 100 >= p.m - EPS && (p.b >= 1000 || (c / bulan[x] - 1) * 100 <= p.b + EPS) && ((T[x][0] - c) / H.ref) * 100 >= p.j - EPS && (H.f / c) * 100 <= p.t + EPS) s[i] = 1;
        });
      }
    },
    {
      id: 'breakout',
      nama: 'Breakout volume',
      ket: 'Beli saat harga ditutup di atas harga tertinggi beberapa bar terakhir dan volumenya melonjak.',
      singkat: p => `tembus tertinggi ${p.n} bar, volume ${p.k}× rata-rata`,
      p: {
        n: { nama: 'Tertinggi dari, bar', awal: 9, min: 2, maks: 60, langkah: 1, uji: [4, 6, 9, 12, 16, 20, 26] },
        k: { nama: 'Volume minimal, × rata-rata', awal: 1.5, min: 0, maks: 20, langkah: 0.1, uji: [0, 1, 1.5, 2, 2.5, 3, 4] }
      },
      cari(d, p, s) {
        const x = puncak(d, p.n),
          r = rataVol(d, p.n);
        for (let i = 0; i < d.n; i++) s[i] = d.c[i] > x[i] && d.c[i] > d.o[i] && (p.k <= 0 || (r[i] > 0 && d.v[i] >= p.k * r[i])) ? 1 : 0;
      }
    },
    {
      id: 'orb',
      nama: 'Opening range',
      ket: 'Beli saat harga menembus harga tertinggi menit-menit awal pembukaan. Paling banyak satu sinyal per hari.',
      singkat: p => `tembus tertinggi ${p.n} menit awal, volume ${p.k}× rata-rata`,
      p: {
        n: { nama: 'Rentang awal, menit', awal: 15, min: 1, maks: 120, langkah: 1, uji: [5, 10, 15, 20, 30, 45, 60] },
        k: { nama: 'Volume minimal, × rata-rata', awal: 1, min: 0, maks: 20, langkah: 0.1, uji: [0, 0.5, 1, 1.5, 2, 2.5, 3] }
      },
      cari(d, p, s) {
        const x = puncakAwal(d, p.n),
          r = rataVol(d, 12);
        d.H.forEach((H, j) => {
          if (!x[j]) return;
          for (let i = H.a; i < H.b; i++)
            if (d.m[i] >= 540 + p.n && d.c[i] > x[j] && (p.k <= 0 || (r[i] > 0 && d.v[i] >= p.k * r[i]))) {
              s[i] = 1;
              break;
            }
        });
      }
    },
    {
      id: 'vwap',
      nama: 'Pantulan VWAP',
      ket: 'Saat EMA sedang naik, beli ketika harga turun menyentuh VWAP lalu ditutup kembali di atasnya.',
      singkat: p => `jarak ${p.k}% ke VWAP, EMA ${p.n} naik`,
      p: {
        k: { nama: 'Jarak ke VWAP, %', awal: 0.2, min: 0, maks: 5, langkah: 0.05, uji: [0, 0.1, 0.2, 0.3, 0.4, 0.6, 0.8] },
        n: { nama: 'EMA tren, bar', awal: 20, min: 2, maks: 200, langkah: 1, uji: [5, 9, 14, 20, 30, 40, 50] }
      },
      cari(d, p, s) {
        const V = vwap(d),
          E = ema(d, p.n);
        for (const H of d.H)
          for (let i = Math.max(H.a + 1, p.n); i < H.b; i++)
            s[i] = d.c[i - 1] > V[i - 1] * (1 + EPS) && E[i] - E[i - 1] > d.c[i] * EPS && d.l[i] <= V[i] * (1 + p.k / 100) && d.c[i] > V[i] * (1 + EPS) && d.c[i] > d.o[i] ? 1 : 0;
      }
    },
    {
      id: 'ema',
      nama: 'EMA cross',
      ket: 'Beli saat EMA cepat memotong EMA lambat dari bawah ke atas.',
      singkat: p => `EMA ${p.n} memotong EMA ${p.k}`,
      p: {
        n: { nama: 'EMA cepat, bar', awal: 9, min: 2, maks: 100, langkah: 1, uji: [3, 5, 7, 9, 12, 15, 20] },
        k: { nama: 'EMA lambat, bar', awal: 21, min: 3, maks: 300, langkah: 1, uji: [13, 21, 26, 34, 50, 70, 100] }
      },
      cari(d, p, s) {
        if (p.n >= p.k) return;
        const A = ema(d, p.n),
          B = ema(d, p.k),
          atas = i => A[i] - B[i] > d.c[i] * EPS;
        for (const H of d.H) for (let i = Math.max(H.a + 1, p.k); i < H.b; i++) s[i] = atas(i) && !atas(i - 1) ? 1 : 0;
      }
    },
    {
      id: 'rsi',
      nama: 'RSI jenuh jual',
      ket: 'Beli pantulan: RSI sudah di bawah batas jenuh jual, lalu naik kembali melewatinya.',
      singkat: p => `RSI ${p.n} naik melewati ${p.k}`,
      p: {
        n: { nama: 'Periode RSI, bar', awal: 7, min: 2, maks: 50, langkah: 1, uji: [3, 5, 7, 9, 11, 14, 21] },
        k: { nama: 'Batas jenuh jual', awal: 25, min: 1, maks: 50, langkah: 1, uji: [10, 15, 20, 25, 30, 35, 40] }
      },
      cari(d, p, s) {
        const R = rsi(d, p.n);
        for (const H of d.H) for (let i = H.a + 1; i < H.b; i++) s[i] = R[i - 1] < p.k && R[i] >= p.k ? 1 : 0;
      }
    },
    {
      id: 'openlow',
      nama: 'Open = Low',
      ket: 'Beli kalau beberapa menit setelah buka harga belum pernah turun di bawah harga pembukaan dan sudah naik. Paling banyak satu sinyal per hari.',
      singkat: p => `${p.n} menit tidak pernah di bawah pembukaan, sudah naik ${p.k}%`,
      p: {
        n: { nama: 'Ditunggu, menit', awal: 15, min: 1, maks: 120, langkah: 5, uji: [5, 10, 15, 20, 30, 45, 60] },
        k: { nama: 'Naik dari pembukaan, %', awal: 0.5, min: 0, maks: 20, langkah: 0.1, uji: [0, 0.25, 0.5, 0.75, 1, 1.5, 2] }
      },
      cari(d, p, s) {
        for (const H of d.H) {
          const i = barKe(d, H, p.n),
            buka = d.o[H.a];
          if (i < 0) continue;
          let lo = Infinity;
          for (let k = H.a; k <= i; k++) lo = Math.min(lo, d.l[k]);
          if (lo >= buka && d.c[i] > buka && d.c[i] >= buka * (1 + p.k / 100)) s[i] = 1;
        }
      }
    },
    {
      id: 'bpjs',
      nama: 'BPJS',
      gaya: 'harian',
      ket: 'Beli pagi jual sore. Beli kalau pagi itu harganya di atas pembukaan dan sudah naik dari kemarin, lalu ditahan sampai jam jual sore.',
      singkat: p => `setelah ${p.n} menit, naik minimal ${p.k}% dari kemarin`,
      p: {
        n: { nama: 'Ditunggu, menit', awal: 30, min: 1, maks: 150, langkah: 5, uji: [5, 10, 15, 30, 45, 60, 90] },
        k: { nama: 'Naik dari kemarin, %', awal: 1, min: -20, maks: 30, langkah: 0.5, uji: [0, 0.5, 1, 2, 3, 4, 6] }
      },
      cari(d, p, s) {
        for (const H of d.H) {
          const i = barKe(d, H, p.n);
          if (i >= 0 && d.c[i] > d.o[H.a] && d.c[i] >= H.ref * (1 + p.k / 100)) s[i] = 1;
        }
      }
    },
    {
      id: 'bsjp',
      nama: 'BSJP',
      gaya: 'inap',
      ket: 'Beli sore jual pagi. Beli menjelang tutup kalau saham menguat dan berada di dekat harga tertinggi hari itu, lalu dijual besok pagi.',
      singkat: p => `naik minimal ${p.k}%, tutup di atas ${p.n}% rentang harian`,
      p: {
        k: { nama: 'Naik dari kemarin, %', awal: 1, min: -20, maks: 30, langkah: 0.5, uji: [0, 0.5, 1, 2, 3, 4, 6] },
        n: { nama: 'Posisi di rentang harian, %', awal: 80, min: 0, maks: 100, langkah: 5, uji: [40, 50, 60, 70, 80, 90, 95] }
      },
      cari(d, p, s) {
        for (const H of d.H) {
          let hi = 0,
            lo = Infinity;
          for (let i = H.a; i < H.b; i++) {
            hi = Math.max(hi, d.h[i]);
            lo = Math.min(lo, d.l[i]);
            if (d.ses[i] && hi > lo && d.c[i] >= H.ref * (1 + p.k / 100) && (d.c[i] - lo) / (hi - lo) >= p.n / 100 - EPS) s[i] = 1;
          }
        }
      }
    }
  ];
  const strategi = id => STRATEGI.find(x => x.id === id) || STRATEGI[0];
  const nilaiPar = (s, S = strategi(s.strategi)) => Object.fromEntries(Object.keys(S.p).map(k => [k, s.par?.[S.id]?.[k] ?? S.p[k].awal]));
  // Harga limit untuk beli di pra-penutupan, supaya syarat Sore kuat tetap terpenuhi di harga penutupannya:
  // masih cukup jauh di bawah tertinggi hari ini, belum naik terlalu banyak, belum di ARA, di bawah batas harga,
  // dan paling jauh 5 tick di atas harga terakhir. Di data per menit, order yang lewat batas ini memang rata-rata rugi.
  const LELANG_TICK = 5;
  const batasLelang = (ref, tinggi, atas, f, p, harga) => Math.min(turun(tinggi - (p.j / 100) * ref, f), turun(ref * (1 + p.n / 100), f), atas - f, naik(p.h, f) - f, harga + LELANG_TICK * f);
  function sinyal(d, s) {
    const S = strategi(s.strategi),
      p = nilaiPar(s, S);
    return simpan(d, `s:${S.id}:${Object.values(p).join(':')}:${s.atasVwap ? 1 : 0}:${s.saringNaik ? `${s.naikMin}~${s.naikMaks}` : ''}`, () => {
      const a = new Uint8Array(d.n);
      S.cari(d, p, a);
      if (s.atasVwap) {
        const V = vwap(d);
        for (let i = 0; i < d.n; i++) if (!(d.c[i] > V[i] * (1 + EPS))) a[i] = 0;
      }
      if (s.saringNaik)
        for (const H of d.H)
          for (let i = H.a; i < H.b; i++) {
            const g = (d.c[i] / H.ref - 1) * 100;
            if (g < s.naikMin - EPS || g > s.naikMaks + EPS) a[i] = 0;
          }
      return a;
    });
  }

  // ---------- setelan bawaan ----------
  const AWAL = {
    strategi: 'sore',
    par: {},
    atasVwap: false,
    satuan: 'tick',
    tp: 8,
    sl: 4,
    trail: 0,
    tahan: 60,
    saringNaik: false,
    naikMin: 1,
    naikMaks: 10,
    s1: true, // jendela beli sesi 1
    a1: 545,
    b1: 690,
    s2: true, // jendela beli sesi 2
    a2: 815,
    b2: 910,
    jamTutup: 940,
    istirahat: true,
    jamSore: 930, // dibawa semalam: jam beli sore
    jamPagi: 540, // dibawa semalam: paling lambat dijual besok
    caraBeli: 'haka', // haka = ambil offer, antre = pasang di bid
    antreBar: 3,
    feeB: 0.15,
    feeJ: 0.25,
    selip: 0.5, // rata-rata selisih harga yang didapat dengan harga terakhir, per sisi
    selipL: 0, // sama, untuk order di lelang pra-penutupan dan pra-pembukaan. Semua order yang bertemu mendapat satu harga
    meterai: true,
    modal: 1e6,
    posisi: 3, // dana dibagi ke berapa saham
    kas: 10, // % dana yang selalu disisakan
    risiko: 1,
    porsi: 50, // batas per transaksi untuk strategi selain yang polos
    bagian: 10,
    maksHari: 5,
    rugiHari: 2,
    rentet: 3,
    jeda: 1,
    tembus: true
  };

  // harga target dan stop untuk harga beli tertentu
  function level(masuk, f, s) {
    if (s.satuan === 'persen')
      return [Math.min(turun(masuk * (1 - s.sl / 100), f), masuk - f), Math.max(naik(masuk * (1 + s.tp / 100), f), masuk + f)];
    return [masuk - s.sl * f, masuk + s.tp * f];
  }
  // slippage per sisi: di lelang semua order mendapat satu harga, dan antre di bid tidak kena slippage saat membeli
  const slipJual = s => (strategi(s.strategi).lelang ? s.selipL : s.selip);
  const slipBeli = s => (strategi(s.strategi).lelang ? s.selipL : s.caraBeli === 'antre' ? 0 : s.selip);
  // biaya sekali beli dan jual di harga p, dalam persen: fee ditambah slippage
  const biayaPersen = (p, s, f = fraksi(p)) => s.feeB + s.feeJ + (((slipBeli(s) + slipJual(s)) * f) / p) * 100;
  // hitungan impas di harga p: berapa persen transaksi harus menang
  function impas(p, f, s) {
    const fb = s.feeB / 100,
      fj = s.feeJ / 100,
      masuk = p + slipBeli(s) * f,
      [sl, tp] = level(masuk, f, s),
      untung = (tp * (1 - fj) - masuk * (1 + fb)) / f,
      rugi = (masuk * (1 + fb) - Math.max(sl - slipJual(s) * f, 0) * (1 - fj)) / f;
    const perTick = a => Math.max(1, Math.ceil(((masuk * (1 + fb)) / (1 - fj) - a) / f - 1e-9));
    // tick = naik berapa tick dari harga beli supaya impas, pasar = dari harga pasar sebelum slippage
    return { untung, rugi, menang: untung > 0 ? (rugi / (untung + rugi)) * 100 : null, tick: perTick(masuk), pasar: perTick(p) };
  }

  const gayaDari = s => strategi(s.strategi).gaya || 'cepat';
  // batas beli per saham dalam % modal: strategi polos mengikuti pembagian dana
  const porsiDari = s => (strategi(s.strategi).polos ? (100 - s.kas) / s.posisi : s.porsi);
  // boleh membeli di bar i dari sinyal yang selesai di bar sebelumnya?
  function bolehBeli(d, s, i, gaya = gayaDari(s)) {
    if (i < 1 || d.ses[i] !== d.ses[i - 1] || d.m[i] <= d.m[i - 1]) return false;
    if (gaya === 'inap') return d.ses[i] === 1 && d.m[i] >= s.jamSore && d.m[i - 1] < s.jamSore;
    const jendela = d.ses[i] ? s.s2 && d.m[i] >= s.a2 && d.m[i] <= s.b2 : s.s1 && d.m[i] >= s.a1 && d.m[i] <= s.b1;
    return jendela && d.m[i] < s.jamTutup && !(gaya === 'cepat' && s.istirahat && d.akhir1[i]);
  }

  // ---------- simulasi ----------
  // Sinyal dibaca saat bar selesai, pembelian mulai di bar berikutnya.
  // h0 dan h1: indeks hari pertama dan batas akhir (tidak termasuk).
  function uji(d, s, sig = sinyal(d, s), h0 = 0, h1 = d.H.length) {
    const { o, h, l, c, m, mb, ses, akhir1 } = d,
      gaya = gayaDari(s),
      inap = gaya === 'inap',
      { polos = false, lelang = false } = strategi(s.strategi),
      par = nilaiPar(s),
      porsi = porsiDari(s),
      tahan = gaya === 'cepat' ? s.tahan : Infinity,
      istirahat = gaya === 'cepat' && s.istirahat,
      bid = s.caraBeli === 'antre',
      fb = s.feeB / 100,
      fj = s.feeJ / 100,
      rv = rataVol(d, 20),
      trx = [],
      harian = [],
      lewat = { ara: 0, modal: 0, volume: 0, antre: 0, lelang: 0 };
    let eq = s.modal,
      pos = null,
      hr = null;
    // Papan Pemantauan Khusus memakai lelang berkala, jadi tidak bisa discalping
    if (d.papan === 'khusus') {
      for (let x = h0; x < h1; x++) harian.push({ x, n: 0, bersih: 0, kotor: 0, meterai: 0, eq });
      return { trx, harian, lewat, eq, modal: s.modal, khusus: true };
    }

    // harga0 = harga pasar sebelum slippage, tick = slippage yang dikenakan
    const jual = (i, x, harga0, tick, alasan) => {
      const H = d.H[x],
        keluar = Math.max(harga0 - tick * H.f, H.bawah),
        q = pos.lembar,
        kotor = (harga0 - pos.masuk0) * q,
        selip = (pos.masuk - pos.masuk0 + harga0 - keluar) * q,
        fee = pos.masuk * q * fb + keluar * q * fj,
        bersih = kotor - selip - fee;
      trx.push({
        x: pos.x,
        i: pos.i,
        xj: x,
        j: i,
        masuk: pos.masuk,
        keluar,
        masuk0: pos.masuk0,
        keluar0: harga0,
        sl: pos.sl0,
        tp: pos.tp,
        lembar: q,
        nilai: pos.masuk * q,
        kotor,
        selip,
        fee,
        bersih,
        alasan,
        ganda: pos.ganda,
        f: pos.f,
        lama: pos.x === x ? mb[i] - mb[pos.i] : NaN,
        eq0: eq
      });
      eq += bersih;
      hr.bersih += bersih;
      hr.kotor += kotor;
      hr.nilai += keluar * q;
      hr.n++;
      hr.rentet = bersih > 0 ? 0 : hr.rentet + 1;
      // batas harian dibuat untuk scalping cepat; strategi polos hanya sekali beli sehari
      if (!polos && s.rugiHari > 0 && eq - hr.eq0 <= (-s.rugiHari / 100) * hr.eq0) hr.henti = true;
      if (!polos && s.rentet > 0 && hr.rentet >= s.rentet) hr.henti = true;
      hr.bebas = i;
      pos = null;
    };

    for (let x = h0; x < h1; x++) {
      const H = d.H[x],
        f = H.f;
      hr = { x, bersih: 0, kotor: 0, nilai: 0, n: 0, beli: 0, rentet: 0, henti: false, bebas: -1e9, eq0: eq };
      let antre = -1; // bar sinyal yang masih menunggu dibelikan
      for (let i = H.a; i < H.b; i++) {
        const kunci = h[i] <= H.bawah; // terkunci ARB: tidak ada pembeli

        // 1. posisi dari bar sebelumnya: keluar di pembukaan bar ini
        if (pos && pos.i < i) {
          // order jual sudah dipasang sejak pra-pembukaan: dibuka di atas target, terjual di harga buka
          if (pos.x < x && i === H.a && !pos.jebak && o[i] >= pos.tp + (s.tembus ? pos.f : 0)) jual(i, x, o[i], 0, 'target');
          else {
            const a = pos.jebak
              ? 'arb'
              : o[i] <= pos.sl
                ? pos.naik
                  ? 'trailing'
                  : 'stop'
                : pos.x < x
                  ? lelang || m[i] >= s.jamPagi
                    ? 'pagi'
                    : null
                  : inap
                    ? null
                    : m[i] >= s.jamTutup
                      ? 'tutup'
                      : istirahat && (ses[i] !== pos.ses || akhir1[i])
                        ? 'istirahat'
                        : mb[i] - pos.mb >= tahan
                          ? 'waktu'
                          : null;
            if (a) {
              if (kunci) pos.jebak = true;
              else jual(i, x, o[i], lelang && a === 'pagi' && i === H.a ? s.selipL : s.selip, a);
            }
          }
        }

        // 2. beli dari sinyal yang menunggu
        if (!pos && antre >= 0) {
          const lanjut = i - antre <= (bid ? s.antreBar : 1) && (i - antre > 1 && inap ? true : bolehBeli(d, s, i, gaya));
          if (!lanjut || hr.henti || hr.beli >= s.maksHari) {
            if (bid) lewat.antre++;
            antre = -1;
          } else {
            const P = c[antre]; // harga terakhir saat sinyal selesai
            let masuk0 = o[i],
              masuk = Math.min(o[i] + s.selip * f, H.atas),
              telat = false,
              dapat = true;
            if (bid && o[i] >= P) {
              // antre di bid: baru dapat kalau harga turun melewati antrean
              masuk0 = masuk = P;
              telat = true;
              dapat = l[i] <= P - (s.tembus ? f : 0);
            } else if (bid) masuk = Math.min(masuk, P); // dibuka di bawah antrean: langsung dapat
            if (dapat) {
              const [sl, tp] = polos ? [0, Infinity] : level(masuk, f, s),
                rugi = masuk * (1 + fb) - Math.max(sl - s.selip * f, 0) * (1 - fj),
                lotModal = Math.min(polos ? Infinity : (eq * s.risiko) / 100 / rugi, (eq * porsi) / 100 / (masuk * (1 + fb))) / LOT,
                lotVol = s.bagian > 0 ? ((rv[i] || 0) * s.bagian) / 100 / LOT : Infinity,
                lot = Math.floor(Math.min(lotModal, lotVol) + 1e-9);
              antre = -1;
              // terkunci ARA tidak ada penjual, dan target di atas ARA tidak mungkin kena hari ini
              if ((bid ? P : o[i]) >= H.atas || (!inap && tp > H.atas)) lewat.ara++;
              else if (lot < 1) lewat[lotVol < 1 ? 'volume' : 'modal']++;
              else {
                pos = { x, i, ses: ses[i], mb: mb[i], masuk0, masuk, sl, sl0: sl, tp, f, lembar: lot * LOT, puncak: masuk, naik: false, jebak: false, ganda: false, telat };
                hr.beli++;
                hr.nilai += masuk * pos.lembar;
              }
            }
          }
        }

        // 3. stop dan target di dalam bar; kalau dua-duanya tersentuh, dihitung kena stop
        if (pos && !pos.jebak) {
          // dapat antrean di tengah bar: target baru dihitung mulai bar berikutnya
          const kena = !(pos.telat && pos.i === i) && h[i] >= pos.tp + (s.tembus ? pos.f : 0);
          if (l[i] <= pos.sl) {
            pos.ganda = kena;
            if (kunci) pos.jebak = true;
            else jual(i, x, Math.min(o[i], pos.sl), s.selip, pos.naik ? 'trailing' : 'stop');
          } else if (kena) jual(i, x, pos.tp, 0, 'target');
        }

        // 4. bar terakhir hari itu: tidak menginap, kecuali gaya inap atau terkunci ARB
        if (pos && i === H.b - 1 && !(inap && pos.x === x && !pos.jebak)) {
          if (kunci) pos.jebak = true;
          else jual(i, x, c[i], s.selip, pos.jebak ? 'arb' : pos.x < x ? 'pagi' : 'tutup');
        }

        // 5. trailing stop naik mengikuti puncak, berlaku mulai bar berikutnya
        if (pos && s.trail > 0 && !polos) {
          pos.puncak = Math.max(pos.puncak, h[i]);
          const t = s.satuan === 'persen' ? turun(pos.puncak * (1 - s.trail / 100), f) : pos.puncak - s.trail * f;
          if (t > pos.sl) {
            pos.sl = t;
            pos.naik = true;
          }
        }

        // 6a. beli di lelang pra-penutupan: dapat di harga penutupan, kecuali penutupannya lewat harga limit.
        // Sinyal bernilai 2 (beli di sore acak) tidak memakai harga limit.
        if (lelang) {
          if (!pos && i === H.b - 1 && sig[i] && x < h1 - 1) {
            const P = H.tutup,
              masuk = Math.min(P + s.selipL * f, H.atas),
              lotVol = s.bagian > 0 ? ((rv[i] || 0) * s.bagian) / 100 / LOT : Infinity,
              lot = Math.floor(Math.min((eq * porsi) / 100 / (masuk * (1 + fb)) / LOT, lotVol) + 1e-9);
            if (P >= H.atas) lewat.ara++;
            else if (sig[i] === 1 && P > batasLelang(H.ref, tepi(d)[x][0], H.atas, f, par, c[i]) + EPS) lewat.lelang++;
            else if (lot < 1) lewat[lotVol < 1 ? 'volume' : 'modal']++;
            else {
              pos = { x, i, ses: ses[i], mb: mb[i], masuk0: P, masuk, sl: 0, sl0: 0, tp: Infinity, f, lembar: lot * LOT, puncak: masuk, naik: false, jebak: false, ganda: false, telat: false };
              hr.beli++;
              hr.nilai += masuk * pos.lembar;
            }
          }
        }
        // 6b. sinyal baru, dibaca setelah bar ini selesai; gaya inap butuh hari berikutnya untuk menjual
        else if (!pos && antre < 0 && sig[i] && i - hr.bebas >= s.jeda && i + 1 < H.b && !(inap && x === h1 - 1) && bolehBeli(d, s, i + 1, gaya)) antre = i;
      }
      // bea meterai: satu kali sehari untuk semua transaksi hari itu
      const meterai = s.meterai && hr.nilai > METERAI.batas ? METERAI.tarif : 0;
      eq -= meterai;
      harian.push({ x, n: hr.n, bersih: hr.bersih - meterai, kotor: hr.kotor, meterai, eq });
    }
    if (pos && hr) {
      // data habis saat posisi masih terkunci ARB: dinilai di harga terakhir
      const x = h1 - 1,
        i = d.H[x].b - 1,
        z = harian[harian.length - 1];
      hr = { ...hr, bersih: 0, kotor: 0, nilai: 0, n: 0, eq0: eq };
      jual(i, x, c[i], 0, 'arb');
      z.bersih += hr.bersih;
      z.kotor += hr.kotor;
      z.n += hr.n;
      z.eq = eq;
    }
    return { trx, harian, lewat, eq, modal: s.modal };
  }

  // ---------- ringkasan ----------
  const ekorNormal = z => {
    // peluang nilai normal baku lebih besar dari z (Abramowitz-Stegun 26.2.17)
    const a = Math.abs(z),
      t = 1 / (1 + 0.2316419 * a),
      q = (Math.exp((-a * a) / 2) / Math.sqrt(2 * Math.PI)) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
    return z >= 0 ? q : 1 - q;
  };
  function ringkas(u) {
    const T = u.trx,
      n = T.length,
      r = { n, bersih: 0, kotor: 0, fee: 0, selip: 0, meterai: 0, menang: 0, ganda: 0, arb: 0, modal: u.modal, khusus: !!u.khusus, alasan: {} };
    let plus = 0,
      minus = 0,
      ren = 0,
      renMaks = 0,
      lama = 0,
      nLama = 0,
      unit = 0;
    for (const t of T) {
      r.bersih += t.bersih;
      r.kotor += t.kotor;
      r.fee += t.fee;
      r.selip += t.selip;
      if (t.bersih > 0) {
        r.menang++;
        plus += t.bersih;
        ren = 0;
      } else {
        minus -= t.bersih;
        renMaks = Math.max(renMaks, ++ren);
      }
      if (t.ganda) r.ganda++;
      if (t.alasan === 'arb') r.arb++;
      if (Number.isFinite(t.lama)) {
        lama += t.lama;
        nLama++;
      }
      unit += t.lembar * t.f; // rupiah per 1 tick
      const A = r.alasan[t.alasan] || (r.alasan[t.alasan] = { n: 0, bersih: 0, menang: 0 });
      A.n++;
      A.bersih += t.bersih;
      if (t.bersih > 0) A.menang++;
    }
    // perjalanan modal: transaksi berurutan, meterai dipotong di akhir hari
    let eq = u.modal,
      pk = u.modal,
      dd = 0,
      ddRp = 0,
      q = 0;
    const langkah = v => {
      eq += v;
      pk = Math.max(pk, eq);
      dd = Math.max(dd, (pk - eq) / pk);
      ddRp = Math.max(ddRp, pk - eq);
    };
    for (const h of u.harian) {
      for (; q < n && T[q].xj <= h.x; q++) langkah(T[q].bersih);
      if (h.meterai) {
        langkah(-h.meterai);
        r.meterai += h.meterai;
      }
    }
    r.bersih -= r.meterai;
    const bagi = n ? r.meterai / n : 0, // meterai dibagi rata ke semua transaksi
      hasil = T.map(t => (t.bersih - bagi) / t.nilai),
      rata = n ? hasil.reduce((a, v) => a + v, 0) / n : 0,
      sd = n > 1 ? Math.sqrt(hasil.reduce((a, v) => a + (v - rata) ** 2, 0) / (n - 1)) : 0;
    Object.assign(r, {
      kalah: n - r.menang,
      win: n ? (r.menang / n) * 100 : 0,
      pf: minus + r.meterai > 0 ? plus / (minus + r.meterai) : plus > 0 ? Infinity : 0,
      rataMenang: r.menang ? plus / r.menang : 0,
      rataKalah: n - r.menang ? minus / (n - r.menang) : 0,
      rataRp: n ? r.bersih / n : 0,
      rataPersen: rata * 100,
      biaya: r.fee + r.selip + r.meterai,
      unit,
      tickKotor: n ? r.kotor / unit : 0,
      tickBiaya: n ? (r.fee + r.selip + r.meterai) / unit : 0,
      persen: (r.bersih / u.modal) * 100,
      dd: dd * 100,
      ddRp,
      rentet: renMaks,
      lama: nLama ? lama / nLama : NaN,
      hari: u.harian.length,
      hariAktif: u.harian.filter(x => x.n).length,
      hariUntung: u.harian.filter(x => x.bersih > 0).length,
      t: sd > 0 ? rata / (sd / Math.sqrt(n)) : 0
    });
    r.p = ekorNormal(r.t); // peluang hasil sebagus ini kalau strateginya sebenarnya impas
    return r;
  }

  // ---------- uji ketahanan ----------
  // masuk di bar acak sebanyak transaksi aslinya, aturan keluar dan biaya tetap sama
  function pengacak(d, s, n, biji = 11) {
    const boleh = [],
      { lelang } = strategi(s.strategi);
    if (lelang) for (const H of d.H.slice(0, -1)) boleh.push(H.b - 1);
    else for (let i = 1; i < d.n; i++) if (bolehBeli(d, s, i)) boleh.push(i - 1);
    const R = acakBiji(biji),
      sig = new Uint8Array(d.n),
      ambil = Math.min(n, Math.floor(boleh.length * 0.7));
    return () => {
      const isi = [];
      while (isi.length < ambil) {
        const i = boleh[(R() * boleh.length) | 0];
        if (!sig[i]) {
          sig[i] = lelang ? 2 : 1;
          isi.push(i);
        }
      }
      const r = ringkas(uji(d, s, sig));
      for (const i of isi) sig[i] = 0;
      return r.n ? r.rataPersen : NaN;
    };
  }
  // urutan transaksi diundi ulang: sebaran penurunan terdalam, dari kecil ke besar
  function undiUrutan(T, meterai = 0, kali = 1000, biji = 5) {
    const R = acakBiji(biji),
      r = T.map(t => (t.bersih - meterai / T.length) / t.eq0),
      a = [];
    for (let k = 0; k < kali; k++) {
      let e = 1,
        p = 1,
        dd = 0;
      for (let i = 0; i < r.length; i++) {
        e *= 1 + r[(R() * r.length) | 0];
        if (e > p) p = e;
        else if (1 - e / p > dd) dd = 1 - e / p;
      }
      a.push(dd * 100);
    }
    return a.sort((x, y) => x - y);
  }

  // ---------- pembagian dana ----------
  // Tiap saham mendapat jatah yang sama, dibulatkan turun ke lot. Sisa pembulatannya dipakai menambah lot pada
  // saham yang paling jauh dari jatahnya, selama tidak lewat 125% jatah. Jatah saham yang belum ada tetap jadi kas.
  function bagiDana(harga, s) {
    const boleh = s.modal * (1 - s.kas / 100),
      jatah = boleh / s.posisi,
      batas = jatah * harga.length,
      satu = harga.map(p => p * LOT * (1 + s.feeB / 100)), // harga 1 lot termasuk fee
      lot = satu.map(b => Math.floor(jatah / b + 1e-9));
    let pakai = lot.reduce((a, n, i) => a + n * satu[i], 0);
    for (;;) {
      let k = -1;
      satu.forEach((b, i) => {
        if (pakai + b <= batas + 1e-6 && (lot[i] + 1) * b <= jatah * 1.25 + 1e-6 && (k < 0 || lot[i] * b < lot[k] * satu[k])) k = i;
      });
      if (k < 0) break;
      lot[k]++;
      pakai += satu[k];
    }
    return { boleh, jatah, lot, nilai: lot.map((n, i) => n * satu[i]), pakai, sisa: s.modal - pakai };
  }

  // Undi ulang hari-hari hasil riset: tiap hari membeli s.posisi kandidat secara acak, dijual di pembukaan besok.
  // Undiannya dua tingkat: daftar harinya sendiri diundi dulu, karena contohnya sedikit dan bisa kebetulan bagus.
  // hari: daftar hari berisi [harga beli, tick, hasil kotor %]. masuk dan keluar: selisih eksekusi dalam tick.
  function perkiraan(hari, s, { masuk = 0.5, keluar = 0.5, panjang = 20, kali = 1000, biji = 7 } = {}) {
    const R = acakBiji(biji),
      fb = s.feeB / 100,
      fj = s.feeJ / 100,
      hasil = [],
      turunan = [];
    for (let k = 0; k < kali; k++) {
      const daftar = hari.map(() => hari[(R() * hari.length) | 0]);
      let eq = s.modal,
        pk = eq,
        dd = 0,
        dijual = 0; // nilai saham kemarin yang dijual hari ini
      for (let h = 0; h <= panjang; h++) {
        const K = h < panjang ? [...daftar[(R() * hari.length) | 0]] : [],
          n = Math.min(s.posisi, K.length);
        for (let i = 0; i < n; i++) {
          const j = i + ((R() * (K.length - i)) | 0);
          [K[i], K[j]] = [K[j], K[i]];
        }
        const pilih = K.slice(0, n),
          beli = pilih.map(([p, f]) => p + masuk * f),
          B = bagiDana(beli, { ...s, modal: eq });
        let dibeli = 0,
          jual = 0,
          laba = 0;
        pilih.forEach(([p, f, g], i) => {
          const q = B.lot[i] * LOT,
            j = Math.max(0, p * (1 + g / 100) - keluar * f);
          dibeli += q * beli[i];
          jual += q * j;
          laba += q * (j * (1 - fj) - beli[i] * (1 + fb));
        });
        if (s.meterai && dijual + dibeli > METERAI.batas) eq -= METERAI.tarif;
        eq += laba;
        dijual = jual;
        pk = Math.max(pk, eq);
        dd = Math.max(dd, 1 - eq / pk);
      }
      hasil.push(eq - s.modal);
      turunan.push(dd * 100);
    }
    hasil.sort((a, b) => a - b);
    turunan.sort((a, b) => a - b);
    const q = (a, x) => a[Math.min(a.length - 1, Math.floor(x * a.length))];
    return { p5: q(hasil, 0.05), p25: q(hasil, 0.25), tengah: q(hasil, 0.5), p75: q(hasil, 0.75), p95: q(hasil, 0.95), rugi: (hasil.filter(x => x < 0).length / kali) * 100, dd: q(turunan, 0.5), dd95: q(turunan, 0.95), turun10: (turunan.filter(x => x >= 10).length / kali) * 100 };
  }

  // ---------- profil saham ----------
  const JAM = [
    ['09.00', 540, 570],
    ['09.30', 570, 630],
    ['10.30', 630, 720],
    ['13.30', 810, 870],
    ['14.30', 870, 950]
  ];
  // Seberapa cocok saham ini discalping dengan biaya dan modal di setelan s.
  // Ukuran utamanya: kalau membeli kapan saja di jam yang diizinkan, seberapa sering
  // harga sempat naik cukup jauh untuk menutup biaya sebelum batas waktu tahan habis.
  function profil(d, s) {
    return simpan(d, `profil:${[s.tahan, s.s1, s.a1, s.b1, s.s2, s.a2, s.b2, s.jamTutup, s.istirahat, s.feeB, s.feeJ, s.selip, s.selipL, s.caraBeli, s.tembus, s.modal, porsiDari(s), s.bagian, s.strategi, JSON.stringify(s.par?.sore || 0)].join(',')}`, () => {
      const p = d.c[d.n - 1],
        naikT = [],
        hariNilai = [],
        gap = [],
        jam = JAM.map(([nama]) => ({ nama, n: 0, gerak: 0, nilai: 0 }));
      let perlu = 0,
        ara = 0,
        arb = 0,
        kunciAra = 0,
        kunciArb = 0,
        lolos = 0;
      for (const H of d.H) {
        let v = 0,
          hi = 0,
          lo = Infinity,
          ka = false,
          kb = false;
        for (let i = H.a; i < H.b; i++) {
          const r = d.c[i] * d.v[i],
            z = JAM.findIndex(([, a, b]) => d.m[i] >= a && d.m[i] < b);
          v += r;
          hi = Math.max(hi, d.h[i]);
          lo = Math.min(lo, d.l[i]);
          ka ||= d.l[i] >= H.atas; // sepanjang bar tidak ada yang menjual di bawah ARA
          kb ||= d.h[i] <= H.bawah; // sepanjang bar tidak ada yang membeli di atas ARB
          if (z >= 0) {
            jam[z].n++;
            jam[z].gerak += (d.h[i] - d.l[i]) / H.f;
            jam[z].nilai += r;
          }
          if (!bolehBeli(d, s, i, 'cepat')) continue;
          let pk = 0;
          for (let k = i; k < H.b && d.ses[k] === d.ses[i] && d.mb[k] - d.mb[i] < s.tahan; k++) pk = Math.max(pk, d.h[k]);
          const t = (pk - d.o[i]) / H.f,
            b = impas(d.o[i], H.f, s).pasar + (s.tembus ? 1 : 0);
          naikT.push(t);
          if (t >= b - EPS) lolos++;
        }
        hariNilai.push(v);
        if (H.tutup0 !== null) gap.push(Math.abs(d.o[H.a] / H.ref - 1) * 100);
        if (hi >= H.atas) ara++;
        if (lo <= H.bawah) arb++;
        if (ka) kunciAra++;
        if (kb) kunciArb++;
      }
      perlu = impas(p, d.f, s).pasar + (s.tembus ? 1 : 0);
      const total = jam.reduce((a, z) => a + z.nilai, 0),
        vol = median([...rataVol(d, 20)].filter(Number.isFinite)),
        r = {
          harga: p,
          f: d.f,
          tickPersen: (d.f / p) * 100,
          biaya: biayaPersen(p, s, d.f),
          perlu, // tick di atas harga pasar yang dibutuhkan supaya impas
          naik: naikT,
          peluang: naikT.length ? (lolos / naikT.length) * 100 : 0,
          nilaiHari: median(hariNilai),
          lotModal: Math.floor((s.modal * porsiDari(s)) / 100 / (p * LOT)),
          lotVol: s.bagian > 0 && vol >= 0 ? Math.floor((vol * s.bagian) / 100 / LOT) : Infinity,
          kosong: (1 - d.isi) * 100,
          hari: d.H.length,
          ara, // hari yang menyentuh ARA
          arb,
          kunciAra, // hari yang sempat terkunci ARA
          kunciArb,
          gap: gap.length ? median(gap) : 0,
          rentang: rentangHari(d).kini, // rata-rata 14 hari terakhir, % dari penutupan terakhir
          rentangHari: rentangHari(d).hari.slice(-20),
          jam: jam.filter(z => z.n).map(z => ({ nama: z.nama, gerak: z.gerak / z.n, bagian: total ? (z.nilai / total) * 100 : 0 }))
        };
      // patokan aplikasi ini, bukan ketentuan bursa
      const S0 = strategi(s.strategi),
        P0 = nilaiPar(s),
        syarat = k => P0[k];
      r.kelas =
        d.papan === 'khusus' || d.cat.lelang
          ? 'khusus'
          : S0.polos
            ? d.papan === 'akselerasi'
              ? 'akselerasi' // tidak ikut pra-pembukaan
              : !(r.rentang >= 0)
                ? 'kurang'
                : r.kosong > 50 || (r.nilaiHari > 0 && r.nilaiHari < 1e9)
                  ? 'sepi'
                  : r.harga >= syarat('h')
                    ? 'tinggi'
                    : r.tickPersen > syarat('t') + EPS
                      ? 'tick'
                      : r.rentang < syarat('r') - EPS
                        ? 'sempit'
                        : r.lotModal < 1
                          ? 'mahal'
                          : r.kunciArb / r.hari > 0.05
                            ? 'rawan'
                            : 'layak'
          : r.hari < 5
            ? 'kurang'
            : r.kosong > 50 || (r.nilaiHari > 0 && r.nilaiHari < 1e9)
              ? 'sepi'
              : r.peluang < 30
                ? 'sempit'
                : r.lotVol < r.lotModal / 2
                  ? 'tipis'
                  : r.kunciArb / r.hari > 0.05
                    ? 'rawan'
                    : r.peluang < 50 || r.kosong > 20
                      ? 'pas'
                      : 'layak';
      return r;
    });
  }

  return {
    LOT, METERAI, BERLAKU, AWAL, STRATEGI, strategi, fraksi, persenAra, persenArb, batas, turun, naik, sesiHari, adaBursa, bursaBerikut, tglDari, median,
    rapikan, bacaTeks, angka, waktu, contoh, ema, vwap, rsi, rataVol, puncak, puncakAwal, sinyal, nilaiPar, batasLelang, level, impas, slipBeli, slipJual, biayaPersen, gayaDari, porsiDari, bolehBeli, tepi, rentangHari, mingguLalu, bulanLalu, aturPapan, profil, uji, ringkas, pengacak, undiUrutan, bagiDana, perkiraan
  };
})();
