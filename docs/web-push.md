# Web Push pengingat mencatat

Pengingat harian adalah layanan opt-in per perangkat. Tombol di Pengaturan meminta izin browser hanya setelah diklik. Pengguna memilih jam melalui pengaturan pengingat yang sudah ada; server membaca pengaturan tersimpan, bukan isian yang belum disimpan. Zona waktu IANA berasal dari browser. Pengingat menabung tetap berada di dalam aplikasi.

## Penerapan

1. Terapkan `supabase/migrations/20261123050648_create_web_push_reminders.sql` di database proyek.
2. Jalankan `node scripts/prepare-web-push.mjs`. Skrip menyiapkan `.cache/web-push/secrets.env`, SQL Vault, dan sumber satu berkas untuk editor dashboard. Rahasia tidak dicetak. Simpan folder ini secara privat dan gunakan kembali kunci yang sama saat deploy ulang.
3. Tambahkan `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, dan `PUSH_CRON_SECRET` sebagai Edge Function Secrets. VAPID subject adalah URL kontak aplikasi; nilai awal menggunakan URL proyek. Jangan gunakan private key atau cron secret di browser atau konfigurasi publik Nuxt.
4. Deploy `daily-reminders` dengan `verify_jwt = false` sesuai `supabase/config.toml`. Handler selalu memverifikasi JWT pengguna memakai Auth `getUser`; aksi `dispatch` hanya menerima `x-cron-secret` yang sesuai. Melalui CLI, gunakan opsi target remote dan `--use-api` yang didukung versi CLI Anda; periksa `supabase functions deploy --help`. Editor dashboard dapat memakai `.cache/web-push/dashboard-index.ts`.
5. Jalankan `.cache/web-push/configure-vault.sql` tanpa mencetak atau menyertakannya dalam Git. SQL menyimpan URL proyek dan cron secret pada Vault, lalu jalankan `supabase/schedule-web-push.sql`. Jadwal bernama `dompet-santai-daily-reminders` memanggil worker setiap menit. Mengulangi SQL memperbarui jadwal yang sama.
6. Periksa `cron.job`, `cron.job_run_details`, hasil HTTP `net._http_response`, dan kirim notifikasi uji dari perangkat yang mengizinkan Web Push. HTTP 200 dengan `sent: 0` berarti worker berjalan, bukan bukti sebuah perangkat telah menerima notifikasi.

## Perilaku dan penyimpanan

`push_subscriptions` menyimpan endpoint, kunci enkripsi, zona waktu dan pemilik. RLS hanya memberi akun akses baca/hapus perangkatnya; tulis dilakukan handler setelah memverifikasi pengguna serta memvalidasi endpoint layanan push, kunci dan zona waktu. Langganan dibatasi 10 perangkat per akun. `push_deliveries` dan RPC klaim hanya dapat diakses worker service-role. Penjadwal tidak mengubah data keuangan.

Worker mengklaim maksimal 100 pengiriman per menit. Kunci unik perangkat/tanggal mencegah dua jadwal mengirim pengingat harian yang sama. Klaim bertahan lima menit; kegagalan sementara dicoba ulang maksimal tiga kali. Tepat sebelum mengirim, worker memeriksa kembali apakah pengingat masih aktif dan apakah catatan hari itu sudah ada. Respons 404/410 menghapus langganan kedaluwarsa. Riwayat operasional pengiriman dibersihkan setelah 35 hari. Bila proses berhenti setelah layanan push menerima pesan tetapi sebelum status tersimpan, pengiriman dapat terulang; tag per tanggal menyatukan notifikasi yang masih tampil.

Worker browser menyimpan pemilik di IndexedDB, hanya menampilkan pesan untuk akun perangkat saat ini, menolak payload kedaluwarsa, dan membuka `/?pengingat=catatan` saat diklik. Logout melepas subscription browser dan menutup notifikasi yang masih tampil. Langganan server yang tersisa akan dihapus ketika layanan push menyatakan endpoint kedaluwarsa. Perangkat lain tetap terdaftar. Hapus akun menghapus langganan dan riwayatnya secara berantai. Backup/restore/reset keuangan tidak membawa langganan perangkat; reset menonaktifkan pengingat melalui pengaturan awal.

Aktivasi mendaftarkan ulang skrip worker dengan `updateViaCache: none` dan menunggu skrip yang diharapkan berstatus `activated`, termasuk ketika worker lama masih mengontrol tab. Worker pengembangan dan produksi berbagi handler install/activate yang menjalankan `skipWaiting` dan `clients.claim`. Ini mencegah pesan pengaturan perangkat dikirim ke worker lama saat pembaruan masih dipasang. Worker membalas sukses hanya setelah transaksi IndexedDB selesai, serta membalas gagal jika akses database ditolak, diblokir, atau transaksi gagal. Klien memeriksa balasan tersebut dan membersihkan timer/listener setelah selesai.

## Batasan dan pengujian

Web Push tersedia pada secure context (HTTPS atau localhost), browser yang mendukung, dan setelah izin pengguna. Di iOS/iPadOS 16.4+, aplikasi perlu dipasang ke Layar Utama. Push bergantung pada jaringan, layanan push, dan kebijakan sistem; browser yang dihentikan paksa atau pembatasan daya dapat mencegah tampilnya pesan. Jam mengikuti zona waktu per perangkat yang diperbarui saat Pengaturan dibuka. Catatan offline yang belum tersinkron belum diketahui server. Pengingat yang tidak terkirim sebelum tengah malam tidak dikirim sebagai pengingat hari kemarin.

- `npm run test:sql:push`: PostgreSQL/PGlite lokal untuk RLS, zona waktu, kelayakan, duplikasi, lease, retry, dan penghapusan akun.
- `npm run test:unit -- test/unit/web-push.test.ts`: validasi endpoint/kunci, payload, dan klasifikasi respons layanan push.
- Tes browser dengan API tiruan memeriksa alur izin, aktivasi, penghentian dan kegagalan; ini tidak membuktikan penerimaan push nyata.
- `npm run test:e2e -- test/e2e/web-push-worker.spec.ts --workers=1`: worker, MessageChannel, dan IndexedDB asli untuk penyimpanan/pengosongan pemilik, pembaruan worker lama saat tab terbuka, serta pelaporan kegagalan database. Tes ini tidak memakai layanan push eksternal dan tidak membuktikan pesan diterima dari layanan tersebut.
- Verifikasi layanan nyata harus membedakan migrasi diterapkan, worker/jadwal berjalan, pesan diterima layanan push, dan notifikasi benar-benar tampil pada perangkat.

## Pengujian layanan nyata

Pemeriksaan terbaru dapat dijalankan dengan `npm run test:live:push`. Runner menggunakan profil browser persisten sementara, bukan konteks privat, agar pemeriksaan langganan layanan push mewakili profil normal. `PUSH_HEADLESS=false` membuka browser uji; `PUSH_BROWSER=msedge` memilih Edge. Akun dan profil uji dibersihkan setelah selesai. Runner hanya mengirim notifikasi ke akun sementara dan mengamati jadwal akun itu; tidak memicu pengiriman massal untuk akun lain. Hasil terstruktur tanpa rahasia berada di `.cache/verification/web-push-result.json`; hasil `partial` membuat proses gagal karena penerimaan push belum terverifikasi lengkap.

## Hasil verifikasi 23 November 2026

Migrasi dan Edge Function `daily-reminders` telah diterapkan pada `dompet-santai-26` (`fzgecrtixqllmhpxancs`) melalui SQL Editor dan editor fungsi dashboard. Penerapan SQL Editor tidak otomatis memperbarui riwayat migrasi Supabase CLI. Secrets VAPID/cron dan Vault telah dipasang, jadwal `* * * * *` aktif, dan katalog database mengonfirmasi RLS serta pembatasan izin tabel/RPC. Riwayat cron menunjukkan eksekusi berhasil; panggilan worker nyata mengembalikan HTTP 200. Permintaan dispatcher dengan rahasia salah ditolak HTTP 401. Security Advisor menunjukkan 0 error dan satu peringatan lama tentang perlindungan kata sandi bocor.

Tes SQL lokal lulus untuk RLS, zona waktu, pengecekan catatan, deduplikasi, lease/retry dan cascade. Lima tes unit serta enam skenario browser dengan API/izin tiruan lulus (aktivasi/penolakan izin, pengaturan mobile, panel dan logout). Typecheck dan build produksi juga lulus; worker push tergabung dalam service worker PWA.

Pada pemeriksaan ini, `npm run test:live:push` memverifikasi Auth, status konfigurasi, larangan klaim dari akun biasa, pendaftaran/status/penghapusan dan isolasi dua akun pada Supabase nyata menggunakan endpoint inert yang tidak dikirimi pesan. Kedua akun sementara dibersihkan. Pendaftaran layanan push browser Chrome dan Edge saat itu gagal dengan `AbortError`, sehingga pemeriksaan 23 November belum membuktikan penerimaan pesan nyata. Hasil pengiriman yang berhasil pada 30 November dicatat di bawah. Respons dispatcher HTTP 200 sendiri tidak membuktikan notifikasi diterima perangkat.

## Perbaikan konfirmasi perangkat 26 November 2026

Pesan lama **Pengaturan perangkat belum tersimpan. Coba lagi.** berhasil direproduksi ketika worker lama masih aktif sementara worker notifikasi baru sedang dipasang. Sebelumnya aplikasi langsung memakai `registration.active`; sekarang aplikasi menunggu aktivasi skrip yang sesuai. Tiga regresi browser dengan worker/IndexedDB asli lulus untuk penyimpanan dan pengosongan pemilik, pembaruan saat tab lama masih terbuka, dan balasan kegagalan database. Regresi tombol Pengaturan dengan API tiruan serta tujuh tes unit juga lulus. Pemeriksaan ini membuktikan komunikasi/penyimpanan perangkat; bukti penerimaan dari layanan push dicatat terpisah pada hasil 30 November berikut.

## Hasil verifikasi 30 November 2026

Edge dengan profil uji persisten berhasil membuat langganan push nyata. Notifikasi uji terenkripsi diterima dan tampil pada worker browser. Setelah hanya dokumen statis tersisa terbuka, cron mengirim pengingat harian akun uji dan worker menampilkannya. Isolasi status/hapus langganan antar-akun serta penolakan rahasia cron yang salah juga lulus pada Supabase nyata. Runner tidak memanggil dispatcher massal; seluruh akun dan profil sementara dibersihkan setelah pengujian.

Pendaftaran pada Chrome masih timeout di lingkungan komputer ini. Karena itu hasil Edge membuktikan pengiriman nyata pada browser yang diuji, sementara aktivasi tiap browser/perangkat lain tetap perlu diperiksa dengan **Kirim notifikasi uji**. Hasil perbaikan worker dan tes dengan API tiruan tetap dibedakan dari bukti pengiriman layanan nyata ini.
