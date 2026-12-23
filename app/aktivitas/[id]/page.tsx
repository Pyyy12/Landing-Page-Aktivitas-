import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Header, Footer } from "../../../components/site-chrome";
import { MotionLink } from "../../../components/page-motion";
import { PhotoImage } from "../../../components/photo-image";
import { loadPublicActivities } from "../../../lib/activities";
import { categoryLabel, localizedDate, tr } from "../../../lib/language";
import { photoUrl } from "../../../lib/model";
import { englishDemo } from "../../../lib/sample-en";
import { getLanguage } from "../../language-actions";
import styles from "./activity-detail.module.css";

export default async function ActivityDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [language, { activities, demo, failed }] = await Promise.all([
    getLanguage(),
    loadPublicActivities(id),
  ]);

  const entry = activities[0];
  const activity =
    entry && demo && language === "en" ? englishDemo(entry) : entry;

  if (!activity && !failed) notFound();

  const paragraphs =
    activity?.description
      .split(/\r?\n(?:[ \t]*\r?\n)+/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean) ?? [];

  const [cover, ...gallery] = activity?.photos ?? [];
  const hasStory = paragraphs.length > 0;

  return (
    <>
      <Header language={language} />

      <main className={`shell ${styles.page}`}>
        <nav
          className={styles.archiveNav}
          aria-label={tr(language, "Navigasi aktivitas", "Activity navigation")}
        >
          <MotionLink
            href="/#aktivitas"
            className={styles.backLink}
            aria-label={tr(
              language,
              "Kembali ke arsip aktivitas",
              "Back to the activity archive",
            )}
          >
            <span className={styles.backIcon} aria-hidden="true">
              <ArrowLeft size={17} />
            </span>
            <span className={styles.backLabel}>
              {tr(language, "Arsip aktivitas", "Activity archive")}
            </span>
          </MotionLink>
        </nav>

        {activity ? (
          <article>
            <div className={cover ? styles.feature : styles.textOnly}>
              <header className={styles.heading}>
                <div className={styles.meta}>
                  <span className={styles.category}>
                    {categoryLabel(activity.category, language)}
                  </span>
                  <time dateTime={activity.activity_date}>
                    {localizedDate(activity.activity_date, language)}
                  </time>
                </div>
                <h1>{activity.title}</h1>
              </header>

              {cover && (
                <figure
                  id={`foto-${cover.id}`}
                  className={`${styles.figure} ${styles.cover}`}
                >
                  <PhotoImage
                    src={photoUrl(cover)}
                    alt={cover.caption || activity.title}
                    eager
                  />
                  {cover.caption && <figcaption>{cover.caption}</figcaption>}
                </figure>
              )}

              {hasStory && (
                <section className={styles.story} aria-labelledby="story-heading">
                  <h2 id="story-heading">
                    {tr(language, "Catatan kegiatan", "Activity notes")}
                  </h2>
                  <div className={styles.prose}>
                    {paragraphs.map((paragraph, index) => (
                      <p key={index}>{paragraph}</p>
                    ))}
                  </div>
                </section>
              )}
            </div>

            {gallery.length > 0 && (
              <section className={styles.gallery} aria-labelledby="gallery-heading">
                <h2 id="gallery-heading">
                  {tr(language, "Foto lainnya", "More photos")}
                </h2>

                <div className={styles.galleryGrid}>
                  {gallery.map((photo) => (
                    <figure
                      key={photo.id}
                      id={`foto-${photo.id}`}
                      className={styles.figure}
                    >
                      <PhotoImage
                        src={photoUrl(photo)}
                        alt={photo.caption || activity.title}
                        eager={false}
                      />
                      {photo.caption && <figcaption>{photo.caption}</figcaption>}
                    </figure>
                  ))}
                </div>
              </section>
            )}

            {demo && (
              <p className={styles.note}>
                {tr(
                  language,
                  "Foto dan catatan ini adalah contoh untuk pratinjau.",
                  "These photos and notes are sample content.",
                )}
              </p>
            )}
          </article>
        ) : (
          <p className={styles.error} role="status">
            {tr(
              language,
              "Aktivitas sedang tidak dapat dimuat. Coba muat ulang halaman.",
              "The activity is unavailable. Try refreshing the page.",
            )}
          </p>
        )}
      </main>

      <Footer language={language} />
    </>
  );
}