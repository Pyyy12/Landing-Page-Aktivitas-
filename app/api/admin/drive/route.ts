import { driveImageResponse, getDriveImage, imageMime, listDriveImages, uploadDriveImage } from "../../../../lib/drive";
import { maxUploadBytes } from "../../../../lib/model";
import { adminSession } from "../../../../lib/supabase";

export async function GET(request: Request) {
  if (!await adminSession()) return Response.json({ error: "Akses admin diperlukan." }, { status: 401 });
  const id = new URL(request.url).searchParams.get("photo");
  try {
    if (id !== null) {
      const image = await getDriveImage(id);
      return image ? await driveImageResponse(image.id) : new Response(null, { status: 404 });
    }
    return Response.json({ images: await listDriveImages() }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return Response.json({ error: "Folder Google Drive gagal dimuat. Periksa pengaturan koneksi." }, { status: 502 });
  }
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const requestUrl = new URL(request.url);
  // Next.js can normalize a loopback hostname in request.url.
  const host = request.headers.get("host") ?? requestUrl.host;
  if (origin !== `${requestUrl.protocol}//${host}`) {
    return Response.json({ error: "Permintaan tidak berasal dari situs ini." }, { status: 403 });
  }
  if (!await adminSession()) return Response.json({ error: "Akses admin diperlukan." }, { status: 401 });
  const size = Number(request.headers.get("content-length"));
  if (size > maxUploadBytes + 16_384) return Response.json({ error: "Ukuran foto maksimal 4 MB." }, { status: 413 });
  const form = await request.formData().catch(() => null);
  const file = form?.get("photo");
  if (!(file instanceof File) || file.size === 0) return Response.json({ error: "Pilih satu foto." }, { status: 400 });
  if (file.size > maxUploadBytes) return Response.json({ error: "Ukuran foto maksimal 4 MB." }, { status: 413 });
  const bytes = Buffer.from(await file.arrayBuffer());
  const mime = imageMime(bytes);
  if (!mime) return Response.json({ error: "Gunakan format JPG, PNG, WEBP, GIF, atau AVIF." }, { status: 415 });
  const name = file.name.replace(/[\u0000-\u001f\u007f/\\]/g, "_").trim().slice(0, 255) || "foto";
  try {
    return Response.json({ image: await uploadDriveImage(bytes, name, mime) }, { status: 201 });
  } catch {
    return Response.json({ error: "Foto gagal diunggah. Periksa koneksi Google Drive." }, { status: 502 });
  }
}
