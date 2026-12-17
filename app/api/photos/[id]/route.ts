import { driveImageResponse } from "../../../../lib/drive";
import { adminSession, publicClient } from "../../../../lib/supabase";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id)) return new Response(null, { status: 404 });
  const client = publicClient();
  if (!client) return new Response(null, { status: 404 });

  const { data, error } = await client.from("activity_photos").select("drive_file_id").eq("id", id).maybeSingle();
  if (error) return new Response(null, { status: 502 });
  let driveId = data?.drive_file_id;
  if (!driveId) {
    const admin = await adminSession();
    const photo = await admin?.client.from("activity_photos").select("drive_file_id").eq("id", id).maybeSingle();
    driveId = photo?.data?.drive_file_id;
  }
  if (!driveId) return new Response(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });
  try {
    return await driveImageResponse(driveId);
  } catch {
    return new Response(null, { status: 502 });
  }
}
