import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Header, Footer } from "../../../components/site-chrome";
import { PhotoImage } from "../../../components/photo-image";
import { loadPublicActivities } from "../../../lib/activities";
import { categoryLabel, localizedDate, tr } from "../../../lib/language";
import { photoUrl } from "../../../lib/model";
import { englishDemo } from "../../../lib/sample-en";
import { getLanguage } from "../../language-actions";
import styles from "../../journal.module.css";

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
  const activity = entry && demo && language === "en" ? englishDemo(entry) : entry;

  if (!activity && !failed) notFound();

  const paragraphs = activity?.description
    .split(/\r?\n(?:[ \t]*\r?\n)+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean) ?? [];

  return (
    <>
      <Header language={language} />

      <main className={`shell detail ${styles.detail}`}>
        <Link href="/#aktivitas" className="back-link">
          <ArrowLeft size={17} aria-hidden="true" />
          {tr(language, "Kembali ke arsip", "Back to archive")}
        </Link>

        {activity ? (
          <>
            <header className="detail-heading">
              <div className="card-meta">
                <span>{categoryLabel(activity.category, language)}</span>

                <time dateTime={activity.activity_date}>
                  {localizedDate(activity.activity_date, language)}
                </time>
              </div>

              <h1>{activity.title}</h1>
            </header>

            {activity.photos.length > 0 && (
              <div className="detail-photos">
                {activity.photos.map((photo, index) => (
                  <figure key={photo.id} id={`foto-${photo.id}`}>
                    <div className="media-frame">
                      <PhotoImage
                        src={photoUrl(photo)}
                        alt={photo.caption || activity.title}
                        eager={index === 0}
                      />
                    </div>

                    {photo.caption && <figcaption>{photo.caption}</figcaption>}
                  </figure>
                ))}
              </div>
            )}

            {paragraphs.length > 0 && (
              <section className="activity-story" aria-labelledby="story-heading">
                <h2 id="story-heading">
                  {tr(language, "Catatan kegiatan", "Activity notes")}
                </h2>

                {paragraphs.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </section>
            )}

            {demo && (
              <p className="sample-note">
                {tr(
                  language,
                  "Foto dan catatan ini adalah contoh untuk pratinjau.",
                  "These photos and notes are sample content.",
                )}
              </p>
            )}
          </>
        ) : (
          <p className="empty-state" role="status">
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