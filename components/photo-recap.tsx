"use client";

import { useRef, useState } from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { tr, type Language } from "../lib/language";
import { PhotoImage } from "./photo-image";

type RecapPhoto = {
  id: string;
  src: string;
  title: string;
  caption: string;
};

type PhotoRecapProps = {
  photos: RecapPhoto[];
  language?: Language;
};

export function PhotoRecap({
  photos,
  language = "id",
}: PhotoRecapProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const galleryButton = useRef<HTMLButtonElement>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [zoomed, setZoomed] = useState(false);

  if (photos.length === 0) return null;

  const looping = photos.length > 1;
  const stripLength = looping
    ? Math.ceil(6 / photos.length) * photos.length
    : 1;

  const strip = Array.from({ length: stripLength }, (_, index) => {
    const photoIndex = index % photos.length;
    return { photo: photos[photoIndex], photoIndex };
  });

  const current = selected === null ? null : photos[selected];

  function openPhoto(index: number) {
    setSelected(index);
    setZoomed(false);
    dialog.current?.showModal();
  }

  function changePhoto(direction: number) {
    setSelected((index) =>
      index === null
        ? null
        : (index + direction + photos.length) % photos.length
    );
    setZoomed(false);
  }

  return (
    <section className="photo-recap" aria-labelledby="rekap-title">
      <div className="recap-heading">
        <div className="section-heading">
          <h2 id="rekap-title">
            {tr(language, "Rekap foto", "Photo highlights")}
          </h2>

          <p>
            {tr(
              language,
              "Pilih foto untuk melihatnya lebih dekat.",
              "Select a photo for a closer look."
            )}
          </p>
        </div>

        <button
          ref={galleryButton}
          type="button"
          className="recap-open"
          onClick={() => openPhoto(0)}
        >
          {tr(language, "Buka galeri", "Open gallery")}
          <ArrowUpRight size={17} aria-hidden="true" />
        </button>
      </div>

      <div
        className={`recap-window${looping ? " is-looping" : ""}`}
        aria-hidden="true"
      >
        <div
          className="recap-marquee"
          style={
            looping ? { animationDuration: `${stripLength * 5.6}s` } : undefined
          }
        >
          {Array.from({ length: looping ? 2 : 1 }, (_, copy) => (
            <div className="recap-strip" key={copy}>
              {strip.map(({ photo, photoIndex }, index) => (
                <div
                  className="recap-tile"
                  key={`${photo.id}-${index}`}
                  onClick={() => openPhoto(photoIndex)}
                >
                  <div className="media-frame">
                    <PhotoImage src={photo.src} alt="" />
                  </div>

                  <div className="recap-tile-caption">
                    <span>{photo.caption || photo.title}</span>
                    <Maximize2 size={16} aria-hidden="true" />
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      <dialog
        ref={dialog}
        className="recap-dialog"
        aria-labelledby="rekap-dialog-title"
        onClose={() => {
          setSelected(null);
          setZoomed(false);
          galleryButton.current?.focus({ preventScroll: true });
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            dialog.current?.close();
          }
        }}
        onKeyDown={(event) => {
          if (zoomed || !looping) return;

          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            changePhoto(event.key === "ArrowLeft" ? -1 : 1);
          }
        }}
      >
        <div className="recap-dialog-content">
          <header className="recap-dialog-header">
            <h3 id="rekap-dialog-title">{current?.title}</h3>

            <div className="recap-controls">
              <button
                type="button"
                aria-label={
                  zoomed
                    ? tr(language, "Kembalikan ukuran foto", "Reset zoom")
                    : tr(language, "Perbesar foto", "Zoom in")
                }
                onClick={() => setZoomed((value) => !value)}
              >
                {zoomed ? <ZoomOut size={19} /> : <ZoomIn size={19} />}
              </button>

              <button
                type="button"
                aria-label={tr(language, "Tutup foto", "Close photo")}
                autoFocus
                onClick={() => dialog.current?.close()}
              >
                <X size={20} />
              </button>
            </div>
          </header>

          {current && (
            <>
              <div
                key={current.id}
                className={`recap-stage${zoomed ? " is-zoomed" : ""}`}
                tabIndex={zoomed ? 0 : undefined}
                role="region"
                aria-label={tr(language, "Tampilan foto", "Photo viewer")}
              >
                <PhotoImage
                  src={current.src}
                  alt={current.caption || current.title}
                  eager
                />
              </div>

              <footer className="recap-dialog-footer">
                {current.caption && current.caption !== current.title && (
                  <p>{current.caption}</p>
                )}

                <div className="recap-controls">
                  {looping && (
                    <button
                      type="button"
                      aria-label={tr(language, "Foto sebelumnya", "Previous photo")}
                      onClick={() => changePhoto(-1)}
                    >
                      <ChevronLeft size={20} />
                    </button>
                  )}

                  <span role="status">{(selected ?? 0) + 1} / {photos.length}</span>

                  {looping && (
                    <button
                      type="button"
                      aria-label={tr(language, "Foto berikutnya", "Next photo")}
                      onClick={() => changePhoto(1)}
                    >
                      <ChevronRight size={20} />
                    </button>
                  )}
                </div>
              </footer>
            </>
          )}
        </div>
      </dialog>
    </section>
  );
}