import "server-only";
import type { Activity } from "./model";
import { publicClient, requireAdmin } from "./supabase";
import { sampleActivities } from "./sample";

export const activityFields =
  "id,title,category,description,activity_date,is_published,updated_at,photos:activity_photos(id,drive_file_id,filename,caption,is_public,sort_order)";

export function withOrderedPhotos(rows: unknown): Activity[] {
  return (rows as Activity[]).map((row) => ({
    ...row,
    photos: row.photos.sort((a, b) => a.sort_order - b.sort_order),
  }));
}

export async function loadPublicActivities(id?: string) {
  const client = publicClient();

  if (!client) {
    return {
      activities: sampleActivities.filter((item) => !id || item.id === id),
      demo: true,
      failed: false,
    };
  }

  let query = client.from("activities")
    .select(activityFields)
    .eq("is_published", true)
    .eq("photos.is_public", true)
    .order("activity_date", { ascending: false })
    .order("id");

  if (id && !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id)) {
    return { activities: [], demo: false, failed: false };
  }

  if (id) query = query.eq("id", id);

  const { data, error } = await query;

  if (error) {
    console.error("Gagal membaca aktivitas publik", error.code);
    return { activities: [], demo: false, failed: true };
  }

  return { activities: withOrderedPhotos(data), demo: false, failed: false };
}

export async function loadAdminActivities() {
  const { client, displayName } = await requireAdmin();

  const { data, error } = await client.from("activities")
    .select(`${activityFields},deletion_pending`)
    .order("activity_date", { ascending: false })
    .order("id");

  if (error) {
    console.error("Gagal memuat aktivitas admin", error.code, error.message);
    return { displayName, activities: [], failed: true };
  }

  return { displayName, activities: withOrderedPhotos(data), failed: false };
}