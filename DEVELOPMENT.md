# Catatan Pengembangan Scalping Saham Indonesia

Untuk melanjutkan bersama asisten AI, unggah berkas ini beserta `index.html`, `aplikasi.js`, dan `mesin.js`, lalu tulis permintaannya.

## Ringkasan

- Aplikasi statis (PWA) berbahasa Indonesia, tanpa framework dan tanpa build step. Dipasang di GitHub Pages.
- Semua hitungan ada di `mesin.js` dan tidak menyentuh halaman, jadi bisa diuji terpisah. `aplikasi.js` hanya menggambar dan membaca isian.
- Semua data hanya ada di browser pengguna. Aplikasi tidak memuat apa pun dari luar (CSP di `index.html` melarangnya).
- Semua waktu memakai WIB.

## Berkas

| Berkas | Isi |
|---|---|
| `index.html` | kerangka tiga langkah, gaya, dan jendela Tambah data |
| `aplikasi.js` | tampilan, penyimpanan, tiket, dan impor |
| `mesin.js` | aturan BEI, pembaca data, strategi, simulasi, ringkasan, dan penilaian saham |
| `sw.js`, `manifest.webmanifest`, `icon*` | pemasangan di layar utama dan mode offline |
| `uji/uji.js` | pemeriksaan dengan jawaban yang dihitung tangan |
| `uji/ekspor.js`, `uji/pembanding.py` | pembanding yang ditulis ulang dari nol dalam Python |
| `uji/contoh-yahoo.json` | contoh bentuk data Yahoo. Angkanya buatan, bukan data pasar |

## Memeriksa hitungan

Jalankan setiap kali `mesin.js` berubah:

```
node uji/uji.js
node uji/ekspor.js && python3 uji/pembanding.py
```

Perintah kedua menjalankan 1.000 setelan acak di kedua program lalu membandingkannya transaksi per transaksi. Hasilnya harus 0 perbedaan. Kalau aturan main mesin sengaja diubah, `pembanding.py` ikut diubah, tetapi tulis ulang dari aturannya, bukan disalin dari `mesin.js`.

## Kalau aturan BEI berubah

Semuanya ada di bagian atas `mesin.js`:

- `fraksi` untuk tick, `persenAra` dan `persenArb` untuk batas harga, `batas` untuk pembulatan dan papan, `sesiHari` untuk jam sesi, `METERAI` untuk bea meterai.
- `persenArb` mengikuti tanggal, karena data lama harus dihitung dengan aturan lama. **Tambahkan tanggal baru, jangan mengganti yang lama.**
- `LIBUR` berisi hari bursa tutup tahun 2027. **Tambahkan kalender tahun berikutnya setiap Desember.**
- `BERLAKU` adalah tanggal terakhir batas ARB yang sekarang. Setelah lewat, tiket menampilkan peringatan. **Cek sebelum 1 Juli 2027.**

Setelah itu sesuaikan `uji/uji.js`, `uji/pembanding.py`, tabel di langkah Pilih saham (`index.html`), dan `WATAK-SAHAM-INDONESIA.md`.

## Aturan main mesin

Jangan dilonggarkan, karena tiap butir ini mencegah hasil uji terlihat lebih bagus dari kenyataan:

1. Sinyal dibaca setelah bar selesai, lalu pembelian mulai di bar berikutnya.
2. HAKA membeli di harga buka ditambah slippage. Antre di bid hanya dapat kalau harga turun melewati antrean.
3. Target dan stop di bar yang sama dihitung kena stop.
4. Harga yang dibuka di bawah stop dijual di harga buka.
5. Target baru kena kalau harga menembusnya 1 tick (`tembus`).
6. Tidak bisa membeli di ARA dan tidak bisa menjual saat terkunci ARB.
7. Ukuran beli dibatasi risiko, porsi modal, dan volume, dalam kelipatan 100 lembar.
8. Meterai dipotong per hari, bukan per transaksi.

## Menambah strategi

Tambahkan satu objek ke `STRATEGI` di `mesin.js`:

- `id`, `nama`, `ket` (satu kalimat), `singkat(p)` untuk ringkasan setelan.
- `gaya`: kosong untuk scalping biasa, `harian` untuk ditahan sampai sore, `inap` untuk dijual besok pagi.
- `p`: daftar angka yang bisa diubah, dengan nama, satuan setelah koma, nilai awal, batas, langkah, dan `uji` (tujuh nilai untuk peta setelan).
- `cari(d, p, s)`: isi `s[i] = 1` di bar yang memberi sinyal. Hanya boleh memakai bar `i` dan sebelumnya. `uji.js` memeriksa ini untuk semua strategi.

Lalu tulis ulang strategi yang sama di `uji/pembanding.py`. Tampilannya mengikuti sendiri.

## Data yang disimpan

Kunci `localStorage`:

| Kunci | Isi |
|---|---|
| `backtest-scalping-1` | `S` (setelan, bentuknya sama dengan `Mesin.AWAL`) dan `V` (tampilan, saham terpilih, papan per saham, isi tiket) |
| `backtest-scalping-1-data` | data saham yang dimasukkan pengguna |
| `backtest-scalping-1-hari` | catatan hasil hari ini, dikosongkan saat tanggal WIB berganti |

Jangan mengganti nama-nama ini, karena setelan dan data lama bergantung padanya. Alamat `github.io` dipakai bersama aplikasi lain milik akun yang sama, jadi jangan memakai nama kunci yang umum atau `localStorage.clear()`.

## Menerbitkan perubahan

1. Naikkan `VERSI` di `sw.js`, lalu samakan `?v=` pada dua baris skrip terakhir di `index.html`. Nomor ini mencegah browser memakai campuran berkas lama dan baru. `node uji/uji.js` memeriksa keduanya sama.
2. Push ke `main`. Alamat webnya berubah dalam 1–10 menit, karena GitHub menyimpan halaman lama sebentar.

## Keputusan yang sudah diambil

- **Data pasar asli tidak disimpan di repo dan tidak diunduh otomatis,** karena Yahoo melarang akses robot dan datanya tidak boleh disebarkan ulang. Pengguna membuka dan menempelkannya sendiri.
- **Saham contoh buatan komputer** dipilih yang hasilnya dekat rata-rata, bukan yang paling untung.
- **Tiket hanya hijau kalau saham itu sudah diuji** dan hasilnya untung, minimal 30 transaksi, serta kecil kemungkinannya kebetulan. Selain itu kuning.
- **Tidak ada penanda sinyal langsung,** karena aplikasi tidak punya harga real time.

Huruf Overpass memakai lisensi SIL OFL, lihat `font-lisensi.txt`.
