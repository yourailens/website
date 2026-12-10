import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/admin-auth";
import { formatAwsLikeError } from "@/lib/aws/format-error";
import { createPresignedPut } from "@/lib/s3/presign";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as
    | { filename?: string; contentType?: string; kind?: "video" | "poster" }
    | null;

  const filename = String(body?.filename ?? "").trim();
  if (!filename) return NextResponse.json({ error: "Missing filename" }, { status: 400 });

  const contentType = String(body?.contentType ?? "").trim() || "application/octet-stream";
  const kind = body?.kind === "poster" ? "poster" : body?.kind === "video" ? "video" : null;
  if (!kind) return NextResponse.json({ error: "Say whether this is the video or the poster" }, { status: 400 });

  const isVideo = contentType.startsWith("video/") || /\.(mp4|mov|webm|m4v|mkv)$/i.test(filename);
  const isImage = contentType.startsWith("image/") || /\.(jpe?g|png|webp|gif|avif)$/i.test(filename);

  if (kind === "video" && !isVideo) {
    return NextResponse.json({ error: "Upload a video file" }, { status: 400 });
  }
  if (kind === "poster" && !isImage) {
    return NextResponse.json({ error: "Poster must be an image" }, { status: 400 });
  }

  try {
    const signed = await createPresignedPut({
      folder: kind === "poster" ? "careers/posters" : "careers",
      filename,
      contentType,
    });
    return NextResponse.json({
      uploadUrl: signed.uploadUrl,
      publicUrl: signed.publicUrl,
      contentType: signed.contentType,
    });
  } catch (err) {
    const { message, hint, httpStatus } = formatAwsLikeError(err);
    return NextResponse.json({ error: message, hint }, { status: httpStatus });
  }
}
