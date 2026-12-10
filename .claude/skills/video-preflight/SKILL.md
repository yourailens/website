---
name: video-preflight
description: Find videos in this repo that are not web-ready (HEVC, .mov, index at the end, over 1920px, bitrate too high) and suggest optimizing them. Use before pushing, opening a pull request or committing in this repo, when videos were added or changed, or when asked whether any videos still need optimizing.
---

# Video preflight

Videos are served straight from `public/videos` by Vercel, so every one must be web-ready before it is pushed.
The rules are in `.cursor/rules/web-video.mdc`; `scripts/check-videos.sh` checks them and
`scripts/optimize-videos.sh` fixes them.

## 1. Find unoptimized videos

Run from the repo root. Call the scripts directly: `pnpm` refuses to run scripts while build approvals are pending.

```bash
shopt -s nullglob nocaseglob
# Every video anywhere in the repo, outside dependencies and build output.
mapfile -d '' videos < <(find . \( -path ./node_modules -o -path ./.next -o -path ./.git \) -prune -o \
  -type f \( -iname '*.mp4' -o -iname '*.mov' -o -iname '*.m4v' -o -iname '*.webm' -o -iname '*.mkv' -o -iname '*.avi' \) -print0)
(( ${#videos[@]} )) && scripts/check-videos.sh "${videos[@]}"; echo "exit=$?"
```

Match video extensions only: a pattern like `public/videos/*` also matches the `-poster.jpg` files, which the
checker reports as failures.

Also note which videos this push would add or change, so the report can say which of them are new:

```bash
git diff --name-status "$(git merge-base HEAD origin/backup)" -- '*.mp4' '*.mov' '*.m4v' '*.webm' '*.mkv' '*.avi'
git status --short -- '*.mp4' '*.mov' '*.m4v' '*.webm' '*.mkv' '*.avi'
```

## 2. Report and suggest

- **All pass** (exit 0): say so in one line and carry on with the push.
- **Any fail**: list each file with its problems and what fixing it involves, then ask before changing anything:
  - `scripts/optimize-videos.sh` re-encodes `public/videos` in place: H.264 at CRF 23, at most 1920px, AAC audio,
    index at the front. Files that only need the index moved are rewritten without re-encoding. It skips files
    it has already optimized.
  - A `.mov` becomes `<name>.mp4`, or `<name>-mov.mp4` if that name is taken, and the `.mov` is deleted.
    Every reference in `src/` then has to change, and `next.config.ts` needs a permanent redirect from the old
    path, because database records may still point to it.
  - Videos outside `public/videos` are not touched by the script; give their path as its argument
    (`scripts/optimize-videos.sh <dir>`) or ask whether they should be served at all.
  - Re-encoding takes minutes per long film. Ask whether to run it now; don't push failing videos, and never
    suggest `--no-verify`.

## 3. After optimizing

1. Re-run step 1 until it exits 0.
2. Update references and redirects for any renamed `.mov`, then `grep -rn '\.mov' src` for leftovers.
3. Report the size change (`du -ch` before and after) and which files were renamed.

Admin uploads go to S3 and are not checked here; mention that if the user asks about videos that are not in the repo.
