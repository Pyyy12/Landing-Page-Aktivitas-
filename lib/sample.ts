import type { Activity } from "./model";

const samples = [
  [
    "diskusi-tim",
    "Menyelaraskan rencana bersama tim",
    "Pekerjaan",
    "2026-12-12",
    `Rapat ini kami mulai dengan meninjau progres aplikasi internal yang sedang dikerjakan. Saya menunjukkan halaman daftar permintaan, lalu tim mencoba mencari tahu mana yang masih menunggu dan mana yang sudah selesai. Dari percobaan itu, kami melihat bahwa beberapa status terlalu mirip dan waktu pembaruan terakhir cukup sulit ditemukan.

Kami kemudian menelusuri satu contoh permintaan dari awal sampai selesai. Ada dua perubahan yang kami sepakati untuk dikerjakan lebih dulu: memperjelas nama status dan menaruh waktu pembaruan di dekatnya. Penambahan filter laporan kami jadwalkan setelah alur utama selesai diuji.

Setelah rapat, saya merangkum hasil diskusi dan menyiapkan beberapa data contoh. Pada sesi berikutnya, kami akan memakai data tersebut untuk melihat apakah pengguna bisa menemukan status permintaan tanpa perlu membuka halaman tambahan.`,
    "meeting",
  ],
  [
    "lokakarya",
    "Belajar lewat praktik",
    "Belajar",
    "2026-11-28",
    `Di sesi belajar pengembangan web, kami membuat prototipe halaman pendaftaran kegiatan. Saya mulai dengan menentukan informasi yang perlu diisi peserta, lalu membuat alur dari membuka formulir hingga menerima konfirmasi pendaftaran.

Saat mencoba prototipe satu sama lain, kami menemukan beberapa masalah kecil yang mudah terlewat. Salah satunya, pesan validasi muncul cukup jauh dari kolom yang perlu diperbaiki. Saya memindahkan pesan itu ke bawah kolom terkait dan mengubah teksnya supaya peserta tahu apa yang harus diisi. Sesi ini mengingatkan saya bahwa mencoba alur sebagai pengguna sering menemukan masalah yang luput saat membaca kode.`,
    "workshop",
  ],
  [
    "kolaborasi",
    "Rapat pengurus himpunan",
    "Komunitas",
    "2026-11-15",
    `Kami berkumpul untuk menyiapkan salah satu program kerja himpunan. Setiap divisi menyampaikan progresnya, mulai dari konfirmasi ruangan, susunan acara, hingga publikasi. Di tengah diskusi, kami menemukan bahwa jadwal publikasi bergantung pada kepastian ruangan, jadi kedua tim menyepakati kapan informasi itu harus tersedia.

Menjelang akhir rapat, kami menetapkan tiga tugas untuk minggu itu: mengonfirmasi ruangan, menyiapkan formulir pendaftaran, dan menyelesaikan materi publikasi. Saya ikut merapikan catatan rapat sebelum dibagikan ke grup pengurus, lengkap dengan nama penanggung jawab dan tenggat tiap tugas.`,
    "team",
  ],
  [
    "ruang-kerja",
    "Di balik layar proyek internal",
    "Pekerjaan",
    "2026-10-30",
    `Sebelum menyiapkan aplikasi untuk dipakai tim, saya melihat bagaimana pekerjaan dicatat sehari-hari. Beberapa informasi tersimpan di lembar kerja yang berbeda. Untuk mengecek sebuah permintaan, rekan satu tim perlu mencocokkan nomor referensi dan mencari pembaruan terakhir secara manual. Dari situ, saya menyiapkan satu halaman yang menampilkan status, penanggung jawab, dan riwayat perubahan.

Setelah versi awal siap, saya meminta dua rekan mencoba alurnya dengan data contoh. Mereka bisa menemukan riwayat permintaan, tetapi sempat ragu saat harus mengubah status. Saya mengganti label tombol agar lebih spesifik dan memindahkan riwayat ke dekat bagian status supaya keduanya bisa dilihat bersamaan.

Saya juga menulis panduan singkat yang mencakup cara membuat permintaan, mengubah status, dan memeriksa riwayat. Setelah itu, saya menyerahkan versi uji coba ke tim untuk dipakai pada beberapa skenario harian. Masukan dari uji coba itu menjadi dasar untuk menentukan perbaikan yang perlu dikerjakan sebelum aplikasi dipakai lebih luas.`,
    "studio",
  ],
] as const;

export const sampleActivities: Activity[] = samples.map(
  ([id, title, category, activity_date, description, image]) => ({
    id,
    title,
    category,
    activity_date,
    description,
    is_published: true,
    updated_at: "",
    photos: [
      {
        id: image,
        drive_file_id: "",
        filename: `${image}.jpg`,
        caption: title,
        is_public: true,
        sort_order: 0,
        url: `/photos/${image}.jpg`,
      },
    ],
  })
);