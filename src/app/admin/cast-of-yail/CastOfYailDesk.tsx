"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CAST_HOME, type CastBundle, type CoyailEpisode, type CoyailPerson, type CoyailShow } from "@/data/cast-of-yail";
import { captureVideoPosterBlob } from "@/lib/media/capture-video-poster";

const FIELD =
  "w-full rounded-2xl border border-white/15 bg-white/[0.06] px-3.5 py-2.5 text-sm text-white placeholder:text-white/40 caret-white outline-none transition focus:border-white/40 focus:bg-white/[0.09]";
const LABEL = "mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-white/45";
const CHIP =
  "rounded-full border border-white/15 px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] text-white/70 transition hover:border-white/35 hover:text-white disabled:opacity-40";
const CHIP_DANGER =
  "rounded-full border border-rose-400/30 px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] text-rose-200/80 transition hover:border-rose-300/60 disabled:opacity-40";

const PERSON_FIELDS: { key: keyof CoyailPerson; label: string; rows: number }[] = [
  { key: "epithet", label: "Personality", rows: 2 },
  { key: "wound_title", label: "The wound", rows: 2 },
  { key: "connection", label: "How it connects", rows: 4 },
  { key: "hurts", label: "What hurts", rows: 3 },
  { key: "pattern", label: "The difficult pattern", rows: 3 },
  { key: "loves", label: "How they love", rows: 3 },
  { key: "growth", label: "Growth", rows: 3 },
  { key: "revealing_moment", label: "A revealing moment", rows: 4 },
];

type UploadResult = {
  url: string;
  media_type?: "video" | "image";
  poster_url?: string | null;
};

function blankPerson(order: number): CoyailPerson {
  return {
    id: "",
    slug: "",
    name: "",
    epithet: "",
    wound_title: "",
    connection: "",
    hurts: "",
    pattern: "",
    loves: "",
    growth: "",
    revealing_moment: "",
    portrait_url: null,
    sort_order: order,
    published: true,
  };
}

function blankEpisode(order: number): CoyailEpisode {
  return {
    id: "",
    slug: "",
    title: "",
    synopsis: "",
    episode_no: order,
    kind: "episode",
    brand_name: "",
    brand_logo_url: null,
    media_url: null,
    poster_url: null,
    media_type: null,
    sort_order: order,
    published: false,
  };
}

function isVideoFile(file: File) {
  return file.type.startsWith("video/") || /\.(mp4|mov|webm|m4v|mkv)$/i.test(file.name);
}

type UploadPhase = "preparing" | "uploading" | "finishing";

type PresignResponse = {
  uploadUrl?: string;
  publicUrl?: string;
  contentType?: string;
  media_type?: "video" | "image";
  error?: string;
};

function putToUrl(
  uploadUrl: string,
  body: Blob,
  contentType: string,
  onProgress?: (percent: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", uploadUrl);
    xhr.setRequestHeader("Content-Type", contentType);
    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable || event.total <= 0) return;
      onProgress?.(Math.max(0, Math.min(100, Math.round((event.loaded / event.total) * 100))));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(100);
        resolve();
        return;
      }
      reject(new Error(`Storage upload failed (${xhr.status})`));
    };
    xhr.onerror = () => reject(new Error("Storage upload failed"));
    xhr.onabort = () => reject(new Error("Upload cancelled"));
    xhr.send(body);
  });
}

async function presign(fileName: string, contentType: string, kind: "media" | "poster") {
  const res = await fetch("/api/admin/cast-of-yail/upload/presign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ filename: fileName, contentType, kind }),
  });
  const body = (await res.json().catch(() => ({}))) as PresignResponse;
  if (!res.ok || !body.uploadUrl || !body.publicUrl) {
    throw new Error(body.error || "Could not start upload");
  }
  return body as Required<Pick<PresignResponse, "uploadUrl" | "publicUrl">> & PresignResponse;
}

/** Proxy through Next → S3 (slow for big videos; used only if direct S3 PUT fails). */
function uploadViaServer(
  file: File,
  posterBlob?: Blob | null,
  onProgress?: (percent: number, phase: UploadPhase) => void
): Promise<UploadResult> {
  return new Promise((resolve, reject) => {
    const fd = new FormData();
    fd.append("file", file, file.name);
    if (posterBlob && posterBlob.size > 0) {
      fd.append("poster", posterBlob, "poster.jpg");
    }

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/cast-of-yail/upload");
    xhr.responseType = "json";

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable || event.total <= 0) return;
      // Cap at 70% — remaining time is the server → S3 hop.
      const percent = Math.max(1, Math.min(70, Math.round((event.loaded / event.total) * 70)));
      onProgress?.(percent, "uploading");
    };

    xhr.upload.onload = () => onProgress?.(75, "finishing");

    xhr.onload = () => {
      const body = (xhr.response ?? {}) as UploadResult & { error?: string };
      if (xhr.status >= 200 && xhr.status < 300 && body.url) {
        onProgress?.(100, "finishing");
        resolve(body);
        return;
      }
      reject(new Error(body.error || "Upload failed"));
    };
    xhr.onerror = () => reject(new Error("Upload failed"));
    xhr.onabort = () => reject(new Error("Upload cancelled"));
    xhr.send(fd);
  });
}

/** Direct browser → S3 upload so % tracks the real transfer (no stuck 99% while server re-uploads). */
async function uploadFile(
  file: File,
  posterBlob?: Blob | null,
  onProgress?: (percent: number, phase: UploadPhase) => void
): Promise<UploadResult> {
  const mediaType = file.type || (isVideoFile(file) ? "video/mp4" : "image/jpeg");

  try {
    onProgress?.(0, "uploading");
    const media = await presign(file.name, mediaType, "media");
    await putToUrl(media.uploadUrl, file, media.contentType || mediaType, (percent) => {
      // Leave a little room for the poster put when present.
      const capped = posterBlob && posterBlob.size > 0 ? Math.min(percent, 92) : percent;
      onProgress?.(capped, "uploading");
    });

    let poster_url: string | null = media.media_type === "image" ? media.publicUrl : null;
    if (posterBlob && posterBlob.size > 0) {
      onProgress?.(93, "uploading");
      const poster = await presign("poster.jpg", "image/jpeg", "poster");
      await putToUrl(poster.uploadUrl, posterBlob, poster.contentType || "image/jpeg", (percent) => {
        onProgress?.(93 + Math.round(percent * 0.07), "uploading");
      });
      poster_url = poster.publicUrl;
    }

    onProgress?.(100, "uploading");
    return {
      url: media.publicUrl,
      media_type: media.media_type ?? (isVideoFile(file) ? "video" : "image"),
      poster_url,
    };
  } catch (directErr) {
    console.warn("direct S3 upload failed, falling back to server proxy", directErr);
    onProgress?.(0, "finishing");
    return uploadViaServer(file, posterBlob, onProgress);
  }
}

function UploadSlot({
  uploading,
  fileName,
  percent,
  phase,
  label,
  disabled,
  onPick,
}: {
  uploading: boolean;
  fileName: string;
  percent: number;
  phase: UploadPhase;
  label: string;
  disabled?: boolean;
  onPick: () => void;
}) {
  const status =
    phase === "preparing"
      ? "Preparing…"
      : phase === "finishing"
        ? "Saving to storage…"
        : "Uploading";
  const showNumber = phase === "uploading" || phase === "finishing";

  return (
    <div className="mt-2">
      <button
        type="button"
        disabled={disabled || uploading}
        onClick={onPick}
        className="relative w-full overflow-hidden rounded-full border border-dashed border-white/25 py-3 text-sm text-white/80 transition hover:border-white/40 hover:text-white disabled:cursor-wait disabled:border-sky-300/50 disabled:text-white"
      >
        {uploading ? (
          <span className="flex items-center justify-center gap-3 px-4">
            <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-white/25 border-t-white" aria-hidden />
            <span className="min-w-0 truncate">
              {status} {fileName}
            </span>
            {showNumber ? (
              <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-sky-200">{percent}%</span>
            ) : null}
          </span>
        ) : (
          label
        )}
      </button>
      {uploading ? (
        <div className="mt-2" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label="Upload progress">
          <div className="flex items-center justify-between gap-3 text-xs text-white/55">
            <span className="truncate">{fileName || "Uploading"}</span>
            <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-sky-200">
              {showNumber ? `${percent}%` : "…"}
            </span>
          </div>
          <div className="relative mt-1.5 h-2.5 overflow-hidden rounded-full bg-white/10">
            {phase === "preparing" ? (
              <span
                className="absolute inset-y-0 w-1/3 rounded-full bg-sky-300"
                style={{ animation: "coyail-upload-slide 1.1s ease-in-out infinite" }}
              />
            ) : (
              <span
                className="absolute inset-y-0 left-0 rounded-full bg-sky-300 transition-[width] duration-150"
                style={{ width: `${Math.max(percent, 2)}%` }}
              />
            )}
          </div>
          <style>{`@keyframes coyail-upload-slide { 0% { transform: translateX(-120%); } 100% { transform: translateX(340%); } }`}</style>
        </div>
      ) : null}
    </div>
  );
}

function MediaUploadField({
  label,
  accept,
  readyLabel,
  disabled,
  uploading,
  uploadName,
  percent,
  phase,
  active,
  onStart,
  onProgress,
  onDone,
  onError,
}: {
  label: string;
  accept: string;
  readyLabel: string;
  disabled?: boolean;
  uploading: boolean;
  uploadName: string;
  percent: number;
  phase: UploadPhase;
  active: boolean;
  onStart: (fileName: string) => void;
  onProgress: (percent: number, phase: UploadPhase) => void;
  onDone: (uploaded: UploadResult, file: File) => void;
  onError: (message: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div>
      <p className={LABEL}>{label}</p>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        disabled={disabled || uploading}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          onStart(file.name);
          void (async () => {
            try {
              let posterBlob: Blob | null = null;
              if (isVideoFile(file)) {
                onProgress(0, "preparing");
                try {
                  posterBlob = await captureVideoPosterBlob(file);
                } catch (captureErr) {
                  console.warn("cast-of-yail poster capture failed", captureErr);
                }
              }
              onProgress(0, "uploading");
              const uploaded = await uploadFile(file, posterBlob, onProgress);
              onDone(uploaded, file);
            } catch (error: unknown) {
              onError(error instanceof Error ? error.message : "Upload failed");
            }
          })();
        }}
      />
      <UploadSlot
        uploading={active && uploading}
        fileName={uploadName}
        percent={percent}
        phase={phase}
        label={readyLabel}
        disabled={disabled || (uploading && !active)}
        onPick={() => inputRef.current?.click()}
      />
    </div>
  );
}

export default function CastOfYailDesk() {
  const [bundle, setBundle] = useState<CastBundle | null>(null);
  const [show, setShow] = useState<CoyailShow | null>(null);
  const [person, setPerson] = useState<CoyailPerson | null>(null);
  const [episode, setEpisode] = useState<CoyailEpisode | null>(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadName, setUploadName] = useState("");
  const [uploadSlot, setUploadSlot] = useState("");
  const [uploadPercent, setUploadPercent] = useState(0);
  const [uploadPhase, setUploadPhase] = useState<UploadPhase>("preparing");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch("/api/admin/cast-of-yail");
      const body = (await res.json().catch(() => ({}))) as CastBundle & { error?: string };
      if (cancelled) return;
      if (!res.ok) {
        setErr(body.error || "Could not load the show");
        return;
      }
      setBundle(body);
      setShow(body.show);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function send(payload: object, note: string, focus: "person" | "episode" | "show") {
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      const res = await fetch("/api/admin/cast-of-yail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await res.json().catch(() => ({}))) as CastBundle & { error?: string; focusId?: string };
      if (!res.ok) throw new Error(body.error || "Could not save");
      setBundle(body);
      setShow(body.show);
      if (focus === "person") {
        setPerson(body.people.find((item) => item.id === body.focusId) ?? null);
      }
      if (focus === "episode") {
        setEpisode(body.episodes.find((item) => item.id === body.focusId) ?? null);
      }
      setMsg(note);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not save");
    } finally {
      setBusy(false);
    }
  }

  function beginUpload(slot: string, fileName: string) {
    setErr("");
    setMsg("");
    setUploadSlot(slot);
    setUploadName(fileName);
    setUploadPercent(0);
    setUploadPhase("preparing");
    setUploading(true);
  }

  function trackUpload(percent: number, phase: UploadPhase) {
    setUploadPercent(percent);
    setUploadPhase(phase);
  }

  function endUpload() {
    setUploading(false);
    setUploadSlot("");
    setUploadName("");
    setUploadPercent(0);
    setUploadPhase("preparing");
  }

  const ready = bundle?.ready === true;
  const locked = !ready || busy || uploading;

  return (
    <div className="mx-auto max-w-4xl text-white">
      <p className="max-w-2xl text-sm leading-relaxed text-white/55">
        The show, the cast, and the episodes. Pictures and video upload here. The player is 4:3, with mute, a slider, and full screen. No download.
      </p>
      <Link href={CAST_HOME} className="mt-4 inline-block text-sm text-blue-300 underline underline-offset-4">
        Open the public page
      </Link>

      {!bundle ? <p className="mt-6 text-sm text-white/50">Loading the show…</p> : null}
      {bundle && !ready ? (
        <p className="mt-6 border border-white/15 bg-white/[0.04] p-4 text-sm leading-relaxed text-white/75">
          The public page is already using the sample cast. To save edits and uploads, run{" "}
          <span className="text-white">supabase/migrations/110_cast_of_yail.sql</span> in the Supabase SQL editor, then reload this desk.
        </p>
      ) : null}
      {err ? <p className="mt-4 text-sm text-rose-300">{err}</p> : null}
      {msg ? <p className="mt-4 text-sm text-emerald-300">{msg}</p> : null}

      {show ? (
        <section className="mt-8 rounded-[1.35rem] border border-white/12 bg-white/[0.04] p-5">
          <h2 className="font-heading text-2xl">The show</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className={LABEL}>
              Title
              <input className={`${FIELD} mt-1.5`} value={show.title} disabled={locked} onChange={(e) => setShow({ ...show, title: e.target.value })} />
            </label>
            <label className={LABEL}>
              Setting
              <input className={`${FIELD} mt-1.5`} value={show.setting} disabled={locked} onChange={(e) => setShow({ ...show, setting: e.target.value })} />
            </label>
          </div>
          <label className={`${LABEL} mt-4`}>
            Tagline
            <input className={`${FIELD} mt-1.5`} value={show.tagline} disabled={locked} onChange={(e) => setShow({ ...show, tagline: e.target.value })} />
          </label>
          <label className={`${LABEL} mt-4`}>
            Logline
            <textarea className={`${FIELD} mt-1.5`} rows={2} value={show.logline} disabled={locked} onChange={(e) => setShow({ ...show, logline: e.target.value })} />
          </label>
          <label className={`${LABEL} mt-4`}>
            Backstory
            <textarea className={`${FIELD} mt-1.5`} rows={5} value={show.backstory} disabled={locked} onChange={(e) => setShow({ ...show, backstory: e.target.value })} />
          </label>
          <label className={`${LABEL} mt-4`}>
            Plot
            <textarea className={`${FIELD} mt-1.5`} rows={5} value={show.plot} disabled={locked} onChange={(e) => setShow({ ...show, plot: e.target.value })} />
          </label>
          <div className="mt-4">
            <MediaUploadField
              label="Logo"
              accept="image/*"
              readyLabel={show.logo_url ? "Replace logo" : "Upload logo"}
              disabled={!ready || busy}
              uploading={uploading}
              uploadName={uploadName}
              percent={uploadPercent}
              phase={uploadPhase}
              active={uploadSlot === "logo"}
              onStart={(name) => beginUpload("logo", name)}
              onProgress={trackUpload}
              onDone={(uploaded) => {
                setShow({ ...show, logo_url: uploaded.url });
                setMsg("Logo attached. Save the show to publish it.");
                endUpload();
              }}
              onError={(message) => {
                setErr(message);
                endUpload();
              }}
            />
          </div>
          {show.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={show.logo_url} alt="" className="mt-3 h-16 w-auto bg-black object-contain" />
          ) : null}
          <button
            type="button"
            disabled={locked}
            onClick={() => void send({ op: "save-show", show }, "Show saved.", "show")}
            className="mt-5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-black disabled:opacity-40"
          >
            Save show
          </button>
        </section>
      ) : null}

      {bundle ? (
        <section className="mt-8 rounded-[1.35rem] border border-white/12 bg-white/[0.04] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-2xl">Episodes</h2>
              <p className="mt-1 text-sm text-white/45">Edit or delete each upload from the list.</p>
            </div>
            <button
              type="button"
              disabled={locked}
              onClick={() => {
                setEpisode(blankEpisode(bundle.episodes.length + 1));
                setMsg("");
                setErr("");
              }}
              className="rounded-full border border-white/25 px-3 py-1.5 text-sm disabled:opacity-40"
            >
              New episode
            </button>
          </div>

          <ul className="mt-5 space-y-3">
            {bundle.episodes.map((item) => {
              const open = episode?.id === item.id;
              return (
                <li key={item.id} className="rounded-2xl border border-white/10 bg-black/20 p-3.5 sm:p-4">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <div className="relative h-24 w-full overflow-hidden rounded-xl bg-black sm:w-40">
                      {item.poster_url || item.media_type === "image" ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={(item.poster_url || item.media_url) as string} alt="" className="h-full w-full object-cover" />
                      ) : item.media_url ? (
                        <video src={item.media_url} className="h-full w-full object-cover" muted playsInline preload="metadata" />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-white/35">No media</div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-white">{item.title || "Untitled episode"}</p>
                      <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-white/40">
                        {item.kind === "spec_ad" ? "Spec ad" : `Episode ${String(item.episode_no).padStart(2, "0")}`}
                        {" · "}
                        {item.published ? "Live" : "Draft"}
                        {item.media_type ? ` · ${item.media_type}` : ""}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={locked}
                          className={CHIP}
                          onClick={() => {
                            setEpisode(open ? null : item);
                            setMsg("");
                            setErr("");
                          }}
                        >
                          {open ? "Close" : "Edit"}
                        </button>
                        <button
                          type="button"
                          disabled={locked}
                          className={CHIP_DANGER}
                          onClick={() => {
                            if (!window.confirm(`Delete ${item.title || "this episode"}? This cannot be undone.`)) return;
                            if (episode?.id === item.id) setEpisode(null);
                            void send({ op: "delete-episode", id: item.id }, "Episode removed.", "episode");
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
            {!bundle.episodes.length ? <li className="text-sm text-white/45">No episodes yet.</li> : null}
          </ul>

          {episode ? (
            <div className="mt-5 rounded-2xl border border-white/15 bg-white/[0.03] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-heading text-xl">{episode.id ? "Edit episode" : "New episode"}</h3>
                <button type="button" className={CHIP} disabled={busy || uploading} onClick={() => setEpisode(null)}>
                  Cancel
                </button>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className={LABEL}>
                  Title
                  <input className={`${FIELD} mt-1.5`} value={episode.title} disabled={locked} onChange={(e) => setEpisode({ ...episode, title: e.target.value })} />
                </label>
                <label className={LABEL}>
                  Episode number
                  <input
                    className={`${FIELD} mt-1.5`}
                    type="number"
                    min={1}
                    value={episode.episode_no}
                    disabled={locked}
                    onChange={(e) => setEpisode({ ...episode, episode_no: Number(e.target.value) })}
                  />
                </label>
              </div>
              <label className={`${LABEL} mt-4`}>
                Kind
                <select
                  className={`${FIELD} mt-1.5`}
                  value={episode.kind}
                  disabled={locked}
                  onChange={(e) => setEpisode({ ...episode, kind: e.target.value === "spec_ad" ? "spec_ad" : "episode" })}
                >
                  <option value="episode">Episode</option>
                  <option value="spec_ad">Spec ad</option>
                </select>
              </label>
              {episode.kind === "spec_ad" ? (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <label className={LABEL}>
                    Brand
                    <input
                      className={`${FIELD} mt-1.5`}
                      value={episode.brand_name}
                      disabled={locked}
                      onChange={(e) => setEpisode({ ...episode, brand_name: e.target.value })}
                    />
                  </label>
                  <MediaUploadField
                    label="Brand logo"
                    accept="image/*"
                    readyLabel={episode.brand_logo_url ? "Replace brand logo" : "Upload brand logo"}
                    disabled={!ready || busy}
                    uploading={uploading}
                    uploadName={uploadName}
                    percent={uploadPercent}
                    phase={uploadPhase}
                    active={uploadSlot === "brand-logo"}
                    onStart={(name) => beginUpload("brand-logo", name)}
                    onProgress={trackUpload}
                    onDone={(uploaded) => {
                      setEpisode({ ...episode, brand_logo_url: uploaded.url });
                      setMsg("Brand logo attached. Save the episode.");
                      endUpload();
                    }}
                    onError={(message) => {
                      setErr(message);
                      endUpload();
                    }}
                  />
                  {episode.brand_logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={episode.brand_logo_url} alt="" className="h-12 w-auto bg-white object-contain p-1" />
                  ) : null}
                </div>
              ) : null}
              <label className={`${LABEL} mt-4`}>
                Synopsis
                <textarea
                  className={`${FIELD} mt-1.5`}
                  rows={3}
                  value={episode.synopsis}
                  disabled={locked}
                  onChange={(e) => setEpisode({ ...episode, synopsis: e.target.value })}
                />
              </label>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <MediaUploadField
                  label="Picture or video"
                  accept="video/mp4,video/webm,video/quicktime,image/*,.mp4,.mov,.webm"
                  readyLabel={
                    episode.media_url
                      ? `Ready · ${episode.media_type ?? "media"} — replace`
                      : "Upload image or video"
                  }
                  disabled={!ready || busy}
                  uploading={uploading}
                  uploadName={uploadName}
                  percent={uploadPercent}
                  phase={uploadPhase}
                  active={uploadSlot === "episode-media"}
                  onStart={(name) => beginUpload("episode-media", name)}
                  onProgress={trackUpload}
                  onDone={(uploaded) => {
                    setEpisode({
                      ...episode,
                      media_url: uploaded.url,
                      media_type: uploaded.media_type ?? null,
                      poster_url: uploaded.poster_url ?? (uploaded.media_type === "image" ? uploaded.url : episode.poster_url),
                    });
                    setMsg(
                      uploaded.media_type === "video" && uploaded.poster_url
                        ? "Video and poster attached. Save the episode."
                        : "Media attached. Save the episode."
                    );
                    endUpload();
                  }}
                  onError={(message) => {
                    setErr(message);
                    endUpload();
                  }}
                />
                <MediaUploadField
                  label="Poster"
                  accept="image/*"
                  readyLabel={episode.poster_url ? "Replace poster" : "Upload poster"}
                  disabled={!ready || busy}
                  uploading={uploading}
                  uploadName={uploadName}
                  percent={uploadPercent}
                  phase={uploadPhase}
                  active={uploadSlot === "poster"}
                  onStart={(name) => beginUpload("poster", name)}
                  onProgress={trackUpload}
                  onDone={(uploaded) => {
                    setEpisode({ ...episode, poster_url: uploaded.url });
                    setMsg("Poster attached. Save the episode.");
                    endUpload();
                  }}
                  onError={(message) => {
                    setErr(message);
                    endUpload();
                  }}
                />
              </div>
              {episode.media_url ? (
                <div className="mt-3 overflow-hidden rounded-xl bg-black" style={{ aspectRatio: "4 / 3" }}>
                  {episode.media_type === "image" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={episode.media_url} alt="" className="h-full w-full object-contain" />
                  ) : (
                    <video
                      src={episode.media_url}
                      poster={episode.poster_url ?? undefined}
                      className="h-full w-full object-contain"
                      controls
                      playsInline
                    />
                  )}
                </div>
              ) : null}
              {episode.media_url ? (
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <p className="min-w-0 flex-1 truncate text-xs text-white/45">{episode.media_url}</p>
                  <button
                    type="button"
                    className={CHIP_DANGER}
                    disabled={locked}
                    onClick={() => setEpisode({ ...episode, media_url: null, media_type: null })}
                  >
                    Clear media
                  </button>
                </div>
              ) : null}
              {episode.poster_url ? (
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <p className="min-w-0 flex-1 truncate text-xs text-white/45">Poster: {episode.poster_url}</p>
                  <button
                    type="button"
                    className={CHIP_DANGER}
                    disabled={locked}
                    onClick={() => setEpisode({ ...episode, poster_url: null })}
                  >
                    Clear poster
                  </button>
                </div>
              ) : null}
              <label className="mt-4 flex items-center gap-2 text-sm text-white/80">
                <input
                  type="checkbox"
                  checked={episode.published}
                  disabled={locked}
                  onChange={(e) => setEpisode({ ...episode, published: e.target.checked })}
                />
                Published
              </label>
              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => void send({ op: "save-episode", episode }, "Episode saved.", "episode")}
                  className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-black disabled:opacity-40"
                >
                  Save episode
                </button>
                {episode.id ? (
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() => {
                      if (!window.confirm(`Delete ${episode.title || "this episode"}? This cannot be undone.`)) return;
                      void send({ op: "delete-episode", id: episode.id }, "Episode removed.", "episode");
                    }}
                    className="rounded-full border border-rose-300/40 px-4 py-2 text-sm text-rose-200 disabled:opacity-40"
                  >
                    Delete
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {bundle ? (
        <section className="mt-8 rounded-[1.35rem] border border-white/12 bg-white/[0.04] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-2xl">The cast</h2>
              <p className="mt-1 text-sm text-white/45">Manage each character with edit or delete.</p>
            </div>
            <button
              type="button"
              disabled={locked}
              onClick={() => {
                setPerson(blankPerson(bundle.people.length + 1));
                setMsg("");
                setErr("");
              }}
              className="rounded-full border border-white/25 px-3 py-1.5 text-sm disabled:opacity-40"
            >
              New character
            </button>
          </div>

          <ul className="mt-5 space-y-3">
            {bundle.people.map((item) => {
              const open = person?.id === item.id;
              return (
                <li key={item.id} className="rounded-2xl border border-white/10 bg-black/20 p-3.5 sm:p-4">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <div className="h-28 w-full overflow-hidden rounded-xl bg-black sm:w-24" style={{ aspectRatio: "3 / 4" }}>
                      {item.portrait_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.portrait_url} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full items-end p-2 font-heading text-3xl text-white/30">{item.name.slice(0, 1) || "A"}</div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-white">{item.name || "Untitled character"}</p>
                      <p className="mt-1 line-clamp-2 text-sm text-white/45">{item.epithet || "No personality yet"}</p>
                      <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-white/40">
                        Order {item.sort_order}
                        {" · "}
                        {item.published ? "Live" : "Draft"}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={locked}
                          className={CHIP}
                          onClick={() => {
                            setPerson(open ? null : item);
                            setMsg("");
                            setErr("");
                          }}
                        >
                          {open ? "Close" : "Edit"}
                        </button>
                        <button
                          type="button"
                          disabled={locked}
                          className={CHIP_DANGER}
                          onClick={() => {
                            if (!window.confirm(`Delete ${item.name || "this character"}? This cannot be undone.`)) return;
                            if (person?.id === item.id) setPerson(null);
                            void send({ op: "delete-person", id: item.id }, "Character removed.", "person");
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
            {!bundle.people.length ? <li className="text-sm text-white/45">No characters yet.</li> : null}
          </ul>

          {person ? (
            <div className="mt-5 rounded-2xl border border-white/15 bg-white/[0.03] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-heading text-xl">{person.id ? "Edit character" : "New character"}</h3>
                <button type="button" className={CHIP} disabled={busy || uploading} onClick={() => setPerson(null)}>
                  Cancel
                </button>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-[8rem_minmax(0,1fr)]">
                <div className="overflow-hidden rounded-xl bg-black" style={{ aspectRatio: "3 / 4" }}>
                  {person.portrait_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={person.portrait_url} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-end p-2 font-heading text-3xl text-white/30">{person.name.slice(0, 1) || "A"}</div>
                  )}
                </div>
                <div>
                  <MediaUploadField
                    label="Portrait"
                    accept="image/*"
                    readyLabel={person.portrait_url ? "Replace portrait" : "Upload portrait"}
                    disabled={!ready || busy}
                    uploading={uploading}
                    uploadName={uploadName}
                    percent={uploadPercent}
                    phase={uploadPhase}
                    active={uploadSlot === "portrait"}
                    onStart={(name) => beginUpload("portrait", name)}
                    onProgress={trackUpload}
                    onDone={(uploaded) => {
                      setPerson({ ...person, portrait_url: uploaded.url });
                      setMsg("Portrait attached. Save the character.");
                      endUpload();
                    }}
                    onError={(message) => {
                      setErr(message);
                      endUpload();
                    }}
                  />
                  {person.portrait_url ? (
                    <button
                      type="button"
                      className="mt-2 text-xs text-white/50 underline"
                      disabled={locked}
                      onClick={() => setPerson({ ...person, portrait_url: null })}
                    >
                      Remove portrait
                    </button>
                  ) : null}
                </div>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className={LABEL}>
                  Name
                  <input className={`${FIELD} mt-1.5`} value={person.name} disabled={locked} onChange={(e) => setPerson({ ...person, name: e.target.value })} />
                </label>
                <label className={LABEL}>
                  Order
                  <input
                    className={`${FIELD} mt-1.5`}
                    type="number"
                    min={0}
                    value={person.sort_order}
                    disabled={locked}
                    onChange={(e) => setPerson({ ...person, sort_order: Number(e.target.value) })}
                  />
                </label>
              </div>
              {PERSON_FIELDS.map((field) => (
                <label key={field.key} className={`${LABEL} mt-4`}>
                  {field.label}
                  <textarea
                    className={`${FIELD} mt-1.5`}
                    rows={field.rows}
                    value={String(person[field.key] ?? "")}
                    disabled={locked}
                    onChange={(e) => setPerson({ ...person, [field.key]: e.target.value })}
                  />
                </label>
              ))}
              <label className="mt-4 flex items-center gap-2 text-sm text-white/80">
                <input
                  type="checkbox"
                  checked={person.published}
                  disabled={locked}
                  onChange={(e) => setPerson({ ...person, published: e.target.checked })}
                />
                Published
              </label>
              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => void send({ op: "save-person", person }, "Character saved.", "person")}
                  className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-black disabled:opacity-40"
                >
                  Save character
                </button>
                {person.id ? (
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() => {
                      if (!window.confirm(`Delete ${person.name || "this character"}? This cannot be undone.`)) return;
                      void send({ op: "delete-person", id: person.id }, "Character removed.", "person");
                    }}
                    className="rounded-full border border-rose-300/40 px-4 py-2 text-sm text-rose-200 disabled:opacity-40"
                  >
                    Delete
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
