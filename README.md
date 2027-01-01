# Scalping Saham Indonesia

Sistem scalping untuk saham BEI. Tugasnya menjawab tiga hal sebelum uang keluar: sahamnya layak atau tidak, strateginya terbukti atau tidak, dan berapa lot yang boleh dibeli.

**Buka aplikasinya:** https://abdulchotibnasih.github.io/scalping-saham/

![Layar Uji strategi](gambar/uji-strategi.png)

## Tiga langkah

**1. Pilih saham.** Menilai apakah gerak sahamnya cukup jauh untuk menutup biaya, cukup ramai, dan tidak sering terkunci ARB.

![Layar Pilih saham](gambar/pilih-saham.png)

**2. Uji strategi.** Delapan strategi diuji di data per menit dengan biaya lengkap. Hasil yang masih mungkin kebetulan ditandai kuning, bukan hijau.

**3. Tiket order.** Isi harga sekarang, langsung keluar jumlah lot, target, stop, dan titik impasnya. Aplikasi menyuruh berhenti kalau batas rugi hari itu tercapai.

![Layar Tiket order](gambar/tiket-order.png)

## Kenapa khusus saham Indonesia

Aturan BEI punya akibat langsung ke hasil scalping:

- **Satu tick bisa sangat mahal.** Di Rp1.995, sekali beli dan jual memakan 0,9%. Di Rp2.000 menjadi 1,4%, padahal harganya hampir sama.
- **Saham bisa terkunci.** Batas naik sampai 35%, batas turun hanya 7%. Saat terkunci ARB, stop tidak bekerja.
- **Papan Pemantauan Khusus memakai lelang berkala,** jadi tidak bisa keluar masuk cepat.
- **Ada istirahat siang,** dan jadwal hari Jumat berbeda.
- **Menjual kena pajak 0,1%,** dan ada bea meterai Rp10.000 tiap hari yang transaksinya lebih dari Rp10 juta.
- **Praktis hanya bisa beli dulu.** Daftar saham yang boleh di-short kosong dari November 2026 sampai Januari 2027.

Semuanya ikut dihitung. Penjelasan lengkap dan sumbernya ada di [WATAK-SAHAM-INDONESIA.md](WATAK-SAHAM-INDONESIA.md).

## Strategi yang tersedia

| Strategi | Beli saat |
|---|---|
| Breakout volume | harga ditutup di atas harga tertinggi 9 bar terakhir dan volumenya minimal 1,5 kali rata-rata |
| Opening range | harga menembus harga tertinggi 15 menit pertama |
| Pantulan VWAP | EMA sedang naik dan harga memantul dari VWAP |
| EMA cross | EMA 9 memotong EMA 21 dari bawah |
| RSI jenuh jual | RSI 7 naik kembali melewati 25 |
| Open = Low | 15 menit pertama harga tidak pernah turun di bawah pembukaan, lalu naik 0,5% |
| BPJS | 30 menit setelah buka harga sudah naik 1% dari kemarin, lalu dijual sorenya |
| BSJP | menjelang tutup harga menguat dan dekat harga tertinggi hari itu, lalu dijual besok pagi |

Semua angkanya bisa diubah. Membelinya bisa dengan HAKA (langsung mengambil offer) atau antre di bid.

## Cara pakai

1. **Malam sebelumnya:** tambah data saham incaran, lalu lihat **Pilih saham**. Coret yang merah.
2. **Uji strateginya.** Baca bagian **Apakah hasilnya bisa dipercaya?** sebelum melihat untungnya.
3. **Saat bursa buka:** tunggu sinyalnya muncul di grafik aplikasi sekuritas Anda, isi **Tiket order**, lalu pasang beli, target, dan stop sesuai tiket.
4. **Setelah jual:** catat hasilnya di tiket. Kalau aplikasi bilang berhenti, berhenti.

Aplikasi ini tidak tersambung ke bursa atau sekuritas mana pun. Sinyal dilihat dan order dipasang oleh Anda sendiri.

## Menambah data saham

Aplikasinya hanya berisi tiga saham contoh buatan komputer. Data asli Anda masukkan sendiri lewat **Tambah data**:

- **Yahoo Finance, gratis.** Buka tautan yang disediakan aplikasi, salin semua isinya, lalu tempel. Tersedia data 5 menit sekitar 60 hari, atau data 1 menit sekitar 7 hari.
- **Berkas CSV** dari TradingView, AmiBroker, MetaTrader, atau Excel. Kolomnya: tanggal dan jam, open, high, low, close, volume.

Data baru digabung dengan yang lama, jadi data 1 menit bisa ditabung tiap minggu. Yahoo bukan sumber resmi BEI: pakai untuk keperluan sendiri dan jangan disebarkan ulang.

## Pasang di layar utama

- **Android:** Chrome → menu titik tiga → **Tambahkan ke layar utama**. Tekan lama ikonnya untuk langsung ke **Tiket order**.
- **iPhone:** Safari → **Bagikan** → **Tambah ke Layar Utama**.
- **Laptop:** ikon pasang di ujung kolom alamat Chrome atau Edge.

Setelah dibuka sekali, aplikasi tetap jalan tanpa internet.

## Privasi

- Data saham, setelan, dan catatan hanya tersimpan di browser perangkat Anda. Tidak ada server, analitik, atau iklan.
- Repo ini publik, tetapi isinya hanya kode. Catatan Anda tidak pernah masuk ke sini.
- Data di HP dan di laptop terpisah.

## Yang perlu diingat

- Hasil uji bukan janji hasil ke depan. Mesin tidak melihat panjang antrean bid dan offer, order yang terisi sebagian, suspensi, atau aksi korporasi.
- Batas ARB 7% ditetapkan sampai 30 Juni 2027. Setelah tanggal itu aplikasi mengingatkan Anda untuk mencocokkannya lagi.
- Ini alat hitung untuk pemakaian pribadi, bukan rekomendasi membeli atau menjual saham tertentu.

Untuk mengubah kode atau memeriksa hitungannya, baca [DEVELOPMENT.md](DEVELOPMENT.md).
