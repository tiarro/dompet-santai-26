# Dompet Santai

Aplikasi pencatatan keuangan yang dibangun dengan Nuxt 4, TypeScript, Supabase, Vitest, dan Playwright.

## Galeri rancangan visual

Dompet Santai memakai logo **Saldo Tumbuh** bergambar dompet bertunas di halaman Masuk, Daftar, Onboarding, serta header ponsel dan sidebar desktop pada menu utama. Logo ringkas juga digunakan pada ikon tab browser dan ikon PWA agar tetap terbaca pada ukuran kecil. Aset aplikasi tersedia di `public/brand/`.

[Prototipe Tabungan](design/visual-rancangan/tabungan-gradient.html) mengeksplorasi target pilihan, progres, dan simulasi setoran dengan tema Gradient yang sama. Buka berkas lewat browser untuk mencoba kondisi belum punya target, sedang menabung, dan target tercapai. Prototipe memakai data contoh di folder rancangan.

Galeri enam tema rancangan tersedia di `design/visual-rancangan/`. Tema **01 · Gradient** kini diterapkan pada aplikasi: aksen ungu bergradasi, permukaan kartu dengan pencahayaan dan bayangan lembut, serta tampilan serasi pada login, onboarding, dashboard, kontrol, dan modal. Hover tombol tema dan notifikasi memakai permukaan ungu lembut; tombol tambah catatan memakai gradasi ungu yang lebih dalam pada mode terang dan gelap. Teks aksen “Setiap catatan punya cerita” pada Riwayat dan “Rencana kecil, langkah lebih tenang” pada Anggaran juga memakai warna ungu. Kartu saldo utama juga memakai ilustrasi celengan clay yang dibangun dengan CSS. Mode terang dan gelap memakai variasi palet Gradient masing-masing. Lima gaya lain di galeri tetap berupa pratinjau untuk dibandingkan.

Pada tema gelap, teks dan border aksen yang sebelumnya hijau/toska kini mengikuti ungu tema (`--teal`, bernilai `#b69afa`, dengan variasi lembut/terang). Penyesuaian mencakup navigasi aktif, pemasukan dan sisa anggaran, tombol serta tautan Riwayat/Anggaran/Tabungan, notifikasi, formulir Catatan/Kategori, kontrol tema, teks dan border dekorasi Login/Daftar, onboarding, dan pesan sukses pemulihan kata sandi. Border tombol utama dan indikator fokus juga memakai aksen ungu. Warna status peringatan serta bahaya tetap dibedakan; perubahan ini tidak mengubah data maupun aturan keuangan.

Pada tema terang, tombol berlatar ungu pekat memakai teks dan ikon putih. Saat kursor berada di atas tombol yang aktif, teks dan ikon berubah menjadi hitam dan gradasi ungu menjadi lebih terang agar tetap terbaca. Aturan ini juga berlaku untuk nomor halaman aktif dan tautan bergaya tombol utama.

Pada desktop, grafik **Arus Uang 6 Bulan** berada di kiri dan panel **Kondisi Anggaran** di kanan, dengan pembagian lebar **50:50** dan tinggi minimum 26 rem. Batas kolom dan jaraknya sejajar dengan kartu **Tagihan Mendatang** dan **Target Tabungan** di bawahnya. Isi grafik dan daftar anggaran berada di tengah area panel, dengan judul di atas dan kontrol halaman di bawah. Kondisi Anggaran menampilkan hingga dua item per halaman. Pada layar yang lebih sempit, **Arus Uang 6 Bulan** tampil di atas **Kondisi Anggaran**.

Saat **Kondisi Anggaran** kosong, ikon dompet, pesan **Belum ada anggaran bulan ini**, dan tombol **Atur Anggaran** berada di tengah area isi secara horizontal maupun vertikal; judul tetap di atas. Area kosong memiliki tinggi minimum 12rem di layar kecil dan mengisi sisa ruang kartu pada desktop. Tombol memakai gradasi ungu sesuai tema, bayangan lembut, ikon tambah, teks putih tebal, dan tinggi minimum 44px pada font dasar 16px. Klik tombol membuka menu Anggaran.

Tampilan kosong **Tagihan Mendatang**, **Target Tabungan**, dan **Catatan Terbaru** memakai komponen bersama `DashboardEmptyState.vue`, sama dengan **Kondisi Anggaran**. Ikon, pesan, dan aksi berada di tengah area isi, sementara judul serta tab tetap di atas. Area kosong memiliki tinggi minimum 12rem dan mengisi ruang kartu yang tersedia. Tombol **Tambah tagihan baru** membuka formulir tagihan, **Buat Target Tabungan** membuka menu Tabungan, dan **Buat catatan pertama** membuka formulir Catatan. Semua aksi memakai gradasi ungu sesuai tema, ikon tambah, teks putih tebal, dan tinggi minimum 44px pada font dasar 16px. Tab Lunas yang kosong juga menampilkan penjelasan dan aksi tambah tagihan. Pesan pemuatan serta kegagalan data tetap mengikuti kondisi masing-masing kartu.

Tautan **Lihat Riwayat**, **Lihat Semua**, dan **Lihat semua riwayat** pada Beranda memakai jenis huruf, ukuran **0,75rem (12px pada font dasar 16px)**, ketebalan, warna, dan ikon mata yang sama. Ketiganya memakai latar ungu lembut saat diarahkan dengan penunjuk atau difokuskan lewat keyboard, dengan padding yang sama pada tiap kondisi.

Jarak antar kartu dan padding dalam kartu Beranda memakai satu acuan responsif: **1rem (16px)** di ponsel dan **1.5rem (24px)** mulai lebar **48rem (768px)**, pada ukuran font dasar 16px. Aturan ini mencakup kartu ringkasan, Arus Uang, Kondisi Anggaran, Tagihan Mendatang, Target Tabungan, Catatan Terbaru, dan padding banner. Grid mengatur jarak horizontal maupun vertikal; margin tambahan pada baris grafik/anggaran dan kartu dalam grid dihapus agar jarak tidak bertumpuk. Pengaturan berada di `app/assets/css/layout-spacing.css` dan memakai variabel bersama `--card-padding`.

Pada layar desktop, konten Beranda dibatasi agar tetap proporsional pada monitor lebar. Banner Beranda menggabungkan pengingat mencatat dan informasi saldo awal dalam satu area. Pesan **Belum ada catatan hari ini. Luangkan sebentar untuk mencatat keuanganmu.** disertai tombol **Catat sekarang** bertema gradasi ungu, mengikuti kondisi pengingat harian. Pesan pengingat berukuran **14px** pada lebar layar di atas **640px**. Informasi saldo awal tampil di bawahnya sebagai teks pendukung **12px** berwarna ungu lembut, dengan pemisah tipis ketika kedua bagian tampil. Setelah pengguna mencatat hari ini, sebelum jam pengingat, atau saat pengingat dinonaktifkan, banner tetap menampilkan informasi saldo awal setelah data siap. Akun tanpa transaksi mendapat penjelasan saldo awal dari onboarding. Akun yang sudah mencatat mendapat penjelasan ringkasan berdasarkan catatan dan tabungan. Latar banner berwarna putih dengan teks ungu, bingkai, dan bayangan lembut pada tema terang dan gelap. Susunan ini berlaku pada desktop dan ponsel, termasuk versi English. Pada ponsel, tombol turun ke baris berikutnya agar pesan mudah dibaca.

Pada lebar layar hingga **640px**, deskripsi **Catat pengeluaran dan pemasukanmu, satu per satu.** dan pesan pengingat harian memakai ukuran **0,75rem (12px pada font dasar 16px)**.

Pada desktop, aksi **Keluar akun** berada di bagian paling bawah sidebar dan membuka konfirmasi dengan tinggi 18rem. Subjudul konfirmasi rata tengah dengan ukuran 15px dan margin bawah 1.5rem. Jenis huruf, ukuran, jarak, sudut, serta hover tombol sidebar sama dengan item navigasi lainnya; tema gelap memakai permukaan hover gelap yang sama. Pada ponsel, aksi tetap tersedia di panel Profil karena sidebar desktop tidak ditampilkan.

Pada konfirmasi keluar akun, tombol **Batal** memakai latar ungu lembut, border dan teks aksen tema saat hover atau fokus keyboard. Tombol **Ya, Keluar Akun** memakai latar merah lembut, border dan teks warna peringatan, serta bayangan tipis. Warna mengikuti tema terang/gelap; padding dan ukuran tombol tetap stabil. Efek tersebut hanya berlaku pada tombol yang aktif.

Tombol utama formulir menampilkan **Masuk** atau **Daftar** dengan ikon panah. Bagian bawah halaman **Masuk** menampilkan tautan **Daftar sekarang**.

Halaman **Masuk** dan **Daftar** menampilkan kartu formulir ungu tua di tengah latar gradasi lavender dengan garis diagonal samar yang berjarak lebar. Kartu memiliki bayangan dua lapis yang mengikuti tema. Tema terang memakai lavender lembut, sedangkan tema gelap memakai lavender redup dan kartu dengan ungu yang lebih dalam. Teks kartu berwarna terang dan kolom isian memakai permukaan terang dengan teks hitam. Bagian atas kartu menampilkan logo, nama **Dompet Santai** dengan huruf kapital **Georgia** berukuran 24–32 px mulai lebar layar 768 px, lalu tagline. Tagline dan formulir memakai font lokal **Nunito**, dengan tagline 14 px, label 13 px, dan teks isian 15 px mulai lebar layar 768 px. Pada layar lebih sempit, judul berukuran 22 px, tagline dan label 12 px, serta teks isian dan tombol 14 px. Padding atas dan bawah kartu berukuran 24–40 px mengikuti lebar layar. Halaman dapat digulir ketika isi formulir lebih tinggi dari layar.

Pada halaman **Masuk** dan **Daftar**, tombol matahari atau bulan menempel pada tepi atas dan kanan di sudut kartu tengah. Tombol ini langsung mengganti tema terang atau gelap. Kontrol tema juga tersedia di **Onboarding** dan **Beranda**. Semua halaman ini menggunakan satu pilihan yang disimpan di browser (`dompet-santai-theme`). Tema yang dipilih tetap berlaku saat masuk, keluar akun, berganti akun, atau memuat ulang halaman.

Label form Masuk dan Daftar menyesuaikan tema terang atau gelap. Teks isian email dan kata sandi pada kedua halaman, serta nama panggilan pada halaman Daftar, berwarna hitam di kedua tema.

Pada tema gelap, latar area aplikasi setelah masuk memakai gradasi ungu dan sorotan lembut yang sama dengan halaman Masuk dan Daftar. Garis diagonal tetap menjadi aksen pada halaman Masuk dan Daftar.

Pada desktop, kartu **Tagihan Mendatang** dan **Target Tabungan** memiliki tinggi minimum 48rem; pada layar lebih kecil, tingginya mengikuti isi kartu. Tagihan dipisah dalam komponen tab **Belum lunas** dan **Lunas**, dengan maksimal 2 item per halaman pada masing-masing tab. Tab tagihan mengikuti tampilan Pengaturan: satu wadah pil, ikon di kiri label, pilihan aktif berlatar ungu lembut, serta hover dan fokus sesuai tema terang/gelap. Tombol panah, Home, dan End dapat digunakan untuk berpindah tab. Target Tabungan menampilkan 6 item per halaman. Pagination berada di bagian bawah kartu. Jika target kosong, pesannya berada di tengah area isi dengan judul di atas; jika ada target, daftarnya dimulai dari bagian atas kartu. Tombol aksi tambah/kelola memakai aksen gradasi; teks kondisi kosong mengikuti komponen bersama berukuran 0,82rem.

Pada lebar layar hingga 640px, label tab **Belum lunas** dan **Lunas** di kartu **Tagihan Mendatang** berukuran **0,75rem (12px pada font dasar 16px)**. Kedua panel memakai tinggi yang sama, dengan minimum **24rem (384px)** dan ruang tambahan mengikuti halaman yang membutuhkan lebih banyak tempat. Dua tagihan per halaman dan pagination dapat tampil utuh tanpa gulir di dalam panel. Setiap tab mengingat halaman aktifnya saat pengguna berpindah tab.

Judul item tagihan berukuran **13px** dan teks tombol **11px** pada layar hingga 640px. Di layar yang lebih lebar, ukurannya **14px** dan **12px**. Tombol **Ubah** memakai garis tepi ungu, **Tandai lunas** memakai latar ungu lembut, dan **Hapus** memakai latar serta garis tepi bernuansa merah sesuai tema.

Tombol **Ubah**, **Tandai lunas**, dan **Hapus** di setiap baris Tagihan Mendatang memakai tiga kolom sama lebar yang menyesuaikan ruang kartu di ponsel, tablet, dan desktop. Pada tab **Lunas**, tombol **Hapus** tetap berada di kolom paling kanan dengan lebar yang sama.

**Tandai lunas** langsung memindahkan pengingat ke tab **Lunas** setelah perubahan berhasil disimpan. Tab **Belum lunas** tetap terbuka, dan pengingat berikutnya untuk tagihan bulanan muncul di daftar sesuai tanggal jatuh temponya. Pembaca layar mengumumkan keberhasilan. **Hapus** menampilkan konfirmasi di dalam baris tagihan dengan tombol **Batal** dan **Hapus pengingat**. Jika aksi gagal, pesan muncul di baris yang sama dan pengguna dapat mencoba lagi. Kedua aksi hanya mengubah pengingat tagihan. Saldo dan catatan transaksi tetap sama.

Di modal **Tambah Tagihan** dan **Ubah Tagihan**, isian tersusun vertikal di ponsel, tablet, dan desktop. Input **Nominal** dan opsi **Nominal perkiraan** berbagi satu baris. Label berukuran **12 px**, sedangkan teks di dalam kolom input dan pilihan berukuran **13 px** pada font dasar 16 px. Saat memilih pengulangan **Bulanan**, penjelasannya tampil tepat di bawah pilihan.

Tombol **Batal** dengan garis tepi netral dan **Simpan tagihan** dengan gradasi ungu sama lebar, setinggi minimal **48 px** pada font dasar 16 px, dan tetap terlihat saat isian digulir. Jika penyimpanan gagal, pesan muncul di formulir dan isian tetap tersedia untuk diperbaiki.

Modal **Tambah Tagihan** dan **Ubah Tagihan** memakai header yang sama dengan **Tambah Catatan**. Header berisi judul, keterangan singkat, dan tombol tutup **X** dengan area sentuh **44 px** pada font dasar 16 px. Pada layar di bawah **640 px**, modal tagihan tampil sebagai panel bawah dengan garis pegangan. Di layar yang lebih lebar, ikon tagihan tampil di samping judul. Jika ada perubahan yang belum disimpan, tombol **X** mengikuti konfirmasi yang sama dengan **Batal**.

Kartu **Tagihan Mendatang** membedakan tagihan yang sudah lewat jatuh tempo dengan peringatan merah dan ikon peringatan. Tagihan yang jatuh tempo hari ini hingga tiga hari ke depan tampil dengan latar kuning dan ikon jam. Masing-masing pesan menampilkan jumlah tagihan pada kelompoknya. Pada layar hingga 640px, teks peringatan berukuran 0,75rem (12px pada font dasar 16px).

Mulai lebar **64 rem (1024 px)**, teks tagihan yang sudah lewat jatuh tempo berukuran **13 px** pada font dasar 16 px.

Kartu **Catatan Terbaru** memakai gaya **Riwayat Tabungan**, dengan ikon pada judul, pemisah tanggal ungu, serta nominal di bawah keterangan pada ponsel. Tautan **Lihat semua riwayat** tetap berada di kanan judul dan foto struk dapat dibuka dari catatan terkait. Kartu menampilkan maksimal 4 catatan per halaman, dengan ringkasan rentang seperti **1–4 dari 10**. Tinggi minimum kartu adalah 36 rem saat kosong maupun terisi. Pada desktop, tinggi maksimum kartu juga 36 rem. Jika isi melebihi ruang, daftar dapat digulir dengan pagination di bawah. Saat kosong, pesan dan tombol **Buat catatan pertama** tampil di tengah kartu.

Judul kartu ringkasan, **Kondisi Anggaran**, **Arus Uang 6 Bulan**, **Tagihan Mendatang**, dan **Target Tabungan** memakai ukuran yang sama dengan judul **Catatan Terbaru**. Ukuran judul menyesuaikan lebar layar dari 14–16px pada ukuran font dasar 16px, termasuk di ponsel dan tablet dalam orientasi tegak maupun mendatar. Di dalam **Catatan Terbaru**, nama catatan dan nominal berukuran 13–14px, sedangkan teks pendukung dan pagination sekitar 11–12px. Teks kondisi kosong dan tombol juga mengikuti ukuran kartu, dengan luas area klik tombol yang sama.

Pagination **Kondisi Anggaran**, **Tagihan Mendatang**, **Target Tabungan**, dan **Catatan Terbaru** rata tengah di bawah daftar pada lebar layar hingga **640px**. Di atas 640px, ringkasan rentang berada di kiri dan tombol halaman di kanan. Nomor halaman dan tombol `<` serta `>` tampil di semua ukuran layar. Pada lebar hingga **64rem (1.024px)** atau perangkat yang memakai sentuhan sebagai input utama, padding tombol menjadi **4px vertikal dan 6px horizontal**, dengan ukuran minimum **36 × 36px** pada font dasar 16px. Ringkasan menampilkan rentang dan total seperti **1–2 dari 5**. Kondisi Anggaran dan Tagihan Mendatang memuat maksimal dua item per halaman. Kontrol tetap tampil saat daftar hanya memuat satu halaman pada kedua kartu tersebut dan Catatan Terbaru. Kontrol Target Tabungan tampil jika jumlah target melebihi enam.

## Menjalankan proyek

```powershell
Copy-Item .env.example .env
npm install
npm run dev
```

Isi `NUXT_PUBLIC_SUPABASE_URL` dan `NUXT_PUBLIC_SUPABASE_KEY` pada `.env` dengan kredensial proyek Supabase Anda. Nilai placeholder pada konfigurasi hanya memungkinkan aplikasi dan test berjalan sebelum kredensial tersedia; jangan gunakan untuk data produksi.

Konfigurasi juga menerima `SUPABASE_URL` dan `SUPABASE_PUBLISHABLE_KEY`. Variabel `NUXT_PUBLIC_SUPABASE_*` di atas diprioritaskan jika keduanya tersedia. Gunakan publishable key untuk klien browser; secret key hanya untuk server. Mulai ulang `npm run dev` setelah mengubah `.env`.

## Registrasi

Halaman `/register` menggunakan Supabase Auth dengan email dan kata sandi (minimal 8 karakter). Nama panggilan disimpan sebagai `user_metadata.username` untuk tampilan dan diisikan otomatis pada langkah pertama Onboarding. Akun baru langsung membuka `/onboarding` setelah memperoleh sesi. Jika konfirmasi email aktif, buka tautan konfirmasi di browser yang dipakai mendaftar agar Supabase dapat membuat sesi dan membuka Onboarding. Aplikasi membersihkan kode konfirmasi dari URL setelah sesi tersedia. Setelah alamat email terkonfirmasi, pengguna juga bisa masuk dengan email dan kata sandi untuk melanjutkan.

Setiap kali masuk dengan email atau Google, aplikasi memeriksa `profiles.onboarding_completed_at` untuk akun yang terverifikasi. Akun yang belum menyelesaikan Onboarding kembali ke langkah pertama, termasuk setelah menutup aplikasi atau masuk dari perangkat lain. Draft yang belum disimpan hanya tersedia selama sesi halaman masih terbuka. Setelah tiga langkah disimpan ke Supabase melalui **Mulai Sekarang**, login berikutnya membuka Beranda. Jika status profil gagal dimuat, aplikasi menampilkan pesan untuk mencoba lagi.

Tambahkan URL onboarding yang digunakan aplikasi (misalnya `http://localhost:3000/onboarding`, serta URL produksi yang sesuai) ke **Authentication > URL Configuration > Redirect URLs** di Supabase agar tautan konfirmasi kembali ke aplikasi. Pengaturan konfirmasi email mengikuti proyek Supabase. Profil onboarding dan seluruh data keuangan utama disimpan di Supabase setelah migrasi diterapkan.

Skenario browser pada `test/e2e/registration-onboarding.spec.ts` mencakup pendaftaran dengan dan tanpa konfirmasi email, login ulang sebelum dan setelah Onboarding disimpan, serta kegagalan membaca status profil. Skenario memakai API Supabase tiruan.

## Lupa dan atur ulang kata sandi

Pada `/login`, isi alamat email lalu pilih **Lupa kata sandi?**. Aplikasi mengirim permintaan pemulihan melalui Supabase Auth dan menampilkan pesan netral agar tidak mengungkap apakah email sudah terdaftar. Buka tautan email pada browser dan origin yang sama dengan permintaan awal; alur PKCE memerlukan verifier yang tersimpan di browser tersebut.

Halaman publik `/atur-ulang-kata-sandi` menunggu pertukaran kode oleh client Supabase Nuxt, memverifikasi sesi melalui Auth, lalu meminta kata sandi baru minimal 8 karakter dan konfirmasi yang sama. Ketentuan kata sandi tambahan mengikuti konfigurasi Supabase. Akun yang sedang diubah ditampilkan di formulir. Formulir menyesuaikan layar HP/desktop dan tema terang/gelap aplikasi. Tautan kedaluwarsa, kode yang sudah dipakai, callback yang belum terselesaikan, atau sesi yang tidak tersedia menampilkan petunjuk meminta tautan baru; callback gagal tidak boleh menggunakan sesi akun lain yang kebetulan masih tersimpan. Parameter callback dibersihkan dari address bar setelah pemeriksaan. Halaman memakai `no-store`, `noindex`, dan kebijakan referrer `no-referrer`.

Penyimpanan memeriksa ulang akun/sesi sebelum memanggil `updateUser({ password })`. Validasi atau gangguan koneksi mempertahankan isian untuk dicoba lagi; perubahan akun atau sesi yang berakhir menutup formulir. Setelah berhasil, kata sandi dibersihkan dari formulir dan sesi browser ini diakhiri dengan scope `local`, lalu tersedia tombol **Masuk dengan kata sandi baru**. Jika endpoint logout gagal tetapi SDK sudah membersihkan sesi lokal, tombol masuk tetap tersedia. Jika sesi masih tersimpan, keberhasilan perubahan kata sandi tetap ditampilkan dengan tombol mencoba keluar kembali. Data keuangan dan sesi perangkat lain tidak direset oleh aplikasi.

Tambahkan `http://localhost:3000/atur-ulang-kata-sandi` serta URL LAN/produksi yang digunakan ke **Authentication > URL Configuration > Redirect URLs** di Supabase. Template email **Reset Password** harus mempertahankan tautan konfirmasi Supabase (`{{ .ConfirmationURL }}`) agar proses verifikasi kembali ke URL tersebut. Pengiriman email mengikuti konfigurasi SMTP, pembatasan kirim, dan masa berlaku tautan proyek Supabase. Fitur ini tidak membutuhkan migrasi database atau secret key baru.

Pengujian browser berada di `test/e2e/password-reset.spec.ts` dan memakai respons Auth/database tiruan. Jalankan bersama regresi login dengan `npm run test:e2e -- test/e2e/password-reset.spec.ts test/e2e/login.spec.ts test/e2e/google-login.spec.ts --workers=1`. Ketiga suite memakai `auth-fixture.ts` untuk mengisolasi font eksternal dan memakai font fallback, sehingga server font tidak menghambat pemeriksaan autentikasi. Test tiruan bukan bukti layanan cloud atau pengiriman email berhasil; pemeriksaan layanan nyata dijelaskan berikut.

`npm run test:live:password-reset` membuat akun sementara, menukar token recovery sekali pakai melalui Auth nyata, lalu memakai sesi recovery tersebut untuk mengganti kata sandi melalui halaman aplikasi, memeriksa logout lokal, menolak kata sandi lama, dan masuk dengan kata sandi baru. Akun dibersihkan setelah selesai; tautan, token, dan kata sandi tidak dicetak atau disimpan pada hasil. Ringkasan berada di `.cache/verification/password-reset-result.json`. Runner memakai `generateLink`/`verifyOtp`, sehingga pengiriman/penerimaan email serta callback PKCE dari email tetap memerlukan pemeriksaan inbox akun uji yang dapat diakses pengguna. Pemeriksaan ini tidak melonggarkan validasi callback aplikasi.

Verifikasi 30 November 2026: pemeriksaan Auth nyata di atas lulus untuk penggantian kata sandi, pembersihan sesi lokal, penolakan kata sandi lama, dan login dengan kata sandi baru. Akun sementara dihapus. Pengiriman email dan callback PKCE dari email belum menjadi bagian hasil tersebut.

Verifikasi lokal fitur ini: 16 skenario pemulihan dan 11 regresi login email/Google lolos dengan API tiruan, termasuk pemeriksaan tampilan HP pada tema gelap. Pemeriksaan TypeScript proyek tersedia melalui `npm run typecheck`; hasil pemeriksaannya dicatat pada bagian TypeScript dan lifecycle plugin.

## Database

Jalankan tiga migrasi Supabase secara berurutan: supabase/migrations/20260810000000_create_transactions.sql untuk skema prototipe lama, supabase/migrations/20261008000000_create_finance_cloud_storage.sql untuk skema keuangan utama dan RPC snapshot, serta supabase/migrations/20261008000001_create_receipts_storage.sql untuk bucket struk privat. Setelah itu, useCloudFinance() menjadi sumber data utama aplikasi.


## Supabase sebagai penyimpanan utama

Setelah migrasi diterapkan, aplikasi menggunakan Supabase sebagai sumber utama untuk profil onboarding, pengaturan, dompet, kategori, catatan transaksi, anggaran, target tabungan, perpindahan tabungan, dan foto struk. replace_finance_snapshot mengganti seluruh snapshot milik pengguna secara atomik dan menghapus baris lama yang sudah tidak ada dalam payload. get_finance_snapshot memuat data akun setelah navigasi atau saat jendela kembali fokus. Di Riwayat, pemicu otomatis saat navigasi, fokus, atau kembali terlihat melewatkan permintaan jika sinkronisasi berhasil dalam 30 detik terakhir atau sedang berjalan. Pergantian akun, koneksi kembali, dan tombol **Muat ulang riwayat** mengambil data segera saat aplikasi terbuka.

Data tersimpan otomatis di akun Anda dan dapat diakses dari perangkat lain setelah login dengan akun yang sama. Fitur migrasi data browser sudah dihapus. Backup JSON, pemulihan backup, dan reset data keuangan tetap tersedia di Pengaturan; data browser lama tidak dihapus otomatis.

Setelah simpan cloud gagal, percobaan ulang memuat snapshot terbaru terlebih dahulu. Isian dapat disimpan kembali jika akun dan fingerprint snapshot masih sama; bila data server berubah, aplikasi meminta muat ulang agar perubahan lain tidak tertimpa dan transfer tidak terduplikasi. Kesalahan membaca snapshot tetap ditampilkan dan tidak dianggap sebagai data kosong.

Jangan menaruh SUPABASE_SECRET_KEY pada NUXT_PUBLIC_* atau kode app/. Secret key hanya dipakai endpoint server yang membutuhkannya. Uji RLS dengan dua akun sebelum memakai database produksi: setiap akun hanya boleh membaca dan menulis baris miliknya sendiri.

## PWA online-first

Proyek memiliki konfigurasi PWA dan service worker untuk precache aset serta fallback offline.html. Snapshot keuangan terakhir yang berhasil dimuat disimpan sebagai salinan baca-saja di IndexedDB per akun; foto struk tidak ikut dicache. Saat offline, halaman fallback menampilkan waktu pembaruan dan delapan catatan terbaru. Jika aplikasi masih terbuka, data akun yang sama juga dapat dibaca dari cache; penanda salinan offline tampil tanpa menyembunyikan saldo/riwayat. Penambahan transaksi tetap tersedia melalui antrean **Menunggu sinkronisasi**, termasuk setelah berpindah halaman atau kembali fokus saat offline. Pengubahan/penghapusan data cloud memerlukan koneksi dan pemuatan ulang snapshot terbaru. Cache dapat tertinggal atau dihapus oleh browser. Cache rusak atau milik akun lain diabaikan; kegagalan penyimpanan cache tidak membatalkan simpan cloud. Logout/pergantian akun menghapus penunjuk akun aktif, termasuk saat penulisan cache lama masih berjalan. Fitur ini perlu dibuka online dan memuat data setidaknya sekali lebih dahulu; login baru sepenuhnya offline tidak didukung. Lihat [alur transaksi offline](docs/offline-transactions.md). Foto kamera pada alamat LAN HTTP mengikuti batasan browser dan biasanya memerlukan HTTPS atau localhost.

Pengujian cache berada pada `test/unit/offline-finance-cache.test.ts` dan `test/e2e/offline-cache.spec.ts`. Untuk memeriksa fallback dengan service worker produksi, jalankan `npm run build`, lalu `npm run test:e2e:pwa`; tes memakai port 3100 dan dibedakan dari server dev yang tidak mengaktifkan worker PWA. IndexedDB/service worker pada tes memakai browser asli; Auth/database memakai API tiruan.

`test/e2e/offline-cache-race.spec.ts` menahan penyelesaian pembukaan IndexedDB sampai pengguna keluar, lalu memastikannya tidak mengaktifkan kembali penunjuk data akun lama.

Fallback `offline.html` dimasukkan secara eksplisit ke manifest precache dengan revisi berdasarkan isi berkas; ikon dan avatar bawaan mengikuti daftar aset PWA. Ini memastikan fallback tersedia ketika navigasi dokumen gagal dan ikut diperbarui ketika isinya berubah. Respons Supabase/API tetap tidak dicache oleh service worker.
## Notifikasi dan status baca lintas perangkat

Panel **Notifikasi** menampilkan jumlah pengingat aktif pada tab **Semua**, **Belum dibaca**, dan **Sudah dibaca**. Tab **Sudah dibaca** memuat pengingat aktif yang telah dibuka atau ditandai dibaca. Jumlah di setiap tab mengikuti status baca akun dan berubah saat pengguna menandai pengingat atau saat statusnya tersinkron dari perangkat lain. Tinggi panel tetap saat daftar berisi maupun kosong, termasuk ketika berganti tab. Tingginya 85% dari area browser di tablet dan desktop, serta 80% di ponsel. Area daftar dapat digulir dan footer berada di bawah panel.

Ikon lonceng menampilkan pengingat tagihan, anggaran, tabungan, serta pencatatan harian. Klik item atau **Tandai semua dibaca** untuk menandai tahap pengingat tersebut. Status baca tersimpan per akun di tabel Supabase `notification_reads` melalui migrasi `supabase/migrations/20261123032704_create_notification_reads.sql`. Tabel terpisah dari snapshot keuangan, dilindungi RLS, dan hanya memberi akun terautentikasi akses baca/tambah penanda miliknya sendiri. Tidak diperlukan secret key baru di browser.

Ketika offline, penanda langsung terlihat dan masuk antrean IndexedDB perangkat. Aplikasi mengirim ulang ketika online, saat kembali aktif, saat panel dibuka, atau setiap 30 detik selama terlihat. Perangkat lain mengambil pembaruan pada kesempatan yang sama; ini belum sinkronisasi Realtime. Pengiriman menambah penanda tanpa mengganti daftar, sehingga perubahan dari perangkat lain tidak ditimpa. ID tahap tetap dibedakan: tagihan yang sudah dibaca hari ini muncul belum dibaca lagi ketika menjadi terlambat. Waktu baca berasal dari perangkat dan pengiriman ulang mempertahankan waktu yang lebih dahulu diterima server.

Status lama dari localStorage diimpor otomatis untuk akun yang sama dengan waktu impor, karena format lama tidak mencatat waktu baca. Antrean dipisahkan per akun dan tidak dihapus saat logout; hanya akun aktif yang mengirimkannya. Kegagalan sinkronisasi ditampilkan beserta tombol **Coba lagi**. Jika IndexedDB diblokir, penanda yang belum tersinkron hanya bertahan selama sesi. Data situs yang dihapus dapat menghilangkan antrean lokal; keterbatasan membuka aplikasi sepenuhnya offline tetap berlaku. Backup/restore/reset keuangan tidak mencakup status baca. Detail ada di [dokumentasi notifikasi](docs/notifications.md).

### Web Push pengingat mencatat

Di **Pengaturan > Pengingat**, aktifkan **Ingatkan mencatat setiap hari**, pilih jam, lalu **Simpan perubahan**. Tekan **Aktifkan notifikasi perangkat** dan izinkan permintaan browser pada setiap perangkat. **Kirim notifikasi uji** memeriksa pengiriman perangkat tersebut; **Nonaktifkan perangkat ini** menghentikannya. Logout juga menghentikan langganan lokal. Pengingat menabung, tagihan, dan anggaran tetap tampil di dalam aplikasi.

Bagian **Notifikasi perangkat** memakai border 1px, sudut 0,9rem, dan padding 1rem yang sama dengan kartu **Tampilkan pengingat menabung**. Warna border mengikuti tema terang/gelap.

Tombol **Aktifkan notifikasi perangkat** tampil sebagai aksi utama dengan gradasi ungu dan bayangan sesuai tema, teks putih tebal berukuran 14 px di layar yang lebih lebar dan 13 px pada layar hingga 640 px, serta ikon lonceng 1,25rem (20px) pada font dasar 16px. Saat tombol aktif di-hover, teks dan ikon berubah menjadi hitam pada tema terang maupun gelap. Tinggi minimumnya 3rem (48px) dan lebarnya memenuhi area tombol pada ponsel hingga 640px. Saat belum dapat diaktifkan, tombol tetap tampak redup dan nonaktif sesuai status izin, kesiapan layanan, pengingat harian, serta perubahan pengaturan yang belum disimpan.

Aktivasi menunggu worker notifikasi terbaru benar-benar aktif sebelum menyimpan pengaturan perangkat. Pembaruan worker dapat aktif meskipun tab aplikasi masih terbuka. Jika penyimpanan browser gagal, aplikasi menampilkan kegagalan penyimpanan; jika komunikasi worker belum siap, aplikasi memberi petunjuk memuat ulang halaman. Untuk mencoba kembali setelah pembaruan, muat ulang halaman lalu tekan **Aktifkan notifikasi perangkat**. Zona waktu **Asia/Bangkok** dan **Asia/Jakarta** sama-sama UTC+7.

Server Supabase memeriksa setiap menit berdasarkan zona waktu perangkat dan jam pengingat akun. Pengiriman dilakukan sekali per hari per perangkat jika belum ada catatan bertanggal hari itu di server, termasuk saat aplikasi ditutup. Catatan yang masih dalam antrean offline belum dapat diketahui server. Perubahan zona waktu perangkat diperbarui ketika bagian Pengingat dibuka. Klik notifikasi membuka formulir Tambah Catatan. Tidak ada nominal atau rincian keuangan dalam payload push.

Web Push membutuhkan HTTPS atau localhost, izin notifikasi, browser yang mendukung, serta akses internet. iPhone/iPad memerlukan iOS 16.4+ dan aplikasi yang ditambahkan ke Layar Utama. Penutupan paksa browser, mode senyap, penghematan baterai, dan pembatasan sistem dapat menunda atau mencegah tampilnya notifikasi; ini bukan alarm dengan jaminan tepat waktu. Tanggal kedaluwarsa mencegah pengingat hari sebelumnya tampil terlambat.

Penerapan server memerlukan migrasi `supabase/migrations/20261123050648_create_web_push_reminders.sql`, Edge Function `supabase/functions/daily-reminders`, secrets VAPID/cron, dan jadwal `supabase/schedule-web-push.sql`. Jalankan `node scripts/prepare-web-push.mjs` untuk menyiapkan kunci serta input Vault di `.cache/web-push/` tanpa mencetak rahasia; folder ini tidak masuk Git. Pertahankan kunci VAPID saat deploy ulang. Langkah lengkap dan verifikasi ada di [Web Push](docs/web-push.md). Jangan menaruh private key atau cron secret dalam `NUXT_PUBLIC_*`.

`npm run test:live:push` memakai akun sementara dan profil browser persisten yang terpisah dari profil pribadi pengguna, lalu membersihkannya. Gunakan `PUSH_HEADLESS=false` untuk browser uji yang terlihat dan `PUSH_BROWSER=msedge` untuk Edge. Pemeriksaan mengirim hanya ke akun uji dan menunggu cron akun tersebut; tidak memicu dispatcher massal. Ringkasan tanpa kredensial disimpan di `.cache/verification/web-push-result.json`. Hasil `partial` mengembalikan status proses gagal karena penerimaan push nyata belum lengkap; jangan menyebut hasil tersebut sebagai keberhasilan pengiriman.

Pada 23 November 2026, migrasi, fungsi, secrets dan jadwal sudah dipasang pada proyek Supabase ini. Eksekusi cron serta dispatcher HTTP 200 dan pembatasan akses dua akun telah diverifikasi pada layanan nyata. Verifikasi 30 November 2026 dengan **Edge dan profil uji persisten** berhasil mendaftar ke layanan push, menerima notifikasi uji, lalu menerima pengingat dari cron tanpa halaman aplikasi keuangan terbuka. Auth, database, Edge Function, penyedia push, dan worker browser pada pemeriksaan ini memakai layanan nyata; akun/profil sementara dibersihkan. Chrome pada lingkungan uji masih mengalami timeout pendaftaran layanan push, sehingga keberhasilan Edge tidak membuktikan semua browser/perangkat telah aktif. Gunakan **Kirim notifikasi uji** pada setiap perangkat yang akan dipakai.

Pengujian terkait: `npm run test:sql:notifications` (SQL/RLS lokal dengan PGlite), unit `notifications`/`notification-read-storage`, dan browser `test/e2e/notification-sync.spec.ts` (API tiruan). Penerapan cloud dan verifikasi Supabase nyata dilaporkan terpisah dari tes tersebut.

Verifikasi 23 November 2026: migrasi di atas **sudah diterapkan melalui SQL Editor** pada proyek `fzgecrtixqllmhpxancs` (`dompet-santai-26`), lalu izin tabel/RLS diperiksa pada database nyata. Delapan tes unit, dua belas tes browser sinkronisasi, dua regresi panel, delapan regresi login Google, dan pemeriksaan SQL/RLS lokal lolos. `npm run test:live:notifications` juga lolos dengan Auth/database Supabase nyata: dua akun uji membuktikan isolasi akses, dua sesi browser membuktikan sinkronisasi, dan penandaan offline terkirim setelah reconnect. Akun uji beserta data terkait dihapus setelah pemeriksaan; data pengguna yang ada tidak dipakai sebagai fixture.

Perintah live tersebut memerlukan server dev aktif, konfigurasi `.env` yang sama dengan aplikasi, serta `SUPABASE_SECRET_KEY` khusus proses pengujian. Perintah membuat lalu menghapus dua akun sementara tanpa mengirim email; secret/token tidak dicetak atau disimpan ke berkas. Security Advisor yang diperbarui menampilkan 0 error dan satu peringatan Auth `Leaked Password Protection Disabled`; pengaturan Auth tersebut tidak diubah oleh fitur ini.

## Test

```powershell
npm run test:unit
npm run test:e2e
npm run typecheck
```

Fixture browser autentikasi dan keuangan mengisolasi Google Fonts dan memakai font cadangan aplikasi, sehingga pemuatan font eksternal tidak menahan navigasi atau perpindahan akun saat pengujian. Pemeriksaan ini tidak membuktikan ketersediaan layanan font tersebut.

Tes siklus catatan menunggu konfirmasi sukses simpan/Urungkan sebelum memuat ulang halaman, sehingga tidak membatalkan permintaan simpan yang masih berjalan. Skenario lengkap dengan dua login memakai batas total 60 detik; batas pemeriksaan tiap hasil tetap mengikuti konfigurasi Playwright.

Struktur proyek mengikuti [Nuxt Directory Structure](https://nuxt.com/docs/4.x/directory-structure): kode UI berada dalam `app/`, API Nitro dalam `server/`, kontrak bersama dalam `shared/`, dan test dalam `test/`.

### Verifikasi penyelesaian 30 November 2026

| Pemeriksaan | Hasil |
| --- | --- |
| `npm run test:unit` | 19 berkas, 121 tes lulus. |
| `npm run typecheck` | Seluruh project references Nuxt lulus, exit code 0. |
| Browser dengan Auth/database tiruan | Putaran penuh: 150 lulus, 1 timeout. Kasus terakhir lulus pada uji ulang setelah urutan tes diperbaiki; rincian di bawah. |
| `npm run build` | Build produksi selesai, exit code 0. |
| `npm run test:e2e:pwa -- --workers=1 --max-failures=1` | 1 tes lulus: worker produksi melayani fallback dan catatan cache setelah navigasi dokumen sepenuhnya offline. Auth/database tetap tiruan. |
| Web Push nyata pada Edge | Langganan, notifikasi uji, pengingat cron tanpa halaman aplikasi, serta isolasi antar-akun lulus. |
| Pemulihan kata sandi pada Auth nyata | Perubahan kata sandi dan login ulang lulus melalui token recovery sekali pakai; pengiriman email/callback PKCE dari inbox belum diuji. |

Putaran penuh memakai `npm run test:e2e -- --workers=2 --max-failures=0` dan menghasilkan 150 lulus serta satu timeout 30 detik pada siklus simpan/Urungkan/login ulang. Skenario tersebut diperbaiki agar menunggu konfirmasi operasi sebelum reload, dengan batas total 60 detik, kemudian `npm run test:e2e -- test/e2e/notes.spec.ts --grep 'expense saves once' --workers=1 --max-failures=1` menghasilkan 1 lulus. Hasil uji ulang ini dicatat terpisah dari hasil putaran penuh.

## Header dashboard

Pada tampilan desktop (lebar layar minimal 64rem), header bagian konten kanan memakai `position: sticky` dan `top: 0`. Sapaan, tombol tema, notifikasi, serta Tambah Catatan tetap terlihat ketika halaman digulir. Header mengikuti area konten kanan di seluruh menu dashboard.

Pada ponsel dan tablet, avatar, identitas **Dompet Santai**, dan kelompok tombol tema serta notifikasi berjajar dengan `justify-content: space-around`. Nama aplikasi dapat tampil dalam dua baris pada layar sempit. Pada semua lebar layar, tombol tema dan notifikasi berjarak 6px dan masing-masing memakai area klik 44 × 44px pada ukuran font dasar 16px.

Navigasi bawah pada ponsel dan tablet memakai padding vertikal **12px** dan horizontal **6–12px**, pada ukuran font dasar 16px. Tiap tombol menu memiliki padding vertikal **6px**, padding horizontal **4–8px**, dan tinggi minimum **44px**. Ruang aman di bagian bawah layar turut diperhitungkan untuk navigasi dan tombol **Tambah Catatan**.

Hari dan tanggal lokal yang dinamis tampil di dalam konten Beranda, Riwayat, Anggaran, Tabungan, dan Pengaturan. Label berada satu baris dengan tagline dan menempel di sisi kanan area judul. Teks hari dan tanggal berukuran **11,28 px** mulai lebar desktop **64rem (1024 px)** dan **9,28 px** pada layar yang lebih sempit, dihitung dengan font dasar 16 px. Nilai tanggal mengikuti tanggal perangkat dan bahasa pilihan.

Tagline **Langkah kecil, keuangan lebih tenang** di atas judul besar **Beranda** mengikuti gaya tagline Riwayat dengan ukuran **0.7rem**, tebal **800**, jarak huruf **0.04em**, dan tinggi baris **1.6**. Pada layar hingga **640px**, ukurannya menjadi **0.58rem** dengan jarak huruf nol. Warna ungu pada mode terang dan gelap sama dengan Riwayat. Judul ini tampil pada desktop dan ponsel, disertai deskripsi singkat. Tagline dapat membungkus pada layar sempit agar tanggal tetap di kanan. Versi English memakai **Small steps, calmer finances**.

Header sidebar kiri dan header konten kanan memiliki tinggi minimum 6,5 rem (104 px pada font dasar 16 px). Header konten memakai padding vertikal 1,5 rem dan horizontal 2 rem. Garis bawah kedua header sejajar. Isi profil mengikuti jarak kiri menu sidebar, dan tepi kiri serta kanan header konten mengikuti konten halaman. Aturan bersama berada di `app/assets/css/layout-spacing.css`. Nama atau email panjang pada sapaan dipangkas dengan elipsis agar tombol tetap terlihat. Arahkan penunjuk ke sapaan untuk melihat identitas lengkap.

Kartu antrean transaksi dan penanda salinan offline juga mengikuti jarak sisi konten ini, termasuk offset sidebar desktop.

Padding luar konten Beranda mengikuti aturan bersama yang juga digunakan Riwayat: pada ponsel, atas/bawah **1.5rem (24px)** dan kiri/kanan **1.25rem (20px)**; mulai lebar **48rem (768px)**, bagian atas serta kiri/kanan **2rem (32px)** dan bagian bawah **1.5rem (24px)**, pada ukuran font dasar 16px. Tagline, judul, banner, dan kartu mengikuti tepi konten yang sama. Jarak antarbagian Beranda tetap **1rem** di ponsel dan **1.5rem** mulai tablet, dengan tanggal sejajar di sisi kanan area judul.

Pada desktop, logo **Dompet Santai** berada di samping nama aplikasi dan sapaan. Di bawah nama aplikasi, kapsul sapaan seperti **Selamat sore Ella, kamu masih aman hari ini.** memiliki margin atas **0,5 rem (8 px pada font dasar 16 px)** dan gradasi ungu yang mengikuti tema terang atau gelap. Ikonnya mengikuti waktu setempat, dan nama panggilan dicetak tebal dengan warna ungu. Bagian atas sidebar menampilkan avatar, nama panggilan, dan label **Lihat profil**. Klik area tersebut untuk membuka dialog profil. Jika nama panggilan kosong atau tidak valid, sidebar dan sapaan memakai email akun. Nama atau email yang terlalu panjang untuk sidebar ditampilkan dengan elipsis. Sidebar dan sapaan diperbarui setelah perubahan nama berhasil disimpan.

Tombol **Lihat profil** dan **Keluar akun** memakai area hover selebar sidebar seperti **Beranda**, dengan padding horizontal **2 rem**. Tombol profil berada di tengah tinggi header sidebar dan memakai padding vertikal **0,75 rem (12 px)**. Tombol **Keluar akun** memakai padding vertikal **1 rem (16 px)**. Padding tetap sama saat disorot, dan kedua tombol memakai warna hover yang sama pada tema terang dan gelap.

Salam waktu di bawah sapaan mengikuti jam lokal perangkat: pagi pukul 05.00–10.59, siang 11.00–14.59, sore 15.00–18.59, dan malam pada jam lainnya. Waktu diperiksa ulang berkala dan saat jendela aplikasi kembali aktif.

## Modal bersama

Seluruh 11 modal memakai `app/components/BaseModal.vue`: Tambah/Ubah Catatan, Profil, Notifikasi, Foto Struk, Kamera Struk, editor dan konfirmasi Tagihan, editor Tabungan, editor Anggaran, konfirmasi Pengaturan, serta Detail Transaksi. Lebar default adalah **700px** untuk semua modal di desktop, dibatasi lebar layar dikurangi jarak sisi 2rem. Tinggi default sekaligus maksimal seluruh modal mengikuti lebar layar: **80dvh** untuk ponsel di bawah 48rem (768px), serta **85dvh** untuk tablet dan desktop mulai 48rem (768px), pada ukuran font dasar 16px. Satuan `dvh` mengikuti tinggi area browser yang terlihat; pada tinggi 800px, tinggi modal adalah 640px di ponsel dan 680px di tablet/desktop. Tinggi tetap sama saat isinya sedikit atau banyak; isi yang panjang dapat digulir. Pada layar kecil, modal mengikuti tampilan panel bawah atau jarak tepi yang sudah dimiliki tiap fitur.

`BaseModal` menjadi satu sumber aturan lebar, tinggi responsif (`--modal-height`), dan elemen `<dialog>` native. Aturan tinggi khusus pada tiap fitur telah dihapus agar tidak menimpa ukuran bersama, termasuk batas lama 48rem pada panel Notifikasi. Properti `width` menerima angka piksel jika nanti diperlukan ukuran khusus; seluruh modal saat ini memakai nilai default. Komponen menyediakan `showModal()`, `close()`, status `open`, dan pencarian elemen untuk kebutuhan fokus. Atribut aksesibilitas dan event diteruskan ke dialog. Escape dan klik backdrop tidak menutup modal; tombol tutup/batal dan konfirmasi isian tetap mengikuti fitur masing-masing. Form, validasi, scroll, dialog bertingkat, dan penghentian kamera tetap ditangani oleh komponen fitur.

Regresi modal berada pada suite browser `notes`, `settings`, `savings`, dan `history`. Pemeriksaan bersama mengukur lebar desktop 700px dan memastikan Escape/backdrop tidak menutup dialog. Skenario juga mencakup tema, layar pendek/ponsel, fokus, konfirmasi isian, serta kamera dan foto struk bertingkat. API Auth/database memakai tiruan dan kamera memakai perangkat media uji browser; hasilnya tidak membuktikan integrasi layanan nyata.

Verifikasi 26 November 2026: 15 skenario regresi modal lulus, termasuk isian Profil yang disimpan lalu dibuka kembali dan isian yang dipertahankan setelah gagal simpan. Tes tema memakai tombol tema di halaman utama, dan tes tabungan memastikan perpindahan dana tidak membuat catatan pengeluaran atau saldo contoh.

## TypeScript dan lifecycle plugin

`npm run typecheck` menjalankan pemeriksaan resmi Nuxt dengan `vue-tsc` pada project references di `tsconfig.json` (app, server, shared, dan konfigurasi Node), sekaligus menyiapkan tipe Nuxt. Perintah menggunakan dependency TypeScript/vue-tsc yang sudah terpasang; tidak mengubah data Supabase atau menjalankan pengujian browser.

Plugin `cloud-finance.client.ts` dan `pending-notes.client.ts` memakai `nuxtApp.vueApp.onUnmount` dari Vue 3.5 untuk menghentikan watcher, melepas listener, dan membersihkan timer saat aplikasi dilepas. Hook Nuxt `app:beforeUnmount` yang tidak tersedia sudah diganti. Pelepasan halaman biasa tetap mempertahankan plugin aplikasi, sehingga pemuatan cloud pada navigasi/focus dan sinkronisasi antrean offline tetap berjalan.

Verifikasi 23 November 2026: `npm run typecheck` selesai dengan exit code 0 untuk seluruh project references Nuxt. Empat regresi browser pada `settings.spec.ts` lolos: penambahan transaksi offline tanpa anggaran, sinkronisasi dua tab tanpa transaksi ganda, dashboard dengan cloud kosong, dan penolakan perubahan/restore dari snapshot kedaluwarsa. Pengujian memakai Auth/database tiruan. Pemeriksaan konflik restore menerima penolakan dari validasi snapshot klien maupun fingerprint server dan memastikan saldo terbaru tidak tertimpa; ini tidak menggantikan pengujian Supabase produksi.

## Pembaruan dokumentasi

Setiap perubahan kode, penambahan fitur, perbaikan bug, dan penyesuaian tampilan harus disertai pembaruan README dalam perubahan yang sama. Perbarui bagian yang terkait agar menjelaskan perilaku terbaru, cara penggunaan atau konfigurasi yang berubah, serta batasan yang relevan. Dokumentasikan hasil pengujian hanya jika sudah dijalankan; bedakan pemeriksaan dengan API tiruan dari verifikasi layanan nyata.

## Tambah Catatan (versi awal)

Tombol Tambah Catatan membuka modal desktop atau panel bawah di HP, mengikuti tema terang/gelap dashboard. Pengguna memilih pengeluaran/pemasukan, nominal rupiah bulat, kategori, rekening, tanggal sampai hari ini, dan keterangan opsional. Tombol **X** langsung menutup formulir kosong, termasuk setelah berpindah ke Pemasukan tanpa mengisi data. Bila ada isian yang belum disimpan, X menampilkan konfirmasi **Lanjut mengisi / Buang isian** dan memindahkan fokus ke Lanjut mengisi agar konfirmasi mudah ditemukan, termasuk di layar pendek. Lanjut mengisi mempertahankan isian dan mengembalikan fokus ke nominal; Buang isian menutup modal tanpa menyimpan transaksi dan memulihkan gulir halaman. Perubahan jenis transaksi saat mengedit catatan yang sudah tersimpan tetap memerlukan konfirmasi sebelum dibuang. Isi formulir dapat digulir sementara tombol bawah tetap berada di dalam area modal.

Catatan aktif disimpan di Supabase melalui RPC snapshot dan RLS per akun. Perubahan dari perangkat lain dimuat ulang saat navigasi atau aplikasi kembali fokus. Pilihan rekening disimpan dalam data cloud akun. Rekening terakhir dipakai kembali jika masih tersedia.

Kolom nominal pada Tambah/Ubah Catatan hanya menerima angka, dengan titik pemisah ribuan otomatis. Huruf dan simbol yang tidak valid ditolak, termasuk masukan dari keyboard ponsel, tanpa mengganti nominal sebelumnya. Tempelan menerima bilangan bulat atau format Rupiah Indonesia seperti `125000`, `125.000`, dan `Rp 125.000,00`. Tempelan campuran huruf, nilai negatif, notasi eksponen, pemisah ribuan tidak lengkap, dan pecahan bukan nol ditolak seluruhnya agar tidak berubah diam-diam menjadi nominal lain. Pesan kesalahan ditampilkan dan penyimpanan diblokir sampai nominal diperbaiki dengan masukan yang valid; batas nominal Rp1 sampai Rp999.999.999.999 tetap berlaku. Pemilihan, penggantian, penghapusan angka, dan posisi kursor saat mengedit di tengah nominal tetap didukung.

Setelah simpan gagal, percobaan berikutnya membaca ulang snapshot lebih dahulu. Jika data server masih sama, isian dapat dicoba kembali; jika sudah berubah di perangkat lain, penyimpanan ditolak agar tidak menimpa perubahan tersebut. Draft form tetap tersedia. Fixture API browser juga mengunci pembacaan/penulisan snapshot per akun di seluruh tab dalam satu konteks, mengikuti penguncian RPC; tes dua setoran bersamaan memastikan hanya satu setoran tersimpan dan tab yang ditolak mempertahankan nominalnya. Ini tetap simulasi API, bukan bukti transaksi database produksi.

Di menu Riwayat, tombol **Unduh CSV** mengekspor transaksi yang cocok dengan periode, pencarian, dan filter aktif. Berkas berisi tanggal, jenis, kategori, dompet, nominal, dan keterangan; format CSV ber-UTF-8 dapat dibuka di spreadsheet. Dashboard menampilkan pie chart 3D proporsi total nominal pemasukan dan pengeluaran enam bulan terakhir. Legenda menunjukkan nilai rupiah serta persentasenya dari jumlah kedua jenis transaksi; angka ini bukan saldo bersih. Tabel aksesibel mempertahankan rincian per bulan untuk screen reader. Backup JSON di Pengaturan tetap untuk memulihkan data akun dan tidak digantikan oleh ekspor laporan.

Ekspor mencakup seluruh hasil filter, termasuk baris yang belum ditampilkan oleh pagination; nominal tetap angka rupiah tanpa pemisah ribuan. Koma, kutip, dan baris baru di keterangan di-escape sebagai sel CSV. Teks yang menyerupai formula spreadsheet diawali apostrof agar dibaca sebagai teks. Grafik memakai enam bulan kalender sampai hari ini, termasuk pergantian tahun; transaksi masa depan/di luar jendela tersebut tidak dihitung. Pengujiannya berada di `test/unit/reports.test.ts` dan `test/e2e/reports.spec.ts` dengan data/API tiruan.

Tabel aksesibilitas grafik berada dalam wadah tersembunyi agar lebar intrinsik tabel tidak membuat halaman ponsel bergulir horizontal. Kotak ikon juga dibatasi ukurannya sehingga teks pengganti font ikon yang belum termuat tidak melebarkan halaman. Nama tombol/teks kontrol tetap tersedia ketika font eksternal tidak dapat dimuat.

Foto struk yang gagal didekode menampilkan pesan berbahasa Indonesia dan mempertahankan foto sebelumnya serta draft catatan. Batas unggah tetap 10 MB; pesan validasi ukuran dibedakan dari kegagalan membaca isi foto.

Dashboard menghitung ringkasan dari saldo awal tiap dompet yang pengguna masukkan di Onboarding atau Pengaturan, ditambah pemasukan dan dikurangi pengeluaran yang tercatat. Tunai harus diisi secara eksplisit saat onboarding dan menerima `0` untuk memulai dari nol. Saat belum ada catatan, Dashboard menjelaskan bahwa data masih kosong dan menyediakan pintasan membuat catatan pertama.

Kartu **Saldo Nyata** di Beranda menampilkan teks “Total semua dompet, termasuk tabungan” di bawah nominal. Kartu **Saldo Nyata** dan **Pengeluaran Hari Ini** memakai gradasi ungu ke merah muda yang lembut pada tema terang dan lebih gelap pada tema gelap.

Regresi perhitungan saldo, pemindahan tabungan, dan pengubahan riwayat memakai saldo awal yang diberikan secara eksplisit pada fixture pengujian. Data contoh dalam tes tidak menjadi saldo bawaan aplikasi. Kasus akun tanpa saldo juga memastikan dompet tetap nol hingga pengguna memasukkan saldo atau mencatat pemasukan.

Penyelesaian onboarding memeriksa ulang nama, tujuan, saldo Tunai, dan nominal tiap dompet aktif. Membuka langsung atau memuat ulang langkah terakhir dengan draft kosong akan mengarahkan pengguna kembali ke langkah yang perlu diisi. Batas saldo awal tiap dompet sama dengan Pengaturan, yaitu rupiah bulat dari 0 sampai 999.999.999.999. Regresinya berada di `test/e2e/onboarding-balances.spec.ts`.

Pada **Onboarding Langkah 2**, ukuran judul utama menyesuaikan lebar layar dari 22 sampai 32px dan judul pertanyaan dari 16 sampai 18px pada ukuran font dasar 16px. Teks bantuan berukuran 13px, label dompet 14px, dan nominal saldo serta tanggal gajian 16px. Setiap kolom saldo memakai awalan Rp dan pemisah ribuan otomatis.

Pada **Onboarding Langkah 3**, judul penutup memakai ukuran 22 sampai 32px, teks penjelasan 14 sampai 16px, dan tombol **Mulai Sekarang** 14 sampai 15px pada ukuran font dasar 16px. Pada mode lanskap yang pendek, judul menjadi 20px dan teks penjelasan 13px. Lebar paragraf dibatasi agar mudah dibaca, dan judul panjang dapat terbagi ke beberapa baris.

Ketiga langkah **Onboarding** memakai lebar panel yang sama. Mulai layar 600px, lebar minimum panel 46rem jika ruang mencukupi dan lebar maksimum 72,5rem (1.160px pada font dasar 16px). Di layar sempit, panel mengikuti ruang yang tersedia supaya halaman tidak perlu digulir mendatar. Ilustrasi 3D menampilkan lambaian tangan, kantong uang dan koin, lalu konfeti. Saat layar pendek, ilustrasi langkah awal disembunyikan jika ruangnya dibutuhkan untuk formulir. Ilustrasi memakai [Fluent UI Emoji](https://github.com/microsoft/fluentui-emoji) dengan [lisensi MIT](public/onboarding-art/LICENSE) dan disimpan di `public/onboarding-art/`.

Onboarding memakai [Motion for Vue](https://motion.dev/docs/vue) (`motion-v`) untuk menggerakkan ilustrasi satu kali saat langkah dibuka, memperhalus perubahan progress bar saat maju atau kembali, serta memberi respons kecil saat tombol utama ditekan. Lambaian tangan berayun, kantong uang dan koin memantul ringan, lalu konfeti membesar sejenak. Jika perangkat mengaktifkan pengurangan gerakan (`prefers-reduced-motion`), ilustrasi dan tombol tampil statis, sementara progress bar langsung memperbarui nilainya.

- Uang Aman Dipakai = saldo tersebut - dana target tabungan - saldo Tabungan lama yang belum dialokasikan. Ini belum memperhitungkan kewajiban/tagihan.
- Pengeluaran hari ini = total pengeluaran bertanggal hari ini, tanpa angka contoh.
- Anggaran kategori mengikuti batas yang dibuat pengguna dan pengeluaran bulan berjalan pada kategori terkait, tanpa pengeluaran contoh.
- Urungkan membatalkan catatan terakhir yang baru disimpan dan memperbarui ringkasan. Kartu Catatan Terbaru menampilkan empat catatan per halaman.

Migrasi keuangan membuat profil, pengaturan, dompet, kategori, transaksi, anggaran, target, perpindahan tabungan, dan penanda migrasi. Semua tabel keuangan memakai RLS berdasarkan auth.uid(), sedangkan fungsi snapshot hanya dapat dipanggil pengguna terautentikasi.

Tes fitur berada di test/unit/notes.test.ts dan test/e2e/notes.spec.ts. Tes browser memakai autentikasi tiruan, tanpa membuat akun atau mengubah data Supabase.

Di Langkah 2 Onboarding, masukkan saldo awal langsung untuk **Tunai**, **Bank**, dan **E-Wallet**. Tunai selalu aktif dan wajib diisi. Bank dan E-Wallet bisa dinonaktifkan; kolom opsional yang dikosongkan atau dinonaktifkan tersimpan sebagai Rp0. Setiap saldo masuk ke dompetnya sendiri saat menekan **Mulai Sekarang** dan dapat diubah lewat Pengaturan. Dana target Tabungan diisi melalui setoran di menu Tabungan.

Setiap dompet tampil dalam kartu tersendiri. Kartu Tunai memiliki aksen ungu dan label **Wajib**. Bank dan E-Wallet memakai sakelar dan menampilkan kolom nonaktif saat sakelarnya dimatikan. Kolom nominal rata kanan. Pada layar sempit, kolom nominal turun ke bawah nama dompet agar angka panjang tetap terbaca.

Pilihan Bayar dari/Masuk ke menampilkan saldo masing-masing berdasarkan data cloud akun. Pengeluaran melebihi saldo sumber yang dipilih tidak dapat disimpan; nominal tepat sebesar saldo diperbolehkan. Pemasukan tetap dapat dicatat meskipun saldo sumber kosong. Pemeriksaan menggunakan saldo saat ini, termasuk catatan bertanggal lampau.

Pada formulir **Tambah Catatan** dan **Ubah Catatan**, kolom **Bayar dari** atau **Masuk ke**, **Tanggal**, serta **Keterangan** memakai label **12 px** dan teks isian **13 px** pada font dasar 16 px di semua ukuran layar.

Foto struk bersifat opsional (satu foto per catatan). Pilih berkas atau gunakan tombol Ambil foto; kamera langsung dibuka di dalam browser, dengan kamera belakang diprioritaskan pada HP. Pengguna mengizinkan akses kamera lalu menekan Jepret foto. Kamera dimatikan setelah foto diambil, panel ditutup, atau halaman disembunyikan. Akses kamera memerlukan HTTPS (atau localhost pada komputer yang sama); HTTP melalui alamat IP lokal di HP tidak dapat memakai kamera browser. JPG, PNG, dan WebP maksimal 10 MB diterima, diperkecil hingga sisi terpanjang 2400 piksel dan dikompresi sebagai JPEG sebelum disimpan bersama catatan. Pratinjau muncul otomatis, dapat diperbesar, diganti, atau dihapus sebelum menyimpan. Catatan yang memiliki foto menyediakan tombol Lihat struk. Foto dikompresi sebagai JPEG lalu disimpan di bucket Supabase Storage receipts yang privat dengan path berawalan ID akun. Jika unggahan gagal, isian tetap tersedia untuk dicoba ulang. Pembacaan nominal struk dijelaskan pada bagian OCR berikut.

Normalisasi foto struk berjalan di browser melalui `app/utils/prepareReceipt.ts` sebelum foto diunggah. Validasi format lampiran yang dikirim tetap digunakan oleh aplikasi dan server.

## OCR struk di browser/perangkat

Setelah foto baru dipilih atau diambil, aplikasi membaca tulisan menggunakan Tesseract.js 7 di Web Worker. Panel **Baca nominal dari struk** menampilkan progres dan saran total. Tekan **Gunakan nominal** untuk mengisi nominal transaksi; hasil tidak otomatis menimpa isian manual atau menyimpan transaksi. Nominal tetap bisa dikoreksi, dan validasi saldo/anggaran mengikuti alur catatan biasa. Saat mengedit catatan dengan struk lama, pembacaan dimulai hanya setelah menekan **Baca nominal**.

Pembaca mencari label `GRAND TOTAL`, `TOTAL BAYAR`, `JUMLAH BAYAR`, atau `TOTAL`, bukan angka terbesar. Subtotal, pajak, jumlah barang, uang tunai, dan kembalian tidak dipakai sebagai total. Total berbeda yang sama kuatnya meminta pemeriksaan manual. Format rupiah seperti `85.000`, `85.000,00`, dan `85,000.00` didukung; pecahan rupiah bukan nol, total negatif, dan nominal di luar batas aplikasi ditolak. Hasil OCR dapat keliru pada foto buram, tulisan kecil, atau tata letak struk yang tidak didukung; selalu periksa hasilnya.

**Batalkan pembacaan** menghentikan proses tanpa menghapus struk atau isian transaksi. **Baca ulang struk** mencoba kembali. Mengganti/menghapus foto atau menutup form menghentikan pembacaan lama, sehingga hasil terlambat tidak diterapkan ke foto atau catatan berikutnya. Kegagalan OCR tidak memblokir pencatatan manual. Pembacaan dibatasi 60 detik untuk menghindari proses yang terus berjalan.

Foto diproses di perangkat, tanpa API OCR berbayar, API key baru, atau pengiriman foto ke penyedia OCR. Penyimpanan struk ke Supabase tetap terjadi saat catatan disimpan sesuai alur sebelumnya. Teks OCR tidak disimpan pada transaksi, backup, atau database; fitur ini tidak memerlukan migrasi SQL.

Aset engine dan model Inggris/Indonesia berasal dari dependency yang dikunci versinya di `package-lock.json`, lalu disalin ke `public/ocr/v7` oleh `scripts/prepare-ocr-assets.mjs`. Folder hasil salinan diabaikan Git. `npm install`, `npm run dev`, `npm run build`, dan `npm run generate` menyiapkannya otomatis; jalankan `npm run prepare:ocr` jika memakai server dev yang sudah berjalan. Deploy hasil build harus menyertakan aset publik tersebut. Runtime memuat aset dari origin aplikasi sendiri, tanpa CDN OCR pihak ketiga.

Model bahasa di-cache oleh Tesseract di IndexedDB jika browser mengizinkan. Aset OCR dimuat saat diperlukan dan dikecualikan dari precache PWA agar semua variasi engine tidak diunduh saat instalasi. **OCR di perangkat bukan jaminan OCR sepenuhnya offline**: pemuatan awal engine/model memerlukan koneksi ke aplikasi, dan pembacaan saat offline bergantung pada ketersediaan aset/cache. Browser perlu mendukung Web Worker, nested worker, dan WebAssembly. Keterbatasan PWA/login offline yang sudah ada tetap berlaku.

Aturan ekstraksi total diuji pada `test/unit/receipt-total.test.ts`, sedangkan batas waktu dan pembersihan worker diuji pada `test/unit/receipt-ocr-worker.test.ts`. Jalankan `npm run test:unit -- test/unit/receipt-total.test.ts test/unit/receipt-ocr-worker.test.ts` dan `npm run test:e2e -- test/e2e/receipt-ocr.spec.ts --workers=1`.

Verifikasi lokal: **39 tes unit dan 12 tes browser lolos**, serta `npm run build` berhasil. Dua tes browser memakai engine OCR nyata untuk membaca total Rp85.000 pada gambar struk buatan yang jelas dan membatalkan inisialisasi beserta worker turunannya; sepuluh tes lainnya memakai worker tiruan untuk alur UI, kegagalan, penggantian foto, penyimpanan manual, validasi saldo, pengeditan struk lama, dan tata letak HP. Auth/database ditirukan pada seluruh pemeriksaan browser. Aset engine/model terbukti ada di `.output/public`, sedangkan manifest precache PWA tidak memuat aset OCR. Hasil ini bukan verifikasi Supabase produksi atau bukti ketepatan semua struk/HP nyata.


## Pengeluaran dengan atau tanpa anggaran

Anggaran bersifat opsional. Pengguna dapat menyimpan pengeluaran, mengubah catatan lama, atau mengubah pemasukan menjadi pengeluaran tanpa membuat anggaran terlebih dahulu. Onboarding tetap berjalan seperti sebelumnya. Validasi nominal, kategori, tanggal, saldo, dan dompet tetap berlaku; saldo yang tidak mencukupi tetap memblokir penyimpanan.

Setelah memilih kategori dan tanggal pada form catatan, pengguna diberi tahu jika belum ada anggaran untuk kategori dan bulan tersebut. Catatan tetap memakai kategori aslinya di Riwayat, sedangkan nominalnya ditampilkan dalam kelompok **Pengeluaran tanpa anggaran** pada halaman Anggaran. Kelompok ini bukan kategori baru. Jika anggaran dibuat kemudian untuk kategori dan bulan yang sama, pengeluaran sebelumnya otomatis masuk perhitungan anggaran tersebut.

Tombol opsional **Buat Anggaran** di form membuka isian batas anggaran tanpa meninggalkan catatan. Kategori dan bulan mengikuti tanggal catatan; pengguna cukup mengisi batas nominal lalu menekan **Simpan Anggaran**, atau **Batal anggaran** untuk melanjutkan tanpa anggaran. Anggaran cepat tidak menetapkan dompet default; pengaturan dompet dapat diubah kemudian di menu Anggaran. Menyimpan anggaran tidak menyimpan transaksi, dan nominal, tanggal, dompet, keterangan, serta struk catatan tetap tersedia. Kegagalan penyimpanan mempertahankan isian; tombol **Muat ulang data** tersedia saat data cloud perlu diperbarui sebelum mencoba lagi. Saat isian anggaran terbuka, simpan atau batalkan anggaran sebelum menyimpan catatan.

Pembuatan anggaran memerlukan koneksi. Catatan offline tetap dapat masuk antrean tanpa anggaran, lalu diperiksa terhadap saldo dan data terbaru saat sinkronisasi. Dompet pembayaran yang dipilih pada catatan tetap dipakai meskipun berbeda dari default anggaran atau default berubah sebelum sinkronisasi. Dompet tersebut harus tetap aktif dan saldonya mencukupi. Data anggaran yang gagal dimuat tidak dianggap sebagai anggaran kosong. Melewati batas nominal anggaran tetap berupa peringatan selama saldo dompet cukup.

Pengujian terkait berada di `test/unit/budgets.test.ts`, `test/unit/pending-notes.test.ts`, skenario `optional budgets` pada `test/e2e/notes.spec.ts`, serta skenario transaksi offline pada `test/e2e/settings.spec.ts`. Test browser memakai API tiruan, bukan verifikasi Supabase produksi.

Pengeditan dan penghapusan tetap menolak catatan yang sudah berubah. Pemeriksaan memakai fingerprint isi catatan yang sama dengan validasi saldo, sehingga urutan properti setelah pemuatan cloud tidak menimbulkan konflik palsu saat mengedit berulang.

## Anggaran (versi awal)

Menu Anggaran membuka halaman /anggaran. Pilih bulan kalender, buat batas per kategori, lalu buka kategori untuk melihat pengeluaran, mengubah batas, atau mencatat pengeluaran dengan kategori dan periode terisi. Periode mendatang dapat direncanakan; catatan pengeluarannya baru tersedia saat periode dimulai. Satu kategori hanya memiliki satu batas per bulan; belum ada pengulangan otomatis atau penghapusan anggaran.

Tombol kembali **Semua anggaran** pada detail kategori memakai padding kiri dan kanan **0,75rem (12px pada font dasar 16px)** yang sama pada kondisi biasa, hover, dan fokus keyboard, sehingga ukuran tombol serta posisi teks tetap stabil. Teks berukuran **0,8rem**, tebal **800**, dengan ikon Material Symbols **arrow_back** berukuran **1rem** dan jarak ikon ke teks **0,4rem**, sama seperti tombol kembali Tabungan.

Kartu ringkasan **Total anggaran**, **Terpakai**, dan **Sisa anggaran** menampilkan ikon di kiri judul dan judul dicetak tebal. Jika pengeluaran melebihi total anggaran, kartu terakhir menampilkan ikon peringatan.

Kartu **Perhatian** memakai padding 15 px di atas dan bawah serta 14 px di kiri dan kanan pada ukuran font dasar 16 px.

Kartu ringkasan **Total Anggaran**, **Terpakai**, dan **Sisa Anggaran** memakai gradasi ungu ke merah muda yang sama dengan kartu ringkasan Riwayat. Tema terang memakai warna pastel dan tema gelap memakai warna lebih pekat.

Modal **Buat Anggaran** dan **Ubah Anggaran** mengikuti desain **Buat Target**. Kategori, periode, batas anggaran, dan dompet opsional tersusun vertikal. Batas anggaran tampil dengan awalan **Rp** di panel ungu lembut. Pada ponsel, modal tampil sebagai panel bawah. Header serta tombol **Batal** dan **Simpan Anggaran** tetap terlihat saat isian digulir. Kedua tombol sama lebar.

Bagian **Anggaran per kategori** menampilkan hingga 9 kategori per halaman. Pagination daftar kategori dan daftar pengeluaran pada detail memakai nomor halaman serta ikon `<` dan `>` di semua ukuran layar. Ringkasan rentang menunjukkan item yang tampil. Kontrol kategori muncul selama ada kategori, dengan tombol navigasi nonaktif jika hanya ada satu halaman. Pergantian bulan mengembalikan daftar ke halaman pertama. Ringkasan tetap menghitung seluruh kategori yang dianggarkan pada bulan tersebut.

Pada layar hingga **640px**, nama pada kartu **Anggaran per kategori** berukuran **15px** dan nominal terpakai **17px**. Batas, sisa anggaran, dan dompet default berukuran **12px**, sedangkan label status **11px**. Deskripsi dan peringatan halaman berukuran **12px**, judul bagian **14px**, serta nama dan nominal pada daftar pengeluaran di detail **13px**. Tanggal dan dompet di daftar pengeluaran berukuran **11px**. Nominal kartu ringkasan berukuran **20px**. Ukuran tersebut berlaku pada font dasar 16px.

Ringkasan detail Anggaran menampilkan nama kategori. Judul daftar pengeluaran juga mencantumkan bulan dan tahun yang dipilih dari halaman **Semua anggaran**, misalnya **Pengeluaran Transportasi untuk Desember 2026**. Daftar memuat maksimal 9 transaksi per halaman. Ringkasan pagination menampilkan rentang dan total, misalnya **1–9 dari 10**. Pagination muncul jika ada transaksi dan kembali ke halaman pertama saat kategori atau bulan berubah. Total pengeluaran kategori tetap mencakup transaksi dari semua halaman.

Kartu daftar pengeluaran memakai gaya yang sama dengan **Riwayat Tabungan**, dengan ikon pada judul, pemisah tanggal ungu, serta nominal yang tampil di bawah keterangan pada ponsel. Foto struk dapat dibuka dari baris pengeluaran terkait. Saat kosong, ikon struk dan pesan tampil di tengah kartu.

Kartu daftar pengeluaran memiliki tinggi minimum 25 rem dan bertambah tinggi sesuai isi halaman. Pagination tetap berada di bagian paling bawah kartu, termasuk ketika halaman hanya memuat sedikit transaksi. Daftar transaksi tetap dimulai dari atas, dengan jarak yang cukup sebelum kontrol pagination.

Ringkasan menghitung kategori yang memiliki anggaran. Kartu **Pengeluaran tanpa anggaran** memakai tampilan daftar pengeluaran dengan total di judul, ikon dan nominal per kategori, serta tombol **Atur Anggaran** di tiap baris. Pada ponsel, nominal tampil di bawah nama kategori. Pengeluaran mengikuti tanggal catatan, dari semua dompet, tanpa pemasukan. Status aman di bawah 75%, mendekati batas mulai 75%, batas tercapai pada 100%, dan terlewati di atas 100%. Melewati anggaran memberi peringatan pada form catatan, tetapi tidak memblokir transaksi selama saldo dompet cukup. Urungkan catatan memperbarui anggaran kembali. Batas anggaran tidak memindahkan uang atau mengurangi saldo maupun dana tabungan di Beranda.

Batas anggaran tersimpan di Supabase bersama data akun dan dimuat ulang saat aplikasi bernavigasi atau kembali fokus. Tema terang/gelap dan navigasi desktop/HP mengikuti tampilan aplikasi.


## Kategori tambahan

Tombol Tambah Kategori tersedia pada form Buat Anggaran dan Tambah Catatan. Isi nama 1-32 karakter dan pilih ikon; kategori langsung tersimpan dan terpilih tanpa menghapus isian anggaran/catatan. Nama duplikat dalam jenis yang sama ditolak, termasuk nama kategori bawaan, dengan mengabaikan besar/kecil huruf dan spasi berlebih.

Pada popup Tambah/Ubah Catatan, **+ Tambah Kategori** tampil sebagai kotak terakhir dalam deretan kategori untuk pengeluaran maupun pemasukan. Kategori **Lainnya** tetap tersedia untuk catatan yang belum cocok dengan kategori lain. Tombol tambahan di bawah deretan dihapus agar tidak ganda. Form kategori baru terbuka selebar deretan; Batal kategori mengembalikan fokus ke kotak Tambah Kategori dan mempertahankan isian catatan. Pada **Buat Anggaran**, tombol **Tambah Kategori** berada di bawah pilihan kategori.

Kategori pengeluaran digunakan bersama oleh anggaran dan catatan; kategori pemasukan hanya tersedia untuk pemasukan. Kategori tambahan tersimpan di Supabase bersama data akun dan dilindungi RLS. Membatalkan form catatan/anggaran tidak menghapus kategori yang sudah disimpan. Kategori tambahan dapat diubah dan diarsipkan melalui Pengaturan; belum ada penghapusan permanen kategori. Catatan lama dan kategori bawaan tetap kompatibel. Kegagalan penyimpanan kategori mempertahankan isian untuk dicoba kembali.

## Dompet default untuk anggaran

Saat membuat atau mengubah anggaran dengan dompet default, batas anggaran tidak boleh melebihi saldo dompet tersebut saat ini. Tombol Simpan Anggaran dinonaktifkan dan alasan ditampilkan jika saldo kurang; batas yang sama dengan saldo diperbolehkan. Mengubah batas atau dompet langsung memperbarui validasi. Tanpa pilihan default, pemeriksaan saldo dompet ini tidak berlaku. Penyimpanan memeriksa ulang saldo dari catatan terbaru per akun untuk menangani perubahan di tab lain. Pemeriksaan dilakukan per anggaran, tanpa menjumlahkan alokasi anggaran lain atau mengurangi saldo.

Pada form Buat/Ubah Anggaran, pilihan opsional Biasanya bayar dari menyimpan dompet default untuk kategori dan bulan tersebut. Pilihan menampilkan saldo dompet yang tersedia. Dompet juga ditampilkan pada kartu dan detail anggaran; pengaturan ini tidak memindahkan atau mengurangi uang.

Pada Tambah Catatan pengeluaran, Bayar dari otomatis menyarankan dompet default anggaran untuk kategori dan bulan tanggal transaksi, termasuk saat dibuka dari Catat Pengeluaran. Pengguna bebas menggantinya ke dompet aktif lain tanpa popup konfirmasi tambahan. Saat berbeda, keterangan di bawah pilihan dompet menjelaskan sumber pembayaran yang dipakai dan bahwa default anggaran tetap sama. Contoh: "Pembayaran ini memakai Tunai. Default anggaran tetap Bank." Saldo dompet yang benar-benar dipilih berkurang dan pengeluaran tetap dihitung pada anggaran kategori serta bulan transaksi tersebut.

Pilihan manual dipertahankan selama formulir terbuka, termasuk saat kategori, tanggal, atau data anggaran berubah. Tanpa pilihan manual, saran mengikuti kategori dan bulan yang dipilih. Form catatan baru kembali menggunakan default anggaran; mengganti dompet untuk satu transaksi tidak mengubah pengaturan anggaran. Ubah Anggaran tetap digunakan untuk mengubah atau mengosongkan default secara permanen. Jika dompet default tidak tersedia, form memakai dompet lain yang tersedia dan memberi keterangan, tanpa mewajibkan perubahan anggaran.

Semua kategori mengikuti perilaku tersebut; kategori Lainnya tetap menyediakan Tunai, Bank, atau E-Wallet. Anggaran tanpa default memakai dompet terakhir yang tersedia atau dompet pertama. Pemasukan bebas memilih dompet, sedangkan pengeditan catatan mempertahankan dompet pembayaran yang tersimpan sampai pengguna menggantinya. Penyimpanan online dan sinkronisasi offline tidak lagi mensyaratkan kecocokan dengan default anggaran; validasi dompet aktif dan saldo tetap berlaku.

Pengeluaran mengurangi anggaran kategori dan saldo sumber yang dipilih pada catatan. Pengeluaran melebihi saldo tidak dapat disimpan, sedangkan melewati anggaran tetap berupa peringatan. Anggaran lama tanpa default tetap kompatibel; pilihan dapat diubah atau dikosongkan lewat Ubah Anggaran, tanpa mengubah catatan yang sudah ada.

## Tabungan

Informasi tentang setoran dan penarikan sebagai transfer internal tampil dalam panel beraksen ungu di bawah teks pengantar Tabungan. Pada layar hingga **640 px**, teks pengantar dan isi panel berukuran **12 px** pada font dasar 16 px, sama seperti teks pengantar Anggaran.

Kartu ringkasan **Total dana tabungan**, **Target aktif**, dan **Target tercapai** memakai judul tebal dengan ikon celengan, bendera, dan lencana centang di sebelah kiri. Latar ketiganya memakai gradasi ungu ke merah muda yang sama dengan ringkasan Riwayat dan Anggaran, dengan warna pastel pada tema terang dan lebih pekat pada tema gelap.

Di bawah tiga kartu ringkasan, banner Gradient menampilkan **Target pilihan** dengan ilustrasi celengan, nominal terkumpul, sisa target, progres, dan tombol **Tambah Tabungan** serta **Lihat detail target**. Prioritas pertama adalah target aktif yang belum tercapai dengan tenggat terdekat dalam rentang hari ini sampai 30 hari ke depan. Jika tidak ada yang memenuhi rentang itu, banner memprioritaskan pengingat menabung, lalu target aktif pertama. Target arsip tidak dipilih. Target yang tercapai menawarkan **Mulai target baru**.

Saat belum ada target yang bisa ditampilkan, contoh **Dana Darurat**, **Liburan**, dan **Pendidikan** mengisi nama serta ikon pada form **Buat Target**. Pengguna tetap menentukan nominal target. Saat menyetor, pilihan nominal cepat menyesuaikan saldo sumber dan sisa target. Pratinjau menunjukkan perkiraan progres dan sisa dana sebelum setoran disimpan melalui alur tabungan yang sama.

Semua kolom nominal memakai awalan **Rp** yang tetap terlihat dan pemisah ribuan titik, misalnya **Rp 150.000**. Aturan ini berlaku pada Tambah/Ubah Catatan, saldo awal onboarding dan Pengaturan, batas nominal filter Riwayat, batas Anggaran (termasuk pembuatan dari Catatan), Tagihan, nominal target Tabungan, setoran satu/beberapa target, serta penarikan. Komponen bersama `RupiahInput.vue` dan pengelola `useRupiahInput.ts` menyeragamkan perilaku input tanpa mengubah data nominal yang dikirim ke server.

Hanya digit 0–9 yang dapat diketik; huruf, notasi eksponen (`1e6`), tanda negatif/positif, dan simbol lain ditolak. Tempelan harus berupa angka bulat atau format Rupiah Indonesia yang sah, misalnya `150000`, `150.000`, `Rp 150.000`, atau `Rp 150.000,00`. Tempelan seperti `abc123`, `-150000`, `1.50`, atau `Rp 1.500,50` ditolak seluruhnya dan nominal sebelumnya dipertahankan; aplikasi menampilkan kesalahan dan menahan penyimpanan sampai input diperbaiki. Menghapus atau mengisi nominal valid kembali menghilangkan kesalahan. Posisi kursor mengikuti digit yang diedit, termasuk Backspace/Delete di dekat titik ribuan. Saldo awal dan filter menerima nol; nominal transaksi, batas anggaran, tagihan, target, setoran, serta penarikan harus positif. Batas nominal tetap 999.999.999.999; filter Riwayat boleh dikosongkan. Pada ponsel, teks kolom nominal bersama berukuran 16 px pada ukuran font dasar 16 px.

Regresi format nominal pada `test/e2e/savings.spec.ts` memeriksa pengetikan, pengeditan kursor, clipboard browser, validasi nominal, dan angka setoran yang disimpan pada lebar 390 px dan 1440 px. Pemeriksaan memakai Chromium dengan API Auth dan keuangan tiruan.

`test/e2e/rupiah-inputs.spec.ts` mencakup kolom nominal lintas menu pada lebar 390 px dan 1440 px, termasuk penolakan ketik/tempel, awalan Rp, nol, pengosongan filter, penahanan penyimpanan tidak valid, dan nilai numerik pada payload saldo/tagihan serta riwayat transfer. Clipboard pada tes lintas menu disimulasikan melalui event browser; API Auth, keuangan, dan tagihan memakai tiruan. Parser format Indonesia dan posisi kursor juga diperiksa oleh `test/unit/rupiah-input.test.ts`. Tes tersebut tidak membuktikan integrasi dengan Supabase nyata.

Pada modal **Tambah Tabungan**, saldo dompet ditampilkan pada pilihan sumber dana.

Menu /tabungan menyediakan target bernama dengan ikon, nominal, tenggat opsional, serta pengingat tanggal bulanan. Target bisa diubah, diarsipkan ketika tercapai, dan diaktifkan kembali. Progres, sisa target, estimasi setoran bulanan, serta kartu Beranda dihitung dari setoran dan penarikan yang benar-benar tercatat. Pengingat tampil di dalam aplikasi mulai tanggal pilihan sampai ada setoran pada bulan tersebut; tanggal 29–31 mengikuti hari terakhir bulan yang lebih pendek. Tidak ada notifikasi latar belakang atau transfer bank otomatis.

Panel **Waktunya menabung** mengikuti lebar konten Tabungan dan menampilkan target yang pengingatnya jatuh tempo sebagai kartu dengan ikon dan tanda centang. Semua target terpilih saat panel dibuka. Jumlah pilihan dan total estimasi berubah saat centang diubah. Target tanpa estimasi menambah jumlah pilihan tanpa menambah total estimasi. Tombol **Tambah tabungan** membuka form yang memungkinkan pengguna memeriksa dompet sumber dan menyesuaikan nominal setiap target. Semua setoran pada form disimpan bersama setelah konfirmasi dan dicatat terpisah di riwayat target masing-masing.

Modal **Tambah Tabungan** memakai header, gaya isian, dan susunan tombol yang sama dengan **Tambah Tagihan**, baik saat menyetor ke satu target maupun beberapa target dari **Waktunya menabung**. Isian tersusun satu kolom dan nominal Rupiah ditonjolkan. Saat menyetor ke satu target, jarak antara label **Nominal transfer (Rp)** dan kolom isian sekitar **9 px** pada font dasar 16 px. Saat isian digulir, tombol **Batal** dan **Simpan Setoran** tetap terlihat di bagian bawah dengan lebar yang sama.

Modal **Buat Target** memakai formulir responsif yang sama dengan **Ubah Target**, baik saat dibuka dari tombol di halaman Tabungan maupun dari saran tujuan. Keduanya mengikuti desain **Tambah Tabungan**. Isian nama, nominal, ikon, tenggat, dan pengingat tersusun satu kolom. Nominal tampil dengan awalan **Rp** di panel ungu lembut. Tombol **Batal** dan **Simpan Target** sama lebar dan tetap terlihat saat bagian isian digulir.

Modal **Tarik Dana** mengikuti tata letak **Ubah Target**. Dompet tujuan, nominal transfer, dan keterangan tersusun satu kolom, dengan dana yang tersedia langsung di bawah nominal. Tombol **Lanjut Penarikan** menampilkan ringkasan jumlah dan dompet tujuan. Penarikan disimpan setelah pengguna menekan **Konfirmasi Penarikan**. Kedua tombol aksi di bagian bawah tetap terlihat saat formulir digulir.

Pada tema gelap, panel **Waktunya menabung** memakai teks terang dan deskripsi lavender di atas latar ungu gelap. Tombol **Tambah tabungan** memakai teks ungu gelap di atas latar ungu yang lebih terang.

Pada layar di atas **640px**, judul **Waktunya menabung**, ajakan memilih tujuan, dan teks tombol **Tambah tabungan** masing-masing berukuran **16px**, **13px**, dan **14px** pada font dasar 16px. Pada layar hingga **640px**, ukurannya menjadi **14px**, **11px**, dan **13px**. Nama target berukuran **14px**, total perkiraan **17px**, serta pesan tanpa pengingat, keterangan target, label jumlah pilihan, dan bagian bantuan **12px** pada layar hingga 640px.

Panel tetap tampil selama ada target aktif yang belum tercapai. Bagian **Kapan target muncul di sini?** menjelaskan cara mengaktifkan pengingat dan alasan setiap target aktif belum bisa dipilih, seperti pengingat bulanan belum diatur, tanggalnya belum tiba, atau sudah ada setoran bulan ini.

Daftar alasan pada bagian **Kapan target muncul di sini?** menampilkan maksimal **2 target per halaman**. Seperti **Riwayat Tabungan**, pagination menampilkan ringkasan seperti **1–2 dari 3**, nomor halaman, serta tombol **<** dan **>** di ponsel dan desktop. Kontrol muncul ketika ada target yang perlu dijelaskan, termasuk saat hanya ada satu halaman dengan kedua panah nonaktif. Saat bagian dibuka kembali atau daftar target berubah, halaman kembali ke awal. Pilihan serta total estimasi setoran tetap mencakup seluruh target yang dipilih. Daftar alasan hanya tampil saat pengingat menabung aktif.

Saat bagian penjelasan dibuka, area isinya memiliki tinggi minimum **16rem** dan setiap target memiliki border. Wadah penjelasan, daftar, item, dan area pagination memakai padding **14px**. Pagination tetap berada di bagian bawah area isi, termasuk pada halaman terakhir yang hanya memuat satu target. Ukuran tombol dan warna halaman aktif mengikuti pagination **Riwayat Tabungan**.

Tab **Aktif**, **Tercapai**, dan **Arsip** menampilkan jumlah hasil masing-masing. Tab Aktif mencakup seluruh target yang belum diarsipkan. Kartu target menampilkan ikon, status, progres, sisa dana, serta tenggat dan estimasi bulanan jika tersedia.

Area hasil setiap tab target dan kartu **Riwayat Tabungan** memiliki tinggi minimum 18 rem. Saat kosong, pesan berada di tengah area isi. Saat terisi, konten dimulai dari atas dan area bertambah tinggi sesuai isi.

Pada layar hingga **640px**, kartu target di tab **Aktif**, **Tercapai**, dan **Arsip** mengikuti ukuran teks **Anggaran per kategori**. Nama target berukuran **15px**, nominal terkumpul **17px**, keterangan target, progres, sisa dana, tenggat, dan estimasi **12px**, serta label status **11px** pada font dasar 16px. Nominal terkumpul dan batas target tampil sebaris saat ruang mencukupi.

Pada layar hingga **640px**, judul kondisi kosong di ketiga tab berukuran **14px** pada font dasar 16px.

Setiap tab menampilkan maksimal 9 target per halaman. Pagination target memakai nomor halaman, tombol **<** dan **>**, serta ringkasan seperti **1–9 dari 12 target** di semua ukuran layar. Kontrol tampil selama tab berisi target, termasuk saat hanya ada satu halaman. Pergantian tab mengembalikan daftar target ke halaman pertama. Ringkasan menghitung seluruh data.

**Riwayat Tabungan** mengikuti tampilan **Daftar Transaksi**, termasuk kapitalisasi judul, ukuran huruf, hover, pemisah tanggal ungu, tombol muat ulang saat online, dan area gulir setinggi maksimal 65% dari tinggi layar atau 42 rem. Setoran dan penarikan terbaru tampil paling atas. Pilih baris untuk melihat jenis transfer, target, dompet, tanggal, keterangan, dan saldo target segera setelah transfer tersebut. Pada ponsel, nominal dan saldo tampil di bawah keterangan. Tombol panah atas atau bawah, Home, dan End berpindah antarbaris dalam halaman aktif.

Pada layar hingga **640 px**, judul **Riwayat Tabungan**, filter target, dan ikon muat ulang berjajar satu baris. Filter menampilkan target aktif dan menyingkat nama panjang dengan elipsis. Nama lengkap tersedia saat membuka pilihan, dengan **Semua target** di urutan pertama. Filter dan tombol muat ulang memiliki tinggi area sentuh minimal **44 px** pada font dasar 16 px. Pada layar hingga **420 px**, ikon dekoratif di samping judul disembunyikan.

Saat **Riwayat Tabungan** kosong, judul berukuran **14 px** dan teks penjelasan serta tombol berukuran **12 px** pada font dasar 16 px. Jika target yang dipilih belum punya transfer, tombol ungu **Lihat semua transfer** mengembalikan filter ke **Semua target** dan membuka halaman pertama.

Setiap halaman riwayat memuat hingga 20 transfer. Pagination menampilkan ringkasan seperti **21–24 dari 24**, nomor halaman, serta tombol **<** dan **>** di semua ukuran layar, termasuk saat hanya ada satu halaman. Mengganti halaman mengembalikan posisi gulir daftar ke atas. Mengganti filter target juga mengembalikan daftar ke halaman pertama. Pagination target dan riwayat bisa digunakan secara terpisah.

Tab **Tercapai** dan **Arsip** menampilkan deskripsi di bawah pilihan tab. Tercapai menjelaskan status otomatis saat dana mencapai 100% atau lebih. Arsip menjelaskan pengarsipan manual, penyimpanan dana dan riwayat, serta cara mengaktifkan kembali target melalui detailnya.

Tombol **Semua target** pada detail Tabungan memakai teks **0,8rem** dengan ketebalan **800**, ikon Material Symbols **arrow_back** berukuran **1rem**, jarak ikon ke teks **0,4rem**, serta padding **0,4rem vertikal dan 0,75rem horizontal**, sama dengan tombol kembali **Semua anggaran**. Pada font dasar 16px, ukuran teks adalah 12,8px dan ikon 16px. Padding tetap sama pada kondisi biasa, hover, dan fokus keyboard; latar hover mengikuti tema.

Pada layar hingga **640 px**, detail target Tabungan mengikuti tipografi detail kategori Anggaran. Nama target berukuran **14 px**, status **11 px**, nominal terkumpul **1,15 rem (18,4 px)**, serta batas target, progres, sisa dana, tenggat, estimasi, dan pengingat **12 px** pada font dasar 16 px.

Tombol aksi pada detail Tabungan (**Tambah Tabungan**, **Tarik Dana**, **Ubah Target**, dan **Hapus Target**) memakai grid responsif dengan lebar kolom dan tinggi tombol yang seragam. Tinggi minimum tombol **2,75rem (44px)**, padding **0,65rem vertikal dan 0,75rem horizontal**, serta teks rata tengah. Kolom menyesuaikan ruang layar sehingga tombol tersusun rapi pada desktop, tablet, dan ponsel. Tombol **Arsipkan Target** atau **Aktifkan Target** yang muncul sesuai status memakai ukuran yang sama.

Semua tombol di detail Tabungan memiliki garis tepi dan latar sesuai tema. **Tambah Tabungan** dan **Aktifkan Target** memakai gradasi ungu. **Semua target**, **Tarik Dana**, **Ubah Target**, dan **Arsipkan Target** memakai latar ungu lembut. **Hapus Target** memakai garis tepi dan latar bernuansa merah.

Tambah Tabungan memindahkan dana dari Tunai, Bank, atau E-Wallet ke satu target. Tarik Dana memindahkan dana target ke dompet pilihan setelah konfirmasi. Nominal harus rupiah bulat positif; setoran maksimal saldo sumber dan penarikan maksimal dana target. Tanggal transfer adalah hari pencatatan. Transfer tidak menambah pemasukan, pengeluaran, atau pemakaian anggaran. Total uang tetap sama. Dana satu transfer hanya dimiliki satu target; dana target tidak dapat dibelanjakan melalui catatan biasa. Edit, hapus, dan Urungkan catatan juga memeriksa saldo setelah transfer sehingga pemasukan yang sudah ditabung tidak bisa dibatalkan jika membuat saldo negatif.

Target berisi dana tidak dapat dihapus: tarik dahulu seluruh dana ke dompet. Penghapusan target kosong mempertahankan riwayatnya. Target arsip tetap menyisihkan dana dan mempertahankan riwayat; aktifkan kembali untuk menarik atau menambah dana. Target boleh menerima dana di atas nominal tujuan; progres visual dibatasi 100%, nominal asli tetap ditampilkan.

Pada modal **Hapus Target**, nama target dan pesan **Tarik seluruh dana ke dompet terlebih dahulu sebelum menghapus target** berada dalam area dengan padding responsif 12–16 px. Nama memakai ukuran 13–14 px, sedangkan pesan peringatan 12–13 px, pada ukuran font dasar 16 px. Teks panjang membungkus sesuai lebar layar; tombol hapus tetap nonaktif selama target masih berisi dana.

Target dan transfer tabungan tersimpan di Supabase bersama transaksi dan dompet. Penyimpanan baru menampilkan hasil setelah RPC berhasil; RLS membatasi setiap akun pada datanya sendiri.

Saldo awal dompet mengikuti Pengaturan dan bawaan tiap dompet adalah nol. Uang Aman Dipakai kini mengurangi dana tabungan aktual, termasuk target arsip dan saldo Tabungan lama; belum memperhitungkan tagihan. Riwayat transfer ada di menu Tabungan, sedangkan Riwayat transaksi tetap khusus pemasukan/pengeluaran. Tes fitur: test/unit/savings.test.ts dan test/e2e/savings.spec.ts.

## Asisten Dompet Santai

Pada layar hingga 640 px, teks ketikan dan placeholder pada kolom **Pertanyaanmu** berukuran 13 px dengan ukuran font dasar 16 px. Tombol **Tanya** menampilkan ikon kirim di samping teks.

Setelah masuk, pilih **Asisten** di sidebar kiri desktop, di antara **Tabungan** dan **Pengaturan**. Pada ponsel dan tablet, ikon bintang mengambang tepat di atas ikon plus **Tambah Catatan**. Keduanya berupa tombol bundar 44 × 44 px pada font dasar 16 px. Tooltip **Asisten** dan **Tambah Catatan** muncul saat ikon masing-masing ditunjuk atau mendapat fokus keyboard. Ikon tambah memakai gradasi ungu. Kedua tombol mengambang disembunyikan selama ada perubahan Pengaturan yang belum disimpan agar tombol simpan mudah dijangkau. Pilih contoh atau ketik pertanyaan sendiri. Jawaban menampilkan periode, angka, hingga lima data pendukung, serta tautan ke bagian aplikasi yang relevan. Saat tidak ada data, Asisten menampilkan kondisi kosong. Pertanyaan dan jawaban bertahan selama panel masih berada pada halaman yang sama dan direset ketika akun berganti. Fitur memerlukan internet untuk membaca data Supabase.

| Yang tersedia | Contoh pertanyaan |
| --- | --- |
| Ringkasan pemasukan atau pengeluaran, termasuk per kategori | Berapa pengeluaran makan bulan ini? |
| Perbandingan periode | Bandingkan pengeluaran bulan ini dan bulan lalu. |
| Transaksi terbesar | Apa 3 transaksi terbesar bulan ini? |
| Pencarian transaksi | Kemarin bayar apa Rp85.000 dari E-Wallet? |
| Saldo dompet | Berapa saldo Tunai dan E-Wallet? |
| Kondisi anggaran | Berapa sisa anggaran makan bulan ini? |
| Tagihan yang belum lunas dan terlambat | Tagihan apa yang jatuh tempo minggu ini? |
| Progres, sisa, dan tenggat target tabungan | Berapa lagi agar Dana Darurat tercapai? |

Perbandingan bulan berjalan memakai tanggal yang sepadan pada bulan sebelumnya. Perbandingan mingguan memakai jumlah hari berjalan yang sama. Pengguna dapat memasukkan dua rentang eksplisit dengan format `YYYY-MM-DD`. Saldo dompet memperhitungkan transfer tabungan. Ringkasan pemasukan dan pengeluaran hanya menghitung transaksi. Asisten bersifat baca-saja, dan pencatatan dilakukan melalui formulir aplikasi.

### Backend dan model

`POST /api/assistant/ask` menerima `question`, `language`, `timezone`, dan `action` opsional. Aplikasi mengirim sesi pengguna sebagai bearer token. Server memverifikasinya dan membaca tabel keuangan dengan RLS serta filter pemilik. Semua nominal dihitung oleh aplikasi. Sistem memakai pola kata kunci saat model belum dikonfigurasi atau tidak memberi hasil yang valid. Pertanyaan di luar pola yang tersedia menampilkan contoh.

Untuk memahami lebih banyak variasi pertanyaan, isi `NUXT_ASSISTANT_MODEL_URL` dengan URL HTTPS lengkap endpoint Chat Completions berformat kompatibel, serta `NUXT_ASSISTANT_MODEL` dan `NUXT_ASSISTANT_MODEL_KEY` jika penyedia memerlukan kunci. Server mengirim teks pertanyaan untuk mengenali jenis analisis dan periodenya. Hasil kueri, foto struk, ID akun, dan token sesi tidak dikirim ke penyedia model. Teks yang diketik pengguna dapat memuat informasi pribadi. Respons model divalidasi sebelum dipakai, dan endpoint model ditunggu hingga 5,5 detik. Hosting statis memerlukan backend Nuxt yang berjalan untuk fitur ini.

### Bot Telegram yang sudah ada

Panel **Telegram** langsung terbuka setiap kali modal Asisten dibuka. Tombol **Telegram** menampilkan ikon pesawat kertas dan panah untuk membuka atau melipat panel. Panel menampilkan ikon tautan di samping ajakan **Hubungkan akunmu**. Saat menunggu konfirmasi, ikon perisai menandai pesan verifikasi dan ikon wajah tersenyum menandai nama dan ID akun. Setelah pengaitan dikonfirmasi, ikon centang tampil di samping status **Akun Telegram terhubung**.

**Hermes di komputer yang sama.** Salin folder [`integrations/hermes/dompet-santai`](integrations/hermes/dompet-santai) ke folder `plugins` pada profil Hermes yang menjalankan bot. Buat `connection.env` di dalam folder plugin dengan `DOMPET_SANTAI_API_URL=http://localhost:3000` dan `DOMPET_SANTAI_ENV_FILE` yang berisi path absolut `.env` Dompet Santai. Jalankan `hermes plugins enable dompet-santai`, lalu `hermes gateway restart`. File Dompet Santai menyediakan username bot dan kunci gateway. Token Telegram diatur di profil Hermes. Plugin menangani tautan pengaitan dan pertanyaan keuangan pada chat pribadi bot yang sesuai. Pesan biasa diproses Hermes seperti biasa. Gunakan `/dompet` di depan pertanyaan untuk mengarahkannya secara eksplisit ke Asisten Dompet Santai. Aturan izin pengguna Telegram dari Hermes tetap berlaku.

1. Terapkan migrasi `20261218080656_assistant_telegram_accounts.sql` pada proyek Supabase yang dipakai backend. Isi `NUXT_ASSISTANT_TELEGRAM_BOT` dengan username bot tanpa `@`, `NUXT_ASSISTANT_TELEGRAM_GATEWAY_KEY` dengan kunci bersama minimal 32 karakter, dan sediakan `SUPABASE_SECRET_KEY` di backend (`NUXT_PROFILE_STORAGE_SECRET_KEY` untuk override runtime Nuxt). Kunci database hanya disimpan di backend Dompet Santai. Kunci gateway disimpan di backend dan runtime bot.
2. Di runtime bot yang sudah menerima pesan Telegram, teruskan `/start ds_...` dari chat pribadi sebagai JSON `{ "action": "claim", "chatType": "private", "telegramUserId": "123", "username": "contoh", "parameter": "ds_..." }` ke `POST /api/assistant/telegram/bot`. Ambil ID, username, dan tipe chat dari update Telegram yang terverifikasi. Gunakan header `Authorization: Bearer <kunci-gateway>` pada permintaan server-ke-server. Jika hasilnya `awaiting_confirmation`, arahkan pengguna kembali ke panel **Asisten > Telegram** untuk memeriksa akun dan menekan **Konfirmasi sambungan**. Kode hanya berlaku sekali selama lima menit.
3. Untuk pertanyaan, teruskan `{ "action": "ask", "chatType": "private", "telegramUserId": "123", "question": "Berapa pengeluaran bulan ini?" }` dengan header yang sama. `topic` opsional menerima `summary`, `compare`, `largest`, `search`, `wallets`, `budget`, `bills`, atau `savings`. Saat respons berhasil, kirim `reply` langsung sebagai teks biasa melalui Telegram. `reply` memuat hasil dari Supabase, termasuk judul, periode, nominal, dan rincian yang tersedia. Field `title`, `detail`, `metrics`, dan `items` juga tersedia untuk format khusus. Tambahkan domain aplikasi pada `source.path` untuk tautan kembali. ID Telegram ditentukan handler bot, dan parameter agent hanya mengatur pertanyaannya. Keterangan bebas transaksi disembunyikan dari jawaban Telegram.
4. Untuk berhenti, buka **Asisten > Telegram > Putuskan sambungan**. Setelah sambungan dicabut, permintaan baru dari akun Telegram itu ditolak. Gateway menolak chat grup dan akun yang belum dikonfirmasi.

### Status implementasi

| Tahap | Status |
| --- | --- |
| Delapan kegunaan baca-saja dan panel web | Tersedia di kode dan tercakup tes jawaban serta tes browser. |
| Pengaitan akun, konfirmasi, dan putus koneksi Telegram | UI dan gateway tersedia di kode. Migrasi diverifikasi dengan PGlite. |
| Penyedia model eksternal | Jalur konfigurasi tersedia. Tes memakai respons tiruan. |
| Aktivasi bot yang sudah ada di hosting | Memerlukan konfigurasi runtime bot dan penerapan migrasi pada Supabase tujuan. Uji dua akun demo dan balasan nyata dilakukan setelah aktivasi. |

Verifikasi lokal dapat dijalankan dengan `npm run test:unit -- test/unit/assistant.test.ts`, `node test/sql/assistant-telegram.cjs`, dan `npm run test:e2e -- test/e2e/assistant.spec.ts --workers=1`. SQL diuji pada PostgreSQL lokal melalui PGlite. Tes browser memakai API tiruan.

## Riwayat

Tombol **Hapus Catatan** di detail transaksi dan tombol **Hapus** pada catatan yang belum tersinkron memakai garis tepi merah dan latar merah lembut. Tombol konfirmasi memakai latar merah yang lebih tegas. Warnanya mengikuti tema terang dan gelap.

Saat disorot kursor, tombol navigasi **Riwayat** dan baris **Daftar Transaksi** memakai warna yang sama. Temanya lavender pada mode terang dan ungu lembut pada mode gelap.

Menu /riwayat menampilkan catatan yang tersimpan per akun di Supabase. Periode awal adalah bulan ini. Pilihan lain mencakup bulan sebelumnya, semua tanggal, dan rentang tanggal inklusif sampai hari ini. Pencarian mencakup keterangan, kategori, dompet, tanggal, dan nominal persis. Contoh pencarian yang bisa langsung diketik adalah `kemarin Rp85.000`, `E-Wallet 85000`, atau `15 Januari 2026`. Pilih **Semua tanggal** untuk mencari di luar bulan ini. Filter tambahan mencakup jenis, dompet, kategori, serta batas nominal minimum dan maksimum yang inklusif. Setiap batas bisa dikosongkan.

Kartu **Filter transaksi** menempatkan pencarian dan periode di bagian atas. Dari tanggal dan sampai tanggal muncul saat periode **Rentang tanggal** dipilih. Jenis, dompet, kategori, dan rentang nominal selalu terlihat di desktop mulai 1024 px. Pada tablet di bawah lebar desktop, tombol **Filter** membuka isian di dalam kartu. Pada ponsel hingga 640 px, tombol itu membuka panel bawah dengan aksi **Reset Filter** dan **Lihat N transaksi**. Jumlah hasil berubah saat isian disesuaikan. Tombol **Lihat N transaksi** menutup panel dengan pilihan tetap aktif.

Angka pada tombol **Filter** menghitung jenis, dompet, kategori, dan rentang nominal yang sedang dipakai. Kedua batas nominal tampil sebagai satu chip. Klik chip untuk membatalkan pilihan terkait, atau klik **Reset Filter** untuk mengosongkan pencarian dan kembali ke **Bulan ini**.

Teks isian dan contoh pencarian pada kolom **Cari transaksi** berukuran 13 px pada ponsel hingga 640 px dan 12 px pada layar yang lebih lebar, dengan ukuran font dasar 16 px.

Teks isian, placeholder, dan awalan **Rp** pada filter **Nominal minimum** dan **Nominal maksimum** memakai ukuran 13 px pada ukuran font dasar 16 px. Pada ponsel hingga 640 px, kedua isian tersusun vertikal dan masing-masing memenuhi lebar area **Rentang nominal**. Pada layar yang lebih lebar, keduanya tampil berdampingan.

Deskripsi **Telusuri pemasukan dan pengeluaranmu, satu per satu.** berukuran **0,75rem (12px pada font dasar 16px)** pada layar hingga 640px.

Garis tepi filter **Nominal minimum** dan **Nominal maksimum** memakai warna yang sama dengan filter **Jenis transaksi** pada tema terang dan gelap. Masukan yang tidak valid memakai garis tepi peringatan.

Daftar menampilkan transaksi terbaru terlebih dahulu dan mengelompokkannya menurut tanggal. Setiap halaman memuat maksimal 20 transaksi. Ringkasan pagination menampilkan rentang transaksi pada halaman aktif dan total hasil, misalnya **1–4 dari 10**. Seperti **Catatan Terbaru**, pagination **Daftar Transaksi** menampilkan nomor halaman serta tombol `<` dan `>` di semua ukuran layar. Kontrol muncul selama ada transaksi yang cocok. Jika hasilnya hanya satu halaman, kedua tombol panah nonaktif. Pindah halaman mengembalikan posisi gulir di dalam daftar ke atas, sedangkan perubahan filter atau pencarian juga mengembalikan daftar ke halaman pertama. Panah atas/bawah, Home, dan End berpindah antartransaksi di halaman daftar yang sedang terbuka. Browser memasang baris di sekitar area yang terlihat dan memakai kembali indeks pencarian ketika filter berubah. Ringkasan dan **Unduh CSV** mencakup semua hasil filter, termasuk transaksi pada halaman lain. Ekspor periode **Semua tanggal** memakai nama `laporan-transaksi-semua-tanggal.csv`.

Banner ungu dengan ilustrasi celengan tampil di atas kartu **Saldo Nyata**, **Pemasukan**, dan **Pengeluaran**, dalam urutan tersebut. Banner menampilkan jumlah transaksi dan total nominal (pemasukan ditambah pengeluaran) yang sesuai dengan periode dan filter aktif. Tombol **Unduh CSV** tampil dengan ikon unduh di sebelah kiri teks saat ada transaksi. Jumlah transaksi juga ditampilkan bersama rentang halaman di bawah daftar.

Saldo Nyata memakai ikon dompet dan menampilkan total semua dompet hingga hari ini, termasuk dana tabungan, sama seperti di Beranda. Kartu Pemasukan dan Pengeluaran memakai ikon panah masuk dan keluar. Ketiga kartu memakai gradasi ungu ke merah muda, dengan warna pastel pada tema terang dan warna lebih dalam pada tema gelap. Judul dicetak tebal dan sejajar dengan ikon di sebelah kirinya. Keterangan di bawah nominal Pemasukan dan Pengeluaran menjelaskan bahwa total uang masuk atau keluar mengikuti periode dan filter aktif.

Pada layar di bawah **48rem (768px)**, kartu **Saldo Nyata**, **Pemasukan**, dan **Pengeluaran** tersusun vertikal dalam urutan tersebut. Masing-masing memenuhi satu baris selebar konten.

Judul dan isi **Daftar Transaksi** memakai ukuran huruf yang sama dengan **Catatan Terbaru**. Judul berukuran **14–16px**, nama dan nominal transaksi **13–14px**, serta tanggal, kategori, dompet, dan saldo setelah transaksi sekitar **11–12px** pada font dasar 16px.

Setiap baris dan detail menampilkan saldo dompet setelah transaksi. Perhitungan dimulai dari saldo awal di Pengaturan dan memakai seluruh catatan tersimpan serta setoran dan penarikan target tabungan. Filter tampilan tidak mengubah saldo historis. Urutan perhitungan mengikuti tanggal transaksi, waktu pembuatan, lalu ID. Mengubah saldo awal atau mencatat transaksi bertanggal lampau akan menghitung ulang saldo berikutnya.

Modal **Detail Transaksi** menonjolkan nominal dengan panah pemasukan atau pengeluaran dan latar gradasi. Kategori, dompet, tanggal, saldo setelah transaksi, serta keterangan dikelompokkan agar mudah dipindai. Jika tersedia, struk dapat dibuka melalui baris **Lihat struk**. Judul dan tombol aksi tetap terlihat saat bagian tengah digulir. Di ponsel, kedua tombol aksi berbagi lebar yang sama. Saat meminta penghapusan, fokus keyboard berpindah ke **Batal hapus**.

Detail dibuka sebagai dialog sehingga filter dan posisi scroll daftar tetap terjaga. Detail memperlihatkan dompet aktual, tanggal, keterangan, dan struk yang dapat diperbesar. Ubah Catatan mengisi seluruh nilai lama, termasuk dompet dan struk; default dompet anggaran tidak menggantikan dompet yang tersimpan. Penggantian struk dan penghapusannya didukung melalui form yang sama. Membatalkan perubahan mempertahankan catatan lama.

Ubah/hapus membaca penyimpanan terbaru, memeriksa apakah transaksi masih sama, kemudian menghitung saldo semua dompet setelah penggantian/penghapusan. Pengeluaran lama tidak dihitung dua kali. Perubahan yang menghasilkan saldo negatif diblokir, termasuk menghapus, mengurangi, atau memindahkan pemasukan yang sudah dibelanjakan. Validasi yang sama berlaku pada Urungkan. Saldo memakai saldo awal dari Pengaturan dan seluruh catatan sampai hari ini; ini belum validasi saldo historis per hari. Anggaran dihitung ulang dari kategori dan tanggal hasil perubahan. Hapus memerlukan konfirmasi transaksi dan menghapus struk terkait. Kegagalan penyimpanan atau konflik perubahan tidak menghasilkan pesan sukses dan tidak menimpa transaksi terbaru.

Kartu **Daftar Transaksi** menyatukan judul, kontrol muat ulang, daftar, dan pagination. Pemisah tanggal memakai latar ungu lembut, sementara nominal dan saldo dompet memiliki tingkat penekanan yang berbeda. Pada ponsel, nominal dan saldo tampil di bawah keterangan transaksi. Pada layar hingga 400 px, kontrol muat ulang tampil sebagai ikon dengan label aksesibel. Tinggi maksimum area gulir tetap 65% dari tinggi layar, dengan batas 42 rem.

Di **Daftar Transaksi** dan **Riwayat Tabungan**, tombol **Muat ulang riwayat** menampilkan spinner dan dinonaktifkan selama data dimuat. Spinner tampil tanpa putaran jika preferensi **Kurangi gerakan** aktif.

Area isi **Daftar Transaksi** dan **Riwayat Tabungan** juga menampilkan spinner saat pemuatan awal dan saat data dimuat ulang. Daftar dan kontrol halaman tampil setelah pemuatan selesai. Pesan kosong hanya muncul jika hasil pemuatan memang kosong.

Kartu **Catatan Terbaru**, **Daftar Transaksi**, **Riwayat Tabungan**, dan daftar pengeluaran di detail Anggaran memakai padding bagian atas dan bawah sebesar **0,5 rem** per sisi (**8 px** pada font dasar 16 px) di semua ukuran layar.

Data Riwayat berasal dari Supabase sehingga dapat dilihat lintas perangkat setelah login. Data tetap dimuat melalui snapshot penuh. Tes unit memeriksa perhitungan saldo dan pencarian. Tes browser Riwayat memakai 5.000 catatan, termasuk pencarian, gulir hingga transaksi terlama, dan pembatasan permintaan snapshot. Tes browser memakai API Auth dan database tiruan.

## Pengaturan

Teks pengantar **“Kelola akun, dompet, dan kenyamanan mencatat.”** berukuran **12 px** pada layar hingga **640 px** dengan font dasar 16 px, sama seperti pengantar Tabungan.

### Bahasa Indonesia dan English

Pilihan **Bahasa Indonesia** (default) dan **English** tersedia pada setiap langkah **Onboarding**, di samping tombol tema, serta **Pengaturan > Tampilan > Bahasa**. Di Onboarding, pilih **ID** atau **EN** langsung di samping ikon globe. Di Pengaturan, nama kedua bahasa ditampilkan lengkap dengan tanda centang pada pilihan aktif. Pilihan aktif memakai gradasi ungu pada tema terang dan gelap. Gunakan Tab untuk memfokuskan pilihan dan tombol panah untuk berganti bahasa. Pemilih Onboarding turun ke baris berikutnya pada layar sangat sempit. Halaman Masuk dan Daftar mengikuti bahasa yang sudah dipilih. Bahasa langsung diterapkan tanpa menekan Simpan perubahan, dan tidak membuang draft onboarding maupun pengaturan yang sedang diisi. Pilihan disimpan selama satu tahun melalui cookie `dompet-santai-language` pada browser/perangkat ini, berlaku setelah reload dan saat keluar akun. Browser baru memakai Bahasa Indonesia. Pilihan bahasa tidak disinkronkan ke akun Supabase dan tidak termasuk backup/reset data keuangan.

Menu, formulir, modal, pesan aplikasi, kategori bawaan, notifikasi dalam aplikasi, judul halaman, tanggal, dan kolom ekspor CSV mengikuti bahasa pilihan. Riwayat juga mengenali `today`, `yesterday`, nama dompet dan kategori bawaan dalam English, serta tanggal seperti `10 December 2026`; pencarian Bahasa Indonesia tetap berlaku. Nominal tetap memakai Rupiah dan format angka Indonesia, termasuk input nominal; pilihan bahasa tidak mengonversi mata uang. Nama profil, kategori buatan pengguna, nama target/tagihan, keterangan transaksi, dan nama berkas tetap sesuai tulisan pengguna. Pesan layanan/browser yang tidak dikenali ditampilkan sesuai sumbernya.

Halaman offline mengikuti cookie bahasa. Worker Web Push menyimpan bahasa perangkat secara terpisah dari identitas akun; pengingat perangkat berikutnya mengikuti pilihan setelah worker menerima pembaruan. Pergantian bahasa tidak mengganti identitas/status baca notifikasi, jadwal pengingat, saldo, maupun transaksi. PWA yang sudah terpasang perlu menerima pembaruan worker untuk menggunakan terjemahan notifikasi perangkat.

Kamus English berada di `app/locales/en.json`, dengan pengelolaan bahasa melalui `useAppLanguage`. Pemeriksaan otomatis mencakup default bahasa, pergantian/reload, draft, data pengguna yang tidak diterjemahkan, pencarian/CSV, dan penjagaan identitas notifikasi. Pengujian browser memakai API Auth/database tiruan; hasilnya tidak membuktikan pengiriman push melalui layanan nyata.

Navigasi **Profil**, **Dompet**, **Tampilan**, **Pengingat**, dan **Data** menampilkan satu bagian pada satu waktu. Tab aktif memakai latar ungu lembut dan mendukung tombol panah, Home, dan End. Tautan bagian seperti `/pengaturan#pengingat` langsung membuka tab terkait. Pada layar hingga **640 px**, ikon berada di atas label agar kelima tab muat pada kebanyakan ponsel. Pada layar yang sangat sempit, deretan tab dapat digeser horizontal.

Tab aktif diberi garis bawah ungu yang bergeser saat pilihan berubah. Gerakan ini mengikuti preferensi **Kurangi gerakan** pada perangkat. Titik kecil di tab **Dompet** atau **Pengingat** menandai perubahan yang belum disimpan meskipun pengguna sedang membuka tab lain.

Di ponsel hingga **640 px**, judul panel Pengaturan berukuran **16 px**, subjudul **14 px**, label dan tombol aksi **13 px**, serta keterangan dan label tab **12 px** pada ukuran font dasar 16 px. Kolom isian yang dapat diedit memakai ukuran **16 px**. Tab, tombol, dan baris sakelar menyediakan area sentuh setinggi minimal **44 px**.

Memilih tab Pengaturan mengembalikan halaman langsung ke posisi paling atas, termasuk ketika tab yang sedang aktif diklik ulang atau dipilih melalui keyboard. Konten yang lebih tinggi dari layar tetap dapat digulir setelahnya; pergantian tab tidak membawa posisi gulir bagian sebelumnya dan tidak membuang draft. Perilaku ini berlaku di desktop dan ponsel, tanpa mengubah gulir menu lain.

Profil menampilkan avatar, nama, email, dan tombol **Edit Profil**. Dompet menampilkan kartu Tunai, Bank, dan E-Wallet. Tampilan menyediakan pilihan **Terang**, **Gelap**, dan **Ikuti perangkat** yang langsung diterapkan dan disimpan di browser tanpa menekan **Simpan perubahan**. Pengingat memakai sakelar untuk pencatatan harian dan tabungan serta tetap menyediakan pengaturan notifikasi perangkat. Data menampilkan kartu backup dan pemulihan, diikuti area Reset dengan aksen merah.

Draft Dompet dan Pengingat dipertahankan ketika berpindah tab. Bilah **Ada perubahan belum disimpan** tetap terlihat saat menggulir dan menampilkan bagian yang diubah, tombol **Batalkan**, serta **Simpan perubahan**. Tombol mengambang Tambah Catatan disembunyikan selama ada draft Pengaturan agar tombol simpan mudah dijangkau di ponsel. Penyimpanan mencakup semua draft pengaturan keuangan yang diubah. Pesan keberhasilan atau kegagalan tampil di bagian yang terkait. Backup dan Reset tetap meminta draft disimpan atau dibatalkan lebih dahulu.

Ikon pada judul kartu Pengaturan sama dengan ikon navigasinya. Setiap ikon berukuran 1,125 rem dan berada di tengah bidang 2,5 rem agar tampil utuh dan sejajar.

Menu /pengaturan tersedia dengan label Pengaturan dari navigasi HP dan desktop. Profil menampilkan email dan memungkinkan perubahan nama panggilan melalui Supabase Auth; metadata ini hanya untuk tampilan, bukan otorisasi. Tombol **Keluar akun** berada di bagian bawah sidebar pada desktop. Pada ponsel, buka popup Profil melalui avatar atau **Edit Profil**. Keluar memerlukan konfirmasi dan memakai scope local, mengakhiri sesi browser ini tanpa menghapus data keuangan atau mengeluarkan perangkat lain. Isian profil yang belum disimpan dipertahankan jika keluar dibatalkan. Jika Supabase sudah membersihkan sesi lokal meskipun endpoint logout gagal, aplikasi tetap kembali ke halaman login. Perubahan profil memerlukan koneksi.

Popup Profil dan Buat Target memakai `BaseModal` dengan lebar default 700px di desktop dan dibatasi ukuran layar. Pada layar hingga 640px, keduanya tetap menggunakan panel bawah. Aturan lebar bersama dijelaskan pada bagian Modal bersama.

Ukuran teks isian **Nama**, **Bio**, dan **Gender** di popup Profil mengikuti lebar layar: ponsel di bawah 48rem (768px) memakai **0.875rem (14px)**, tablet mulai 48rem (768px) memakai 0.9375rem (15px), dan desktop mulai 64rem (1024px) memakai 0.875rem (14px), pada ukuran font dasar 16px. Satuan rem mengikuti pengaturan ukuran teks pengguna. Ukuran ponsel diperkecil dari minimum 16px menjadi 14px; beberapa browser, termasuk Safari iPhone, dapat melakukan zoom otomatis saat kolom dengan ukuran di bawah 16px difokuskan.

Setelah nama, bio, atau gender berhasil disimpan, aplikasi memperbarui sesi agar metadata terbaru tersedia ketika popup Profil dibuka kembali. Jika pembaruan sesi gagal, isian dipertahankan untuk dicoba ulang.

Dompet Tunai, Bank, dan E-Wallet memiliki saldo awal yang dapat diatur dalam rupiah bulat nonnegatif. Saldo awal bukan pemasukan. Semua pemeriksaan catatan (termasuk edit/hapus/Urungkan), anggaran, transfer tabungan, dan ringkasan dashboard memakai saldo tersebut. Perubahan yang menyebabkan saldo tersedia negatif ditolak. Dompet yang masih bersaldo atau terhubung ke anggaran tidak dapat dinonaktifkan; riwayat dompet kosong tetap disimpan. Pilihan Tabungan lama mengatur ketersediaan dompet tersebut untuk catatan, terpisah dari dana target yang tetap terlindungi.

Ubah/hapus catatan dan Urungkan juga memeriksa kembali aturan dompet setelah perubahan. Menghapus pengeluaran lama yang akan memunculkan saldo pada dompet nonaktif ditolak; aktifkan kembali dompet tersebut lebih dahulu. Reset/pemulihan memerlukan snapshot cloud yang dapat dibaca dan masih sama dengan konfirmasi; kegagalan baca harus dipulihkan melalui **Muat ulang data** sebelum mencoba kembali. Pesan simpan tampil pada setiap bagian yang diperbarui. Tes kegagalan pemulihan memakai penolakan RPC tiruan dan membandingkan seluruh dokumen sebelum/sesudah, bukan key snapshot localStorage lama.

Mode **Ikuti perangkat** menyesuaikan tema saat preferensi perangkat berubah. Browser baru menggunakan tema gelap sampai pengguna memilih tema lain. Setiap browser menyimpan pilihannya sendiri. Pengingat mencatat muncul setelah waktu pilihan jika belum ada catatan hari ini dan juga dapat dikirim melalui Web Push setelah notifikasi perangkat diaktifkan. Pengingat menabung hanya tampil dalam aplikasi dan dapat dimatikan secara global; jadwal per target tetap tersimpan. Mata uang memakai IDR dan periode anggaran mengikuti bulan kalender.

Kategori tambahan dapat dibuat, diubah nama/ikon, diarsipkan, dan diaktifkan kembali. Arsip menghilangkan kategori dari pilihan catatan/anggaran baru, tanpa menghilangkan riwayat atau anggaran lama. Catatan lama dapat tetap mempertahankan kategorinya saat diedit. Kategori bawaan tidak dapat diubah; tidak ada penghapusan permanen kategori.

Backup JSON maksimal 15 MB memuat catatan beserta struk, anggaran, kategori, target dan transfer tabungan, serta pengaturan. Backup tidak mencakup kata sandi, token sesi, cookie, atau profil Auth. Impor hanya menerima versi yang didukung dan akun yang sama, memeriksa struktur, relasi kategori/target, tanggal, dan konsistensi saldo sebelum meminta konfirmasi penggantian. Preview yang sudah kedaluwarsa akibat perubahan data ditolak. Reset memerlukan mengetik RESET, mengosongkan data keuangan akun aktif dan mengatur saldo awal nol; akun lain serta sesi masuk tetap ada.

Backup lama yang kompatibel tetap dapat dipulihkan melalui Pilih Backup. Backup dan reset menggunakan snapshot Supabase atomik melalui RPC; preview restore memeriksa fingerprint data cloud sebelum penggantian.

Pengaturan keuangan, saldo awal, dan status dompet tersimpan di Supabase dan tersedia lintas perangkat. Tema yang aktif ditentukan oleh pilihan browser. Kolom tema pada data akun dan backup lama tetap dapat dibaca untuk kompatibilitas. Pemulihan dan reset data keuangan tidak mengubah tema di browser. Backup JSON tetap berguna sebagai salinan portabel; data browser lama tidak dihapus otomatis. Pengujian tersedia pada test/unit/settings.test.ts dan test/e2e/settings.spec.ts; autentikasi browser ditirukan tanpa mengubah akun nyata.


## Foto profil

Avatar di navigasi HP, desktop, dan popup Profil otomatis memakai ikon bawaan jika foto Google atau foto tersimpan gagal dibaca. Ikon pengganti tidak menghapus atau menimpa foto akun. Ketika sumber foto berubah, misalnya setelah unggahan berhasil, gambar baru dimuat kembali.

Klik foto profil lalu Ubah foto untuk memilih JPG, PNG, atau WebP dari HP/komputer (maksimal 10 MB). Pratinjau dipotong persegi di tengah dan diperkecil menjadi maksimal 512 x 512 piksel; metadata foto tidak ikut disimpan. Foto baru diunggah ketika Simpan Profil ditekan. Batalkan foto mengembalikan foto sebelumnya.

Foto disimpan per akun di bucket Supabase Storage privat `profile-photos`, maksimal 256 KB per JPEG hasil pemrosesan. Endpoint server memverifikasi access token melalui Supabase Auth dan menentukan path berdasarkan ID akun terverifikasi; klien tidak menentukan ID pemilik atau path. Foto tidak dimasukkan ke JWT atau metadata Auth. Nama, bio, dan gender tetap disimpan melalui Auth; jika unggah foto gagal setelah isian tersimpan, foto dapat dicoba kembali.

Server memerlukan `SUPABASE_SECRET_KEY` di `.env` serta URL Supabase yang sama dengan Auth. Jangan mengekspos secret key dengan awalan `NUXT_PUBLIC_`. Bucket privat dibuat otomatis saat unggahan pertama bila belum ada, tanpa kebijakan akses klien. Foto dibaca melalui endpoint terautentikasi dengan respons `private, no-store`. Restart server setelah mengubah `.env`. Deployment memerlukan server Nuxt/Nitro, bukan hosting HTML statis saja.
