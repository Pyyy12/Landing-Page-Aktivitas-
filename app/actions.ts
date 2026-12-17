"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { adminSession, isAdmin, sessionClient } from "../lib/supabase";
import { driveIdPattern, getDriveImage, trashDriveImage } from "../lib/drive";
import { categories, maxPhotos, type Photo } from "../lib/model";
import { tr } from "../lib/language";
import { getLanguage } from "./language-actions";

export type FormResult = { error?: string; success?: string };

export async function signIn(_previous: FormResult, data: FormData): Promise<FormResult> {
  const email = String(data.get("email") ?? "").trim();
  const password = String(data.get("password") ?? "");
  const language = await getLanguage();

  if (!email || !password) {
    return { error: tr(language, "Isi email dan kata sandi.", "Enter your email and password.") };
  }

  const client = await sessionClient();

  if (!client) {
    return { error: tr(language, "Supabase belum dikonfigurasi.", "Supabase is not configured.") };
  }

  const { data: result, error } = await client.auth.signInWithPassword({ email, password });

  if (error) {
    if (error.status === 429) {
      return { error: tr(language, "Terlalu banyak percobaan. Coba lagi nanti.", "Too many attempts. Try again later.") };
    }
    if (error.status === 0 || (error.status ?? 0) >= 500) {
      return { error: tr(language, "Supabase sedang tidak dapat dihubungi. Coba lagi nanti.", "Supabase is unavailable. Try again later.") };
    }
    return { error: tr(language, "Email atau kata sandi tidak dapat digunakan.", "The email or password could not be used.") };
  }

  if (!isAdmin(result.user)) {
    await client.auth.signOut({ scope: "local" });
    return { error: tr(language, "Akun ini tidak memiliki akses admin.", "This account does not have admin access.") };
  }

  redirect("/admin");
}

export async function signOut() {
  const client = await sessionClient();
  await client?.auth.signOut({ scope: "local" });
  redirect("/login");
}

export async function saveActivity(_previous: FormResult, form: FormData): Promise<FormResult> {
  const admin = await adminSession();
  if (!admin) return { error: "Sesi berakhir. Silakan masuk kembali." };

  const id = String(form.get("id") ?? "");
  const version = String(form.get("version") ?? "");
  const title = String(form.get("title") ?? "").trim();
  const category = String(form.get("category") ?? "");
  const date = String(form.get("date") ?? "");
  const description = String(form.get("description") ?? "").trim();
  const publish = form.get("published") === "on";

  if (
    !title || title.length > 120 ||
    !categories.some((value) => value === category) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date ||
    description.length > 10_000
  ) {
    return { error: "Periksa judul, kategori, tanggal, dan isi catatan." };
  }

  let requested: Pick<Photo, "drive_file_id" | "caption" | "is_public">[];

  try {
    requested = JSON.parse(String(form.get("photos") ?? "[]"));
  } catch {
    return { error: "Daftar foto tidak valid." };
  }

  if (
    !Array.isArray(requested) ||
    requested.length > maxPhotos ||
    requested.some((photo) =>
      !photo || typeof photo.drive_file_id !== "string" ||
      !driveIdPattern.test(photo.drive_file_id) || typeof photo.caption !== "string" ||
      photo.caption.length > 300 || typeof photo.is_public !== "boolean"
    ) ||
    new Set(requested.map((photo) => photo.drive_file_id)).size !== requested.length
  ) {
    return { error: "Periksa foto dan keterangannya. Satu aktivitas dapat memuat 24 foto berbeda." };
  }

  let photos;
  try {
    const folderCache = new Map<string, boolean>();
    photos = await Promise.all(requested.map(async (photo) => {
      const file = await getDriveImage(photo.drive_file_id, folderCache);
      if (!file) return null;
      return { ...photo, caption: photo.caption.trim(), filename: file.name.slice(0, 255) };
    }));
  } catch {
    return { error: "Foto gagal diperiksa. Periksa koneksi Google Drive dan coba lagi." };
  }

  if (photos.some((photo) => !photo)) {
    return { error: "Ada foto yang sudah tidak ada di folder aktivitas. Lepaskan foto tersebut lalu simpan kembali." };
  }

  const { data: savedId, error } = await admin.client.rpc("save_activity", {
    p_id: id || null,
    p_updated_at: version || null,
    p_title: title,
    p_category: category,
    p_date: date,
    p_description: description,
    p_publish: publish,
    p_photos: photos,
  });

  if (error?.code === "55000") {
    return { error: "Ada foto yang sedang dihapus. Lepaskan foto itu lalu simpan kembali." };
  }

  if (error) {
    return {
      error: error.code === "40001"
        ? "Aktivitas telah berubah di tab lain. Muat ulang halaman sebelum menyimpan."
        : "Aktivitas gagal disimpan. Periksa apakah skema Supabase telah dijalankan.",
    };
  }

  revalidatePath("/");
  revalidatePath(`/aktivitas/${savedId}`);
  revalidatePath("/admin");

  if (id) return { success: "Aktivitas berhasil disimpan." };

  redirect(`/admin?edit=${savedId}&status=tersimpan#editor`);
}

export async function deleteActivity(_previous: FormResult, form: FormData): Promise<FormResult> {
  const admin = await adminSession();
  if (!admin) return { error: "Sesi berakhir. Silakan masuk kembali." };

  const id = String(form.get("id") ?? "");
  const version = String(form.get("version") ?? "");

  if (!/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id) || !version) {
    return { error: "Aktivitas tidak valid." };
  }

  const { data: driveIds, error } = await admin.client.rpc("begin_activity_deletion", {
    p_id: id,
    p_updated_at: version,
  });

  if (error) {
    return {
      error: error.code === "40001"
        ? "Aktivitas telah berubah di tab lain. Muat ulang halaman sebelum menghapus."
        : "Penghapusan gagal dimulai. Periksa skema Supabase.",
    };
  }

  revalidatePath("/");
  revalidatePath(`/aktivitas/${id}`);
  revalidatePath("/admin");

  const knownFolders = new Map<string, boolean>();
  const results = await Promise.allSettled(
    (driveIds as string[]).map((driveId) => trashDriveImage(driveId, knownFolders)),
  );

  if (results.some((result) => result.status === "rejected")) {
    return {
      error: "Aktivitas sudah disembunyikan. Sebagian foto gagal dipindahkan ke Sampah Google Drive. Periksa akses folder, lalu ulangi penghapusan.",
    };
  }

  const { error: deleteError } = await admin.client.from("activities").delete()
    .eq("id", id)
    .eq("deletion_pending", true);

  if (deleteError) {
    return { error: "Aktivitas sudah disembunyikan. Penghapusan data Supabase gagal. Ulangi penghapusan." };
  }

  redirect("/admin?status=terhapus");
}