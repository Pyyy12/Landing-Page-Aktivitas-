"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { categories, formatDate, photoUrl, type Activity } from "../lib/model";
import { PhotoImage } from "./photo-image";

export function ActivityGrid({
  activities,
  demo,
}: {
  activities: Activity[];
  demo: boolean;
}) {
  const [category, setCategory] = useState("Semua");
  const filters = [
    "Semua",
    ...categories.filter((tag) => activities.some((item) => item.category === tag)),
  ];
  const visible = category === "Semua"
    ? activities
    : activities.filter((item) => item.category === category);

  if (!activities.length) {
    return <p className="empty-state">Belum ada aktivitas yang dipublikasikan.</p>;
  }

  return (
    <>
      <div className="archive-toolbar">
        <div className="filters" role="group" aria-label="Filter aktivitas">
          {filters.map((tag) => (
            <button
              key={tag}
              type="button"
              aria-pressed={category === tag}
              onClick={() => setCategory(tag)}
            >
              {tag}
            </button>
          ))}
        </div>

        <p className="archive-count" role="status">{visible.length} aktivitas</p>
      </div>

      <div className="activity-grid">
        {visible.map((entry) => {
          const cover = entry.photos[0];

          return (
            <article className="activity-card" key={entry.id}>
              <Link href={`/aktivitas/${entry.id}`} className="card-link">
                {cover && (
                  <div className="card-photo media-frame">
                    <PhotoImage src={photoUrl(cover)} alt="" />
                  </div>
                )}

                <div className="card-body">
                  <div className="card-meta">
                    <span>{entry.category}</span>
                    <time dateTime={entry.activity_date}>
                      {formatDate(entry.activity_date)}
                    </time>
                  </div>

                  <div className="card-title">
                    <h3>{entry.title}</h3>
                    <ArrowUpRight size={20} aria-hidden="true" />
                  </div>

                  {entry.description && <p>{entry.description}</p>}
                </div>
              </Link>

              {cover?.caption && cover.caption !== entry.title && (
                <p className="card-caption">{cover.caption}</p>
              )}

              {entry.photos.length > 1 && (
                <div className="card-gallery" role="group" aria-label={`Foto ${entry.title}`}>
                  {entry.photos.slice(1).map((photo, index) => (
                    <Link
                      key={photo.id}
                      href={`/aktivitas/${entry.id}#foto-${photo.id}`}
                      aria-label={photo.caption || `Foto ${index + 2}`}
                    >
                      <div className="media-frame">
                        <PhotoImage src={photoUrl(photo)} alt="" />
                      </div>
                      {photo.caption && <span>{photo.caption}</span>}
                    </Link>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </div>

      {demo && (
        <p className="sample-note">
          Foto dan catatan di atas adalah contoh untuk pratinjau.
        </p>
      )}
    </>
  );
}