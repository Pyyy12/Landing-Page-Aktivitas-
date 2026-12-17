export const categories = ["Pekerjaan", "Belajar", "Komunitas", "Pribadi"] as const;
export const supportedImages = [
  "image/jpeg", "image/png", "image/webp", "image/gif", "image/avif",
] as const;

export const maxUploadBytes = 4 * 1024 * 1024;
export const maxPhotos = 24;

export type Photo = {
  id: string;
  drive_file_id: string;
  filename: string;
  caption: string;
  is_public: boolean;
  sort_order: number;
  url?: string;
};

export type Activity = {
  id: string;
  title: string;
  category: (typeof categories)[number];
  description: string;
  activity_date: string;
  is_published: boolean;
  updated_at: string;
  deletion_pending?: boolean;
  photos: Photo[];
};

export type DriveImage = {
  id: string;
  name: string;
  mimeType: string;
  folder?: string;
};

export function photoUrl(photo: Photo) {
  return photo.url ?? `/api/photos/${photo.id}`;
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));
}