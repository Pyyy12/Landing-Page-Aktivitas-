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
import styles from "./journal.module.css";
import { getLanguage } from "./language-actions";

export default async function Home() {
  const [language, { activities: originalActivities, demo, failed }] =
    await Promise.all([getLanguage(), loadPublicActivities()]);

  const activities =
    demo && language === "en"
      ? originalActivities.map(englishDemo)
      : originalActivities;

  const featured = activities.find((activity) => activity.photos.length > 0);
  const featuredPhoto = featured?.photos[0];

  const recapPhotos = activities.flatMap((activity) =>
    activity.photos.map((photo) => ({
      id: `${activity.id}-${photo.id}`,
      src: photoUrl(photo),
      title: activity.title,
      caption: photo.caption,
    })),
  );

  return (
    <>
      <Header language={language} />

      <main className={`shell ${styles.home}`}>
        <section
          className={`hero${featuredPhoto ? "" : " hero-text-only"}`}
          aria-labelledby="home-heading"
        >
          <div className="hero-copy">
            <p className="overline">
              <span aria-hidden="true" /> Zulfan Lutfiansyah
            </p>

            <h1 id="home-heading">
              {tr(language, "Catatan kerja", "Work notes")}
              <br />
              <em>{tr(language, "& keseharian.", "& everyday life.")}</em>
            </h1>

            <p className="hero-description">
              {tr(
                language,
                "Saya mencatat keseharian sebagai FullStack Developer, mulai dari diskusi tim dan pengerjaan aplikasi internal hingga hal baru yang saya pelajari.",
                "I write about my day-to-day work as a FullStack Developer, from team discussions and internal applications to what I learn along the way.",
              )}
            </p>

            <div className={styles.actions}>
              <a href="#aktivitas" className="primary-button hero-button">
                {tr(language, "Jelajahi arsip", "Explore archive")}
                <ArrowDown size={16} aria-hidden="true" />
              </a>

              <a href="#galeri" className="secondary-button">
                {tr(language, "Lihat galeri", "View gallery")}
              </a>
            </div>
          </div>

          {featured && featuredPhoto && (
            <article className="hero-figure">
              <Link href={`/aktivitas/${featured.id}`} className="hero-link">
                <div className="hero-image media-frame">
                  <PhotoImage
                    src={photoUrl(featuredPhoto)}
                    alt={
                      featuredPhoto.caption === featured.title
                        ? ""
                        : featuredPhoto.caption
                    }
                    eager
                  />
                </div>

                <div className="feature-caption">
                  <div>
                    <div className="card-meta">
                      <span>
                        {demo
                          ? tr(language, "Contoh aktivitas", "Sample activity")
                          : categoryLabel(featured.category, language)}
                      </span>

                      <time dateTime={featured.activity_date}>
                        {localizedDate(featured.activity_date, language)}
                      </time>
                    </div>

                    <h2>{featured.title}</h2>
                  </div>

                  <span className="feature-arrow" aria-hidden="true">
                    <ArrowUpRight size={21} />
                  </span>
                </div>
              </Link>
            </article>
          )}
        </section>

        <section
          id="aktivitas"
          className="activity-section"
          aria-labelledby="activity-heading"
        >
          <div className="section-heading">
            <h2 id="activity-heading">
              {tr(language, "Arsip aktivitas", "Activity archive")}
            </h2>

            <p>
              {tr(
                language,
                "Foto dan catatan dari kegiatan kerja, sesi belajar, serta kegiatan komunitas dan himpunan.",
                "Photos and notes from work, learning sessions, and community activities.",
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
            <ActivityGrid
              activities={activities}
              demo={demo}
              language={language}
            />
          )}
        </section>

        <div id="galeri" className={styles.gallery}>
          {recapPhotos.length ? (
            <PhotoRecap photos={recapPhotos} language={language} />
          ) : (
            <section className="empty-state" aria-labelledby="gallery-heading">
              <h2 id="gallery-heading">
                {tr(language, "Galeri foto", "Photo gallery")}
              </h2>

              <p>
                {tr(
                  language,
                  "Belum ada foto yang bisa ditampilkan.",
                  "No photos are available to display.",
                )}
              </p>
            </section>
          )}
        </div>

        <section id="tentang" className="about" aria-labelledby="about-heading">
          <h2 id="about-heading">
            {tr(language, "Tentang saya", "About me")}
          </h2>

          <div>
            <p>
              {tr(
                language,
                "Saya bekerja sebagai FullStack Developer di PT Gemala Kempa Daya. Sehari-hari saya mengembangkan aplikasi internal dengan Laravel dan Python serta bekerja dengan database PostgreSQL dan Oracle.",
                "I work as a FullStack Developer at PT Gemala Kempa Daya. I build internal applications with Laravel and Python and work with PostgreSQL and Oracle.",
              )}
            </p>

            <a
              href="https://zulfanlutfi.cv/"
              target="_blank"
              rel="noreferrer"
            >
              {tr(language, "Lihat portofolio saya", "View my portfolio")}
              <ArrowUpRight size={18} aria-hidden="true" />
            </a>
          </div>
        </section>
      </main>

      <div className="shell" style={{ paddingBlock: "1rem" }}>
        <Link href="/privacy">
          {tr(language, "Kebijakan Privasi", "Privacy Policy")}
        </Link>
      </div>

      <Footer language={language} />
    </>
  );
}