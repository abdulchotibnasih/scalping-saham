# Riset: apa yang benar-benar menghasilkan di scalping saham BEI

Dikerjakan 1 Januari 2027, memakai data sampai 30 Desember 2026. Semua angka di aplikasi yang menyebut "riset" berasal dari dokumen ini.

Ini riset kedua. Riset pertama memakai data 2021 sampai awal 2025 dan menghasilkan aturan "Sore kuat" versi lama. Aturan itu melemah setelah pasar berubah pada Oktober 2026, jadi diganti.

## Jawaban singkat

1. **Ritme beli sore memang berubah sejak Oktober 2026.** Dulu 57 dari 100 saham yang naik kuat sampai sore dibuka lebih tinggi besoknya. Sekarang 47. Aturan lama tidak menghasilkan lagi: rata-rata −0,02% per transaksi.
2. **Dengan syarat yang lebih ketat, masih ada yang tersisa:** rata-rata +0,56% bersih per transaksi sejak Oktober, dari 115 transaksi. Sebelum Oktober, syarat yang sama menghasilkan +0,80%.
3. **Hanya masuk akal lewat dua lelang:** beli di pra-penutupan, jual di pra-pembukaan. Meleset setengah tick di tiap sisi sudah cukup untuk menghabiskan semua keuntungannya.
4. **Scalping cepat yang dijual di hari yang sama tetap rugi,** dulu maupun sekarang.
5. **Buktinya belum kuat.** Masa setelah Oktober baru 62 hari bursa. Ini layak dicoba dengan dana kecil sambil dicatat, bukan mesin uang.

## Data

| Data | Isi | Dipakai untuk |
|---|---|---|
| Harian resmi BEI | semua saham, 2 Januari 2020 sampai 30 Desember 2026. Yang diuji sejak 9 Desember 2024: 149.636 saham-hari dari 805 saham yang bernilai transaksi minimal Rp1 miliar dan bisa dibeli di penutupan | beli di harga penutupan, jual di harga pembukaan |
| Per menit, 518 saham | 1 November 2021 sampai 6 Januari 2023 | memeriksa aturan baru di data yang tidak dipakai memilih syaratnya, dan menguji scalping cepat |
| Per menit, 20 saham besar | 20 Oktober sampai 30 Desember 2026 | menguji scalping cepat di pasar sekarang |

Ujinya dimulai 9 Desember 2024 karena sejak hari itu pra-pembukaan dibuka untuk hampir semua saham [1]. Sebelumnya harga pembukaan resmi hanya ada untuk sedikit saham.

Definisi syaratnya dicocokkan dengan Screener Stockbit. Untuk 30 Desember 2026, saringan kenaikan dan harga memberi 51 saham, lalu 23 saham setelah ditambah syarat puncak. Keduanya sama persis dengan data resmi, begitu juga angka kenaikan seminggu, sebulan, dan rentang hariannya.

**Jualnya dihitung apa adanya.** Saham yang besoknya dibuka terkunci ARB tidak dianggap laku di harga itu. Posisinya dibawa sampai ada pembeli, termasuk setelah suspensi. Mesin aplikasi dijalankan di data yang sama, dan 1.009 dari 1.013 kandidatnya sama dengan riset ini.

Data mentahnya tidak disertakan di repo ini karena tidak boleh disebarkan ulang. `riset.js` hanya memuat ringkasan tanpa kode saham dan tanggal.

## Ritmenya berubah

Dari setiap 100 kandidat yang dibeli di penutupan, berapa yang besoknya dibuka naik, dan berapa rata-rata bersihnya setelah fee 0,40%:

| Kuartal | Syarat lama: dibuka naik | Bersih | Syarat sekarang: dibuka naik | Bersih |
|---|---|---|---|---|
| Jan–Mar 2025 | 56 | +0,20% | 63 | +0,18% |
| Apr–Jun 2025 | 57 | +0,15% | 62 | +1,02% |
| Jul–Sep 2025 | 60 | +0,49% | 52 | +0,87% |
| Okt–Des 2025 | 57 | +0,44% | 60 | +1,03% |
| Jan–Mar 2026 | 58 | +0,07% | 64 | +0,49% |
| Apr–Jun 2026 | 54 | +0,39% | 69 | +1,29% |
| Jul–Sep 2026 | 57 | +0,37% | 61 | +0,48% |
| **Okt–Des 2026** | **47** | **−0,02%** | **56** | **+0,56%** |

Syarat lama: naik 5–20% hari itu, rentang harian minimal 5%, 1 tick paling besar 0,8%.

**Apa yang terjadi.** Pada 15 Oktober 2026 MSCI membuka konsultasi untuk mengeluarkan Indonesia dari kelompok Emerging Market. Besoknya IHSG dibuka turun 8% sampai perdagangan dihentikan sementara, lalu ditutup turun 11,57% [2]. Sejak 19 Oktober BEI mempersempit ARB dari 15% menjadi 7% [3].

Pasarnya juga jauh lebih sepi:

| Rata-rata sehari | Januari 2026 | September 2026 | Desember 2026 |
|---|---|---|---|
| Nilai transaksi seluruh saham | Rp32 triliun | Rp13 triliun | Rp7 triliun |
| Saham bernilai transaksi minimal Rp1 miliar | 476 | 381 | 249 |
| Di antaranya yang naik 5% atau lebih | 77 | 39 | 18 |

## Sore kuat yang sekarang

Beli di harga penutupan kalau sahamnya:

1. naik 5% sampai 20% dari penutupan kemarin,
2. naik minimal 10% dalam seminggu, dan paling banyak 60% dalam sebulan,
3. punya rentang harian rata-rata minimal 7% dalam 14 hari sebelumnya,
4. ditutup minimal 1% di bawah harga tertinggi hari itu,
5. berharga di bawah Rp2.000, dan 1 tick-nya paling besar 0,8% dari harga,
6. bernilai transaksi minimal Rp1 miliar sehari,
7. belum di ARA, dan bukan papan Pemantauan Khusus atau Akselerasi.

Jual di harga pembukaan hari bursa berikutnya. Tanpa target, tanpa stop.

| Masa | Transaksi | Hari yang ada kandidatnya | Menang | Sebelum biaya | Bersih per transaksi | Nilai t |
|---|---|---|---|---|---|---|
| 9 Des 2024–30 Sep 2026 | 898 | 304 dari 426 | 62% | +1,21% | **+0,80%** | 6,8 |
| 1 Okt–29 Des 2026 | 115 | 40 dari 62 | 56% | +0,96% | **+0,56%** | 2,4 |
| di antaranya sejak 19 Okt | 89 | 30 dari 50 | 58% | +0,90% | +0,49% | 2,3 |

Nilai t menghitung saham di hari yang sama sebagai satu kelompok, karena saham bergerak bersama. Nilai di atas 2 berarti kecil kemungkinannya kebetulan, kalau syaratnya ditentukan sebelum melihat data. Di sini syaratnya dipilih sesudahnya, jadi jangan dibaca terlalu harfiah.

**Batas naik sebulan menghindari suspensi.** BEI sering menghentikan sementara saham yang sudah naik terlalu jauh. Saat dibuka lagi, harganya bisa terkunci ARB berhari-hari. Ini semua saham yang memenuhi syarat lainnya:

| Naik sebulan | Kandidat | Disuspensi besoknya | Rata-rata bersih | Hasil terburuk |
|---|---|---|---|---|
| sampai 40% | 816 | 0% | +0,77% | −15% |
| 40% sampai 60% | 197 | 1% | +0,77% | −9% |
| 60% sampai 80% | 122 | 4% | +0,29% | −24% |
| 80% sampai 100% | 71 | 13% | −1,00% | −46% |
| 100% sampai 150% | 104 | 30% | −0,33% | −46% |
| lebih dari 150% | 47 | 55% | −1,40% | −34% |

Tiga yang terburuk sejak Oktober semuanya seperti ini: disuspensi, lalu rugi 19% sampai 25%. Tanpa batas ini, rata-rata sejak Oktober turun dari +0,56% menjadi +0,09%.

**Angkanya tidak rapuh.** Kalau satu syarat digeser dan yang lain tetap, hasilnya masih untung di kedua masa:

| Syarat | Digeser menjadi | Sebelum Oktober | Sejak Oktober |
|---|---|---|---|
| Naik hari ini minimal 5% | 3% atau 8% | +0,73% atau +0,83% | +0,47% atau +0,46% |
| Naik hari ini maksimal 20% | 15% atau 25% | +0,91% atau +0,71% | +0,66% atau +0,58% |
| Naik seminggu minimal 10% | 5% atau 15% | +0,67% atau +0,81% | +0,39% atau +0,73% |
| Naik sebulan maksimal 60% | 40% atau 80% | +0,82% atau +0,77% | +0,42% atau +0,37% |
| Rentang harian minimal 7% | 5% atau 9% | +0,70% atau +0,95% | +0,35% atau +0,44% |
| Di bawah tertinggi minimal 1% | 0% atau 2% | +0,67% atau +0,83% | +0,47% atau +0,58% |
| 1 tick paling besar 0,8% | 0,6% atau 1% | +0,82% atau +0,78% | +0,70% atau +0,61% |
| Harga di bawah Rp2.000 | Rp1.000 atau Rp5.000 | +0,78% atau +0,75% | +0,54% atau +0,50% |

**Syarat harga paling perlu dicurigai.** Dari 166 kandidat seharga Rp2.000 ke atas sejak Desember 2024, rata-rata bersihnya −0,02%. Tetapi di data 2021–2023 kandidat semahal itu masih untung. Jadi syarat ini cocok untuk dua tahun terakhir, belum tentu seterusnya.

## Diperiksa di data yang tidak dipakai memilih syarat

Aturan yang sama dijalankan di data per menit 518 saham, November 2021 sampai Januari 2023. Urutannya dibuat seperti praktiknya: syarat dinilai dari harga terakhir sebelum pra-penutupan, lalu order dipasang dengan harga limit.

| | Transaksi | Menang | Bersih per transaksi | Nilai t |
|---|---|---|---|---|
| Order yang dapat | 212 | 69% | **+0,26%** | 1,8 |
| Tidak dapat karena penutupannya lewat limit | 36 | 44% | −0,39% | −1,8 |

Harga limitnya adalah harga tertinggi yang masih memenuhi semua syarat, dan paling jauh 5 tick di atas harga terakhir. Yang tidak dapat ternyata rata-rata rugi, jadi limit itu ikut menyaring.

Hasilnya searah, tetapi lebih kecil dan belum meyakinkan. Di masa itu saham yang naik lebih dari 60% sebulan juga masih untung, jadi batas itu lebih berguna sebagai pelindung dari suspensi daripada sebagai penambah hasil.

## Harga yang didapat menentukan hasilnya

| Meleset di tiap sisi | Tidak meleset | ¼ tick | ½ tick | 1 tick |
|---|---|---|---|---|
| Sebelum Oktober | +0,80% | +0,51% | +0,22% | −0,35% |
| **Sejak Oktober** | **+0,56%** | **+0,25%** | **−0,05%** | **−0,66%** |

Mengambil offer sebelum 15.50 dan menjual di bid setelah bursa buka rata-rata meleset setengah tick di tiap sisi. Di pasar sekarang itu menghabiskan semua keuntungannya. Di lelang, semua order yang bertemu mendapat satu harga, jadi biayanya hanya fee.

Jadwal lelangnya [4]:

| | Order dipasang | Tidak bisa dibatalkan | Harganya |
|---|---|---|---|
| Beli, pra-penutupan | 15.50 sampai 15.55 | mulai 15.56 | harga penutupan |
| Jual, pra-pembukaan | 08.45 sampai 08.55 | mulai 08.56 | harga pembukaan |

**Jangan ditahan setelah dibuka.** Sejak Oktober, kandidatnya rata-rata turun 2,2% dari pembukaan sampai penutupan hari itu, dan 7 dari 10 turun. Sebelum Oktober rata-rata turun 1,4%.

**Ruginya bisa besar.** Dari semua 1.013 transaksi, 1 dari 20 rugi lebih dari 2,4%, 1 dari 100 rugi lebih dari 5,6%, dan yang terburuk −15%.

## Yang tidak berhasil

Hasil dengan setelan awal aplikasi. Selain BSJP, semuanya ditambah selisih harga setengah tick di tiap sisi:

| Strategi | Dulu: transaksi | Bersih | Sejak Oktober 2026: transaksi | Menang | Bersih |
|---|---|---|---|---|---|
| BSJP biasa | 16.261 | −0,09% | 2.084 | 32% | **−0,26%** |
| BPJS | 6.352 | −1,27% | 214 | 27% | **−0,70%** |
| Pantulan VWAP | 30.393 | −1,16% | 1.481 | 13% | **−0,80%** |
| Opening range | 11.472 | −1,24% | 466 | 16% | **−0,82%** |
| Breakout volume | 11.469 | −1,12% | 628 | 12% | **−0,84%** |
| EMA cross | 25.864 | −1,24% | 1.011 | 10% | **−0,85%** |
| RSI jenuh jual | 17.631 | −1,14% | 703 | 12% | **−0,85%** |
| Open = Low | 4.922 | −1,22% | 153 | 16% | **−0,87%** |

BSJP diuji di semua saham dengan harga resmi. "Dulu" untuk BSJP berarti Desember 2024 sampai September 2026. Untuk strategi lain berarti Juli 2022 sampai Januari 2023 di 518 saham, dan kolom sekarang berisi 20 saham besar. Saham besar tick-nya lebih murah, jadi ruginya terlihat lebih kecil. Itu bukan tanda membaik.

Mengganti setelannya tidak menolong. Di data 2021–2023, target, stop, batas waktu, dan angka sinyalnya diubah menjadi 6.480 kombinasi. Dari 5.016 yang transaksinya cukup untuk dinilai, tidak satu pun untung di periode uji.

Gagasan lain yang diuji di pasar sekarang dan gugur:

| Gagasan | Hasil |
|---|---|
| Membeli saham yang ditutup turun 6,5% atau lebih | sejak 19 Oktober, besoknya rata-rata dibuka turun lagi 2%, dan hanya 17 dari 100 yang dibuka naik |
| Membeli saat pembukaan, menjual di penutupan | tidak ada aturan yang untung di kedua masa |
| Hanya bertransaksi saat IHSG di atas atau di bawah rata-rata tertentu | tidak ada saklar yang konsisten |
| Membeli kandidat yang ditutup kurang dari 1% di bawah harga tertinggi | 194 transaksi, rata-rata −0,02% |

## Pembagian dana

Hari-hari hasil riset diundi ulang 5.000 kali, dengan lot dibulatkan, fee, dan bea meterai. Kas disisakan 10%. Undiannya dua tingkat: daftar harinya sendiri diundi dulu, karena contohnya sedikit dan bisa kebetulan bagus.

**Dibagi ke berapa saham?** Dana Rp1 juta, 20 hari bursa. Kejutan buruk jarang terjadi, jadi tabel ini memakai semua hari sejak Desember 2024:

| Dibagi ke | Peluang rugi sebulan | Peluang sempat turun 10% | Turun terdalam, 1 dari 20 |
|---|---|---|---|
| 1 saham | 14% | 4% | −10% |
| 2 saham | 10% | 2% | −7% |
| 3 saham | 9% | di bawah 1% | −5% |
| 4 saham | 9% | di bawah 1% | −4% |
| 5 saham | 8% | di bawah 1% | −3% |

**Kira-kira hasilnya.** Dibagi ke 3 saham, 20 hari bursa, dalam persen dana:

| Keadaan | Hasil tengah | 9 dari 10 kali di antara | Peluang rugi |
|---|---|---|---|
| Seperti sejak Oktober, lewat dua lelang | +4,2% | −0,5% dan +10,7% | 8% |
| Sama, tetapi untungnya menyusut separuh | +2,1% | −2,6% dan +8,2% | 24% |
| Seperti sejak Oktober, tanpa lelang | −0,3% | −5,3% dan +5,5% | 54% |
| Seperti sebelum Oktober, lewat dua lelang | +5,8% | −1,8% dan +16,4% | 10% |

Itu untuk dana Rp1 juta. Dana lain hasilnya mirip. Sekitar Rp7,5 juta sampai Rp10 juta sedikit lebih rendah karena mulai kena bea meterai Rp10.000 di hari yang jual belinya lebih dari Rp10 juta.

**Pegang baris kedua, bukan yang pertama.** Contohnya baru 62 hari, dan syaratnya dipilih setelah melihat hari-hari itu. Keunggulan yang ditemukan di data lama biasanya mengecil: dari 97 pola yang pernah diterbitkan, hasilnya rata-rata 26% lebih rendah di luar data aslinya dan 58% lebih rendah setelah diterbitkan [5].

**Kapan menambah dana?** Setelah minimal 200 transaksi Anda sendiri, dan hasilnya masih meyakinkan. Dengan 3 saham, itu sekitar 8 bulan karena kandidatnya tidak muncul tiap hari.

## Kata penelitian lain

- **Cocok:** penelitian di 177 saham BEI (2021–2022) menemukan gerak 30 menit pertama searah dengan 30 menit terakhir [6].
- **Terlihat berlawanan, tetapi sejalan:** penelitian di 112 saham BEI (2021–2023) menemukan saham yang paling melonjak di 30 menit terakhir justru kalah besoknya [7]. Syarat "minimal 1% di bawah harga tertinggi" menghindari saham seperti itu.
- **Peringatan umum:** di Taiwan, kurang dari 1% day trader yang konsisten untung setelah biaya [8]. Di Brasil, 97% dari mereka yang bertahan lebih dari 300 hari tetap rugi [9].

## Batasan

- **Syaratnya dipilih setelah melihat data sampai 30 Desember 2026.** Hasil sejak Oktober bisa terlalu bagus. Pemeriksaan di data 2021–2023 mengurangi risiko itu, tidak menghapusnya.
- Masa setelah Oktober baru 62 hari bursa, dan dimulai dengan kepanikan. Pasar yang tenang bisa berbeda.
- Dianggap semua order yang limitnya di atas harga penutupan mendapat barang. Order yang limitnya sama persis dengan harga penutupan bisa terisi sebagian.
- Saham yang keluar dari suspensi lewat papan lelang berkala dianggap tidak laku selama harganya hanya di batas bawah. Kenyataannya bisa lebih buruk atau lebih baik.
- Pengaruh order besar terhadap harga lelang tidak dihitung. Aplikasi menyarankan order paling banyak 1% dari transaksi sehari. Itu patokan, bukan hasil riset.
- Syarat di Screener memakai harga saat itu, sedangkan riset memakai harga penutupan. Karena itu harga limitnya penting.

**Periksa lagi aturannya** setelah MSCI mengumumkan keputusannya (masukan ditunggu sampai 30 April 2027), dan saat batas ARB 7% berakhir 30 Juni 2027.

Ini bukan rekomendasi membeli atau menjual saham tertentu. Hasil masa lalu tidak menjamin hasil ke depan.

## Sumber

**Data**, diakses 1 Januari 2027. Angka di dokumen ini adalah hasil olahan:

- Harian resmi sampai 30 Desember 2026: [saham-id (risan)](https://github.com/risan/saham-id), data milik PT Bursa Efek Indonesia.
- Per menit 2021–2023: [Dataset Saham Indonesia, Kaggle (muamkh)](https://www.kaggle.com/datasets/muamkh/ihsgstockdata), dicocokkan dengan [Dataset-Saham-IDX (wildangunawan)](https://github.com/wildangunawan/Dataset-Saham-IDX), lisensi CC BY-NC 4.0.
- Per menit Oktober–Desember 2026: [ihsg-price (darwix)](https://github.com/darwix/ihsg-price), asalnya dari Yahoo Finance.

**Rujukan:**

1. [EmitenNews, Desember 2024](https://emitennews.com/news/bei-saham-di-3-papan-ini-masuk-pre-opening-pada-9-desember-2024/10)
2. [Katadata, 16 Oktober 2026](https://katadata.co.id/finansial/bursa/6ad1890554503/ihsg-dibuka-trading-halt-8-01-imbas-msci-kapitalisasi-pasar-menguap-rp-760-t), [Sindonews](https://www.rctiplus.com/news/detail/sindonews/5495801/rekor-kelam-ihsg--sepekan-ambruk-14-91-hingga-picu-trading-halt-imbas-msci)
3. [Bisnis.com, 19 Oktober 2026](https://market.bisnis.com/read/20261019/7/2013651/bei-pangkas-batas-auto-rejection-bawah-arb-jadi-asimetris-7)
4. [HeyGoTrade, jam buka bursa](https://www.heygotrade.com/id/edukasi/jam-buka-bursa-saham-indonesia/), mengutip Kep-00158/BEI/10-2026
5. McLean, Pontiff (2016), [Does Academic Research Destroy Stock Return Predictability?](https://doi.org/10.1111/jofi.12365), Journal of Finance
6. International Journal of Business and Society (2024), [Intraday return of winners vs losers: Indonesian capital market evidence](https://publisher.unimas.my/ojs/index.php/IJBS/article/view/7630/2212)
7. Nanda, Husni, Hamidi, Adrianto (2026), [Exploring overnight momentum: Evidence from the Indonesian stock market](https://businessperspectives.org/images/pdf/applications/publishing/templates/article/assets/25049/IMFI_2026_04_Nanda.pdf)
8. Barber, Lee, Liu, Odean, [penelitian day trader di Taiwan 1992–2006](https://faculty.haas.berkeley.edu/odean/papers/day%20traders/Day%20Trading%20Skill%20110523.pdf)
9. Chague, De-Losso, Giovannetti, [Day trading for a living?](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=3423101)
