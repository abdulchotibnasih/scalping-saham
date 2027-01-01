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

Akibatnya, biaya melonjak tepat di batas kelompok. Tabel ini memakai fee beli 0,15%, fee jual 0,25%, dan slippage rata-rata setengah tick di tiap sisi:

| Harga | 1 tick dari harga | Biaya sekali beli dan jual |
|---|---|---|
| Rp100 | 1,00% | 1,40% |
| Rp199 | 0,50% | 0,90% |
| **Rp200** | **1,00%** | **1,40%** |
| Rp498 | 0,40% | 0,80% |
| **Rp500** | **1,00%** | **1,40%** |
| Rp1.000 | 0,50% | 0,90% |
| Rp1.995 | 0,25% | 0,65% |
| **Rp2.000** | **0,50%** | **0,90%** |
| Rp4.990 | 0,20% | 0,60% |
| **Rp5.000** | **0,50%** | **0,90%** |
| Rp10.000 | 0,25% | 0,65% |

Harga yang sedikit di bawah batas kelompok paling ringan biayanya. Harga yang baru masuk kelompok berikutnya paling berat.

**Yang dilakukan sistem:** target, stop, slippage, dan titik impas dihitung dalam tick sesuai kelompok harganya. Sore kuat menolak saham yang 1 tick-nya lebih dari 0,8% harga.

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
- ARB-nya baru dipersempit dari 15% menjadi 7% pada 19 Oktober 2026, setelah IHSG jatuh 11,57% dalam sehari. Penurunan besar sekarang terbagi ke beberapa hari: sejak itu, saham yang ditutup turun 6,5% atau lebih besoknya rata-rata dibuka turun lagi 2%.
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

Selain dua sesi itu ada dua lelang harga. Order jual dan beli dikumpulkan dulu, lalu dipertemukan di satu harga:

| Lelang | Order dipasang | Tidak bisa diubah atau dibatalkan | Order dipertemukan |
|---|---|---|---|
| Pra-pembukaan | mulai 08.45 | mulai 08.56 | 08.58 sampai 08.59, menjadi harga pembukaan |
| Pra-penutupan | mulai 15.50 | mulai 15.56 | pukul 16.00, menjadi harga penutupan |

Sejak 9 Desember 2024 pra-pembukaan berlaku untuk papan Utama, Pengembangan, dan Ekonomi Baru, tidak lagi hanya LQ45. Karena semua order mendapat satu harga, di lelang tidak ada selisih bid dan offer. Ini cara masuk dan keluar yang paling murah.

Penelitian di BEI menemukan volume dan volatilitas membentuk huruf U: tinggi setelah buka, sepi di tengah hari, lalu naik lagi menjelang tutup.

**Yang dilakukan sistem:** jam beli diatur terpisah untuk sesi 1 dan sesi 2. Posisi bisa ditutup sebelum istirahat siang supaya tidak kena loncatan harga. Jam ramai tiap saham dihitung dari datanya sendiri. Sore kuat hanya membeli di pra-penutupan dan menjual di pra-pembukaan. Strategi lain tidak memakai lelang.

## 5. Biaya jual lebih mahal, plus bea meterai

- Fee online umumnya sekitar 0,15% untuk beli dan 0,25% untuk jual. Selisihnya adalah pajak final 0,1% yang kena di setiap penjualan, untung atau rugi.
- Bea meterai Rp10.000 kena per hari kalau total transaksi di trade confirmation lebih dari Rp10 juta.

Meterai paling terasa untuk modal kecil. Beli Rp5,5 juta lalu dijual di hari yang sama berarti total sekitar Rp11 juta, dan meterainya 0,18% dari nilai beli. Untuk pembelian Rp25 juta hanya 0,04%.

**Yang dilakukan sistem:** fee, slippage, dan meterai dihitung terpisah, lalu ditunjukkan mana yang paling memakan hasil.

## 6. HAKA atau antre di bid

Karena satu tick cukup besar, harga sering diam di tempat dan antrean bid dan offer menumpuk.

- **HAKA** (hajar kanan, langsung mengambil offer): pasti dapat, tetapi rata-rata rugi setengah tick dari harga terakhir, karena harga terakhir kadang di bid dan kadang di offer.
- **Antre di bid:** lebih murah, tetapi sering tidak dapat. Yang lebih berbahaya, antrean biasanya dapat justru saat harga sedang turun.

**Yang dilakukan sistem:** kedua cara bisa diuji dan dibandingkan langsung. Antrean bid dianggap dapat hanya kalau harga turun melewatinya. Target dianggap kena hanya kalau harga menembusnya 1 tick, karena order jual Anda juga ikut antre.

## 7. Praktis hanya bisa beli dulu

BEI mengosongkan daftar saham yang boleh di-short untuk November 2026, Desember 2026, dan Januari 2027.

**Yang dilakukan sistem:** hanya menguji posisi beli.

## 8. Gaya dagang yang lazim di sini

- **Open = Low:** harga tidak pernah turun di bawah pembukaan, dianggap tanda pembeli menguasai pagi itu.
- **BPJS (beli pagi jual sore):** ikut saham yang kuat sejak pagi, dijual sebelum tutup.
- **BSJP (beli sore jual pagi):** beli saham yang kuat menjelang tutup, dijual besok pagi. Risikonya harga dibuka jauh di bawah stop.

Ketiganya diuji dengan biaya lengkap. Sejak Oktober 2026, Open = Low dan BPJS rugi 0,7% sampai 0,9% per transaksi di saham besar, dan BSJP biasa rugi 0,26% di semua saham. Yang masih untung hanya BSJP dengan syarat ketat, di sistem ini disebut **Sore kuat**. Rinciannya di [RISET-SCALPING.md](RISET-SCALPING.md).

**Ritmenya bisa berubah.** Beli sore jual pagi lebih mudah sebelum Oktober 2026. Setelah MSCI membuka konsultasi untuk mengeluarkan Indonesia dari kelompok Emerging Market, nilai transaksi bursa menyusut dari sekitar Rp32 triliun sehari (Januari 2026) menjadi Rp7 triliun (Desember 2026), dan kandidat yang besoknya dibuka naik turun dari 57% menjadi 47%. Syarat Sore kuat diperketat karena itu.

**Saham yang naik terlalu cepat sering disuspensi.** Dari saham yang memenuhi syarat lain tetapi sudah naik lebih dari 60% dalam sebulan, 21 dari 100 disuspensi besoknya. Saat dibuka lagi bisa terkunci ARB berhari-hari, dan ruginya pernah 46%. Di bawah batas itu hampir tidak ada yang disuspensi.

**Yang dilakukan sistem:** Sore kuat menjadi strategi utama. Loncatan harga semalam ikut dihitung, dan pengamannya adalah pembagian dana ke beberapa saham.

## 9. Likuiditas timpang

Saham besar ramai tetapi geraknya sempit. Saham lapis bawah geraknya jauh tetapi antreannya tipis.

**Yang dilakukan sistem:** ukuran beli dibatasi 10% dari volume rata-rata per bar (bisa diubah), dan tiap saham dinilai sebelum diuji:

Untuk Sore kuat:

| Penilaian | Syaratnya |
|---|---|
| Layak dipantau | rentang harian rata-rata 14 hari minimal 7%, harga di bawah Rp2.000, 1 tick paling besar 0,8% dari harga, dan 1 lot-nya muat di jatah Anda |
| Kurang lincah | rentang hariannya di bawah 7% |
| Harga tinggi | harganya Rp2.000 ke atas |
| Tick mahal | 1 tick lebih dari 0,8% dari harga |
| Terlalu mahal | 1 lot lebih besar dari jatah tiap saham |
| Terlalu sepi | nilai transaksi di bawah Rp1 miliar sehari, atau lebih dari separuh bar kosong |
| Rawan terkunci | terkunci ARB di lebih dari 5% hari |
| Data kurang | data di bawah 7 hari |
| Tidak bisa | papan Akselerasi atau Pemantauan Khusus, karena tidak ikut pra-pembukaan biasa |

Untuk scalping cepat:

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
- Pra-pembukaan untuk hampir semua saham: [EmitenNews, Desember 2024](https://emitennews.com/news/bei-saham-di-3-papan-ini-masuk-pre-opening-pada-9-desember-2024/10). Periode order tidak bisa dibatalkan: [Kontan, 6 Desember 2024](https://investasi.kontan.co.id/news/catat-mulai-2025-investor-tak-bisa-lagi-sembarangan-batalkan-pesanan-saham)
- Jadwal lelang dan periode tidak bisa dibatalkan (Kep-00158/BEI/10-2026): [HeyGoTrade](https://www.heygotrade.com/id/edukasi/jam-buka-bursa-saham-indonesia/)
- Jatuhnya IHSG 16 Oktober 2026 dan konsultasi MSCI: [Katadata](https://katadata.co.id/finansial/bursa/6ad1890554503/ihsg-dibuka-trading-halt-8-01-imbas-msci-kapitalisasi-pasar-menguap-rp-760-t). ARB menjadi 7%: [Bisnis.com, 19 Oktober 2026](https://market.bisnis.com/read/20261019/7/2013651/bei-pangkas-batas-auto-rejection-bawah-arb-jadi-asimetris-7)
- Jam perdagangan: [Metro TV News](https://www.metrotvnews.com/read/b7WCmZ00-wajib-tahu-simak-jam-operasional-perdagangan-saham-di-bei)
- Pola U: volume, [Syamni, Jurnal Manajemen Teori dan Terapan 2009](https://e-journal.unair.ac.id/JMTT/article/download/2377/1732/5883); volatilitas di semua kelompok fraksi, [katalog Perpusnas](https://ios.perpusnas.go.id/Record/IOS18064.20281282/TOC)
- Bea meterai per trade confirmation harian: [Kontan, penjelasan BEI](https://investasi.kontan.co.id/news/simak-penjelasan-detail-manajemen-bursa-efek-indonesia-terkait-pengenaan-bea-meterai), [Kontan, batas Rp10 juta](https://insight.kontan.co.id/news/mayoritas-anggota-bursa-jadi-pemungut-bea-meterai)
- Short selling: [Kontan, November 2026](https://investasi.kontan.co.id/news/tak-ada-saham-yang-bisa-ditransaksikan-short-selling-pada-periode-november-2026), [EmitenNews, Desember 2026](https://emitennews.com/news/dua-bulan-berturut-short-selling-kembali-ditiadakan-bei-di-desember), [CNBC Indonesia, Januari 2027](https://www.cnbcindonesia.com/market/20261229071838-17-797922/bei-umumkan-daftar-efek-transaksi-margin-short-selling-januari-2027)

Aturan resmi dan perubahannya ada di [idx.co.id](https://www.idx.co.id/id/peraturan/peraturan-bei/).
