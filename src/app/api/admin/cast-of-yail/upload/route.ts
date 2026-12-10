import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/admin-auth";
import { formatAwsLikeError } from "@/lib/aws/format-error";
import { uploadObjectToS3 } from "@/lib/s3/client";
import { safeObjectFilename } from "@/lib/s3/keys";

export const runtime = "nodejs";
/** Large episode videos can take a while when proxied through the server (fallback path). */
export const maxDuration = 300;

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const fd = await req.formData();
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "No file" }, { status: 400 });
  }

  const isVideo = file.type.startsWith("video/") || /\.(mp4|mov|webm|m4v|mkv)$/i.test(file.name);
  const ext = safeObjectFilename(file.name.split(".").pop() || (isVideo ? "mp4" : "jpg"));
  const key = `cast-of-yail/${Date.now()}-${ext}`;

  try {
    const bytes = Buffer.from(await file.arrayBuffer());
    const { publicUrl } = await uploadObjectToS3(key, bytes, file.type || (isVideo ? "video/mp4" : "image/jpeg"));

    // Optional custom poster — same path as vault / ott-cuts (browser capture, no ffmpeg).
    let poster_url: string | null = null;
    const posterFile = fd.get("poster");
    if (posterFile instanceof File && posterFile.size > 0 && posterFile.type.startsWith("image/")) {
      const posterBytes = Buffer.from(await posterFile.arrayBuffer());
      const posterExt = safeObjectFilename(posterFile.name.split(".").pop() || "jpg");
      const poster = await uploadObjectToS3(
        `cast-of-yail/posters/${Date.now()}-${posterExt}`,
        posterBytes,
        posterFile.type || "image/jpeg"
      );
      poster_url = poster.publicUrl;
    } else if (!isVideo) {
      poster_url = publicUrl;
    }

    return NextResponse.json({
      url: publicUrl,
      media_type: isVideo ? "video" : "image",
      poster_url,
    });
  } catch (err) {
    const { message, hint, httpStatus } = formatAwsLikeError(err);
    return NextResponse.json({ error: message, hint }, { status: httpStatus });
  }
}
