import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { requireS3Env } from "./client";
import { publicObjectUrl } from "./config";
import { safeObjectFilename } from "./keys";

function makeClient() {
  const env = requireS3Env();
  return {
    env,
    client: new S3Client({
      region: env.region,
      followRegionRedirects: true,
      credentials: {
        accessKeyId: env.accessKeyId,
        secretAccessKey: env.secretAccessKey,
        ...(env.sessionToken ? { sessionToken: env.sessionToken } : {}),
      },
    }),
  };
}

/** Short-lived PUT URL so the browser can upload straight to S3 (real progress, no double hop). */
export async function createPresignedPut(opts: {
  folder: string;
  filename: string;
  contentType: string;
  expiresIn?: number;
}) {
  const { env, client } = makeClient();
  const ext = safeObjectFilename(opts.filename.split(".").pop() || "bin");
  const key = `${opts.folder.replace(/\/+$/, "")}/${Date.now()}-${ext}`;
  const contentType = opts.contentType || "application/octet-stream";
  const command = new PutObjectCommand({
    Bucket: env.bucket,
    Key: key,
    ContentType: contentType,
  });
  const uploadUrl = await getSignedUrl(client, command, { expiresIn: opts.expiresIn ?? 60 * 30 });
  return {
    key,
    uploadUrl,
    publicUrl: publicObjectUrl(env.bucket, env.region, key),
    contentType,
  };
}
