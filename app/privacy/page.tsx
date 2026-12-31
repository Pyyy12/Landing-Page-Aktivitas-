import type { Metadata } from "next";
import Link from "next/link";
import styles from "./privacy.module.css";

export const metadata: Metadata = {
  title: "Kebijakan Privasi | Jurnal Aktivitas",
  description: "Cara Jurnal Aktivitas menggunakan Google Drive dan data foto.",
};

export default function PrivacyPage() {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link href="/" className={styles.backLink}>
          <span aria-hidden="true">←</span>
          Kembali ke beranda
        </Link>

        <h1 className={styles.title}>Kebijakan Privasi</h1>

        <p className={styles.intro}>
          Jurnal Aktivitas adalah situs pribadi yang menampilkan catatan dan
          foto kegiatan Zulfan Lutfiansyah. Kebijakan ini menjelaskan cara
          situs menggunakan Google Drive dan mengelola data foto.
        </p>
      </header>

      <div className={styles.layout}>
        <nav className={styles.toc} aria-labelledby="privacy-toc-title">
          <h2 id="privacy-toc-title" className={styles.tocTitle}>
            Daftar isi
          </h2>

          <ul className={styles.tocList}>
            <li>
              <a href="#akses-google-drive">Akses Google Drive</a>
            </li>
            <li>
              <a href="#penyimpanan-dan-publikasi">
                Penyimpanan dan publikasi foto
              </a>
            </li>
            <li>
              <a href="#penghapusan-dan-akses">
                Penghapusan dan pencabutan akses
              </a>
            </li>
            <li>
              <a href="#kontak">Kontak</a>
            </li>
          </ul>
        </nav>

        <div className={styles.content}>
          <section id="akses-google-drive" className={styles.section}>
            <h2 className={styles.sectionTitle}>Akses Google Drive</h2>

            <p>
              Pengelola memberi izin melalui Google OAuth agar server situs
              dapat mengakses folder Google Drive yang digunakan untuk jurnal.
              Akses ini digunakan untuk memilih, mengunggah, membaca, dan
              mengelola foto aktivitas. Pengunjung tidak perlu masuk dengan
              akun Google untuk melihat foto yang dipublikasikan.
            </p>
          </section>

          <section id="penyimpanan-dan-publikasi" className={styles.section}>
            <h2 className={styles.sectionTitle}>
              Penyimpanan dan publikasi foto
            </h2>

            <p>
              File foto disimpan di Google Drive. Supabase menyimpan data
              aktivitas dan informasi foto, seperti referensi file, nama
              file, keterangan, dan status publikasi. Foto yang ditandai
              untuk ditampilkan pada aktivitas yang sudah tayang dapat
              dilihat oleh pengunjung situs.
            </p>
          </section>

          <section id="penghapusan-dan-akses" className={styles.section}>
            <h2 className={styles.sectionTitle}>
              Penghapusan dan pencabutan akses
            </h2>

            <p>
              Pengelola dapat menarik foto dari tampilan publik atau
              menghapusnya melalui dashboard. Pemilik akun Google Drive
              juga dapat mencabut izin aplikasi melalui pengaturan Akun
              Google.
            </p>
          </section>

          <section id="kontak" className={styles.section}>
            <h2 className={styles.sectionTitle}>Kontak</h2>

            <p>
              Untuk pertanyaan tentang privasi atau permintaan penghapusan
              foto, hubungi{" "}
              <a
                href="mailto:zulfanlutfiansyah257@gmail.com"
                className={styles.emailLink}
              >
                zulfanlutfiansyah257@gmail.com
              </a>
              .
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}