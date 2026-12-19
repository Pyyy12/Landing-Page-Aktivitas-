"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
} from "lucide-react";
import { categories, photoUrl, type Activity } from "../lib/model";
import { categoryLabel, localizedDate, tr, type Language } from "../lib/language";
import { PhotoImage } from "./photo-image";

function moveCards(track: HTMLDivElement, direction: -1 | 1) {
  const [first, second] = Array.from(track.children) as HTMLElement[];
  if (!first || !second) return;

  const limit = track.scrollWidth - track.clientWidth;
  if (limit <= 1) return;

  const step = second.offsetLeft - first.offsetLeft;
  const atEdge = direction > 0
    ? track.scrollLeft >= limit - 2
    : track.scrollLeft <= 2;

  const left = atEdge
    ? (direction > 0 ? 0 : limit)
    : Math.max(0, Math.min(limit, track.scrollLeft + step * direction));

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  track.scrollTo({ left, behavior: reducedMotion ? "instant" : "smooth" });
}

export function ActivityGrid({
  activities,
  demo,
  language = "id",
}: {
  activities: Activity[];
  demo: boolean;
  language?: Language;
}) {
  const [category, setCategory] = useState<Activity["category"] | "all">("all");
  const [paused, setPaused] = useState(false);
  const track = useRef<HTMLDivElement>(null);

  const tags = [
    "all",
    ...categories.filter((tag) => activities.some((activity) => activity.category === tag)),
  ] as const;

  const activeCategory = tags.some((tag) => tag === category) ? category : "all";
  const visible = activeCategory === "all"
    ? activities
    : activities.filter((activity) => activity.category === activeCategory);

  const showCarousel = visible.length > 3;

  useEffect(() => {
    if (!showCarousel || paused) return;

    const desktop = window.matchMedia(
      "(min-width: 960px) and (prefers-reduced-motion: no-preference)",
    );

    const timer = window.setInterval(() => {
      const rail = track.current;

      if (
        !desktop.matches ||
        document.hidden ||
        !rail ||
        rail.matches(":hover, :focus-within")
      ) return;

      const { top, bottom } = rail.getBoundingClientRect();

      if (bottom > 0 && top < window.innerHeight) {
        moveCards(rail, 1);
      }
    }, 4500);

    return () => window.clearInterval(timer);
  }, [activeCategory, paused, showCarousel]);

  if (activities.length === 0) {
    return (
      <div className="empty-state">
        {tr(language, "Belum ada aktivitas yang dipublikasikan.", "No activities have been published yet.")}
      </div>
    );
  }

  return (
    <>
      <div className="archive-toolbar">
        <div
          className="filters"
          role="group"
          aria-label={tr(language, "Filter aktivitas", "Filter activities")}
        >
          {tags.map((tag) => (
            <button
              type="button"
              key={tag}
              aria-pressed={activeCategory === tag}
              onClick={() => setCategory(tag)}
            >
              {tag === "all" ? tr(language, "Semua", "All") : categoryLabel(tag, language)}
            </button>
          ))}
        </div>

        <div className="archive-actions">
          <p className="archive-count" role="status">
            {visible.length} {tr(language, "aktivitas", visible.length === 1 ? "activity" : "activities")}
          </p>

          {showCarousel && (
            <div
              className="archive-controls"
              role="group"
              aria-label={tr(language, "Kontrol arsip", "Archive controls")}
            >
              <button
                type="button"
                aria-label={tr(language, "Aktivitas sebelumnya", "Previous activities")}
                onClick={() => { if (track.current) moveCards(track.current, -1); }}
              >
                <ChevronLeft size={18} aria-hidden="true" />
              </button>

              <button
                type="button"
                className="archive-autoplay"
                aria-label={paused
                  ? tr(language, "Mulai geser otomatis", "Start automatic scrolling")
                  : tr(language, "Jeda geser otomatis", "Pause automatic scrolling")}
                onClick={() => setPaused(!paused)}
              >
                {paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
              </button>

              <button
                type="button"
                aria-label={tr(language, "Aktivitas berikutnya", "Next activities")}
                onClick={() => { if (track.current) moveCards(track.current, 1); }}
              >
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>

      <div
        ref={track}
        key={activeCategory}
        className={`activity-grid filter-enter${showCarousel ? " archive-carousel" : ""}`}
      >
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
                    <span>{categoryLabel(entry.category, language)}</span>
                    <time dateTime={entry.activity_date}>
                      {localizedDate(entry.activity_date, language)}
                    </time>
                  </div>

                  <div className="card-title">
                    <h3>{entry.title}</h3>
                    <ArrowUpRight size={20} strokeWidth={1.65} aria-hidden="true" />
                  </div>

                  {entry.description && <p>{entry.description}</p>}
                </div>
              </Link>

              {cover?.caption && cover.caption !== entry.title && (
                <p className="card-caption">{cover.caption}</p>
              )}

              {entry.photos.length > 1 && (
                <div
                  className="card-gallery"
                  role="group"
                  aria-label={`${tr(language, "Foto", "Photos")}: ${entry.title}`}
                >
                  {entry.photos.slice(1).map((photo, index) => (
                    <Link
                      key={photo.id}
                      href={`/aktivitas/${entry.id}#foto-${photo.id}`}
                      aria-label={photo.caption || `${tr(language, "Foto", "Photo")} ${index + 2}`}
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
          {tr(language, "Foto dan catatan di atas adalah contoh untuk pratinjau.", "These photographs and notes are for demonstration.")}
        </p>
      )}
    </>
  );
}