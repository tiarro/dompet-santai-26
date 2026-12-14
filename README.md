# Dompet Santai

Aplikasi pencatatan keuangan yang dibangun dengan Nuxt 4, TypeScript, Supabase, Vitest, dan Playwright.

## Galeri rancangan visual

[Prototipe Tabungan](design/visual-rancangan/tabungan-gradient.html) mengeksplorasi target pilihan, progres, dan simulasi setoran dengan tema Gradient yang sama. Buka berkas lewat browser untuk mencoba kondisi belum punya target, sedang menabung, dan target tercapai. Prototipe memakai data contoh di folder rancangan.

Galeri enam tema rancangan tersedia di `design/visual-rancangan/`. Tema **01 · Gradient** kini diterapkan pada aplikasi: aksen ungu bergradasi, permukaan kartu dengan pencahayaan dan bayangan lembut, serta tampilan serasi pada login, onboarding, dashboard, kontrol, dan modal. Hover tombol tema dan notifikasi memakai permukaan ungu lembut; tombol tambah catatan memakai gradasi ungu yang lebih dalam pada mode terang dan gelap. Teks aksen “Setiap catatan punya cerita” pada Riwayat dan “Rencana kecil, langkah lebih tenang” pada Anggaran juga memakai warna ungu. Kartu saldo utama juga memakai ilustrasi celengan clay yang dibangun dengan CSS. Mode terang dan gelap memakai variasi palet Gradient masing-masing. Lima gaya lain di galeri tetap berupa pratinjau untuk dibandingkan.

Pada tema gelap, teks dan border aksen yang sebelumnya hijau/toska kini mengikuti ungu tema (`--teal`, bernilai `#b69afa`, dengan variasi lembut/terang). Penyesuaian mencakup navigasi aktif, pemasukan dan sisa anggaran, tombol serta tautan Riwayat/Anggaran/Tabungan, notifikasi, formulir Catatan/Kategori, kontrol tema, teks dan border dekorasi Login/Daftar, onboarding, dan pesan sukses pemulihan kata sandi. Border tombol utama dan indikator fokus juga memakai aksen ungu. Warna status peringatan serta bahaya tetap dibedakan; perubahan ini tidak mengubah data maupun aturan keuangan.

Pada desktop, panel **Kondisi Anggaran** berada di kiri dan grafik **Arus Uang 6 Bulan** di kanan, dengan pembagian lebar sama besar **50:50** serta tinggi minimum 26rem. Kedua panel memakai aturan dua kolom yang sama dengan kartu **Tagihan Mendatang** dan **Target Tabungan** di bawahnya, sehingga batas kolom dan jaraknya sejajar. Isi grafik dan daftar anggaran berada di tengah area panel; judul tetap di atas dan kontrol halaman di bawah. Kondisi Anggaran menampilkan 2 item per halaman, termasuk jika halaman terakhir memuat kurang dari 2 item. Pada layar lebih sempit, Kondisi Anggaran tampil di atas Arus Uang; bagian tagihan dan tabungan tetap berada di bawahnya.

Saat **Kondisi Anggaran** kosong, ikon dompet, pesan **Belum ada anggaran bulan ini**, dan tombol **Atur Anggaran** berada di tengah area isi secara horizontal maupun vertikal; judul tetap di atas. Area kosong memiliki tinggi minimum 12rem di layar kecil dan mengisi sisa ruang kartu pada desktop. Tombol memakai gradasi ungu sesuai tema, bayangan lembut, ikon tambah, teks putih tebal, dan tinggi minimum 44px pada font dasar 16px. Klik tombol membuka menu Anggaran.

Tampilan kosong **Tagihan Mendatang**, **Target Tabungan**, dan **Catatan Terbaru** memakai komponen bersama `DashboardEmptyState.vue`, sama dengan **Kondisi Anggaran**. Ikon, pesan, dan aksi berada di tengah area isi, sementara judul serta tab tetap di atas. Area kosong memiliki tinggi minimum 12rem dan mengisi ruang kartu yang tersedia. Tombol **Tambah tagihan baru** membuka formulir tagihan, **Buat Target Tabungan** membuka menu Tabungan, dan **Buat catatan pertama** membuka formulir Catatan. Semua aksi memakai gradasi ungu sesuai tema, ikon tambah, teks putih tebal, dan tinggi minimum 44px pada font dasar 16px. Tab Lunas yang kosong juga menampilkan penjelasan dan aksi tambah tagihan. Pesan pemuatan serta kegagalan data tetap mengikuti kondisi masing-masing kartu.

Tautan **Lihat Riwayat**, **Lihat Semua**, dan **Lihat semua riwayat** pada Beranda memakai ukuran, jenis, dan warna teks yang sama, disertai ikon mata.

Jarak antar kartu dan padding dalam kartu Beranda memakai satu acuan responsif: **1rem (16px)** di ponsel dan **1.5rem (24px)** mulai lebar **48rem (768px)**, pada ukuran font dasar 16px. Aturan ini mencakup kartu ringkasan, Arus Uang, Kondisi Anggaran, Tagihan Mendatang, Target Tabungan, Catatan Terbaru, dan padding banner. Grid mengatur jarak horizontal maupun vertikal; margin tambahan pada baris grafik/anggaran dan kartu dalam grid dihapus agar jarak tidak bertumpuk. Pengaturan berada di `app/assets/css/layout-spacing.css` dan memakai variabel bersama `--card-padding`.

Pada layar desktop, konten Beranda dibatasi agar tetap proporsional pada monitor lebar. Banner Beranda menggabungkan pengingat mencatat dan informasi saldo awal dalam satu area. Pesan **Belum ada catatan hari ini. Luangkan sebentar untuk mencatat keuanganmu.** berukuran **14px** disertai tombol **Catat sekarang** bertema gradasi ungu, mengikuti kondisi pengingat harian. Informasi saldo awal tampil di bawahnya sebagai teks pendukung **12px** berwarna ungu lembut, dengan pemisah tipis ketika kedua bagian tampil. Setelah pengguna mencatat hari ini, sebelum jam pengingat, atau saat pengingat dinonaktifkan, banner tetap menampilkan informasi saldo awal setelah data siap. Akun tanpa transaksi mendapat penjelasan saldo awal dari onboarding; akun yang sudah mencatat mendapat penjelasan ringkasan berdasarkan catatan dan tabungan. Latar banner memakai gradasi lavender ke merah muda lembut pada mode terang dan gradasi ungu tua pada mode gelap, dengan bingkai serta bayangan lembut. Susunan ini berlaku pada desktop dan ponsel, termasuk versi English. Pada ponsel, tombol turun ke baris berikutnya agar pesan mudah dibaca.

Pada desktop, aksi **Keluar akun** berada di bagian paling bawah sidebar dan membuka konfirmasi dengan tinggi 18rem. Subjudul konfirmasi rata tengah dengan ukuran 15px dan margin bawah 1.5rem. Jenis huruf, ukuran, jarak, sudut, serta hover tombol sidebar sama dengan item navigasi lainnya; tema gelap memakai permukaan hover gelap yang sama. Pada ponsel, aksi tetap tersedia di panel Profil karena sidebar desktop tidak ditampilkan.

Pada konfirmasi keluar akun, tombol **Batal** memakai latar ungu lembut, border dan teks aksen tema saat hover atau fokus keyboard. Tombol **Ya, Keluar Akun** memakai latar merah lembut, border dan teks warna peringatan, serta bayangan tipis. Warna mengikuti tema terang/gelap; padding dan ukuran tombol tetap stabil. Efek tersebut hanya berlaku pada tombol yang aktif.

Form login dan registrasi tampil tanpa latar, bingkai, atau bayangan kartu, dengan lebar maksimum 28.5rem; pada layar sempit lebarnya mengikuti ruang yang tersedia.

Label form login dan registrasi memakai warna yang menyesuaikan tema terang atau gelap.

Pada desktop, kartu **Tagihan Mendatang** dan **Target Tabungan** memiliki tinggi minimum 48rem; pada layar lebih kecil, tingginya mengikuti isi kartu. Tagihan dipisah dalam komponen tab **Belum lunas** dan **Lunas**, dengan maksimal 2 item per halaman pada masing-masing tab. Tab tagihan mengikuti tampilan Pengaturan: satu wadah pil, ikon di kiri label, pilihan aktif berlatar ungu lembut, serta hover dan fokus sesuai tema terang/gelap. Tombol panah, Home, dan End dapat digunakan untuk berpindah tab. Target Tabungan menampilkan 6 item per halaman. Pagination berada di bagian bawah kartu. Jika target kosong, pesannya berada di tengah area isi dengan judul di atas; jika ada target, daftarnya dimulai dari bagian atas kartu. Tombol aksi tambah/kelola memakai aksen gradasi; teks kondisi kosong mengikuti komponen bersama berukuran 0,82rem.

Kartu **Catatan Terbaru** menampilkan 4 item per halaman dan memiliki tinggi maksimum 36rem pada desktop; jika isi daftar melampaui ruang yang tersedia, daftar dapat digulir dan pagination tetap di bawah. Jarak atas daftar setelah judul dihilangkan. Tautan **Lihat semua riwayat** sejajar di kanan judul dan garis tepat di bawah judul dihilangkan. Saat belum ada catatan, pesan kosong berada di tengah kartu; saat catatan tersedia, daftar dimulai dari atas.

## Menjalankan proyek

```powershell
Copy-Item .env.example .env
npm install
npm run dev
```

Isi `NUXT_PUBLIC_SUPABASE_URL` dan `NUXT_PUBLIC_SUPABASE_KEY` pada `.env` dengan kredensial proyek Supabase Anda. Nilai placeholder pada konfigurasi hanya memungkinkan aplikasi dan test berjalan sebelum kredensial tersedia; jangan gunakan untuk data produksi.

Konfigurasi juga menerima `SUPABASE_URL` dan `SUPABASE_PUBLISHABLE_KEY`. Variabel `NUXT_PUBLIC_SUPABASE_*` di atas diprioritaskan jika keduanya tersedia. Gunakan publishable key untuk klien browser; secret key hanya untuk server. Mulai ulang `npm run dev` setelah mengubah `.env`.

## Registrasi

Halaman `/register` menggunakan Supabase Auth dengan email dan kata sandi (minimal 8 karakter). Nama panggilan disimpan sebagai `user_metadata.username`, hanya untuk tampilan; login tetap memakai email. Jika sesi tersedia setelah pendaftaran, pengguna diarahkan ke `/onboarding`. Jika konfirmasi email aktif, halaman menampilkan petunjuk untuk memeriksa email.

Tambahkan URL onboarding yang digunakan aplikasi (misalnya `http://localhost:3000/onboarding`, serta URL produksi yang sesuai) ke **Authentication > URL Configuration > Redirect URLs** di Supabase agar tautan konfirmasi kembali ke aplikasi. Pengaturan konfirmasi email mengikuti proyek Supabase. Profil onboarding dan seluruh data keuangan utama disimpan di Supabase setelah migrasi diterapkan.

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

Judul panel menampilkan **Notifikasi** tanpa angka. Jumlah seluruh pengingat aktif ditampilkan pada tab **Semua**, sedangkan jumlah yang belum dibaca ditampilkan pada tab **Belum dibaca**, dengan gaya angka yang sama. Tinggi panel tetap saat daftar berisi maupun kosong, termasuk ketika berganti tab, mengikuti tinggi bersama semua popup: 85% tinggi area browser di tablet dan desktop, serta 80% di ponsel. Area daftar dapat digulir dan footer tetap berada di bawah panel.

Ikon lonceng menampilkan pengingat tagihan, anggaran, tabungan, serta pencatatan harian. Klik item atau **Tandai semua dibaca** untuk menandai tahap pengingat tersebut. Status baca tersimpan per akun di tabel Supabase `notification_reads` melalui migrasi `supabase/migrations/20261123032704_create_notification_reads.sql`. Tabel terpisah dari snapshot keuangan, dilindungi RLS, dan hanya memberi akun terautentikasi akses baca/tambah penanda miliknya sendiri. Tidak diperlukan secret key baru di browser.

Ketika offline, penanda langsung terlihat dan masuk antrean IndexedDB perangkat. Aplikasi mengirim ulang ketika online, saat kembali aktif, saat panel dibuka, atau setiap 30 detik selama terlihat. Perangkat lain mengambil pembaruan pada kesempatan yang sama; ini belum sinkronisasi Realtime. Pengiriman menambah penanda tanpa mengganti daftar, sehingga perubahan dari perangkat lain tidak ditimpa. ID tahap tetap dibedakan: tagihan yang sudah dibaca hari ini muncul belum dibaca lagi ketika menjadi terlambat. Waktu baca berasal dari perangkat dan pengiriman ulang mempertahankan waktu yang lebih dahulu diterima server.

Status lama dari localStorage diimpor otomatis untuk akun yang sama dengan waktu impor, karena format lama tidak mencatat waktu baca. Antrean dipisahkan per akun dan tidak dihapus saat logout; hanya akun aktif yang mengirimkannya. Kegagalan sinkronisasi ditampilkan beserta tombol **Coba lagi**. Jika IndexedDB diblokir, penanda yang belum tersinkron hanya bertahan selama sesi. Data situs yang dihapus dapat menghilangkan antrean lokal; keterbatasan membuka aplikasi sepenuhnya offline tetap berlaku. Backup/restore/reset keuangan tidak mencakup status baca. Detail ada di [dokumentasi notifikasi](docs/notifications.md).

### Web Push pengingat mencatat

Di **Pengaturan > Pengingat**, aktifkan **Ingatkan mencatat setiap hari**, pilih jam, lalu **Simpan perubahan**. Tekan **Aktifkan notifikasi perangkat** dan izinkan permintaan browser pada setiap perangkat. **Kirim notifikasi uji** memeriksa pengiriman perangkat tersebut; **Nonaktifkan perangkat ini** menghentikannya. Logout juga menghentikan langganan lokal. Pengingat menabung, tagihan, dan anggaran tetap tampil di dalam aplikasi.

Bagian **Notifikasi perangkat** memakai border 1px, sudut 0,9rem, dan padding 1rem yang sama dengan kartu **Tampilkan pengingat menabung**. Warna border mengikuti tema terang/gelap.

Tombol **Aktifkan notifikasi perangkat** tampil sebagai aksi utama dengan gradasi ungu dan bayangan sesuai tema, teks putih tebal berukuran 0,875rem (14px), serta ikon lonceng 1,25rem (20px) pada font dasar 16px. Saat tombol aktif di-hover, teks dan ikon berubah menjadi hitam pada tema terang maupun gelap. Tinggi minimumnya 3rem (48px) dan lebarnya memenuhi area tombol pada ponsel hingga 640px. Saat belum dapat diaktifkan, tombol tetap tampak redup dan nonaktif sesuai status izin, kesiapan layanan, pengingat harian, serta perubahan pengaturan yang belum disimpan.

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

Hari dan tanggal lokal yang dinamis tampil sebagai label di dalam konten, bukan di header navigasi, dengan ukuran teks tanggal yang seragam di semua menu. Di Beranda, Riwayat, Anggaran, Tabungan, dan Pengaturan tanggal lengkap berada satu baris dengan tagline dan menempel di sisi paling kanan area judul. Tagline **Langkah kecil, keuangan lebih tenang** di atas judul besar **Beranda** mengikuti gaya tagline Riwayat: ukuran **0.7rem**, tebal **800**, jarak huruf **0.04em**, dan tinggi baris **1.6**. Pada layar hingga **640px**, ukurannya menjadi **0.58rem** dengan jarak huruf nol; warna ungu pada mode terang dan gelap sama dengan Riwayat. Judul ini tampil pada desktop dan ponsel, disertai deskripsi singkat; tagline dapat membungkus pada layar sempit agar tanggal tetap di kanan. Versi English memakai **Small steps, calmer finances**. Nilai tanggal mengikuti tanggal perangkat dan bahasa pilihan.

Header sidebar kiri dan header konten kanan memakai padding yang sama: vertikal 1.5rem (24px) dan horizontal 2rem (32px), dengan tinggi minimum 6.5rem (104px) pada ukuran font dasar 16px. Garis bawah kedua header sejajar; profil dan menu sidebar memakai jarak kiri yang sama. Tepi kiri/kanan isi header kanan mengikuti tepi konten Beranda, Riwayat, Anggaran, Tabungan, dan Pengaturan. Aturan bersama berada di `app/assets/css/layout-spacing.css`. Nama atau email panjang pada sapaan dipangkas dengan elipsis agar tombol tetap terlihat; arahkan penunjuk ke sapaan untuk melihat identitas lengkap.

Kartu antrean transaksi dan penanda salinan offline juga mengikuti jarak sisi konten ini, termasuk offset sidebar desktop.

Padding luar konten Beranda mengikuti aturan bersama yang juga digunakan Riwayat: pada ponsel, atas/bawah **1.5rem (24px)** dan kiri/kanan **1.25rem (20px)**; mulai lebar **48rem (768px)**, bagian atas serta kiri/kanan **2rem (32px)** dan bagian bawah **1.5rem (24px)**, pada ukuran font dasar 16px. Tagline, judul, banner, dan kartu mengikuti tepi konten yang sama. Jarak antarbagian Beranda tetap **1rem** di ponsel dan **1.5rem** mulai tablet, dengan tanggal sejajar di sisi kanan area judul.

Sapaan desktop menampilkan **Halo, Nama!** dari isian **Nama** di Edit profil. Jika nama belum diisi, hanya berisi spasi, atau tidak valid, sapaan memakai email akun, misalnya **Halo, nama@example.com!**. Sapaan diperbarui setelah perubahan profil berhasil disimpan.

Salam waktu pada header berubah mengikuti jam lokal perangkat: pagi pukul 05.00–10.59, siang 11.00–14.59, sore 15.00–18.59, dan malam pada jam lainnya. Waktu diperiksa ulang berkala dan saat jendela aplikasi kembali aktif.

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

Dashboard menghitung ringkasan dari saldo awal yang pengguna masukkan di onboarding atau Pengaturan, ditambah pemasukan dan dikurangi pengeluaran yang tercatat. Semua dompet dimulai dari saldo nol; onboarding meminta saldo secara eksplisit, dan pengguna memasukkan 0 untuk memulai dari nol. Saat belum ada catatan, Dashboard menjelaskan bahwa data masih kosong dan menyediakan pintasan membuat catatan pertama.

Kartu **Saldo Nyata** di Beranda menampilkan teks “Total semua dompet, termasuk tabungan” di bawah nominal.

Regresi perhitungan saldo, pemindahan tabungan, dan pengubahan riwayat memakai saldo awal yang diberikan secara eksplisit pada fixture pengujian. Data contoh dalam tes tidak menjadi saldo bawaan aplikasi. Kasus akun tanpa saldo juga memastikan dompet tetap nol hingga pengguna memasukkan saldo atau mencatat pemasukan.

Penyelesaian onboarding memeriksa ulang nama, tujuan, saldo eksplisit, dan pilihan dompet. Membuka langsung atau memuat ulang langkah terakhir dengan draft kosong akan mengarahkan pengguna kembali ke langkah yang perlu diisi tanpa menyimpan saldo nol secara diam-diam. Batas saldo awal sama dengan Pengaturan, yaitu rupiah bulat dari 0 sampai 999.999.999.999. Regresinya berada di `test/e2e/onboarding-balances.spec.ts`.

- Uang Aman Dipakai = saldo tersebut - dana target tabungan - saldo Tabungan lama yang belum dialokasikan. Ini belum memperhitungkan kewajiban/tagihan.
- Pengeluaran hari ini = total pengeluaran bertanggal hari ini, tanpa angka contoh.
- Anggaran kategori mengikuti batas yang dibuat pengguna dan pengeluaran bulan berjalan pada kategori terkait, tanpa pengeluaran contoh.
- Urungkan membatalkan catatan terakhir yang baru disimpan dan memperbarui ringkasan. Daftar menampilkan lima catatan terbaru.

Migrasi keuangan membuat profil, pengaturan, dompet, kategori, transaksi, anggaran, target, perpindahan tabungan, dan penanda migrasi. Semua tabel keuangan memakai RLS berdasarkan auth.uid(), sedangkan fungsi snapshot hanya dapat dipanggil pengguna terautentikasi.

Tes fitur berada di test/unit/notes.test.ts dan test/e2e/notes.spec.ts. Tes browser memakai autentikasi tiruan, tanpa membuat akun atau mengubah data Supabase.

Saldo awal dompet baru bernilai nol. Saat onboarding, total saldo yang dimasukkan dialokasikan ke dompet aktif pertama yang dipilih; rincian tiap dompet dapat diatur kemudian di Pengaturan. Pilihan Bayar dari/Masuk ke menampilkan saldo masing-masing berdasarkan data cloud akun. Pengeluaran melebihi saldo sumber yang dipilih tidak dapat disimpan; nominal tepat sebesar saldo diperbolehkan. Pemasukan tetap dapat dicatat meskipun saldo sumber kosong. Pemeriksaan menggunakan saldo saat ini, termasuk catatan bertanggal lampau.

Foto struk bersifat opsional (satu foto per catatan). Pilih berkas atau gunakan tombol Ambil foto; kamera langsung dibuka di dalam browser, dengan kamera belakang diprioritaskan pada HP. Pengguna mengizinkan akses kamera lalu menekan Jepret foto. Kamera dimatikan setelah foto diambil, panel ditutup, atau halaman disembunyikan. Akses kamera memerlukan HTTPS (atau localhost pada komputer yang sama); HTTP melalui alamat IP lokal di HP tidak dapat memakai kamera browser. JPG, PNG, dan WebP maksimal 10 MB diterima, diperkecil hingga sisi terpanjang 2400 piksel dan dikompresi sebagai JPEG sebelum disimpan bersama catatan. Pratinjau muncul otomatis, dapat diperbesar, diganti, atau dihapus sebelum menyimpan. Catatan yang memiliki foto menyediakan tombol Lihat struk. Foto dikompresi sebagai JPEG lalu disimpan di bucket Supabase Storage receipts yang privat dengan path berawalan ID akun. Jika unggahan gagal, isian tetap tersedia untuk dicoba ulang. Pembacaan nominal struk dijelaskan pada bagian OCR berikut.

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

Bagian **Anggaran per kategori** menampilkan hingga 9 kategori per halaman. Desktop menampilkan nomor halaman dan rentang kategori. Ponsel memakai tombol **Sebelumnya** dan **Berikutnya** serta indikator halaman seperti di Riwayat. Kontrol muncul selama ada kategori, dengan tombol navigasi nonaktif jika hanya ada satu halaman. Pergantian bulan mengembalikan daftar ke halaman pertama. Ringkasan tetap menghitung seluruh kategori yang dianggarkan pada bulan tersebut.

Judul daftar pengeluaran pada detail Anggaran memuat nama kategori serta bulan dan tahun, misalnya **Pengeluaran pada Kategori Makan & Minum Desember 2026**. Daftar memakai kontrol yang sama dengan maksimal 9 transaksi per halaman. Pagination muncul jika ada transaksi dan kembali ke halaman pertama saat kategori atau bulan berubah. Total pengeluaran kategori tetap mencakup transaksi dari semua halaman.

Jika belum ada pengeluaran untuk kategori pada periode terpilih, ikon struk dan pesan kosong berada di tengah ruang di bawah judul. Ikon berukuran 2,5 rem dan teks berukuran 14 px pada ukuran font dasar 16 px.

Kartu daftar pengeluaran memiliki tinggi minimum 25 rem dan bertambah tinggi sesuai isi halaman. Pagination tetap berada di bagian paling bawah kartu, termasuk ketika halaman hanya memuat sedikit transaksi. Daftar transaksi tetap dimulai dari atas, dengan jarak yang cukup sebelum kontrol pagination.

Ringkasan menghitung kategori yang memiliki anggaran; pengeluaran tanpa anggaran ditampilkan terpisah. Pengeluaran mengikuti tanggal catatan, dari semua dompet, tanpa pemasukan. Status aman di bawah 75%, mendekati batas mulai 75%, batas tercapai pada 100%, dan terlewati di atas 100%. Melewati anggaran memberi peringatan pada form catatan, tetapi tidak memblokir transaksi selama saldo dompet cukup. Urungkan catatan memperbarui anggaran kembali. Batas anggaran tidak memindahkan uang atau mengurangi saldo maupun dana tabungan di Beranda.

Batas anggaran tersimpan di Supabase bersama data akun dan dimuat ulang saat aplikasi bernavigasi atau kembali fokus. Tema terang/gelap dan navigasi desktop/HP mengikuti tampilan aplikasi.


## Kategori tambahan

Tombol Tambah Kategori tersedia pada form Buat Anggaran dan Tambah Catatan. Isi nama 1-32 karakter dan pilih ikon; kategori langsung tersimpan dan terpilih tanpa menghapus isian anggaran/catatan. Nama duplikat dalam jenis yang sama ditolak, termasuk nama kategori bawaan, dengan mengabaikan besar/kecil huruf dan spasi berlebih.

Pada popup Tambah/Ubah Catatan, **+ Tambah Kategori** tampil sebagai kotak terakhir dalam deretan kategori untuk pengeluaran maupun pemasukan. Kategori **Lainnya** tetap tersedia untuk catatan yang belum cocok dengan kategori lain. Tombol tambahan di bawah deretan dihapus agar tidak ganda. Form kategori baru terbuka selebar deretan; Batal kategori mengembalikan fokus ke kotak Tambah Kategori dan mempertahankan isian catatan. Form Buat/Ubah Anggaran tetap menggunakan tombol Tambah Kategori seperti sebelumnya.

Kategori pengeluaran digunakan bersama oleh anggaran dan catatan; kategori pemasukan hanya tersedia untuk pemasukan. Kategori tambahan tersimpan di Supabase bersama data akun dan dilindungi RLS. Membatalkan form catatan/anggaran tidak menghapus kategori yang sudah disimpan. Kategori tambahan dapat diubah dan diarsipkan melalui Pengaturan; belum ada penghapusan permanen kategori. Catatan lama dan kategori bawaan tetap kompatibel. Kegagalan penyimpanan kategori mempertahankan isian untuk dicoba kembali.

## Dompet default untuk anggaran

Saat membuat atau mengubah anggaran dengan dompet default, batas anggaran tidak boleh melebihi saldo dompet tersebut saat ini. Tombol Simpan Anggaran dinonaktifkan dan alasan ditampilkan jika saldo kurang; batas yang sama dengan saldo diperbolehkan. Mengubah batas atau dompet langsung memperbarui validasi. Tanpa pilihan default, pemeriksaan saldo dompet ini tidak berlaku. Penyimpanan memeriksa ulang saldo dari catatan terbaru per akun untuk menangani perubahan di tab lain. Pemeriksaan dilakukan per anggaran, tanpa menjumlahkan alokasi anggaran lain atau mengurangi saldo.

Pada form Buat/Ubah Anggaran, pilihan opsional Biasanya bayar dari menyimpan dompet default untuk kategori dan bulan tersebut. Pilihan menampilkan saldo dompet yang tersedia. Dompet juga ditampilkan pada kartu dan detail anggaran; pengaturan ini tidak memindahkan atau mengurangi uang.

Pada Tambah Catatan pengeluaran, Bayar dari otomatis menyarankan dompet default anggaran untuk kategori dan bulan tanggal transaksi, termasuk saat dibuka dari Catat Pengeluaran. Pengguna bebas menggantinya ke dompet aktif lain tanpa popup konfirmasi tambahan. Saat berbeda, keterangan di bawah pilihan dompet menjelaskan sumber pembayaran yang dipakai dan bahwa default anggaran tetap sama. Contoh: "Pembayaran ini memakai Tunai. Default anggaran tetap Bank." Saldo dompet yang benar-benar dipilih berkurang dan pengeluaran tetap dihitung pada anggaran kategori serta bulan transaksi tersebut.

Pilihan manual dipertahankan selama formulir terbuka, termasuk saat kategori, tanggal, atau data anggaran berubah. Tanpa pilihan manual, saran mengikuti kategori dan bulan yang dipilih. Form catatan baru kembali menggunakan default anggaran; mengganti dompet untuk satu transaksi tidak mengubah pengaturan anggaran. Ubah Anggaran tetap digunakan untuk mengubah atau mengosongkan default secara permanen. Jika dompet default tidak tersedia, form memakai dompet lain yang tersedia dan memberi keterangan, tanpa mewajibkan perubahan anggaran.

Semua kategori mengikuti perilaku tersebut; kategori Lainnya tetap menyediakan Tunai, Bank, atau E-Wallet. Anggaran tanpa default memakai dompet terakhir yang tersedia atau dompet pertama. Pemasukan bebas memilih dompet, sedangkan pengeditan catatan mempertahankan dompet pembayaran yang tersimpan sampai pengguna menggantinya. Penyimpanan online dan sinkronisasi offline tidak lagi mensyaratkan kecocokan dengan default anggaran; validasi dompet aktif dan saldo tetap berlaku.

Pengeluaran mengurangi anggaran kategori dan saldo sumber yang dipilih pada catatan. Pengeluaran melebihi saldo tidak dapat disimpan, sedangkan melewati anggaran tetap berupa peringatan. Anggaran lama tanpa default tetap kompatibel; pilihan dapat diubah atau dikosongkan lewat Ubah Anggaran, tanpa mengubah catatan yang sudah ada.

## Tabungan

Informasi tentang setoran dan penarikan sebagai transfer internal tampil dalam panel beraksen ungu di bawah teks pengantar Tabungan.

Kartu ringkasan **Total dana tabungan**, **Target aktif**, dan **Target tercapai** memakai judul tebal dengan ikon celengan, bendera, dan lencana centang di sebelah kiri, seperti tata letak di Beranda.

Di bawah tiga kartu ringkasan, banner Gradient menampilkan **Target pilihan** dengan ilustrasi celengan, nominal terkumpul, sisa target, progres, dan tombol **Tambah Tabungan** serta **Lihat detail target**. Prioritas pertama adalah target aktif yang belum tercapai dengan tenggat terdekat dalam rentang hari ini sampai 30 hari ke depan. Jika tidak ada yang memenuhi rentang itu, banner memprioritaskan pengingat menabung, lalu target aktif pertama. Target arsip tidak dipilih. Target yang tercapai menawarkan **Mulai target baru**.

Saat belum ada target yang bisa ditampilkan, contoh **Dana Darurat**, **Liburan**, dan **Pendidikan** mengisi nama serta ikon pada form **Buat Target**. Pengguna tetap menentukan nominal target. Saat menyetor, pilihan nominal cepat menyesuaikan saldo sumber dan sisa target. Pratinjau menunjukkan perkiraan progres dan sisa dana sebelum setoran disimpan melalui alur tabungan yang sama.

Semua kolom nominal memakai awalan **Rp** yang tetap terlihat dan pemisah ribuan titik, misalnya **Rp 150.000**. Aturan ini berlaku pada Tambah/Ubah Catatan, saldo awal onboarding dan Pengaturan, batas nominal filter Riwayat, batas Anggaran (termasuk pembuatan dari Catatan), Tagihan, nominal target Tabungan, setoran satu/beberapa target, serta penarikan. Komponen bersama `RupiahInput.vue` dan pengelola `useRupiahInput.ts` menyeragamkan perilaku input tanpa mengubah data nominal yang dikirim ke server.

Hanya digit 0–9 yang dapat diketik; huruf, notasi eksponen (`1e6`), tanda negatif/positif, dan simbol lain ditolak. Tempelan harus berupa angka bulat atau format Rupiah Indonesia yang sah, misalnya `150000`, `150.000`, `Rp 150.000`, atau `Rp 150.000,00`. Tempelan seperti `abc123`, `-150000`, `1.50`, atau `Rp 1.500,50` ditolak seluruhnya dan nominal sebelumnya dipertahankan; aplikasi menampilkan kesalahan dan menahan penyimpanan sampai input diperbaiki. Menghapus atau mengisi nominal valid kembali menghilangkan kesalahan. Posisi kursor mengikuti digit yang diedit, termasuk Backspace/Delete di dekat titik ribuan. Saldo awal dan filter menerima nol; nominal transaksi, batas anggaran, tagihan, target, setoran, serta penarikan harus positif. Batas nominal tetap 999.999.999.999; filter Riwayat boleh dikosongkan. Pada ponsel, teks kolom nominal bersama berukuran 16 px pada ukuran font dasar 16 px.

Regresi format nominal pada `test/e2e/savings.spec.ts` memeriksa pengetikan, pengeditan kursor, clipboard browser, validasi nominal, dan angka setoran yang disimpan pada lebar 390 px dan 1440 px. Pemeriksaan memakai Chromium dengan API Auth dan keuangan tiruan.

`test/e2e/rupiah-inputs.spec.ts` mencakup kolom nominal lintas menu pada lebar 390 px dan 1440 px, termasuk penolakan ketik/tempel, awalan Rp, nol, pengosongan filter, penahanan penyimpanan tidak valid, dan nilai numerik pada payload saldo/tagihan serta riwayat transfer. Clipboard pada tes lintas menu disimulasikan melalui event browser; API Auth, keuangan, dan tagihan memakai tiruan. Parser format Indonesia dan posisi kursor juga diperiksa oleh `test/unit/rupiah-input.test.ts`. Tes tersebut tidak membuktikan integrasi dengan Supabase nyata.

Pada modal **Tambah Tabungan**, saldo dompet ditampilkan pada pilihan sumber dana.

Menu /tabungan menyediakan target bernama dengan ikon, nominal, tenggat opsional, serta pengingat tanggal bulanan. Target bisa diubah, diarsipkan ketika tercapai, dan diaktifkan kembali. Progres, sisa target, estimasi setoran bulanan, serta kartu Beranda dihitung dari setoran dan penarikan yang benar-benar tercatat. Pengingat tampil di dalam aplikasi mulai tanggal pilihan sampai ada setoran pada bulan tersebut; tanggal 29–31 mengikuti hari terakhir bulan yang lebih pendek. Tidak ada notifikasi latar belakang atau transfer bank otomatis.

Panel **Waktunya menabung** mengikuti lebar konten Tabungan dan menampilkan target yang pengingatnya jatuh tempo sebagai kartu dengan ikon dan tanda centang. Semua target terpilih saat panel dibuka. Jumlah pilihan dan total estimasi berubah saat centang diubah. Target tanpa estimasi menambah jumlah pilihan tanpa menambah total estimasi. Tombol **Tambah tabungan** membuka form yang memungkinkan pengguna memeriksa dompet sumber dan menyesuaikan nominal setiap target. Semua setoran pada form disimpan bersama setelah konfirmasi dan dicatat terpisah di riwayat target masing-masing.

Panel tetap tampil selama ada target aktif yang belum tercapai. Bagian **Kapan target muncul di sini?** menjelaskan cara mengaktifkan pengingat dan alasan setiap target aktif belum bisa dipilih, seperti pengingat bulanan belum diatur, tanggalnya belum tiba, atau sudah ada setoran bulan ini.

Daftar alasan pada bagian **Kapan target muncul di sini?** menampilkan maksimal **2 target per halaman**. Kontrol **Sebelumnya · 1 / 2 · Berikutnya** berada di bawah daftar dan hanya muncul jika ada lebih dari 2 target yang perlu dijelaskan. Saat bagian dibuka kembali atau daftar target berubah, halaman kembali ke awal. Pagination ini terpisah dari pilihan target untuk setoran dan dari pagination kartu/riwayat tabungan; pilihan serta total estimasi setoran tetap mencakup semua target yang dipilih. Daftar alasan hanya tampil saat pengingat menabung aktif.

Saat bagian penjelasan dibuka, area isinya memiliki tinggi minimum **16rem** dan setiap target memiliki border. Padding wadah penjelasan, daftar, item target, area pagination, tombol, serta indikator halaman diseragamkan menjadi **14px pada semua sisi**, baik di desktop maupun ponsel, melalui variabel `--help-padding`. Pagination tetap menempel di bawah area isi, termasuk pada halaman terakhir yang hanya memuat satu target. Indikator halaman aktif berbentuk pil berwarna ungu sesuai tema terang/gelap. Tinggi minimum tombol adalah **36px** di desktop dan **44px** pada layar hingga 640px, pada ukuran font dasar 16px; tinggi aktual dapat bertambah mengikuti padding dan isi. Saat bagian ditutup, tampilannya tetap ringkas mengikuti judul.

Tab **Aktif**, **Tercapai**, dan **Arsip** menampilkan jumlah hasil masing-masing. Tab Aktif mencakup seluruh target yang belum diarsipkan. Kartu target menampilkan ikon, status, progres, sisa dana, serta tenggat dan estimasi bulanan jika tersedia. Pada **Riwayat tabungan**, filter target berada di samping judul dan ikon struk tampil di tengah saat belum ada setoran atau penarikan.

Area hasil setiap tab target dan kartu **Riwayat tabungan** memiliki tinggi minimum 18 rem. Saat kosong, pesan berada di tengah area isi. Saat terisi, konten dimulai dari atas dan area bertambah tinggi sesuai isi.

Tab **Aktif**, **Tercapai**, dan **Arsip** menampilkan maksimal 9 target per halaman. **Riwayat tabungan** menampilkan maksimal 9 setoran atau penarikan per halaman. Keduanya memakai pagination seperti Anggaran dengan nomor halaman di desktop dan tombol **Sebelumnya/Berikutnya** serta indikator halaman di ponsel. Kontrol muncul selama daftar berisi item, termasuk ketika hanya ada satu halaman. Pergantian tab atau filter riwayat mengembalikan daftar terkait ke halaman pertama. Ringkasan menghitung seluruh data dan pagination target serta riwayat bisa digunakan secara terpisah.

Tab **Tercapai** dan **Arsip** menampilkan deskripsi di bawah pilihan tab. Tercapai menjelaskan status otomatis saat dana mencapai 100% atau lebih. Arsip menjelaskan pengarsipan manual, penyimpanan dana dan riwayat, serta cara mengaktifkan kembali target melalui detailnya.

Tombol **Semua target** pada detail Tabungan memakai teks **0,8rem** dengan ketebalan **800**, ikon Material Symbols **arrow_back** berukuran **1rem**, jarak ikon ke teks **0,4rem**, serta padding **0,4rem vertikal dan 0,75rem horizontal**, sama dengan tombol kembali **Semua anggaran**. Pada font dasar 16px, ukuran teks adalah 12,8px dan ikon 16px. Padding tetap sama pada kondisi biasa, hover, dan fokus keyboard; latar hover mengikuti tema.

Tombol aksi pada detail Tabungan (**Tambah Tabungan**, **Tarik Dana**, **Ubah Target**, dan **Hapus Target**) memakai grid responsif dengan lebar kolom dan tinggi tombol yang seragam. Tinggi minimum tombol **2,75rem (44px)**, padding **0,65rem vertikal dan 0,75rem horizontal**, serta teks rata tengah. Kolom menyesuaikan ruang layar sehingga tombol tersusun rapi pada desktop, tablet, dan ponsel. Tombol **Arsipkan Target** atau **Aktifkan Target** yang muncul sesuai status memakai ukuran yang sama.

Tambah Tabungan memindahkan dana dari Tunai, Bank, atau E-Wallet ke satu target. Tarik Dana memindahkan dana target ke dompet pilihan setelah konfirmasi. Nominal harus rupiah bulat positif; setoran maksimal saldo sumber dan penarikan maksimal dana target. Tanggal transfer adalah hari pencatatan. Transfer tidak menambah pemasukan, pengeluaran, atau pemakaian anggaran. Total uang tetap sama. Dana satu transfer hanya dimiliki satu target; dana target tidak dapat dibelanjakan melalui catatan biasa. Edit, hapus, dan Urungkan catatan juga memeriksa saldo setelah transfer sehingga pemasukan yang sudah ditabung tidak bisa dibatalkan jika membuat saldo negatif.

Target berisi dana tidak dapat dihapus: tarik dahulu seluruh dana ke dompet. Penghapusan target kosong mempertahankan riwayatnya. Target arsip tetap menyisihkan dana dan mempertahankan riwayat; aktifkan kembali untuk menarik atau menambah dana. Target boleh menerima dana di atas nominal tujuan; progres visual dibatasi 100%, nominal asli tetap ditampilkan.

Pada modal **Hapus Target**, nama target dan pesan **Tarik seluruh dana ke dompet terlebih dahulu sebelum menghapus target** berada dalam area dengan padding responsif 12–16 px. Nama memakai ukuran 13–14 px, sedangkan pesan peringatan 12–13 px, pada ukuran font dasar 16 px. Teks panjang membungkus sesuai lebar layar; tombol hapus tetap nonaktif selama target masih berisi dana.

Target dan transfer tabungan tersimpan di Supabase bersama transaksi dan dompet. Penyimpanan baru menampilkan hasil setelah RPC berhasil; RLS membatasi setiap akun pada datanya sendiri.

Saldo awal dompet mengikuti Pengaturan dan bawaan tiap dompet adalah nol. Uang Aman Dipakai kini mengurangi dana tabungan aktual, termasuk target arsip dan saldo Tabungan lama; belum memperhitungkan tagihan. Riwayat transfer ada di menu Tabungan, sedangkan Riwayat transaksi tetap khusus pemasukan/pengeluaran. Tes fitur: test/unit/savings.test.ts dan test/e2e/savings.spec.ts.

## Riwayat

Menu /riwayat menampilkan catatan yang tersimpan per akun di Supabase. Periode awal adalah bulan ini. Pilihan lain mencakup bulan sebelumnya, semua tanggal, dan rentang tanggal inklusif sampai hari ini. Pencarian mencakup keterangan, kategori, dompet, tanggal, dan nominal persis. Contoh pencarian yang bisa langsung diketik adalah `kemarin Rp85.000`, `E-Wallet 85000`, atau `15 Januari 2026`. Pilih **Semua tanggal** untuk mencari di luar bulan ini. Filter tambahan mencakup jenis, dompet, kategori, serta batas nominal minimum dan maksimum yang inklusif. Setiap batas bisa dikosongkan.

Daftar menampilkan transaksi terbaru terlebih dahulu dan mengelompokkannya menurut tanggal. Setiap halaman memuat maksimal 20 transaksi. Desktop menampilkan nomor halaman dan rentang transaksi. Ponsel menampilkan tombol **Sebelumnya** dan **Berikutnya** serta posisi halaman. Kontrol muncul selama ada transaksi yang cocok. Jika hasilnya hanya satu halaman, tombol **Sebelumnya** dan **Berikutnya** nonaktif. Pindah halaman mengembalikan posisi gulir di dalam daftar ke atas, sedangkan perubahan filter atau pencarian juga mengembalikan daftar ke halaman pertama. Panah atas/bawah, Home, dan End berpindah antartransaksi di halaman daftar yang sedang terbuka. Browser memasang baris di sekitar area yang terlihat dan memakai kembali indeks pencarian ketika filter berubah. Ringkasan dan **Unduh CSV** mencakup semua hasil filter, termasuk transaksi pada halaman lain. Ekspor periode **Semua tanggal** memakai nama `laporan-transaksi-semua-tanggal.csv`.

Banner ungu dengan ilustrasi celengan tampil di atas kartu **Saldo Nyata**, **Pemasukan**, dan **Pengeluaran**, dalam urutan tersebut. Banner menampilkan jumlah transaksi dan total nominal (pemasukan ditambah pengeluaran) yang sesuai dengan periode dan filter aktif. Tombol **Unduh CSV** tersedia di banner jika ada transaksi. Jumlah transaksi juga ditampilkan bersama rentang halaman di bawah daftar.

Saldo Nyata memakai ikon dompet dan menampilkan total semua dompet hingga hari ini, termasuk dana tabungan, sama seperti di Beranda. Kartu Pemasukan dan Pengeluaran memakai ikon panah masuk dan keluar. Judul ketiga kartu dicetak tebal dan sejajar dengan ikon di sebelah kirinya. Angka Pemasukan dan Pengeluaran mengikuti periode dan filter aktif.

Setiap baris dan detail menampilkan saldo dompet setelah transaksi. Perhitungan dimulai dari saldo awal di Pengaturan dan memakai seluruh catatan tersimpan serta setoran dan penarikan target tabungan. Filter tampilan tidak mengubah saldo historis. Urutan perhitungan mengikuti tanggal transaksi, waktu pembuatan, lalu ID. Mengubah saldo awal atau mencatat transaksi bertanggal lampau akan menghitung ulang saldo berikutnya.

Detail dibuka sebagai dialog sehingga filter dan posisi scroll daftar tetap terjaga. Detail memperlihatkan dompet aktual, tanggal, keterangan, dan struk yang dapat diperbesar. Ubah Catatan mengisi seluruh nilai lama, termasuk dompet dan struk; default dompet anggaran tidak menggantikan dompet yang tersimpan. Penggantian struk dan penghapusannya didukung melalui form yang sama. Membatalkan perubahan mempertahankan catatan lama.

Ubah/hapus membaca penyimpanan terbaru, memeriksa apakah transaksi masih sama, kemudian menghitung saldo semua dompet setelah penggantian/penghapusan. Pengeluaran lama tidak dihitung dua kali. Perubahan yang menghasilkan saldo negatif diblokir, termasuk menghapus, mengurangi, atau memindahkan pemasukan yang sudah dibelanjakan. Validasi yang sama berlaku pada Urungkan. Saldo memakai saldo awal dari Pengaturan dan seluruh catatan sampai hari ini; ini belum validasi saldo historis per hari. Anggaran dihitung ulang dari kategori dan tanggal hasil perubahan. Hapus memerlukan konfirmasi transaksi dan menghapus struk terkait. Kegagalan penyimpanan atau konflik perubahan tidak menghasilkan pesan sukses dan tidak menimpa transaksi terbaru.

Data Riwayat berasal dari Supabase sehingga dapat dilihat lintas perangkat setelah login. Data tetap dimuat melalui snapshot penuh. Tes unit memeriksa perhitungan saldo dan pencarian. Tes browser Riwayat memakai 5.000 catatan, termasuk pencarian, gulir hingga transaksi terlama, dan pembatasan permintaan snapshot. Tes browser memakai API Auth dan database tiruan.

## Pengaturan

### Bahasa Indonesia dan English

Pilihan **Bahasa Indonesia** (default) dan **English** tersedia pada setiap langkah **Onboarding**, di samping tombol tema, serta **Pengaturan > Tampilan > Bahasa**. Halaman Masuk dan Daftar tidak menampilkan pemilih bahasa; keduanya tetap mengikuti bahasa yang sudah dipilih. Pemilih Onboarding tampil ringkas dan membungkus ke baris berikutnya pada layar sangat sempit. Bahasa langsung diterapkan tanpa menekan Simpan perubahan, dan tidak membuang draft onboarding maupun pengaturan yang sedang diisi. Pilihan disimpan selama satu tahun melalui cookie `dompet-santai-language` pada browser/perangkat ini, berlaku setelah reload dan saat keluar akun. Browser baru memakai Bahasa Indonesia. Pilihan bahasa tidak disinkronkan ke akun Supabase dan tidak termasuk backup/reset data keuangan.

Menu, formulir, modal, pesan aplikasi, kategori bawaan, notifikasi dalam aplikasi, judul halaman, tanggal, dan kolom ekspor CSV mengikuti bahasa pilihan. Riwayat juga mengenali `today`, `yesterday`, nama dompet dan kategori bawaan dalam English, serta tanggal seperti `10 December 2026`; pencarian Bahasa Indonesia tetap berlaku. Nominal tetap memakai Rupiah dan format angka Indonesia, termasuk input nominal; pilihan bahasa tidak mengonversi mata uang. Nama profil, kategori buatan pengguna, nama target/tagihan, keterangan transaksi, dan nama berkas tetap sesuai tulisan pengguna. Pesan layanan/browser yang tidak dikenali ditampilkan sesuai sumbernya.

Halaman offline mengikuti cookie bahasa. Worker Web Push menyimpan bahasa perangkat secara terpisah dari identitas akun; pengingat perangkat berikutnya mengikuti pilihan setelah worker menerima pembaruan. Pergantian bahasa tidak mengganti identitas/status baca notifikasi, jadwal pengingat, saldo, maupun transaksi. PWA yang sudah terpasang perlu menerima pembaruan worker untuk menggunakan terjemahan notifikasi perangkat.

Kamus English berada di `app/locales/en.json`, dengan pengelolaan bahasa melalui `useAppLanguage`. Pemeriksaan otomatis mencakup default bahasa, pergantian/reload, draft, data pengguna yang tidak diterjemahkan, pencarian/CSV, dan penjagaan identitas notifikasi. Pengujian browser memakai API Auth/database tiruan; hasilnya tidak membuktikan pengiriman push melalui layanan nyata.

Navigasi **Profil**, **Dompet**, **Tampilan**, **Pengingat**, dan **Data** menampilkan satu bagian pada satu waktu. Tab berbentuk pil dengan ikon di kiri judul, latar ungu lembut untuk pilihan aktif, serta dukungan tombol panah, Home, dan End. Tautan bagian seperti `/pengaturan#pengingat` langsung membuka tab terkait. Pada ponsel, deretan tab dapat digeser horizontal.

Memilih tab Pengaturan mengembalikan halaman langsung ke posisi paling atas, termasuk ketika tab yang sedang aktif diklik ulang atau dipilih melalui keyboard. Konten yang lebih tinggi dari layar tetap dapat digulir setelahnya; pergantian tab tidak membawa posisi gulir bagian sebelumnya dan tidak membuang draft. Perilaku ini berlaku di desktop dan ponsel, tanpa mengubah gulir menu lain.

Profil menampilkan avatar, nama, email, dan tombol **Edit Profil**. Dompet menampilkan kartu Tunai, Bank, dan E-Wallet. Tampilan menyediakan pratinjau tema **Terang**, **Gelap**, dan **Ikuti perangkat** yang diterapkan setelah disimpan. Pengingat memakai sakelar untuk pencatatan harian dan tabungan serta tetap menyediakan pengaturan notifikasi perangkat. Data menampilkan kartu backup dan pemulihan, diikuti area Reset dengan aksen merah.

Draft Dompet, Tampilan, dan Pengingat dipertahankan ketika berpindah tab. Bilah **Ada perubahan belum disimpan** tetap terlihat saat menggulir dan menampilkan bagian yang diubah, tombol **Batalkan**, serta **Simpan perubahan**. Tombol mengambang Tambah Catatan disembunyikan selama ada draft Pengaturan agar tombol simpan mudah dijangkau di ponsel. Penyimpanan mencakup semua draft pengaturan yang diubah. Pesan keberhasilan atau kegagalan tampil di bagian yang terkait. Backup dan Reset tetap meminta draft disimpan atau dibatalkan lebih dahulu.

Ikon pada judul kartu Pengaturan sama dengan ikon navigasinya. Setiap ikon berukuran 1,125 rem dan berada di tengah bidang 2,5 rem agar tampil utuh dan sejajar.

Menu /pengaturan tersedia dengan label Pengaturan dari navigasi HP dan desktop. Profil menampilkan email dan memungkinkan perubahan nama panggilan melalui Supabase Auth; metadata ini hanya untuk tampilan, bukan otorisasi. Tombol **Keluar akun** berada di bagian bawah sidebar pada desktop. Pada ponsel, buka popup Profil melalui avatar atau **Edit Profil**. Keluar memerlukan konfirmasi dan memakai scope local, mengakhiri sesi browser ini tanpa menghapus data keuangan atau mengeluarkan perangkat lain. Isian profil yang belum disimpan dipertahankan jika keluar dibatalkan. Jika Supabase sudah membersihkan sesi lokal meskipun endpoint logout gagal, aplikasi tetap kembali ke halaman login. Perubahan profil memerlukan koneksi.

Popup Profil dan Buat Target memakai `BaseModal` dengan lebar default 700px di desktop dan dibatasi ukuran layar. Pada layar hingga 640px, keduanya tetap menggunakan panel bawah. Aturan lebar bersama dijelaskan pada bagian Modal bersama.

Ukuran teks isian **Nama**, **Bio**, dan **Gender** di popup Profil mengikuti lebar layar: ponsel di bawah 48rem (768px) memakai **0.875rem (14px)**, tablet mulai 48rem (768px) memakai 0.9375rem (15px), dan desktop mulai 64rem (1024px) memakai 0.875rem (14px), pada ukuran font dasar 16px. Satuan rem mengikuti pengaturan ukuran teks pengguna. Ukuran ponsel diperkecil dari minimum 16px menjadi 14px; beberapa browser, termasuk Safari iPhone, dapat melakukan zoom otomatis saat kolom dengan ukuran di bawah 16px difokuskan.

Setelah nama, bio, atau gender berhasil disimpan, aplikasi memperbarui sesi agar metadata terbaru tersedia ketika popup Profil dibuka kembali. Jika pembaruan sesi gagal, isian dipertahankan untuk dicoba ulang.

Dompet Tunai, Bank, dan E-Wallet memiliki saldo awal yang dapat diatur dalam rupiah bulat nonnegatif. Saldo awal bukan pemasukan. Semua pemeriksaan catatan (termasuk edit/hapus/Urungkan), anggaran, transfer tabungan, dan ringkasan dashboard memakai saldo tersebut. Perubahan yang menyebabkan saldo tersedia negatif ditolak. Dompet yang masih bersaldo atau terhubung ke anggaran tidak dapat dinonaktifkan; riwayat dompet kosong tetap disimpan. Pilihan Tabungan lama mengatur ketersediaan dompet tersebut untuk catatan, terpisah dari dana target yang tetap terlindungi.

Ubah/hapus catatan dan Urungkan juga memeriksa kembali aturan dompet setelah perubahan. Menghapus pengeluaran lama yang akan memunculkan saldo pada dompet nonaktif ditolak; aktifkan kembali dompet tersebut lebih dahulu. Reset/pemulihan memerlukan snapshot cloud yang dapat dibaca dan masih sama dengan konfirmasi; kegagalan baca harus dipulihkan melalui **Muat ulang data** sebelum mencoba kembali. Pesan simpan tampil pada setiap bagian yang diperbarui. Tes kegagalan pemulihan memakai penolakan RPC tiruan dan membandingkan seluruh dokumen sebelum/sesudah, bukan key snapshot localStorage lama.

Tema terang, gelap, atau mengikuti perangkat disimpan per akun. Mode sistem mengikuti perubahan preferensi perangkat selama aplikasi dibuka. Pengingat mencatat muncul setelah waktu pilihan jika belum ada catatan hari ini dan juga dapat dikirim melalui Web Push setelah notifikasi perangkat diaktifkan. Pengingat menabung hanya tampil dalam aplikasi dan dapat dimatikan secara global; jadwal per target tetap tersimpan. Mata uang memakai IDR dan periode anggaran mengikuti bulan kalender.

Kategori tambahan dapat dibuat, diubah nama/ikon, diarsipkan, dan diaktifkan kembali. Arsip menghilangkan kategori dari pilihan catatan/anggaran baru, tanpa menghilangkan riwayat atau anggaran lama. Catatan lama dapat tetap mempertahankan kategorinya saat diedit. Kategori bawaan tidak dapat diubah; tidak ada penghapusan permanen kategori.

Backup JSON maksimal 15 MB memuat catatan beserta struk, anggaran, kategori, target dan transfer tabungan, serta pengaturan. Backup tidak mencakup kata sandi, token sesi, cookie, atau profil Auth. Impor hanya menerima versi yang didukung dan akun yang sama, memeriksa struktur, relasi kategori/target, tanggal, dan konsistensi saldo sebelum meminta konfirmasi penggantian. Preview yang sudah kedaluwarsa akibat perubahan data ditolak. Reset memerlukan mengetik RESET, mengosongkan data keuangan akun aktif dan mengatur saldo awal nol; akun lain serta sesi masuk tetap ada.

Backup lama yang kompatibel tetap dapat dipulihkan melalui Pilih Backup. Backup dan reset menggunakan snapshot Supabase atomik melalui RPC; preview restore memeriksa fingerprint data cloud sebelum penggantian.

Pengaturan keuangan, tema, saldo awal, dan status dompet tersimpan di Supabase dan tersedia lintas perangkat. Backup JSON tetap berguna sebagai salinan portabel; data browser lama tidak dihapus otomatis. Pengujian tersedia pada test/unit/settings.test.ts dan test/e2e/settings.spec.ts; autentikasi browser ditirukan tanpa mengubah akun nyata.


## Foto profil

Avatar di navigasi HP, desktop, dan popup Profil otomatis memakai ikon bawaan jika foto Google atau foto tersimpan gagal dibaca. Ikon pengganti tidak menghapus atau menimpa foto akun. Ketika sumber foto berubah, misalnya setelah unggahan berhasil, gambar baru dimuat kembali.

Klik foto profil lalu Ubah foto untuk memilih JPG, PNG, atau WebP dari HP/komputer (maksimal 10 MB). Pratinjau dipotong persegi di tengah dan diperkecil menjadi maksimal 512 x 512 piksel; metadata foto tidak ikut disimpan. Foto baru diunggah ketika Simpan Profil ditekan. Batalkan foto mengembalikan foto sebelumnya.

Foto disimpan per akun di bucket Supabase Storage privat `profile-photos`, maksimal 256 KB per JPEG hasil pemrosesan. Endpoint server memverifikasi access token melalui Supabase Auth dan menentukan path berdasarkan ID akun terverifikasi; klien tidak menentukan ID pemilik atau path. Foto tidak dimasukkan ke JWT atau metadata Auth. Nama, bio, dan gender tetap disimpan melalui Auth; jika unggah foto gagal setelah isian tersimpan, foto dapat dicoba kembali.

Server memerlukan `SUPABASE_SECRET_KEY` di `.env` serta URL Supabase yang sama dengan Auth. Jangan mengekspos secret key dengan awalan `NUXT_PUBLIC_`. Bucket privat dibuat otomatis saat unggahan pertama bila belum ada, tanpa kebijakan akses klien. Foto dibaca melalui endpoint terautentikasi dengan respons `private, no-store`. Restart server setelah mengubah `.env`. Deployment memerlukan server Nuxt/Nitro, bukan hosting HTML statis saja.
