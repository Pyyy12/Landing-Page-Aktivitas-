import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Header, Footer } from "../../../components/site-chrome";
import { PhotoImage } from "../../../components/photo-image";
import { loadPublicActivities } from "../../../lib/activities";
import { formatDate, photoUrl } from "../../../lib/model";

export default async function ActivityDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { activities, demo, failed } = await loadPublicActivities(id);
  const activity = activities[0];

  if (!activity && !failed) notFound();

  const paragraphs = activity?.description
    .split(/\r?\n(?:[ \t]*\r?\n)+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean) ?? [];

  return (
    <>
      <Header />

      <main className="shell detail">
        <Link href="/#aktivitas" className="back-link">
          <ArrowLeft size={17} aria-hidden="true" />
          Semua aktivitas
        </Link>

        {activity ? (
          <>
            <header className="detail-heading">
              <div className="card-meta">
                <span>{activity.category}</span>

                <time dateTime={activity.activity_date}>
                  {formatDate(activity.activity_date)}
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
                <h2 id="story-heading">Catatan kegiatan</h2>

                {paragraphs.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </section>
            )}

            {demo && (
              <p className="sample-note">
                Foto dan catatan ini adalah contoh untuk pratinjau.
              </p>
            )}
          </>
        ) : (
          <p className="empty-state" role="status">
            Aktivitas sedang tidak dapat dimuat. Coba muat ulang halaman.
          </p>
        )}
      </main>

      <Footer />
    </>
  );
}