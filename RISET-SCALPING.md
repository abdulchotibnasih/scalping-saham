# Riset: apa yang benar-benar menghasilkan di scalping saham BEI

Dikerjakan 1 Januari 2027. Semua angka di aplikasi yang menyebut "riset" berasal dari dokumen ini.

## Jawaban singkat

1. **Scalping cepat yang dijual di hari yang sama tidak lolos.** Tujuh strategi populer diuji di 518 saham dan semuanya rugi setelah biaya. BSJP biasa juga rugi. Setelannya diubah-ubah menjadi ribuan kombinasi, dan dari 5.016 yang transaksinya cukup untuk dinilai, tidak satu pun untung di periode uji.
2. **Yang lolos hanya satu aturan, "Sore kuat":** beli sekitar 20 menit sebelum sesi 2 berakhir, khusus saham yang hari itu sudah naik 5–20% dan memang biasa bergerak jauh, lalu jual di pembukaan besok. Rata-rata bersihnya sekitar +0,4% per transaksi.
3. **Keunggulannya tipis dan bergantung pada eksekusi.** Kalau setiap beli dan jual meleset 1 tick penuh, hasilnya menjadi −0,1% per transaksi.
4. **Di data akhir 2026 hasilnya lebih lemah** dan belum meyakinkan. Anggap ini aturan yang layak dicoba dengan dana kecil sambil dicatat, bukan mesin uang.

## Data

| Data | Isi | Dipakai untuk |
|---|---|---|
| Per menit | 518 saham bernilai transaksi median minimal Rp1 miliar, 1 November 2021 sampai 6 Januari 2023 (293 hari bursa) | mencari dan menguji aturan |
| Harian resmi BEI | 958 emiten, 29 Juli 2019 sampai 21 Februari 2025 | mencocokkan data per menit, lalu memeriksa aturan di tahun lain |
| Harian 2026 | 53 saham, September sampai Desember 2026 | melihat keadaan terbaru |

Batas ARB di data per menit sama dengan sekarang, yaitu 7%. Jam bursanya masih yang lama: perdagangan berkelanjutan berakhir 14.50, sekarang 15.49.

Data mentahnya tidak disertakan di repo ini karena tidak boleh disebarkan ulang. `riset.js` hanya memuat ringkasan tanpa kode saham dan tanggal.

## Cara menguji

- **Aturan dicari di satu periode, lalu dinilai di periode lain.** Periode latih sampai 30 Juni 2022, periode uji mulai 1 Juli 2022.
- **Mesinnya sama dengan mesin aplikasi.** Sinyal dibaca setelah bar selesai, pembelian di bar berikutnya, dan posisi yang terkunci ARB dibawa sampai ada pembeli.
- **Biaya lengkap:** fee beli 0,15%, fee jual 0,25%, ditambah selisih harga setengah tick tiap sisi. Setengah tick adalah rata-rata yang wajar: harga terakhir kadang di bid, kadang di offer.
- **Nilai t menghitung saham di hari yang sama sebagai satu kelompok,** karena saham bergerak bersama. Nilai t di atas 2 berarti kecil kemungkinannya kebetulan.
- Hari beli hanya dipakai kalau data per menitnya cocok dengan data resmi. Aksi korporasi dikeluarkan.

## Yang tidak berhasil

Hasil periode uji dengan setelan awal aplikasi:

| Strategi | Transaksi | Menang | Sebelum biaya | Bersih per transaksi |
|---|---|---|---|---|
| Breakout volume | 11.469 | 16% | −0,18% | **−1,12%** |
| RSI jenuh jual | 17.631 | 12% | −0,17% | **−1,14%** |
| Pantulan VWAP | 30.393 | 12% | −0,16% | **−1,16%** |
| Open = Low | 4.922 | 16% | −0,16% | **−1,22%** |
| Opening range | 11.472 | 16% | −0,26% | **−1,24%** |
| EMA cross | 25.864 | 9% | −0,17% | **−1,24%** |
| BPJS | 6.352 | 22% | −0,27% | **−1,27%** |
| BSJP biasa | 3.038 | 30% | +0,51% | **−0,46%** |

Kecuali BSJP, semuanya sudah rugi sebelum biaya. Jadi fee yang lebih murah pun tidak menolong.

**Mengganti setelan juga tidak menolong.** Target, stop, batas waktu, dan angka sinyal tujuh strategi pertama diubah-ubah menjadi 6.480 kombinasi, di saham bernilai transaksi minimal Rp5 miliar sehari. Yang cukup untuk dinilai (minimal 100 transaksi di periode latih dan 60 di periode uji) ada 5.016. Di periode latih hanya 1 yang tidak rugi. Di periode uji tidak ada.

Gagasan lain yang diuji dan gugur:

| Gagasan | Hasil |
|---|---|
| Opening range khusus 20 saham dengan volume relatif tertinggi | rugi 1,0% sampai 1,8% per transaksi. Cara ini terkenal untung di saham Amerika [1] |
| Membeli saham yang sudah turun 6% atau lebih | 70% terkunci di ARB sampai sore, rata-rata rugi sekitar 3% |
| Mengejar saham yang hampir ARA, dijual sore itu juga | rugi 1% sampai 5%, tergantung jamnya |
| Buy limit 3–5% di bawah pembukaan setelah hari turun, dijual sore | untung di 2021–2022, rugi di 2023–2025 |

Ada pola yang menjelaskan ini. Saham yang dibeli antara 09.05 dan 10.00 rata-rata turun 0,1–0,2% sampai sore, sebelum biaya. Kenaikannya justru terjadi dari sore ke pembukaan besok.

## Yang berhasil: Sore kuat

Beli sekitar 20 menit sebelum perdagangan berkelanjutan berakhir (sekarang sekitar 15.30), kalau sahamnya:

1. naik 5% sampai 20% dari penutupan kemarin,
2. punya rentang harian rata-rata minimal 5% dalam 14 hari terakhir,
3. 1 tick-nya paling besar 0,8% dari harga,
4. bernilai transaksi minimal Rp1 miliar sehari,
5. belum di ARA, dan bukan papan Pemantauan Khusus atau Akselerasi.

Jual di harga pembukaan hari bursa berikutnya. Tanpa target, tanpa stop.

| Periode | Transaksi | Menang | Sebelum biaya | Bersih per transaksi | Nilai t |
|---|---|---|---|---|---|
| Latih | 901 | 59% | +1,31% | **+0,39%** | 3,5 |
| Uji | 665 | 53% | +1,40% | **+0,44%** | 3,4 |

Rata-rata ada 5 sampai 6 kandidat per hari, di 278 dari 293 hari.

**Angkanya tidak rapuh.** Syarat naik minimal digeser 4–8%, rentang harian 3–8%, tick 0,5–2%, dan jam beli 10–35 menit sebelum sesi berakhir. Semuanya tetap untung di kedua periode.

**Dijual harus di pembukaan.** Menunggu mengurangi hasil, dan lewat 30 menit sudah rugi:

| Dijual | Saat buka | 5 menit | 15 menit | 30 menit | 60 menit |
|---|---|---|---|---|---|
| Bersih per transaksi | **+0,41%** | +0,14% | +0,18% | −0,15% | −0,48% |

**Harga yang didapat menentukan hasilnya:**

| Meleset tiap sisi | Tidak meleset | ¼ tick | ½ tick | ¾ tick | 1 tick |
|---|---|---|---|---|---|
| Bersih per transaksi | +0,95% | +0,68% | **+0,41%** | +0,14% | −0,13% |

**Stop tidak membantu.** Memasang stop 2%, 3%, atau 5% di sore yang sama menurunkan atau menyamakan hasil. Loncatan harga semalam memang melewati stop, jadi pengamannya adalah ukuran posisi.

**Ruginya bisa besar.** 1 dari 20 transaksi rugi lebih dari 4%, 1 dari 100 rugi lebih dari 9,7%, dan yang terburuk −26%.

## Diperiksa di data lain

Aturan yang sama dijalankan di harga resmi BEI tahun lain. Di sini belinya di harga penutupan resmi dan jualnya di harga pembukaan resmi, jadi biayanya hanya fee:

| Periode | Transaksi | Menang | Bersih per transaksi | Nilai t |
|---|---|---|---|---|
| 2019–2020 | 55 | 60% | +0,64% | 2,4 |
| 2021–2022 | 158 | 54% | +0,16% | 1,1 |
| 2023–November 2024 | 116 | 63% | +0,30% | 3,8 |
| 9 Desember 2024–21 Februari 2025 | 222 | 58% | +0,46% | 3,4 |
| **Semua** | **551** | **58%** | **+0,36%** | **4,8** |

Saham yang naiknya sama tetapi rentang hariannya di bawah 5% hasilnya 0,00% dari 1.405 transaksi. Jadi syarat rentang itu memang penting.

Sampai 6 Desember 2024 hanya saham LQ45 yang punya harga pra-pembukaan, sehingga transaksinya sedikit. Sejak 9 Desember 2024 sesi itu dibuka untuk hampir semua saham [2], dan ini yang membuat penjualan di harga pembukaan sekarang lebih mudah.

**Keadaan terbaru:** di 53 saham, 15 September sampai 18 Desember 2026, hasilnya +0,13% dari 181 transaksi (t 0,6). Arahnya sama, tetapi terlalu lemah untuk disebut bukti.

## Kata penelitian lain

- **Cocok:** penelitian di 177 saham BEI (2021–2022) menemukan gerak 30 menit pertama searah dengan 30 menit terakhir [3].
- **Terlihat berlawanan, tetapi sejalan:** penelitian di 112 saham BEI (2021–2023) menemukan pembalikan semalam: saham yang paling naik di 30 menit terakhir kalah 0,25% dari yang paling turun [4]. Data di sini menunjukkan hal yang sama (kalah 0,17%). Kalau urutannya memakai kenaikan seharian penuh, hasilnya terbalik: yang paling naik menang 0,89%. Jadi yang dicari adalah saham yang kuat seharian, bukan yang baru melonjak menjelang tutup.
- **Peringatan umum:** di Taiwan, kurang dari 1% day trader yang konsisten untung setelah biaya [5]. Di Brasil, 97% dari mereka yang bertahan lebih dari 300 hari tetap rugi [6].
- **Keunggulan biasanya memudar.** Dari 97 pola yang pernah diterbitkan, hasilnya rata-rata 26% lebih rendah di luar data aslinya dan 58% lebih rendah setelah diterbitkan [7].

## Pembagian dana

Hari-hari hasil riset diundi ulang 5.000 kali, dengan lot dibulatkan, fee, selisih harga setengah tick, dan bea meterai. Kas disisakan 10%.

**Dibagi ke berapa saham?** Dana Rp1 juta, 20 hari bursa:

| Dibagi ke | Hasil tengah | Hasil buruk (1 dari 20) | Peluang rugi | Peluang sempat turun 10% |
|---|---|---|---|---|
| 1 saham | +3,8% | −19,4% | 39% | 37% |
| 2 saham | +5,0% | −10,5% | 30% | 20% |
| 3 saham | +5,3% | −7,3% | 24% | 8% |
| 5 saham | +5,6% | −3,4% | 15% | 1% |

Membagi ke lebih banyak saham hanya sedikit menaikkan hasil tengahnya, tetapi sangat mengurangi risikonya.

**Bea meterai punya zona yang tidak enak.** Rp10.000 per hari kena kalau jual kemarin ditambah beli hari ini lebih dari Rp10 juta. Dibagi ke 3 saham:

| Dana | Rp1 juta | Rp5 juta | Rp7,5 juta | Rp10 juta | Rp25 juta | Rp50 juta |
|---|---|---|---|---|---|---|
| Hasil tengah 20 hari | 5,3% | 5,5% | 3,4% | 3,8% | 4,7% | 5,1% |

Untuk dana sekitar Rp5,6 juta sampai Rp8,5 juta, membatasi pemakaian Rp4,9 juta sehari memberi hasil yang kurang lebih sama dengan risiko lebih kecil. Aplikasi menyarankannya otomatis.

**Jangan membaca angka 5% sebagai target bulanan.** Angka itu hanya berlaku kalau pasar mirip 2021–2023 dan eksekusinya wajar. Dengan selisih 1 tick penuh, hasil tengahnya −3%.

**Kapan menambah dana?** Dengan sebaran hasil seperti di atas, butuh sekitar 200 transaksi sebelum keuntungan bisa dibedakan dari kebetulan. Itu kira-kira 3 bulan dengan 3 saham sehari.

## Batasan

- Data per menitnya hanya 14 bulan. Saham yang sudah dihapus dari bursa sebelum Januari 2023 tidak ada di dalamnya.
- Panjang antrean bid dan offer tidak terlihat. Order yang terisi sebagian atau tidak terisi tidak dihitung.
- Banyak gagasan diuji, jadi sebagian keunggulan bisa saja kebetulan. Pemisahan periode dan pemeriksaan di data resmi mengurangi risiko itu, tidak menghapusnya.
- Pengaruh order besar terhadap harga tidak dihitung. Aplikasi menyarankan order paling banyak 1% dari transaksi sehari. Itu patokan, bukan hasil riset.
- Membeli hari Jumat hasilnya tidak konsisten: untung di periode latih, rugi tipis di periode uji. Libur panjang tidak diuji tersendiri.

Ini bukan rekomendasi membeli atau menjual saham tertentu. Hasil masa lalu tidak menjamin hasil ke depan.

## Sumber

**Data**, diakses 1 Januari 2027:

- Data per menit: [Dataset Saham Indonesia, Kaggle (muamkh)](https://www.kaggle.com/datasets/muamkh/ihsgstockdata), asalnya dari Yahoo Finance dan BEI.
- Data harian: [Dataset-Saham-IDX (wildangunawan)](https://github.com/wildangunawan/Dataset-Saham-IDX), data milik PT Bursa Efek Indonesia, lisensi CC BY-NC 4.0. Angka di dokumen ini adalah hasil olahan.
- Harga 2026: [hajarkanan (josskixg)](https://github.com/josskixg/hajarkanan), lisensi MIT.

**Rujukan:**

1. Zarattini, Barbon, Aziz (2024), [A Profitable Day Trading Strategy for the U.S. Equity Market](https://alexandria.unisg.ch/handle/20.500.14171/122125)
2. [EmitenNews, Desember 2024](https://emitennews.com/news/bei-saham-di-3-papan-ini-masuk-pre-opening-pada-9-desember-2024/10): pra-pembukaan untuk papan Utama, Pengembangan, dan Ekonomi Baru. Jadwal order yang tidak bisa dibatalkan: [Kontan, 6 Desember 2024](https://investasi.kontan.co.id/news/catat-mulai-2025-investor-tak-bisa-lagi-sembarangan-batalkan-pesanan-saham)
3. International Journal of Business and Society (2024), [Intraday return of winners vs losers: Indonesian capital market evidence](https://publisher.unimas.my/ojs/index.php/IJBS/article/view/7630/2212)
4. Nanda, Husni, Hamidi, Adrianto (2026), [Exploring overnight momentum: Evidence from the Indonesian stock market](https://businessperspectives.org/images/pdf/applications/publishing/templates/article/assets/25049/IMFI_2026_04_Nanda.pdf)
5. Barber, Lee, Liu, Odean, [penelitian day trader di Taiwan 1992–2006](https://faculty.haas.berkeley.edu/odean/papers/day%20traders/Day%20Trading%20Skill%20110523.pdf)
6. Chague, De-Losso, Giovannetti, [Day trading for a living?](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=3423101)
7. McLean, Pontiff (2016), [Does Academic Research Destroy Stock Return Predictability?](https://doi.org/10.1111/jofi.12365), Journal of Finance
