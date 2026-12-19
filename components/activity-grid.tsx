"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { categories, photoUrl, type Activity } from "../lib/model";
import { categoryLabel, localizedDate, tr, type Language } from "../lib/language";
import styles from "../app/journal.module.css";
import { PhotoImage } from "./photo-image";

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
  const [playing, setPlaying] = useState(true);
  const track = useRef<HTMLDivElement>(null);

  const filters = categories.filter((tag) =>
    activities.some((item) => item.category === tag),
  );

  const visible =
    category === "all"
      ? activities
      : activities.filter((item) => item.category === category);

  const carousel = visible.length > 3;

  const move = useCallback((direction: -1 | 1) => {
    const element = track.current;
    if (!element || element.scrollWidth <= element.clientWidth) return;

    const first = element.children[0];
    const second = element.children[1];
    if (!first || !second) return;

    const step =
      second.getBoundingClientRect().left - first.getBoundingClientRect().left;
    const end = element.scrollWidth - element.clientWidth;
    const position = element.scrollLeft;

    const left =
      direction > 0 && position >= end - 2
        ? 0
        : direction < 0 && position <= 2
          ? end
          : Math.max(0, Math.min(end, position + direction * step));

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollTo({ left, behavior: reducedMotion ? "instant" : "smooth" });
  }, []);

  useEffect(() => {
    if (!carousel || !playing) return;

    const wide = window.matchMedia("(min-width: 960px)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    const timer = window.setInterval(() => {
      const element = track.current;
      if (!element || document.hidden || !wide.matches || reduced.matches) return;
      if (element.matches(":hover, :focus-within")) return;

      move(1);
    }, 5500);

    return () => window.clearInterval(timer);
  }, [carousel, category, playing, move]);

  if (!activities.length) {
    return (
      <p className="empty-state">
        {tr(
          language,
          "Belum ada aktivitas yang dipublikasikan.",
          "No activities have been published yet.",
        )}
      </p>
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
          <button
            type="button"
            aria-pressed={category === "all"}
            onClick={() => setCategory("all")}
          >
            {tr(language, "Semua", "All")}
          </button>

          {filters.map((tag) => (
            <button
              key={tag}
              type="button"
              aria-pressed={category === tag}
              onClick={() => setCategory(tag)}
            >
              {categoryLabel(tag, language)}
            </button>
          ))}
        </div>

        <div className={styles.archiveTools}>
          <p className="archive-count" role="status">
            {visible.length}{" "}
            {tr(language, "aktivitas", visible.length === 1 ? "activity" : "activities")}
          </p>

          {carousel && (
            <div
              className={styles.archiveControls}
              role="group"
              aria-label={tr(language, "Kontrol arsip", "Archive controls")}
            >
              <button
                type="button"
                onClick={() => move(-1)}
                aria-label={tr(language, "Aktivitas sebelumnya", "Previous activity")}
              >
                <ChevronLeft size={18} aria-hidden="true" />
              </button>

              <button
                className={styles.autoplay}
                type="button"
                onClick={() => setPlaying(!playing)}
                aria-label={
                  playing
                    ? tr(language, "Jeda geser otomatis", "Pause autoplay")
                    : tr(language, "Lanjutkan geser otomatis", "Resume autoplay")
                }
              >
                {playing ? (
                  <Pause size={16} aria-hidden="true" />
                ) : (
                  <Play size={16} aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() => move(1)}
                aria-label={tr(language, "Aktivitas berikutnya", "Next activity")}
              >
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>

      <div
        key={category}
        ref={track}
        className={`activity-grid ${carousel ? styles.archiveCarousel : ""}`}
      >
        {visible.map((entry) => {
          const cover = entry.photos[0];

          return (
            <article className={`activity-card ${styles.archiveItem}`} key={entry.id}>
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
                    <ArrowUpRight size={20} aria-hidden="true" />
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
                  aria-label={`${tr(language, "Foto", "Photos")} ${entry.title}`}
                >
                  {entry.photos.slice(1).map((photo, index) => (
                    <Link
                      key={photo.id}
                      href={`/aktivitas/${entry.id}#foto-${photo.id}`}
                      aria-label={
                        photo.caption || `${tr(language, "Foto", "Photo")} ${index + 2}`
                      }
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
          {tr(
            language,
            "Foto dan catatan di atas adalah contoh untuk pratinjau.",
            "These photos and notes are sample content.",
          )}
        </p>
      )}
    </>
  );
}