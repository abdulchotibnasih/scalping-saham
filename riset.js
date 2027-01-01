// Ringkasan hasil riset di data asli sampai 30 Desember 2026. Cara mengujinya, batasannya, dan sumber datanya ada di RISET-SCALPING.md.
// Tidak memuat kode saham, tanggal, atau data harga bursa.
const Riset = (() => {
  'use strict';

  // rata-rata per transaksi dalam %. menang = untung setelah fee, naik = besoknya dibuka lebih tinggi
  // kini = sejak Oktober 2026. lalu = sebelumnya
  // sore, lama, bsjp: harga resmi semua saham sejak 9 Desember 2024, beli di penutupan, jual di pembukaan besok, hanya kena fee 0,40%.
  // Yang dibuka terkunci ARB, termasuk sesudah suspensi, baru dihitung terjual saat ada pembeli
  // strategi lain: lalu = 518 saham per menit (Juli 2022 sampai Januari 2023), kini = 20 saham besar per menit (20 Oktober sampai 30 Desember 2026), dengan selisih harga setengah tick per sisi
  const strategi = {
    sore: { lalu: { n: 898, menang: 62, naik: 63, kotor: 1.21, bersih: 0.80, t: 6.8 }, kini: { n: 115, menang: 56, naik: 56, kotor: 0.96, bersih: 0.56, t: 2.4 } },
    bsjp: { lalu: { n: 16261, menang: 38, naik: 42, kotor: 0.31, bersih: -0.09, t: -1.9 }, kini: { n: 2084, menang: 32, naik: 36, kotor: 0.14, bersih: -0.26, t: -2.2 } },
    breakout: { lalu: { n: 11469, menang: 16, kotor: -0.18, bersih: -1.12, t: -53.2 }, kini: { n: 628, menang: 12, kotor: -0.10, bersih: -0.84, t: -21.6 } },
    orb: { lalu: { n: 11472, menang: 16, kotor: -0.26, bersih: -1.24, t: -52.8 }, kini: { n: 466, menang: 16, kotor: -0.05, bersih: -0.82, t: -15.0 } },
    vwap: { lalu: { n: 30393, menang: 12, kotor: -0.16, bersih: -1.16, t: -82.4 }, kini: { n: 1481, menang: 13, kotor: -0.03, bersih: -0.80, t: -22.2 } },
    ema: { lalu: { n: 25864, menang: 9, kotor: -0.17, bersih: -1.24, t: -95.9 }, kini: { n: 1011, menang: 10, kotor: -0.07, bersih: -0.85, t: -22.8 } },
    rsi: { lalu: { n: 17631, menang: 12, kotor: -0.17, bersih: -1.14, t: -66.8 }, kini: { n: 703, menang: 12, kotor: -0.10, bersih: -0.85, t: -14.1 } },
    openlow: { lalu: { n: 4922, menang: 16, kotor: -0.16, bersih: -1.22, t: -29.8 }, kini: { n: 153, menang: 16, kotor: -0.09, bersih: -0.87, t: -5.5 } },
    bpjs: { lalu: { n: 6352, menang: 22, kotor: -0.27, bersih: -1.27, t: -27.3 }, kini: { n: 214, menang: 27, kotor: 0.04, bersih: -0.70, t: -5.2 } }
  };
  // aturan Sore kuat versi pertama: naik 5% sampai 20%, rentang harian minimal 5%, 1 tick paling besar 0,8%
  const lama = { lalu: { n: 6233, menang: 55, naik: 57, kotor: 0.70, bersih: 0.30, t: 3.7 }, kini: { n: 704, menang: 45, naik: 47, kotor: 0.38, bersih: -0.02, t: -0.1 } };
  // per kuartal: [nama, tahun, besoknya dibuka naik % versi pertama, versi sekarang]
  const kuartal = [
    ['Jan–Mar', 2025, 56, 63],
    ['Apr–Jun', 2025, 57, 62],
    ['Jul–Sep', 2025, 60, 52],
    ['Okt–Des', 2025, 57, 60],
    ['Jan–Mar', 2026, 58, 64],
    ['Apr–Jun', 2026, 54, 69],
    ['Jul–Sep', 2026, 57, 61],
    ['Okt–Des', 2026, 47, 56]
  ];

  // Kandidat Sore kuat per hari, urutan harinya diacak. Satu kandidat ditulis 5 huruf basis 36:
  // 2 huruf harga beli (dibulatkan ke 2 angka penting), 1 huruf kelompok tick, 2 huruf hasil kotor sampai dijual (0,1%).
  const sandi = {
    lalu:
    '2p08c..3918h2o0912p08c.3h1aa4c2992x18s.3c18c..3l18o2y18z2n08q3018q.2p08o..2o08c3918x3418i2l08r.3718n.3m1ay5028r3z28k' +
    '.3b1bp.3718c5429m.2u08l..3719a.4428c2m07j...3g18l.5428g2m08c......5729t..3j19s3g18c2m08x..2k0b83s18u3a19t..5428x.432' +
    '9d5028m2m07q...2t0a7..4o28c4a28j...2m08j2l08r3518u.2q06j2p08i..3518u5228g.2l08k3518o2q07k3m18c2x18k.2m0943n17s..3718' +
    'o.2q08c...3a18s2u09m.2s08h.2x18c2p07p.331863a18m.3718n.2r08c2r08c.3118c.4a28c2p09b5a28c2l08j.2x17w2q07l..5428c4k28c4' +
    '228r3q18l4i28c.2z18c4228c.562954k28i2m08j40297442952o09e3919j2o09r4e2au2r0974b2933519v4428c4i2a12o08p2l09l2m08c4e291' +
    '2k09g2s09l562972l0972r09i341973c18c4027w4c28j.2r08h3l1973g18q2n0a6331995328z3918n4c28c.2o08p2o0982r08h....48285.2n08' +
    'j.2q08y3i1972o08i4q28n3y28s4228r..482942t08v2m08r2x17o2n05p.5428t2z18r.2o08i2l08r5128c.5628c4228k2p096.2p086..3s19l2' +
    'l08s.3118j.2o08c2m085.4828x5728l.5728c.2t08l2l08s3g19v.2x190..2m08j3318j2q08c.3418c2x18c.2m08r.2t08c5728i5328g5328k.' +
    '.2l08k..2t07a3117r2p08i2n0934q28t...2p09n...2m08c3318i.2k08s2n08c..4528q2x18c.5029l.3118j2q08h2y1843q1942l08c.2t08c.' +
    '2m07r2n06g3518i3o18m.4k29n2k08c.552895928p.58284.4828q3919j2y18k2p08i2r08c2y18c3i18g2q08c5429l2m08r4z28m.2o08p..3718' +
    'c2n08c502875129q.2s0a1.2l08k3918c3d18m.54285.2m08j4i28i..2n08i2s09c3z270.311854l28c.2t08m2p080...4g28i2o09k3018c.361' +
    '8i2s08h.452852r0ac50282.2m0942m09b..3918c.2m08r2q08c.4k29c2x18k5928v2m08c35190.5528j.4y28r2n08c.2o08c2t08c.....2y18c' +
    '2n085532853i18c2z17i3317f3817q2n0852m08c4x28h..5729a2y17h3519d2p0505929c.3h18y.3118j5528c.3h18u2s0962q08c3218c592845' +
    '62912r0aa2l06v2m08c3917q.3k18g2m08j2p08c.3q18l3a18h572863018j...3818c3f18c.3118c2m08j..3e18c.2n08c.5728c5128y2o08o3b' +
    '18m2p08o4k28o3918s2l08r2l0973619b2p08i2m09i4428c2n0984j28i2l08z5828c2t09e5928k2t08c3n1953h18y3m18w2m08j2t08v572964i2' +
    '8c2o08v2r08s5728x.2n08p.2l06o.2t08c2o08u3018y3h18c5528z5528m2o0982z18y2s08w2p08u301943718c3q1942s08c2o08i..5829h..2y' +
    '17p2z18r.301942o0965628f..5128g2y1973f18q.4a28j.3118c5628m..3118j2u0933i17v...2o08i.2m09c3e19t.2o09e3e18c2q073.58284' +
    '.2q08h3118c2y18c.4w28m5528f2t08l502f0.2s07s3418c.2m08c2o08o.2o08u2n08c3918h5928p.2o0973b19r5429c2q09a542942m0ab3918y' +
    '3a18n4n28t2q09850295.2n08q2n08c3918h5528j3618c2q09p4828c.2n08w.4c28c2t08c.522a92o08v2s08c..4j28c3118j2z18j311852q06z' +
    '.2m08c2n07l5128c32192..2z18c2z18r5328k3618i2o0ah5a291522843n18m2s08w2o08i...5228g.4l29h.3018c.2o08u3518u.3b18h2x18c.' +
    '5928p2z18c3718c3l18c4428c.2m08c.2p08o.2q08y4m28c.2q08c2y18c..2q08i.3l18g2s08c3618i4c28w2q08i2s08h3018c5328k.2z18r.30' +
    '18j5528j3118j2s08c4828c3317z2z18r4228k2m08c3f18h3j18c3718t4a28c2n08j5228x.55266...2l09w.5628p3018q2k08s4228c4e28p2y1' +
    '8z3j18l4u28c.3k18g2u09d2m08x2m08c..2l08c2p08i.3418v2z18r.3e18q...4i28c3f19d.2m08c.532973g18h.3p18v371952l0a22z19k.52' +
    '27j..4k28o3218p2p08i2z1955328c5228c2s08m4728j2p09s3618c3318c4029n4o28i.3a182.2m09a4o28c5728l3018q2y18z2r08c3318c..57' +
    '28f2s09q2s09g331925628p.381an.3118c.2m08j.2m0dw2t08c.3e190.2n08w3318p3a17r.2z18c3818t2s08c2q08i3018x3f18q4e28c3018j5' +
    '328g4h28c52291.2m08c2u08v.2x18k..2m08j.2r08h4728q.2u08l3119h2l0972n08c.5128u2r08c.3p18c2q08i3p18l.2o08c2q08c.3b18h..' +
    '3m1a02p0902l07i.2y18c3318p..2n08w..2n08c.2n08c.2l08c5128c.3z28c2l08j.2m08j.5128h2q08c2t08c2m05w..2z18c2w09z.5628f542' +
    '94391932z18j3f18q3918s3j18g2m08y5828k5728l5028c..4m28c.3g18c2u08c.2y18c4828q.2l08k2l08s5428u.3j1962y18c.2o08c3l17n2q' +
    '09r3l18c.2o08c3618i.522804t28n4n28n.2u0833e18h2m0943h18g2x18c2o08c.5928k3718t.5628y3a18s2p08c2t08v2y1a22z18c3118j442' +
    '8j311933d18c.2p08u3418i5728r3718i2o08o2m09b...2s08c2m08c3318i2r07r.522a5351913e19e2l08c.2m08j3k18c2m08j.2o08c4e28c..' +
    '.2z18c.2m07j...512a04u28c.2n08c.3u18c3619z2n0935228o..3e18c.4l29b3e19j.3l18o2o08c5529x5928m2t08m.351fa3118c4g28v2m08' +
    'j5328k..3z28c4k28i.4q2993118c2y18k5528m301a44w29i.5628s.2z1a62l08c.4428j3119u.2s08w..4y28c2o08p..3v18k5928s2m09b5229' +
    'a.2m08c..3018y.2y18c2s08c.2p08c2o08v572862q07k3818c2o08p.3s1933018c...5128g3g18c.2z18y4f27a2l084.2l08c3418o.2m08c2m0' +
    '8c3o1823o18c3b1al2z18c2r08m2n08c2l08c.2u08c4328r.2l08c3418i.5229a.3518i.2u08c2s09g3518o2q08h2u08c3318c4d28i5028c2r08' +
    'h...2s096..5428f2x18c.3z2f12p09b5228g.3h19y.4o28t2y184.4w2822p08c552893818y3218j4q28i2o08i.2n08w.2p096.2t08c3d18c2r0' +
    '9o2u08l2q081.3l18w4n28c2m08c5928n5028m..2q08h.5128c2p08c2n08q....3918x2m08c.3618c3c18h..3o18m.3c18c3317f2x18k..3818c' +
    '2o08c3b18h.4328c2o09r3118c2o0a92m08q.2m08c2m06y542952m08j..2s08c3918n5128q4l28i5628c2q08i2s08w2y19f2q08t3n18m3318i2z' +
    '18y3n19z3j18c2n099.522a82m095.4s28c......3718c.3618o.5428c462913j17z..542a9.2m07y.3018q.2y18k.2q0b6.5028v.5728o.2z18' +
    'r4a2a82n0852n08c2l08k3118j..3e18c3418c......2l08k2t08v.2n08w2l08r2y18s...5628f.3818c2s08h2l08k.2q08c.542494m26k5727d' +
    '3e15x.2q08i2m08j4y28r.3c1872l08z.4i28u3418v3618o.2q08c4727y52288...2q08c2q08n.562952x18k2q08i5428g..2o08p2l08k.2y18k' +
    '4k28c.2r08m3718z2m08j.2n08c..2o08c2p08c2s0822m08j2l07p2t08c2u08l.2s06x5328c301f63n18c.2m08q4i28o.4d2922x1903217s.2q0' +
    '7q5428j.2t08c5428y5228g.3918s3b18c.3j18c...3018c4t27w.2s08h4k2df..4828q2q08c2n08q.2n0aw2n08w2p08c3a18c.2s08w..4u28s3' +
    'e18c.2z18r3q18c2z1am4j28o2x18c3q18c2o08c...',
    kini:
    '...2t08c..2l07x2t08c2q08s2q08c5228w.2z18r2n0923o18c5828c.402842p08i2l08c3c18c...2n08i2m08q.3c18w3318j2x18k2q08y.2l08' +
    'k.2o08p3j18c3518u3518u2l08k2r08h3818c.58281.4a2933o18v2m08j..4k28o...3118c3818c.2o098.3118q...3i18p.3218c502822n07y2' +
    'l08s2o08i...582a7....4628q..4428r.3417t4f27n4e2912q08c2q08c.2o08c5028c.4828c2n08i.2q093...2o08c.2r0974p29w2o07z4m28c' +
    '2n08c2r07r...2m08c.4l28c3318c..3418c3419e2y18s2p08u2o08p2l08k.2t09o4r293.2m08y.3018c3318c2l07p4v28s.4627d.4i2b73f18v' +
    '2z18c311852m07q482bl2m08q.502912p0812t09n3518c2l08k5728q2m08x.2m08y.3r17u3318c2l08k2o07h2l08z2p08c3618i2q08n4228c2m0' +
    '8c3717v4o28c.2o08v2l07x5328v.2q08t2m08x.4928x.2s09g35190'
  };
  const TICK = [1, 2, 5, 10, 25],
    buka = teks =>
      teks.split('.').map(h =>
        (h.match(/.{5}/g) || []).map(x => {
          const a = parseInt(x.slice(0, 2), 36);
          return [(10 + (a % 90)) * 10 ** ((a / 90) | 0), TICK[x[2]], (parseInt(x.slice(3), 36) - 300) / 10];
        })
      ),
    hari = { lalu: buka(sandi.lalu), kini: buka(sandi.kini) };

  return {
    sampai: '2026-12-30',
    saham: 805,
    hariSaham: 149636, // saham-hari yang cukup ramai
    ditahan: -2.2, // kandidat sejak Oktober 2026: rata-rata perubahan harga dari pembukaan sampai penutupan besoknya, %
    // saham yang memenuhi semua syarat kecuali batas kenaikan sebulan: berapa dari 100 yang besoknya disuspensi, dan hasil terburuknya, %
    terlaluTinggi: { suspensi: 21, terburuk: -46 },
    strategi,
    lama,
    kuartal,
    hari
  };
})();
