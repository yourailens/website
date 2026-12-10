import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/admin-auth";
import { formatAwsLikeError } from "@/lib/aws/format-error";
import { createPresignedPut } from "@/lib/s3/presign";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as
    | { filename?: string; contentType?: string; kind?: "media" | "poster" }
    | null;

  const filename = String(body?.filename ?? "").trim();
  if (!filename) return NextResponse.json({ error: "Missing filename" }, { status: 400 });

  const contentType = String(body?.contentType ?? "").trim() || "application/octet-stream";
  const kind = body?.kind === "poster" ? "poster" : "media";
  const isVideo = contentType.startsWith("video/") || /\.(mp4|mov|webm|m4v|mkv)$/i.test(filename);
  const isImage = contentType.startsWith("image/") || /\.(jpe?g|png|webp|gif)$/i.test(filename);

  if (kind === "poster" && !isImage) {
    return NextResponse.json({ error: "Poster must be an image" }, { status: 400 });
  }
  if (kind === "media" && !isVideo && !isImage) {
    return NextResponse.json({ error: "Upload a video or an image" }, { status: 400 });
  }

  try {
    const signed = await createPresignedPut({
      folder: kind === "poster" ? "cast-of-yail/posters" : "cast-of-yail",
      filename,
      contentType,
    });
    return NextResponse.json({
      uploadUrl: signed.uploadUrl,
      publicUrl: signed.publicUrl,
      contentType: signed.contentType,
      media_type: isVideo ? "video" : "image",
    });
  } catch (err) {
    const { message, hint, httpStatus } = formatAwsLikeError(err);
    return NextResponse.json({ error: message, hint }, { status: httpStatus });
  }
}
