# Watak saham Indonesia dan akibatnya untuk scalping

Scalping mencari untung kecil berkali-kali, jadi biaya dan aturan bursa menentukan hasilnya sama besar dengan sinyalnya. Dokumen ini menjelaskan watak bursa kita, akibatnya, dan cara sistem ini menanganinya.

Aturan diperiksa 1 Januari 2027. Sumbernya ada di bagian akhir.

## 1. Satu tick bisa murah atau sangat mahal

Harga saham di BEI bergerak dalam tick yang bertingkat. Kelompoknya ditentukan penutupan kemarin dan berlaku sehari penuh.

| Harga | 1 tick |
|---|---|
| Di bawah Rp200 | Rp1 |
| Rp200 sampai di bawah Rp500 | Rp2 |
| Rp500 sampai di bawah Rp2.000 | Rp5 |
| Rp2.000 sampai di bawah Rp5.000 | Rp10 |
| Rp5.000 ke atas | Rp25 |

Akibatnya, biaya melonjak tepat di batas kelompok. Tabel ini memakai fee beli 0,15%, fee jual 0,25%, dan slippage 1 tick di tiap sisi:

| Harga | 1 tick dari harga | Biaya sekali beli dan jual |
|---|---|---|
| Rp100 | 1,00% | 2,40% |
| Rp199 | 0,50% | 1,41% |
| **Rp200** | **1,00%** | **2,40%** |
| Rp498 | 0,40% | 1,20% |
| **Rp500** | **1,00%** | **2,40%** |
| Rp1.000 | 0,50% | 1,40% |
| Rp1.995 | 0,25% | 0,90% |
| **Rp2.000** | **0,50%** | **1,40%** |
| Rp4.990 | 0,20% | 0,80% |
| **Rp5.000** | **0,50%** | **1,40%** |
| Rp10.000 | 0,25% | 0,90% |

Harga yang sedikit di bawah batas kelompok paling ringan biayanya. Harga yang baru masuk kelompok berikutnya paling berat.

**Yang dilakukan sistem:** target, stop, slippage, dan titik impas dihitung dalam tick sesuai kelompok harganya. Langkah Pilih saham menunjukkan seberapa sering gerak sahamnya cukup untuk menutup biaya.

## 2. Naiknya jauh, turunnya pendek, dan bisa terkunci

Batas harga untuk Papan Utama, Pengembangan, dan Ekonomi Baru, berlaku 1 Januari sampai 30 Juni 2027:

| Penutupan kemarin | ARA | ARB |
|---|---|---|
| Rp1 sampai Rp10 | Rp1 | Rp1 |
| Rp11 sampai Rp14 | 35% | Rp1 |
| Rp15 sampai Rp200 | 35% | 7% |
| Di atas Rp200 sampai Rp5.000 | 25% | 7% |
| Di atas Rp5.000 | 20% | 7% |

- **Di ARA** antrean beli menumpuk, jadi Anda belum tentu dapat barang.
- **Di ARB** tidak ada pembeli, jadi stop tidak bekerja. Saham Rp1.000 yang terkunci ARB tiga hari berturut-turut turun ke Rp930, Rp865, lalu Rp805. Ruginya 19,5%, padahal stop-nya mungkin hanya 4 tick.

**Yang dilakukan sistem:** pembelian di ARA dibatalkan. Posisi yang terkunci ARB dibawa sampai ada pembeli, termasuk ke hari berikutnya. Saham yang terkunci ARB lebih dari 5% hari ditandai rawan. Tiket menolak kalau target di atas ARA atau stop di bawah ARB. Data lama dihitung dengan batas yang berlaku pada tanggal itu.

## 3. Tidak semua papan bisa discalping

- **Utama, Pengembangan, Ekonomi Baru:** perdagangan berjalan terus, dengan batas harga di atas.
- **Akselerasi:** perdagangan berjalan terus, tetapi batasnya 10% ke dua arah.
- **Pemantauan Khusus (notasi X):** memakai lelang berkala, hanya 5 sesi sehari (4 sesi pada hari Jumat). Anda tidak bisa keluar cepat. Sejak 28 September 2026 kriterianya dikurangi dan 92 saham kembali ke perdagangan biasa, jadi cek lagi notasinya sebelum membeli.

**Yang dilakukan sistem:** papan dipilih per saham. Saham Pemantauan Khusus ditolak, dan pola lelangnya juga dikenali dari data.

## 4. Dua sesi, istirahat siang, dan Jumat yang berbeda

| Hari | Sesi 1 | Sesi 2 |
|---|---|---|
| Senin sampai Kamis | 09.00 sampai 12.00 | 13.30 sampai 15.49 |
| Jumat | 09.00 sampai 11.30 | 14.00 sampai 15.49 |

Pra-penutupan dimulai 15.50. Penelitian di BEI menemukan volume dan volatilitas membentuk huruf U: tinggi setelah buka, sepi di tengah hari, lalu naik lagi menjelang tutup.

**Yang dilakukan sistem:** jam beli diatur terpisah untuk sesi 1 dan sesi 2. Posisi bisa ditutup sebelum istirahat siang supaya tidak kena loncatan harga. Jam ramai tiap saham dihitung dari datanya sendiri. Pra-penutupan tidak dipakai untuk transaksi.

## 5. Biaya jual lebih mahal, plus bea meterai

- Fee online umumnya sekitar 0,15% untuk beli dan 0,25% untuk jual. Selisihnya adalah pajak final 0,1% yang kena di setiap penjualan, untung atau rugi.
- Bea meterai Rp10.000 kena per hari kalau total transaksi di trade confirmation lebih dari Rp10 juta.

Meterai paling terasa untuk modal kecil. Beli Rp5,5 juta lalu dijual di hari yang sama berarti total sekitar Rp11 juta, dan meterainya 0,18% dari nilai beli. Untuk pembelian Rp25 juta hanya 0,04%.

**Yang dilakukan sistem:** fee, slippage, dan meterai dihitung terpisah, lalu ditunjukkan mana yang paling memakan hasil.

## 6. HAKA atau antre di bid

Karena satu tick cukup besar, harga sering diam di tempat dan antrean bid dan offer menumpuk.

- **HAKA** (hajar kanan, langsung mengambil offer): pasti dapat, tetapi rugi satu tick sejak awal.
- **Antre di bid:** lebih murah, tetapi sering tidak dapat. Yang lebih berbahaya, antrean biasanya dapat justru saat harga sedang turun.

**Yang dilakukan sistem:** kedua cara bisa diuji dan dibandingkan langsung. Antrean bid dianggap dapat hanya kalau harga turun melewatinya. Target dianggap kena hanya kalau harga menembusnya 1 tick, karena order jual Anda juga ikut antre.

## 7. Praktis hanya bisa beli dulu

BEI mengosongkan daftar saham yang boleh di-short untuk November 2026, Desember 2026, dan Januari 2027.

**Yang dilakukan sistem:** hanya menguji posisi beli.

## 8. Gaya dagang yang lazim di sini

- **Open = Low:** harga tidak pernah turun di bawah pembukaan, dianggap tanda pembeli menguasai pagi itu.
- **BPJS (beli pagi jual sore):** ikut saham yang kuat sejak pagi, dijual sebelum tutup.
- **BSJP (beli sore jual pagi):** beli saham yang kuat menjelang tutup, dijual besok pagi. Risikonya harga dibuka jauh di bawah stop.

**Yang dilakukan sistem:** ketiganya bisa diuji dengan biaya lengkap. Loncatan harga semalam ikut dihitung: kalau dibuka di bawah stop, penjualannya memakai harga pembukaan, bukan harga stop.

## 9. Likuiditas timpang

Saham besar ramai tetapi geraknya sempit. Saham lapis bawah geraknya jauh tetapi antreannya tipis.

**Yang dilakukan sistem:** ukuran beli dibatasi 10% dari volume rata-rata per bar (bisa diubah), dan tiap saham dinilai sebelum diuji:

| Penilaian | Syaratnya |
|---|---|
| Layak diuji | peluang menutup biaya minimal 50%, bar kosong paling banyak 20% |
| Pas-pasan | peluang menutup biaya 30% sampai 50%, atau bar kosong 20% sampai 50% |
| Terlalu sempit | peluang menutup biaya di bawah 30% |
| Terlalu sepi | nilai transaksi di bawah Rp1 miliar sehari, atau lebih dari separuh bar kosong |
| Terlalu tipis | volumenya hanya cukup untuk kurang dari separuh lot yang ingin Anda beli |
| Rawan terkunci | terkunci ARB di lebih dari 5% hari |
| Data kurang | data di bawah 5 hari |
| Tidak bisa | Papan Pemantauan Khusus atau pola lelang berkala |

"Peluang menutup biaya" adalah berapa persen kesempatan harga sempat naik sampai titik impas, kalau Anda membeli kapan saja di jam yang diizinkan. Batas-batas di tabel ini patokan aplikasi, bukan ketentuan bursa.

## Sumber

- Fraksi harga: [Fortune Indonesia](https://www.fortuneidn.com/market/luky/mengenal-fraksi-harga-saham-dalam-investasi-arti-dan-fungsi)
- Harga minimum Rp1 sejak 28 September 2026: [Katadata, 21 September 2026](https://katadata.co.id/finansial/bursa/6ab0fe985f085/harga-minimum-saham-jadi-rp-1-mulai-pekan-depan-auto-rejection-disesuaikan)
- ARA dan ARB sampai 30 Juni 2027 (Kep-00186/BEI/12-2026): [CNBC Indonesia, 23 Desember 2026](https://www.cnbcindonesia.com/market/20261223223255-17-796957/bei-perpanjang-aturan-arb-saham-hingga-juni-2027-ini-rinciannya), [Bisnis.com, 25 Desember 2026](https://market.bisnis.com/read/20261225/7/2032032/bei-perpanjang-batas-arb-hingga-juni-2027)
- ARB Rp1 untuk harga Rp11 sampai Rp14: [Bisnis.com, 20 Oktober 2026](https://market.bisnis.com/read/20261020/7/2014004/bei-ubah-batas-arb-saham-kategori-rp11-sampai-rp14-menjadi-rp1)
- Papan Pemantauan Khusus dan jadwal lelangnya: [Katadata, 29 September 2026](https://katadata.co.id/finansial/bursa/6abb5e58440ef/mengenal-aturan-fca-di-pasar-saham-dan-mekanisme-perdagangannya-apa-yang-baru), [Bisnis.com, 28 September 2026](https://market.bisnis.com/read/20260928/7/2007687/bei-ubah-ketentuan-papan-pemantauan-khusus-fca-berlaku-hari-ini-289)
- Jam perdagangan: [Metro TV News](https://www.metrotvnews.com/read/b7WCmZ00-wajib-tahu-simak-jam-operasional-perdagangan-saham-di-bei)
- Pola U: volume, [Syamni, Jurnal Manajemen Teori dan Terapan 2009](https://e-journal.unair.ac.id/JMTT/article/download/2377/1732/5883); volatilitas di semua kelompok fraksi, [katalog Perpusnas](https://ios.perpusnas.go.id/Record/IOS18064.20281282/TOC)
- Bea meterai per trade confirmation harian: [Kontan, penjelasan BEI](https://investasi.kontan.co.id/news/simak-penjelasan-detail-manajemen-bursa-efek-indonesia-terkait-pengenaan-bea-meterai), [Kontan, batas Rp10 juta](https://insight.kontan.co.id/news/mayoritas-anggota-bursa-jadi-pemungut-bea-meterai)
- Short selling: [Kontan, November 2026](https://investasi.kontan.co.id/news/tak-ada-saham-yang-bisa-ditransaksikan-short-selling-pada-periode-november-2026), [EmitenNews, Desember 2026](https://emitennews.com/news/dua-bulan-berturut-short-selling-kembali-ditiadakan-bei-di-desember), [CNBC Indonesia, Januari 2027](https://www.cnbcindonesia.com/market/20261229071838-17-797922/bei-umumkan-daftar-efek-transaksi-margin-short-selling-januari-2027)

Aturan resmi dan perubahannya ada di [idx.co.id](https://www.idx.co.id/id/peraturan/peraturan-bei/).
