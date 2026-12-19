import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { ActivityGrid } from "../components/activity-grid";
import { PhotoImage } from "../components/photo-image";
import { PhotoRecap } from "../components/photo-recap";
import { Footer, Header } from "../components/site-chrome";
import { loadPublicActivities } from "../lib/activities";
import { categoryLabel, localizedDate, tr } from "../lib/language";
import { photoUrl } from "../lib/model";
import { englishDemo } from "../lib/sample-en";
import { getLanguage } from "./language-actions";
import styles from "./home.module.css";

export default async function Home() {
  const [language, result] = await Promise.all([
    getLanguage(),
    loadPublicActivities(),
  ]);

  const { demo, failed } = result;
  const activities =
    demo && language === "en"
      ? result.activities.map(englishDemo)
      : result.activities;

  const featured = activities.find((activity) => activity.photos.length > 0);
  const photo = featured?.photos[0];

  const recapPhotos = activities.flatMap((activity) =>
    activity.photos.map((picture) => ({
      id: `${activity.id}-${picture.id}`,
      src: photoUrl(picture),
      title: activity.title,
      caption: picture.caption,
    })),
  );

  return (
    <>
      <Header language={language} />

      <main className={`shell ${styles.home}`}>
        <section
          className={`${styles.hero} ${featured ? "" : styles.textOnly}`}
          aria-labelledby="home-heading"
        >
          <div className={styles.intro}>
            <p className={styles.name}>Zulfan Lutfiansyah</p>

            <h1 id="home-heading">
              {tr(language, "Catatan kerja", "Work notes")}{" "}
              <em>{tr(language, "& keseharian.", "& everyday life.")}</em>
            </h1>

            <p className={styles.description}>
              {tr(
                language,
                "Catatan saya sebagai full-stack developer, dari diskusi tim dan proyek internal sampai hal baru yang saya pelajari.",
                "My notes as a full-stack developer, from team discussions and internal projects to what I learn along the way.",
              )}
            </p>

            <div className={styles.actions}>
              <a href="#aktivitas" className={styles.primary}>
                {tr(language, "Jelajahi aktivitas", "Explore activities")}
                <ArrowDown size={17} aria-hidden="true" />
              </a>

              {recapPhotos.length > 0 && (
                <a href="#galeri" className={styles.secondary}>
                  {tr(language, "Lihat galeri", "View gallery")}
                </a>
              )}
            </div>
          </div>

          {featured && photo && (
            <Link href={`/aktivitas/${featured.id}`} className={styles.feature}>
              <div className={styles.featureImage}>
                <PhotoImage
                  src={photoUrl(photo)}
                  alt={photo.caption === featured.title ? "" : photo.caption}
                  eager
                />
              </div>

              <div className={styles.featureBody}>
                <div>
                  <p className={styles.meta}>
                    <span>
                      {demo
                        ? tr(language, "Contoh aktivitas", "Sample activity")
                        : categoryLabel(featured.category, language)}
                    </span>

                    <time dateTime={featured.activity_date}>
                      {localizedDate(featured.activity_date, language)}
                    </time>
                  </p>

                  <h2>{featured.title}</h2>

                  <span className={styles.detailLabel}>
                    {tr(language, "Baca catatan", "Read notes")}
                  </span>
                </div>

                <span className={styles.arrow} aria-hidden="true">
                  <ArrowUpRight size={21} />
                </span>
              </div>
            </Link>
          )}
        </section>

        <div id="galeri" className={styles.gallery}>
          {recapPhotos.length > 0 ? (
            <PhotoRecap photos={recapPhotos} language={language} />
          ) : (
            <section className="empty-state" aria-labelledby="gallery-title">
              <h2 id="gallery-title">
                {tr(language, "Galeri foto", "Photo gallery")}
              </h2>

              <p>
                {failed
                  ? tr(
                      language,
                      "Galeri sedang tidak dapat dimuat.",
                      "The gallery is unavailable.",
                    )
                  : tr(
                      language,
                      "Belum ada foto yang dipublikasikan.",
                      "No photos have been published yet.",
                    )}
              </p>
            </section>
          )}
        </div>

        <section
          id="aktivitas"
          className={styles.archive}
          aria-labelledby="activity-heading"
        >
          <div className="section-heading">
            <h2 id="activity-heading">
              {tr(language, "Arsip aktivitas", "Activity archive")}
            </h2>

            <p>
              {tr(
                language,
                "Pilih kategori untuk menemukan catatan yang ingin kamu baca.",
                "Choose a category to find the notes you want to read.",
              )}
            </p>
          </div>

          {failed ? (
            <p className="empty-state" role="status">
              {tr(
                language,
                "Aktivitas sedang tidak dapat dimuat. Coba muat ulang halaman.",
                "Activities are unavailable. Try refreshing the page.",
              )}
            </p>
          ) : (
            <ActivityGrid activities={activities} demo={demo} language={language} />
          )}
        </section>

        <section
          id="tentang"
          className={styles.about}
          aria-labelledby="about-heading"
        >
          <h2 id="about-heading">
            {tr(language, "Tentang saya", "About me")}
          </h2>

          <div>
            <p>
              {tr(
                language,
                "Saya bekerja sebagai full-stack developer di PT Gemala Kempa Daya. Saya mengembangkan aplikasi internal dengan Laravel dan Python serta bekerja dengan PostgreSQL dan Oracle.",
                "I am a full-stack developer at PT Gemala Kempa Daya. I build internal applications with Laravel and Python and work with PostgreSQL and Oracle.",
              )}
            </p>

            <a href="https://zulfanlutfi.cv/" target="_blank" rel="noreferrer">
              {tr(language, "Lihat portofolio saya", "View my portfolio")}
              <ArrowUpRight size={17} aria-hidden="true" />
            </a>
          </div>
        </section>
      </main>

      <Footer language={language} />
    </>
  );
}