# Scalping Saham Indonesia

Sistem scalping untuk saham BEI. Tugasnya menjawab empat hal sebelum uang keluar: saham mana yang layak, strateginya terbukti atau tidak, dananya dibagi bagaimana, dan berapa lot yang boleh dibeli.

**Buka aplikasinya:** https://abdulchotibnasih.github.io/scalping-saham/

![Layar Atur dana](gambar/atur-dana.png)

## Yang ditemukan risetnya

Diuji di harga resmi semua saham BEI sampai 30 Desember 2026, ditambah data per menit.

- **Ritme beli sore berubah sejak Oktober 2026.** Dulu 57 dari 100 saham yang naik kuat sampai sore dibuka lebih tinggi besoknya. Sekarang 47, dan aturan lama praktis tidak menghasilkan lagi.
- **Dengan syarat yang lebih ketat, masih ada yang tersisa.** Aturan "Sore kuat" yang sekarang rata-rata menghasilkan +0,56% bersih per transaksi sejak Oktober, dan 56 dari 100 transaksi untung. Contohnya baru 115 transaksi, jadi hasil berikutnya bisa lebih kecil.
- **Hanya lewat dua lelang:** beli di pra-penutupan, jual di pra-pembukaan. Meleset setengah tick di tiap sisi sudah menghabiskan semua keuntungannya.
- **Saham yang sudah naik lebih dari 60% sebulan dilewati.** Satu dari lima disuspensi besoknya, lalu bisa terkunci ARB berhari-hari.
- **Scalping cepat di hari yang sama tetap rugi,** 0,7% sampai 0,9% per transaksi di saham besar.

Cara mengujinya, tabel lengkap, batasan, dan sumbernya ada di [RISET-SCALPING.md](RISET-SCALPING.md).

## Empat langkah

**1. Pilih saham.** Resep Screener Stockbit untuk mencari kandidat tiap sore, dan penilaian untuk saham yang datanya Anda masukkan.

![Layar Pilih saham](gambar/pilih-saham.png)

**2. Uji strategi.** Ritme pasar dari kuartal ke kuartal, hasil semua strategi sejak Oktober 2026, dan tempat menguji sendiri di data per menit saham Anda.

![Layar Uji strategi](gambar/uji-strategi.png)

**3. Atur dana.** Isi dananya, Rp1 juta atau berapa pun. Aplikasi membaginya ke beberapa saham dalam lot, menyisakan kas, menghitung bea meterai, dan menunjukkan kisaran untung ruginya. Saham yang tidak memenuhi syarat tidak diberi dana.

**4. Tiket order.** Jumlah lot, harga limit, dan hari apa sahamnya dijual, sudah memperhitungkan libur bursa. Posisi yang dibawa semalam dan hasil jualnya dicatat di sini, lalu dipakai untuk menilai kapan dana boleh ditambah.

![Layar Tiket order](gambar/tiket-order.png)

## Kenapa khusus saham Indonesia

Aturan BEI punya akibat langsung ke hasil scalping:

- **Satu tick bisa sangat mahal.** Di Rp1.995, sekali beli dan jual memakan 0,65%. Di Rp2.000 menjadi 0,90%, padahal harganya hampir sama.
- **Saham bisa terkunci.** Batas naik sampai 35%, batas turun hanya 7%. Saat terkunci ARB, stop tidak bekerja.
- **Papan Pemantauan Khusus memakai lelang berkala,** jadi tidak bisa keluar masuk cepat.
- **Ada istirahat siang,** dan jadwal hari Jumat berbeda.
- **Menjual kena pajak 0,1%,** dan ada bea meterai Rp10.000 tiap hari yang transaksinya lebih dari Rp10 juta.
- **Praktis hanya bisa beli dulu.** Daftar saham yang boleh di-short kosong dari November 2026 sampai Januari 2027.

Semuanya ikut dihitung. Penjelasan lengkap dan sumbernya ada di [WATAK-SAHAM-INDONESIA.md](WATAK-SAHAM-INDONESIA.md).

## Strategi yang tersedia

| Strategi | Beli saat |
|---|---|
| **Sore kuat** | pra-penutupan, kalau saham naik 5% sampai 20% hari itu, minimal 10% seminggu tetapi paling banyak 60% sebulan, dan biasa bergerak minimal 7% sehari, lalu dijual di pra-pembukaan hari bursa berikutnya |
| Breakout volume | harga ditutup di atas harga tertinggi 9 bar terakhir dan volumenya minimal 1,5 kali rata-rata |
| Opening range | harga menembus harga tertinggi 15 menit pertama |
| Pantulan VWAP | EMA sedang naik dan harga memantul dari VWAP |
| EMA cross | EMA 9 memotong EMA 21 dari bawah |
| RSI jenuh jual | RSI 7 naik kembali melewati 25 |
| Open = Low | 15 menit pertama harga tidak pernah turun di bawah pembukaan, lalu naik 0,5% |
| BPJS | 30 menit setelah buka harga sudah naik 1% dari kemarin, lalu dijual sorenya |
| BSJP | menjelang tutup harga menguat dan dekat harga tertinggi hari itu, lalu dijual besok pagi |

Semua angkanya bisa diubah. Hanya Sore kuat yang masih untung di riset. Yang lain disediakan untuk diuji dan dipelajari.

## Cara pakai

1. **Sekali di awal:** pasang syarat dari langkah **Pilih saham** di Screener Stockbit, lalu simpan. Isi **Atur dana**, misalnya Rp1 juta dibagi ke 3 saham. Samakan fee di **Uji strategi** dengan fee akun Anda.
2. **Pukul 15.40:** buka Screener itu. Masukkan yang keluar ke **Atur dana**, lengkap dengan harga tertinggi hari itu. Lot dan harga limitnya langsung keluar.
3. **Pukul 15.50 sampai 15.55:** pasang beli di pra-penutupan dengan harga limit itu. Pertama kali, coba 1 lot dulu untuk memastikan sekuritas Anda menerima order di jam ini. Setelah 16.00, catat harga belinya di **Tiket order**.
4. **Hari bursa berikutnya pukul 08.45 sampai 08.55:** pasang jual di pra-pembukaan, sekitar 5% di bawah harga beli supaya hampir pasti ikut terjual. Anda tetap mendapat harga pembukaan. Setelah terjual, catat harganya.
5. **Jangan menambah dana** sebelum sekitar 200 transaksi tercatat dan hasilnya masih untung.

Aplikasi ini tidak tersambung ke bursa atau sekuritas mana pun. Sinyal dilihat dan order dipasang oleh Anda sendiri.

## Menambah data saham

Langkah ini tidak wajib untuk Sore kuat. Aplikasinya hanya berisi tiga saham contoh buatan komputer. Data asli Anda masukkan sendiri lewat **Tambah data**:

- **Yahoo Finance, gratis.** Buka tautan yang disediakan aplikasi, salin semua isinya, lalu tempel. Tersedia data 5 menit sekitar 60 hari, atau data 1 menit sekitar 7 hari.
- **Berkas CSV** dari TradingView, AmiBroker, MetaTrader, atau Excel. Kolomnya: tanggal dan jam, open, high, low, close, volume.

Data baru digabung dengan yang lama, jadi data 1 menit bisa ditabung tiap minggu. Yahoo bukan sumber resmi BEI: pakai untuk keperluan sendiri dan jangan disebarkan ulang.

## Pasang di layar utama

- **Android:** Chrome → menu titik tiga → **Tambahkan ke layar utama**. Tekan lama ikonnya untuk langsung ke **Tiket order**.
- **iPhone:** Safari → **Bagikan** → **Tambah ke Layar Utama**.
- **Laptop:** ikon pasang di ujung kolom alamat Chrome atau Edge.

Setelah dibuka sekali, aplikasi tetap jalan tanpa internet.

## Privasi

- Data saham, setelan, dana, dan catatan transaksi hanya tersimpan di browser perangkat Anda. Tidak ada server, analitik, atau iklan.
- Repo ini publik, tetapi isinya hanya kode dan ringkasan riset. Catatan Anda tidak pernah masuk ke sini.
- Kalau data browser dihapus, catatannya ikut hilang.
- Data di HP dan di laptop terpisah.

## Yang perlu diingat

- Hasil riset dan hasil uji bukan janji hasil ke depan. Masa setelah Oktober 2026 baru 62 hari bursa, jadi buktinya belum kuat. Mulai dari dana yang siap hilang. Mesin tidak melihat panjang antrean bid dan offer, order yang terisi sebagian, suspensi, atau aksi korporasi.
- Ritmenya bisa berubah lagi, misalnya setelah keputusan MSCI. Periksa ulang aturannya kalau pasar berubah besar.
- Batas ARB 7% ditetapkan sampai 30 Juni 2027. Setelah tanggal itu aplikasi mengingatkan Anda untuk mencocokkannya lagi.
- Ini alat hitung untuk pemakaian pribadi, bukan rekomendasi membeli atau menjual saham tertentu.

Untuk mengubah kode atau memeriksa hitungannya, baca [DEVELOPMENT.md](DEVELOPMENT.md).
