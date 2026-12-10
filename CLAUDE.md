# YourAILens Studios website

Next.js 16 app (pnpm), deployed on Vercel. Admin-uploaded media lives in S3 (`yourailens` bucket, ap-south-1);
site videos live in `public/videos` and are served by Vercel.

## Videos

Videos must be web-ready before they are committed: H.264 `.mp4` with AAC or no audio, `moov` index at the front
(faststart), no side over 1920px, bitrate at most ~6 Mbps. Check with `pnpm videos:check`; fix with `pnpm videos:optimize`.
`.githooks/pre-commit` enforces this on staged videos (enabled by `pnpm install` via the `prepare` script).
Full rules, including how players should preload, are in `.cursor/rules/web-video.mdc`.
