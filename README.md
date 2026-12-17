# Jurnal Aktivitas

Portofolio aktivitas pribadi untuk Zulfan Lutfiansyah. Landing page punya filter kategori, halaman detail, dan galeri. Admin menulis catatan, memilih aktivitas yang terbit, serta mengatur foto dan keterangannya.

## 1. Instalasi

Proyek menggunakan **Next.js 16.5.2** dengan App Router, React 19, dan TypeScript. Next.js 16 mensyaratkan Node.js 20.9 atau lebih baru. Proyek ini menggunakan **Node.js 22 atau lebih baru** sesuai dependensinya dan sudah diuji dengan Node.js 24.24.0.

### Windows dengan Laragon atau Cmder

Node.js 18.8.0 dan npm 8.18.0 yang sudah tersedia di terminal bisa membuka launcher proyek. Launcher mengunduh **Node.js 24.24.0** resmi sesuai arsitektur Windows, memeriksa SHA-256, lalu menyimpannya di `.runtime`. Node dan npm portable dipakai hanya oleh proses proyek.

Ekstrak ZIP ke `D:\laragon\www`, lalu jalankan di Cmder:

```bat
cd /d D:\laragon\www\jurnal-aktivitas
jalankan-windows.cmd
```

Saat pertama dijalankan, launcher memasang dependensi dengan `npm ci` dan menyiapkan `.env.local` apabila file itu belum ada. Tunggu sampai muncul URL server, lalu buka [http://localhost:3000](http://localhost:3000). Launcher membutuhkan koneksi ke nodejs.org dan registry npm saat penyiapan pertama.

Untuk perintah npm lain dari Cmder, awali dengan `jalankan-windows.cmd`. Contohnya `jalankan-windows.cmd run setup:admin`, `jalankan-windows.cmd run setup:drive`, dan `jalankan-windows.cmd run build`. Setelah mengubah `.env.local`, hentikan server dengan Ctrl+C dan jalankan lagi `jalankan-windows.cmd`.

### macOS atau Linux

Dengan Node.js 22 atau lebih baru, jalankan dari folder proyek:

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Sebelum Supabase dihubungkan, landing page menampilkan data ilustrasi. Foto contoh adalah foto stok. Setelah Supabase terhubung, aktivitas diambil dari database.

## 2. Supabase dan akun admin

1. Buat proyek di Supabase. Di **SQL Editor**, jalankan seluruh isi `supabase/schema.sql`.
2. Salin Project URL dan **Publishable key** ke `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` dalam `.env.local`.
3. Di konfigurasi Authentication, nonaktifkan **Allow new users to sign up**. Pastikan provider Email aktif.
4. Isi `SUPABASE_SECRET_KEY`, `ADMIN_EMAIL`, dan `ADMIN_PASSWORD` (minimal 12 karakter). Secret key hanya digunakan oleh skrip pembuatan akun.
5. Jalankan `npm run setup:admin`. Skrip membuat akun langsung melalui Supabase Auth, mengonfirmasi email, dan mengisi `app_metadata.role = admin`.
6. Setelah akun dibuat, hapus nilai `SUPABASE_SECRET_KEY` dan `ADMIN_PASSWORD` dari `.env.local`. Mulai ulang `npm run dev`, lalu buka [http://localhost:3000/login](http://localhost:3000/login).

Jika email sudah tercatat sebagai user di proyek yang sama dan kamu memang ingin menjadikannya admin, gunakan SQL Editor. Ganti email dengan alamat akun yang kamu kelola, lalu keluar dan masuk kembali:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
where lower(email) = lower('alamat-admin@example.com')
returning id, email;
```

## 3. Google Drive

1. Di [Google Cloud Console](https://console.cloud.google.com/), buat proyek lalu aktifkan **Google Drive API**.
2. Di Google Auth Platform, atur layar persetujuan. Untuk akun Gmail pribadi, gunakan **External** dan masukkan akun Google pemilik Drive sebagai **Test user** selama status aplikasi **Testing**.
3. Buat OAuth Client dengan tipe **Desktop app**. Salin Client ID dan Client Secret ke `GOOGLE_CLIENT_ID` dan `GOOGLE_CLIENT_SECRET` di `.env.local`.
4. Jika folder `aktivitas` sudah tersedia, buka folder tersebut di browser. Dari URL seperti `https://drive.google.com/drive/folders/ABC123`, salin `ABC123` ke `GOOGLE_DRIVE_FOLDER_ID`. Bila dikosongkan, skrip akan menggunakan folder bernama `aktivitas` yang sudah ada di My Drive atau membuatnya di root.
5. Jalankan `npm run setup:drive` di komputer lokal. Buka tautan yang muncul di terminal pada komputer yang sama, lalu setujui akses dengan akun pemilik Drive. Skrip menyimpan refresh token dan ID folder ke `.env.local`.
6. Mulai ulang Next.js.

Koneksi OAuth menggunakan cakupan `drive` agar aplikasi bisa melihat foto yang kamu unggah langsung melalui Google Drive, termasuk di subfolder. Kode aplikasi menelusuri folder `aktivitas` yang dipilih, dan akses Drive diproses di server. Simpan Client Secret serta refresh token secara privat. Folder Drive boleh tetap berstatus **Restricted**.

Untuk aplikasi **External** berstatus **Testing**, refresh token dengan cakupan Drive biasanya kedaluwarsa setelah tujuh hari. Jalankan pengaturan Drive kembali untuk pengujian berikutnya. Untuk penggunaan berkelanjutan, ikuti persyaratan publikasi dan verifikasi OAuth yang ditampilkan Google untuk proyek serta cakupan tersebut.

## 4. Kelola aktivitas

1. Masuk di `/login` untuk langsung membuka `/admin`.
2. Tulis judul, tanggal, kategori, dan catatan.
3. Klik **Unggah foto** untuk menyimpan file ke Drive, atau **Pilih dari Google Drive** untuk mengambil foto dari folder `aktivitas` beserta subfoldernya. Unggah beberapa file sekaligus dengan ukuran maksimum 4 MB per foto.
4. Isi keterangan foto. Centang **Tampilkan foto** pada tiap foto yang akan terbit. Gunakan panah untuk mengurutkan foto. Foto publik pertama menjadi sampul.
5. Centang **Tampilkan aktivitas di landing page**, lalu **Simpan aktivitas**. Aktivitas tanpa foto tetap bisa dipublikasikan. Aktivitas yang tidak dicentang tersimpan sebagai draf.
6. Untuk mengubah aktivitas, pilih dari daftar. Melepaskan foto dari aktivitas mempertahankan file aslinya di Drive.

Supabase menyimpan nama file seperti `salju.png`, ID file Drive, keterangan, urutan, dan status visibilitas. Row Level Security membatasi draf dan foto privat ke admin. URL foto publik disajikan oleh Next.js berdasarkan status terkini di database. Unggahan masuk ke folder Drive segera setelah berhasil. Jika penyimpanan aktivitas terputus, foto yang sudah terunggah bisa dipilih kembali melalui dashboard.

## 5. Build

```bash
npm ci
npm run build
npm run start
```

Untuk hosting Next.js, atur URL dan publishable key Supabase serta keempat variabel Google, lalu lakukan build dengan konfigurasi tersebut. Kredensial pembuatan akun admin hanya diperlukan di komputer lokal. Pada hosting dengan batas respons rendah, gunakan foto berukuran maksimal 4 MB juga untuk unggahan langsung dari Drive.

## Referensi

- [Next.js — persyaratan instalasi](https://nextjs.org/docs/app/getting-started/installation)
- [Supabase — membuat akun melalui Admin API](https://supabase.com/docs/reference/javascript/auth-admin-createuser)
- [Google — OAuth untuk aplikasi desktop](https://developers.google.com/identity/protocols/oauth2/native-app)
- [Google — masa berlaku refresh token](https://developers.google.com/identity/protocols/oauth2#expiration)
- [Foto contoh dari Unsplash](https://unsplash.com/license). Sumber gambar dapat dilihat di `public/photos/SOURCES.md`.
