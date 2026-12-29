import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Kebijakan Privasi | Jurnal Aktivitas",
  description: "Cara Jurnal Aktivitas menggunakan Google Drive dan data foto.",
};

export default function PrivacyPage() {
  return (
    <main
      className="shell"
      style={{ maxWidth: "48rem", paddingBlock: "3rem", lineHeight: 1.7 }}
    >
      <Link href="/">← Kembali ke beranda</Link>

      <h1>Kebijakan Privasi</h1>

      <p>
        Jurnal Aktivitas adalah situs pribadi yang menampilkan catatan dan foto
        kegiatan Zulfan Lutfiansyah. Kebijakan ini menjelaskan cara situs
        menggunakan Google Drive dan mengelola data foto.
      </p>

      <h2>Akses Google Drive</h2>
      <p>
        Pengelola memberi izin melalui Google OAuth agar server situs dapat
        mengakses folder Google Drive yang digunakan untuk jurnal. Akses ini
        digunakan untuk memilih, mengunggah, membaca, dan mengelola foto
        aktivitas. Pengunjung tidak perlu masuk dengan akun Google untuk
        melihat foto yang dipublikasikan.
      </p>

      <h2>Penyimpanan dan publikasi foto</h2>
      <p>
        File foto disimpan di Google Drive. Supabase menyimpan data aktivitas
        dan informasi foto, seperti referensi file, nama file, keterangan, dan
        status publikasi. Foto yang ditandai untuk ditampilkan pada aktivitas
        yang sudah tayang dapat dilihat oleh pengunjung situs.
      </p>

      <h2>Penghapusan dan pencabutan akses</h2>
      <p>
        Pengelola dapat menarik foto dari tampilan publik atau menghapusnya
        melalui dashboard. Pemilik akun Google Drive juga dapat mencabut izin
        aplikasi melalui pengaturan Akun Google.
      </p>

      <h2>Kontak</h2>
      <p>
        Untuk pertanyaan tentang privasi atau permintaan penghapusan foto,
        hubungi{" "}
        <a href="mailto:zulfanlutfiansyah257@gmail.com">
          zulfanlutfiansyah257@gmail.com
        </a>
        .
      </p>
    </main>
  );
}