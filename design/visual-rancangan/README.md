# Galeri rancangan visual clay 3D Dompet Santai

Folder ini berisi prototipe visual sebelum perubahan diterapkan ke aplikasi utama. Arah seninya menggabungkan clay art 3D yang imut dengan UI modern, pencahayaan lembut, gradasi material, dan bayangan berlapis.

## Membuka prototipe

Buka `index.html` langsung di browser. Tidak perlu instalasi, koneksi internet, atau konfigurasi Supabase. Pilih salah satu dari enam palet di bagian atas, lalu pindah antar menu Beranda, Riwayat, Anggaran, Tabungan, dan Pengaturan untuk membandingkan tampilannya. Semua palet memakai karakter clay art dan komponen modern yang sama.

Semua angka dan transaksi di prototipe adalah data ilustrasi, bukan data akun atau saldo nyata. Tombol dan navigasi hanya untuk pratinjau visual. Prototipe tidak terhubung ke Supabase dan tidak mengubah aplikasi utama.

## Rancangan Tabungan dengan tema Gradient

Buka [tabungan-gradient.html](tabungan-gradient.html) di browser atau klik **Coba rancangan Tabungan** dari galeri. Prototipe menampilkan tiga kondisi melalui pemilih **Skenario** dan menyediakan mode terang dan gelap dengan palet Gradient yang sama.

| Skenario | Yang bisa dicoba |
| --- | --- |
| Sedang menabung | Pilih tujuan, lihat progres dan sisa dana, lalu pilih sumber dana contoh dan nominal. Dialog menampilkan dampak setoran pada progres sebelum disimpan. |
| Belum ada target | Pilih contoh tujuan untuk mengisi nama target, tentukan sendiri nominalnya, lalu coba setoran pertama. |
| Target tercapai | Lihat progres 100% dan dana yang terkumpul. Aksi utama beralih ke **Buat Target**. |

Tiga kartu ringkasan dan riwayat ikut berubah saat setoran contoh dibuat. Tata letaknya responsif dengan celengan clay berbasis CSS dan tanpa aset eksternal. Skenario menggunakan data ilustrasi di memori, sehingga pergantian skenario atau muat ulang mengembalikan data contoh.

## Dasar rancangan

Struktur galeri mengikuti aplikasi saat ini: nama Dompet Santai, navigasi lima bagian, ringkasan saldo dan pengeluaran, catatan terbaru, serta pola kartu yang dipakai pada layar keuangan. Rancangan dibuat responsif untuk desktop dan layar ponsel. Maskot celengan clay dibuat dengan CSS agar prototipe dapat dibuka offline tanpa aset gambar eksternal.

Enam arah visual yang tersedia:

1. Gradient Style — gradasi ungu lembut dengan permukaan clay yang berkilau.
2. Minimal Clean — biru velvet dan kartu putih mengikuti tema aplikasi, dengan maskot sebagai aksen.
3. Dark Mode — palet malam dengan cahaya lavender pada clay art.
4. Neumorphism — permukaan lembut dan bayangan berlapis, dengan batas kontrol jelas.
5. Nature Inspired — variasi mint dan sage pada maskot serta permukaan.
6. Illustration Style — palet peach hangat dengan karakter clay.

Keenam palet adalah alternatif untuk dibandingkan, bukan enam tema yang otomatis dipasang bersamaan. Prototipe ini hanya rancangan visual; belum dihubungkan ke pemilih tema atau sistem penyimpanan tema aplikasi.
