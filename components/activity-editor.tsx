"use client";

import { useActionState, useRef, useState, type ChangeEvent } from "react";
import { FolderOpen, ImagePlus, ArrowUp, Trash2, X } from "lucide-react";
import { deleteActivity, saveActivity, type FormResult } from "../app/actions";
import {
  categories,
  maxPhotos,
  maxUploadBytes,
  supportedImages,
  type Activity,
  type DriveImage,
  type Photo,
} from "../lib/model";
import { ActionProgress } from "./action-progress";
import { PhotoImage } from "./photo-image";

function fromDrive(image: DriveImage): Photo {
  return {
    id: "",
    drive_file_id: image.id,
    filename: image.name,
    caption: "",
    is_public: false,
    sort_order: 0,
  };
}

function imageRoute(photo: Photo) {
  return photo.id ? `/api/photos/${photo.id}` : `/api/admin/drive?photo=${photo.drive_file_id}`;
}

type EditorProps = {
  activity?: Activity;
  today: string;
  justCreated?: boolean;
};

export function ActivityEditor({ activity, today, justCreated }: EditorProps) {
  const [state, action, pending] = useActionState(saveActivity, {});
  const success = state.success ||
    (justCreated && !state.error ? "Aktivitas berhasil disimpan." : undefined);

  return (
    <>
      <ActionProgress
        pending={pending}
        title="Menyimpan aktivitas…"
        description="Perubahanmu sedang disimpan. Tunggu sebentar."
      />

      {!activity?.deletion_pending && (
        <ActivityEditorForm
          key={activity?.updated_at ?? "draft"}
          activity={activity}
          today={today}
          action={action}
          pending={pending}
          state={state}
          success={success}
        />
      )}
      {activity && <DeleteActivityForm activity={activity} saving={pending} />}
    </>
  );
}

function DeleteActivityForm({ activity, saving }: { activity: Activity; saving: boolean }) {
  const [state, action, pending] = useActionState(deleteActivity, {});
  const dialog = useRef<HTMLDialogElement>(null);
  const retry = activity.deletion_pending;

  return (
    <div className="editor-submit editor-delete">
      <button
        className="secondary-button"
        type="button"
        aria-haspopup="dialog"
        disabled={pending || saving}
        onClick={() => dialog.current?.showModal()}
      >
        <Trash2 size={16} aria-hidden="true" />
        {retry ? "Ulangi penghapusan" : "Hapus aktivitas"}
      </button>

      <dialog
        ref={dialog}
        className="delete-dialog"
        aria-labelledby="delete-dialog-title"
        aria-describedby="delete-dialog-description"
        onCancel={(event) => {
          if (pending) event.preventDefault();
        }}
      >
        <form action={action} className="delete-dialog-form">
          <input type="hidden" name="id" value={activity.id} />
          <input type="hidden" name="version" value={activity.updated_at} />

          <span className="delete-dialog-icon" aria-hidden="true">
            <Trash2 size={22} />
          </span>

          <h3 id="delete-dialog-title">
            {retry ? "Lanjutkan penghapusan?" : "Hapus aktivitas ini?"}
          </h3>

          <div id="delete-dialog-description" className="delete-dialog-description">
            <p>
              <strong>“{activity.title}”</strong>
              {retry
                ? " sudah disembunyikan dari situs."
                : " akan dihapus dari daftar aktivitas dan situs."}
            </p>
            <p>Foto yang hanya digunakan di aktivitas ini akan dipindahkan ke Sampah Google Drive.</p>
          </div>

          {!pending && state.error && (
            <p className="notice error" role="alert">{state.error}</p>
          )}

          {pending && (
            <p className="visually-hidden" role="status">Aktivitas sedang dihapus.</p>
          )}

          <div className="delete-dialog-actions">
            <button
              type="button"
              className="secondary-button"
              autoFocus
              disabled={pending}
              onClick={() => dialog.current?.close()}
            >
              Batal
            </button>
            <button type="submit" className="primary-button" disabled={pending || saving}>
              {pending ? "Menghapus…" : retry ? "Lanjutkan hapus" : "Ya, hapus"}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}

function ActivityEditorForm({ activity, today, action, pending, state, success }: {
  activity?: Activity;
  today: string;
  action: (data: FormData) => void;
  pending: boolean;
  state: FormResult;
  success?: string;
}) {
  const [photos, setPhotos] = useState<Photo[]>(activity?.photos ?? []);
  const [images, setImages] = useState<DriveImage[] | null>(null);
  const [picker, setPicker] = useState(false);
  const [loadingDrive, setLoadingDrive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const busy = pending || uploading;

  function addImage(image: DriveImage) {
    setPhotos((current) => {
      if (current.length >= maxPhotos || current.some((photo) => photo.drive_file_id === image.id)) {
        return current;
      }
      return [...current, fromDrive(image)];
    });
  }

  function updatePhoto(index: number, updates: Partial<Photo>) {
    setPhotos((current) =>
      current.map((photo, position) => position === index ? { ...photo, ...updates } : photo),
    );
  }

  async function openDrive() {
    if (picker) {
      setPicker(false);
      return;
    }

    setPicker(true);
    setLoadingDrive(true);
    setMessage("");

    try {
      const response = await fetch("/api/admin/drive", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Folder gagal dibaca.");
      setImages(data.images);
    } catch (error) {
      setImages(null);
      setMessage(error instanceof Error ? error.message : "Folder gagal dibaca.");
    } finally {
      setLoadingDrive(false);
    }
  }

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length) return;

    let added = 0;
    const errors: string[] = [];

    setUploading(true);
    setMessage("");

    try {
      for (const file of files) {
        if (photos.length + added >= maxPhotos) {
          errors.push(`Maksimal ${maxPhotos} foto per aktivitas.`);
          break;
        }

        if (file.size > maxUploadBytes) {
          errors.push(`${file.name} melebihi 4 MB.`);
          continue;
        }

        const form = new FormData();
        form.set("photo", file);

        try {
          const response = await fetch("/api/admin/drive", { method: "POST", body: form });
          const data = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(data.error ?? "Gagal diunggah.");

          addImage(data.image);
          setImages((current) => current && [...current, data.image]);
          added++;
        } catch (error) {
          errors.push(`${file.name} — ${error instanceof Error ? error.message : "Gagal diunggah."}`);
        }
      }
    } finally {
      setUploading(false);
      setMessage([added ? `${added} foto tersimpan di Google Drive.` : "", ...errors]
        .filter(Boolean).join(" "));
    }
  }

  return (
    <form action={action} className="editor stack">
      <input type="hidden" name="id" value={activity?.id ?? ""} />
      <input type="hidden" name="version" value={activity?.updated_at ?? ""} />
      <input
        type="hidden"
        name="photos"
        value={JSON.stringify(photos.map(({ drive_file_id, caption, is_public }) => ({
          drive_file_id, caption, is_public,
        })))}
      />

      <label>
        Judul aktivitas
        <input
          name="title"
          defaultValue={activity?.title}
          placeholder="Contoh: Meeting evaluasi proyek"
          maxLength={120}
          required
        />
      </label>

      <div className="form-columns">
        <label>
          Kategori
          <select name="category" defaultValue={activity?.category ?? categories[0]}>
            {categories.map((category) => <option key={category}>{category}</option>)}
          </select>
        </label>
        <label>
          Tanggal
          <input type="date" name="date" defaultValue={activity?.activity_date ?? today} required />
        </label>
      </div>

      <label>
        Catatan aktivitas
        <textarea
          name="description"
          rows={5}
          maxLength={10_000}
          defaultValue={activity?.description}
          placeholder="Apa yang kamu kerjakan atau pelajari?"
        />
      </label>

      <section className="editor-photos" aria-labelledby="editor-photo-heading">
        <h3 id="editor-photo-heading">Foto aktivitas</h3>
        <p>Pilih foto yang tampil. Foto publik pertama digunakan sebagai sampul.</p>

        <div className="editor-buttons">
          <button
            type="button"
            className="secondary-button"
            onClick={() => input.current?.click()}
            disabled={busy || photos.length >= maxPhotos}
          >
            <ImagePlus size={17} /> {uploading ? "Mengunggah…" : "Unggah foto"}
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={openDrive}
            disabled={busy}
            aria-expanded={picker}
          >
            <FolderOpen size={17} /> {picker ? "Tutup Google Drive" : "Pilih dari Google Drive"}
          </button>
          <input
            className="visually-hidden"
            tabIndex={-1}
            aria-label="File foto"
            ref={input}
            type="file"
            accept={supportedImages.join(",")}
            multiple
            onChange={upload}
          />
        </div>

        <p className="upload-help">JPG, PNG, WEBP, GIF, atau AVIF. Maksimal 4 MB per foto.</p>
        {message && <p className="notice" role="status">{message}</p>}

        {picker && (
          <div className="drive-picker">
            {loadingDrive ? (
              <p role="status">Memuat folder aktivitas…</p>
            ) : images?.length === 0 ? (
              <p>Folder aktivitas masih kosong.</p>
            ) : (
              <div className="drive-grid">
                {images?.map((image) => {
                  const selected = photos.some((photo) => photo.drive_file_id === image.id);

                  return (
                    <button
                      type="button"
                      key={image.id}
                      onClick={() => addImage(image)}
                      disabled={selected || busy || photos.length >= maxPhotos}
                    >
                      <div className="media-frame">
                        <PhotoImage src={`/api/admin/drive?photo=${image.id}`} alt="" />
                      </div>
                      <span title={[image.folder, image.name].filter(Boolean).join(" / ")}>
                        {image.name}
                      </span>
                      {selected && <small>Dipilih</small>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className="editor-photo-list">
          {photos.map((photo, index) => (
            <div className="editor-photo" key={photo.drive_file_id}>
              <div className="media-frame"><PhotoImage src={imageRoute(photo)} alt="" /></div>

              <div className="stack">
                <strong>{photo.filename}</strong>
                <label>
                  Keterangan foto
                  <input
                    value={photo.caption}
                    maxLength={300}
                    onChange={(event) => updatePhoto(index, { caption: event.target.value })}
                  />
                </label>
                <label className="checkbox">
                  <input
                    type="checkbox"
                    checked={photo.is_public}
                    onChange={(event) => updatePhoto(index, { is_public: event.target.checked })}
                  />
                  Tampilkan foto
                </label>
              </div>

              <div className="photo-controls">
                <button
                  type="button"
                  className="icon-button"
                  title="Geser foto ke atas"
                  aria-label={`Geser ${photo.filename} ke atas`}
                  disabled={busy || index === 0}
                  onClick={() => setPhotos((current) => {
                    const next = [...current];
                    [next[index - 1], next[index]] = [next[index], next[index - 1]];
                    return next;
                  })}
                >
                  <ArrowUp size={17} />
                </button>
                <button
                  type="button"
                  className="icon-button"
                  title="Lepaskan dari aktivitas"
                  aria-label={`Lepaskan ${photo.filename}`}
                  disabled={busy}
                  onClick={() => setPhotos((current) =>
                    current.filter((item) => item.drive_file_id !== photo.drive_file_id),
                  )}
                >
                  <X size={17} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="editor-submit">
        <label className="checkbox">
          <input name="published" type="checkbox" defaultChecked={activity?.is_published} />
          Tampilkan aktivitas di landing page
        </label>

        {!pending && state.error && (
          <p className="notice error" role="alert">{state.error}</p>
        )}

        {!pending && !state.error && success && (
          <p className="notice success" role="status">{success}</p>
        )}

        <button className="primary-button" type="submit" disabled={busy}>
          {pending ? "Menyimpan…" : "Simpan aktivitas"}
        </button>
      </div>
    </form>
  );
}