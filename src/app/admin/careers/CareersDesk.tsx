"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ADMIN_BTN,
  ADMIN_BTN_DANGER,
  ADMIN_BTN_GHOST,
  ADMIN_BUBBLE_PAD,
  ADMIN_FIELD_MT,
  ADMIN_KICKER,
  ADMIN_LABEL,
  ADMIN_PILL_ACTIVE,
  ADMIN_PILL_IDLE,
  ADMIN_ROW,
} from "@/components/admin/admin-ui";
import {
  CAREERS_HOME,
  emptyRole,
  rolePath,
  type CareersBundle,
  type CareersPage,
  type CareersPoint,
  type CareersRole,
} from "@/data/careers";
import { captureVideoPosterBlob } from "@/lib/media/capture-video-poster";

const API = "/api/admin/careers";

const CHIP =
  "rounded-full border border-white/15 px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] text-white/70 transition hover:border-white/35 hover:text-white disabled:opacity-40";
const CHIP_ON =
  "rounded-full border border-emerald-300/40 bg-emerald-300/10 px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] text-emerald-200 transition hover:border-emerald-200/70 disabled:opacity-40";
const ERROR_TEXT = "mt-1.5 text-xs normal-case tracking-normal text-rose-300";
const HINT_TEXT = "mt-1.5 text-xs font-normal normal-case tracking-normal text-white/40";

type Tab = "page" | "roles";
type UploadKind = "video" | "poster";
type Upload = { slot: UploadKind; name: string; percent: number; phase: "preparing" | "uploading" };
type SaveState = { kind: "idle" } | { kind: "saved"; note: string } | { kind: "error"; note: string };

type PresignResponse = { uploadUrl?: string; publicUrl?: string; contentType?: string; error?: string };

/* ------------------------------------------------------------------ uploads */

function isVideoFile(file: File) {
  return file.type.startsWith("video/") || /\.(mp4|mov|webm|m4v)$/i.test(file.name);
}

async function presign(filename: string, contentType: string, kind: UploadKind) {
  const res = await fetch(`${API}/upload/presign`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ filename, contentType, kind }),
  });
  const body = (await res.json().catch(() => ({}))) as PresignResponse;
  if (!res.ok || !body.uploadUrl || !body.publicUrl) throw new Error(body.error || "Could not start upload");
  return { uploadUrl: body.uploadUrl, publicUrl: body.publicUrl, contentType: body.contentType || contentType };
}

/** XHR PUT so the progress bar follows the real browser → S3 transfer. */
function putToUrl(uploadUrl: string, body: Blob, contentType: string, onProgress: (percent: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", uploadUrl);
    xhr.setRequestHeader("Content-Type", contentType);
    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable || event.total <= 0) return;
      onProgress(Math.max(0, Math.min(100, Math.round((event.loaded / event.total) * 100))));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve();
      } else {
        reject(new Error(`Storage upload failed (${xhr.status})`));
      }
    };
    xhr.onerror = () => reject(new Error("Storage upload failed"));
    xhr.onabort = () => reject(new Error("Upload cancelled"));
    xhr.send(body);
  });
}

async function uploadTo(kind: UploadKind, file: Blob, filename: string, onProgress: (percent: number) => void) {
  const contentType = file.type || (kind === "video" ? "video/mp4" : "image/jpeg");
  const target = await presign(filename, contentType, kind);
  await putToUrl(target.uploadUrl, file, target.contentType, onProgress);
  return target.publicUrl;
}

function UploadButton({
  label,
  accept,
  disabled,
  upload,
  slot,
  onFile,
}: {
  label: string;
  accept: string;
  disabled: boolean;
  upload: Upload | null;
  slot: UploadKind;
  onFile: (file: File) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const active = upload?.slot === slot;
  const percent = active ? upload.percent : 0;

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        disabled={disabled}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) onFile(file);
        }}
      />
      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        className="w-full rounded-full border border-dashed border-white/25 py-3 text-sm text-white/80 transition hover:border-white/40 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
      >
        {active ? (
          <span className="flex items-center justify-center gap-3 px-4">
            <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-white/25 border-t-white" aria-hidden />
            <span className="min-w-0 truncate">
              {upload.phase === "preparing" ? "Preparing" : "Uploading"} {upload.name}
            </span>
            <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-sky-200">{percent}%</span>
          </span>
        ) : (
          label
        )}
      </button>
      {active ? (
        <div
          className="relative mt-2 h-2.5 overflow-hidden rounded-full bg-white/10"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-label="Upload progress"
        >
          <span
            className="absolute inset-y-0 left-0 rounded-full bg-sky-300 transition-[width] duration-150"
            style={{ width: `${Math.max(percent, 2)}%` }}
          />
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------- list editors */

function move<T>(items: T[], index: number, delta: number): T[] {
  const target = index + delta;
  if (target < 0 || target >= items.length) return items;
  const next = items.slice();
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

function RowControls({
  index,
  count,
  disabled,
  onMove,
  onRemove,
}: {
  index: number;
  count: number;
  disabled: boolean;
  onMove: (delta: number) => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" className={CHIP} disabled={disabled || index === 0} onClick={() => onMove(-1)} aria-label="Move up">
        Up
      </button>
      <button type="button" className={CHIP} disabled={disabled || index === count - 1} onClick={() => onMove(1)} aria-label="Move down">
        Down
      </button>
      <button type="button" className={ADMIN_BTN_DANGER} disabled={disabled} onClick={onRemove}>
        Remove
      </button>
    </div>
  );
}

function PointsEditor({
  label,
  items,
  disabled,
  addLabel,
  onChange,
}: {
  label: string;
  items: CareersPoint[];
  disabled: boolean;
  addLabel: string;
  onChange: (items: CareersPoint[]) => void;
}) {
  return (
    <div className="mt-5">
      <p className={ADMIN_LABEL}>{label}</p>
      <ul className="space-y-3">
        {items.map((item, index) => (
          <li key={index} className={ADMIN_ROW}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/40">{String(index + 1).padStart(2, "0")}</span>
              <RowControls
                index={index}
                count={items.length}
                disabled={disabled}
                onMove={(delta) => onChange(move(items, index, delta))}
                onRemove={() => onChange(items.filter((_, i) => i !== index))}
              />
            </div>
            <input
              className={ADMIN_FIELD_MT}
              placeholder="Title"
              value={item.title}
              disabled={disabled}
              onChange={(e) => onChange(items.map((p, i) => (i === index ? { ...p, title: e.target.value } : p)))}
            />
            <textarea
              className={ADMIN_FIELD_MT}
              rows={3}
              placeholder="Body"
              value={item.body}
              disabled={disabled}
              onChange={(e) => onChange(items.map((p, i) => (i === index ? { ...p, body: e.target.value } : p)))}
            />
          </li>
        ))}
        {!items.length ? <li className="text-sm text-white/40">None yet.</li> : null}
      </ul>
      <button type="button" className={`${CHIP} mt-3`} disabled={disabled} onClick={() => onChange([...items, { title: "", body: "" }])}>
        {addLabel}
      </button>
    </div>
  );
}

function StringListEditor({
  label,
  items,
  disabled,
  addLabel,
  placeholder,
  onChange,
}: {
  label: string;
  items: string[];
  disabled: boolean;
  addLabel: string;
  placeholder: string;
  onChange: (items: string[]) => void;
}) {
  return (
    <div className="mt-5">
      <p className={ADMIN_LABEL}>{label}</p>
      <ul className="space-y-2">
        {items.map((item, index) => (
          <li key={index} className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              className="w-full rounded-2xl border border-white/15 bg-white/[0.06] px-3.5 py-2.5 text-sm text-white placeholder:text-white/40 outline-none transition focus:border-white/40 [color-scheme:dark]"
              placeholder={placeholder}
              value={item}
              disabled={disabled}
              onChange={(e) => onChange(items.map((v, i) => (i === index ? e.target.value : v)))}
            />
            <RowControls
              index={index}
              count={items.length}
              disabled={disabled}
              onMove={(delta) => onChange(move(items, index, delta))}
              onRemove={() => onChange(items.filter((_, i) => i !== index))}
            />
          </li>
        ))}
        {!items.length ? <li className="text-sm text-white/40">None yet.</li> : null}
      </ul>
      <button type="button" className={`${CHIP} mt-3`} disabled={disabled} onClick={() => onChange([...items, ""])}>
        {addLabel}
      </button>
    </div>
  );
}

function TextField({
  label,
  value,
  disabled,
  onChange,
  rows,
  hint,
  error,
  placeholder,
  type,
}: {
  label: string;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
  rows?: number;
  hint?: string;
  error?: string;
  placeholder?: string;
  type?: string;
}) {
  const invalid = error ? " border-rose-400/60" : "";
  return (
    <label className={`${ADMIN_LABEL} mt-4`}>
      {label}
      {rows ? (
        <textarea
          className={ADMIN_FIELD_MT + invalid}
          rows={rows}
          value={value}
          placeholder={placeholder}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          className={ADMIN_FIELD_MT + invalid}
          type={type ?? "text"}
          value={value}
          placeholder={placeholder}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {error ? <span className={`block ${ERROR_TEXT}`}>{error}</span> : hint ? <span className={`block ${HINT_TEXT}`}>{hint}</span> : null}
    </label>
  );
}

function SaveNote({ state }: { state: SaveState }) {
  if (state.kind === "saved") return <span className="text-sm text-emerald-300">{state.note}</span>;
  if (state.kind === "error") return <span className="text-sm text-rose-300">{state.note}</span>;
  return null;
}

/* -------------------------------------------------------------- validation */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_RE = /^https?:\/\/\S+$/i;

function pageErrors(page: CareersPage) {
  const errors: Partial<Record<"headline" | "apply_email" | "video_url" | "video_poster_url", string>> = {};
  if (!page.headline.trim()) errors.headline = "Headline is required.";
  if (page.apply_email.trim() && !EMAIL_RE.test(page.apply_email.trim())) errors.apply_email = "Enter a valid email address.";
  if (page.video_url && !URL_RE.test(page.video_url.trim())) errors.video_url = "Use a full https:// link.";
  if (page.video_poster_url && !URL_RE.test(page.video_poster_url.trim())) errors.video_poster_url = "Use a full https:// link.";
  return errors;
}

function roleErrors(role: CareersRole) {
  const errors: Partial<Record<"title" | "apply_url", string>> = {};
  if (!role.title.trim()) errors.title = "Title is required.";
  if (role.apply_url.trim() && !URL_RE.test(role.apply_url.trim())) errors.apply_url = "Use a full https:// link, or leave empty.";
  return errors;
}

/** Strip blank list rows before saving. */
function cleanPoints(items: CareersPoint[]) {
  return items
    .map((p) => ({ title: p.title.trim(), body: p.body.trim() }))
    .filter((p) => p.title || p.body);
}

function cleanStrings(items: string[]) {
  return items.map((s) => s.trim()).filter(Boolean);
}

/* ------------------------------------------------------------------- desk */

export default function CareersDesk() {
  const [bundle, setBundle] = useState<CareersBundle | null>(null);
  const [loadErr, setLoadErr] = useState("");
  const [tab, setTab] = useState<Tab>("page");
  const [busy, setBusy] = useState(false);
  const [upload, setUpload] = useState<Upload | null>(null);

  const [page, setPage] = useState<CareersPage | null>(null);
  const [pageSave, setPageSave] = useState<SaveState>({ kind: "idle" });
  const [pageTouched, setPageTouched] = useState(false);

  const [role, setRole] = useState<CareersRole | null>(null);
  const [roleBase, setRoleBase] = useState<string>("");
  const [roleSave, setRoleSave] = useState<SaveState>({ kind: "idle" });
  const [roleTouched, setRoleTouched] = useState(false);
  const [listNote, setListNote] = useState<SaveState>({ kind: "idle" });
  const [blockedNote, setBlockedNote] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(API);
        const body = (await res.json().catch(() => ({}))) as CareersBundle & { error?: string };
        if (cancelled) return;
        if (!res.ok) throw new Error(body.error || "Could not load careers");
        setBundle(body);
        setPage(body.page);
      } catch (e) {
        if (!cancelled) setLoadErr(e instanceof Error ? e.message : "Could not load careers");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const pageDirty = useMemo(
    () => Boolean(bundle && page && JSON.stringify(page) !== JSON.stringify(bundle.page)),
    [bundle, page]
  );
  const roleDirty = Boolean(role && JSON.stringify(role) !== roleBase);
  const dirty = pageDirty || roleDirty;

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const ready = bundle?.ready === true;
  const locked = !ready || busy || upload !== null;

  async function post(payload: object): Promise<(CareersBundle & { focusId?: string }) | string> {
    setBusy(true);
    try {
      const res = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await res.json().catch(() => ({}))) as CareersBundle & { focusId?: string; error?: string };
      if (!res.ok) return body.error || `Could not save (${res.status})`;
      setBundle(body);
      return body;
    } catch (e) {
      return e instanceof Error ? e.message : "Could not save";
    } finally {
      setBusy(false);
    }
  }

  /* ---------------------------------------------------------- page actions */

  function editPage(patch: Partial<CareersPage>) {
    if (!page) return;
    setPage({ ...page, ...patch });
    setPageSave({ kind: "idle" });
  }

  async function savePage() {
    if (!page) return;
    setPageTouched(true);
    if (Object.keys(pageErrors(page)).length) {
      setPageSave({ kind: "error", note: "Fix the highlighted fields." });
      return;
    }
    const clean: CareersPage = {
      ...page,
      values: cleanPoints(page.values),
      hiring_steps: cleanPoints(page.hiring_steps),
      video_url: page.video_url?.trim() || null,
      video_poster_url: page.video_poster_url?.trim() || null,
    };
    const result = await post({ op: "save-page", page: clean });
    if (typeof result === "string") {
      setPageSave({ kind: "error", note: result });
      return;
    }
    setPage(result.page);
    setPageTouched(false);
    setPageSave({ kind: "saved", note: "Page saved." });
  }

  async function handleUpload(kind: UploadKind, file: File) {
    if (!page) return;
    setPageSave({ kind: "idle" });
    if (kind === "video" && !isVideoFile(file)) {
      setPageSave({ kind: "error", note: "Pick a video file (mp4, mov or webm)." });
      return;
    }
    if (kind === "poster" && !file.type.startsWith("image/")) {
      setPageSave({ kind: "error", note: "Pick an image file for the poster." });
      return;
    }
    setUpload({ slot: kind, name: file.name, percent: 0, phase: kind === "video" ? "preparing" : "uploading" });
    try {
      // Grab a still from the film first, so the poster appears with the video when none is set yet.
      let posterBlob: Blob | null = null;
      if (kind === "video" && !page.video_poster_url) {
        try {
          posterBlob = await captureVideoPosterBlob(file);
        } catch (captureErr) {
          console.warn("careers poster capture failed", captureErr);
        }
      }
      setUpload({ slot: kind, name: file.name, percent: 0, phase: "uploading" });
      const cap = posterBlob ? 92 : 100;
      const url = await uploadTo(kind, file, file.name, (percent) =>
        setUpload({ slot: kind, name: file.name, percent: Math.min(percent, cap), phase: "uploading" })
      );
      let posterUrl: string | null = null;
      if (posterBlob) {
        posterUrl = await uploadTo("poster", posterBlob, "poster.jpg", (percent) =>
          setUpload({ slot: kind, name: file.name, percent: 92 + Math.round(percent * 0.08), phase: "uploading" })
        );
      }
      setPage((current) => {
        if (!current) return current;
        if (kind === "poster") return { ...current, video_poster_url: url };
        return { ...current, video_url: url, video_poster_url: posterUrl ?? current.video_poster_url };
      });
      setPageSave({
        kind: "saved",
        note: kind === "video" ? "Film attached. Save the page to publish it." : "Poster attached. Save the page to publish it.",
      });
    } catch (e) {
      setPageSave({ kind: "error", note: e instanceof Error ? e.message : "Upload failed" });
    } finally {
      setUpload(null);
    }
  }

  /* ---------------------------------------------------------- role actions */

  function openRole(next: CareersRole | null) {
    if (roleDirty) {
      setBlockedNote(`Unsaved changes in ${role?.title || "this role"}. Save or discard them first.`);
      return;
    }
    setBlockedNote("");
    setRole(next);
    setRoleBase(next ? JSON.stringify(next) : "");
    setRoleTouched(false);
    setRoleSave({ kind: "idle" });
  }

  function discardRole() {
    setBlockedNote("");
    setRole(null);
    setRoleBase("");
    setRoleTouched(false);
    setRoleSave({ kind: "idle" });
  }

  function editRole(patch: Partial<CareersRole>) {
    if (!role) return;
    setRole({ ...role, ...patch });
    setRoleSave({ kind: "idle" });
  }

  async function saveRole() {
    if (!role) return;
    setRoleTouched(true);
    if (Object.keys(roleErrors(role)).length) {
      setRoleSave({ kind: "error", note: "Fix the highlighted fields." });
      return;
    }
    const clean: CareersRole = {
      ...role,
      title: role.title.trim(),
      apply_url: role.apply_url.trim(),
      responsibilities: cleanPoints(role.responsibilities),
      collaborators: cleanStrings(role.collaborators),
      first_30_days: cleanStrings(role.first_30_days),
    };
    const result = await post({ op: "save-role", role: clean });
    if (typeof result === "string") {
      setRoleSave({ kind: "error", note: result });
      return;
    }
    const saved = result.roles.find((r) => r.id === (result.focusId || role.id)) ?? null;
    setBlockedNote("");
    setRole(saved);
    setRoleBase(saved ? JSON.stringify(saved) : "");
    setRoleTouched(false);
    setRoleSave({ kind: "saved", note: "Role saved." });
  }

  async function quickToggle(item: CareersRole, patch: Pick<Partial<CareersRole>, "published" | "is_open">) {
    setListNote({ kind: "idle" });
    const result = await post({ op: "save-role", role: { ...item, ...patch } });
    if (typeof result === "string") {
      setListNote({ kind: "error", note: result });
      return;
    }
    // Keep an open, untouched editor in step with the list.
    if (role?.id === item.id && !roleDirty) {
      const fresh = result.roles.find((r) => r.id === item.id) ?? null;
      setRole(fresh);
      setRoleBase(fresh ? JSON.stringify(fresh) : "");
    }
    setListNote({ kind: "saved", note: "Updated." });
  }

  async function reorder(index: number, delta: number) {
    if (!bundle) return;
    const ids = move(bundle.roles, index, delta).map((r) => r.id);
    setListNote({ kind: "idle" });
    const result = await post({ op: "reorder-roles", ids });
    if (typeof result === "string") setListNote({ kind: "error", note: result });
  }

  async function deleteRole(item: CareersRole) {
    if (!window.confirm(`Delete ${item.title || "this role"}? This cannot be undone.`)) return;
    setListNote({ kind: "idle" });
    const result = await post({ op: "delete-role", id: item.id });
    if (typeof result === "string") {
      setListNote({ kind: "error", note: result });
      return;
    }
    if (role?.id === item.id) discardRole();
    setListNote({ kind: "saved", note: "Role deleted." });
  }

  /* ---------------------------------------------------------------- render */

  const pErr = page && pageTouched ? pageErrors(page) : {};
  const rErr = role && roleTouched ? roleErrors(role) : {};

  return (
    <div className="mx-auto max-w-4xl text-white">
      <p className="max-w-2xl text-sm leading-relaxed text-white/55">
        The careers page and its open roles. Roles stay hidden until published. Closed roles still show, marked as closed.
      </p>
      <Link href={CAREERS_HOME} className="mt-4 inline-block text-sm text-blue-300 underline underline-offset-4">
        Open the public page
      </Link>

      {!bundle && !loadErr ? <p className="mt-6 text-sm text-white/50">Loading careers…</p> : null}
      {loadErr ? <p className="mt-6 text-sm text-rose-300">{loadErr}</p> : null}
      {bundle && !ready ? (
        <p className="mt-6 rounded-2xl border border-amber-300/30 bg-amber-300/[0.06] p-4 text-sm leading-relaxed text-amber-100/90">
          Run <span className="font-mono text-white">supabase/migrations/112_careers.sql</span> in the Supabase SQL editor, then reload this desk.
          Editing is off until then.
        </p>
      ) : null}

      {bundle ? (
        <div className="mt-6 flex flex-wrap gap-2" role="tablist">
          {(["page", "roles"] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              className={tab === t ? ADMIN_PILL_ACTIVE : ADMIN_PILL_IDLE}
              onClick={() => setTab(t)}
            >
              {t === "page" ? `Page${pageDirty ? " •" : ""}` : `Roles (${bundle.roles.length})${roleDirty ? " •" : ""}`}
            </button>
          ))}
        </div>
      ) : null}

      {/* ------------------------------------------------------------ page tab */}
      {bundle && page && tab === "page" ? (
        <div className="mt-6 space-y-6">
          <section className={ADMIN_BUBBLE_PAD}>
            <p className={ADMIN_KICKER}>Top of page</p>
            <h2 className="mt-1 font-heading text-2xl">Intro</h2>
            <TextField label="Eyebrow" value={page.eyebrow} disabled={locked} onChange={(v) => editPage({ eyebrow: v })} />
            <TextField label="Headline" value={page.headline} disabled={locked} error={pErr.headline} onChange={(v) => editPage({ headline: v })} />
            <TextField label="Intro" rows={4} value={page.intro} disabled={locked} onChange={(v) => editPage({ intro: v })} />
          </section>

          <section className={ADMIN_BUBBLE_PAD}>
            <p className={ADMIN_KICKER}>Hero film</p>
            <h2 className="mt-1 font-heading text-2xl">Film</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <p className={ADMIN_LABEL}>Video</p>
                <UploadButton
                  label={page.video_url ? "Replace video" : "Upload video"}
                  accept="video/mp4,video/webm,video/quicktime,.mp4,.mov,.webm"
                  disabled={locked}
                  upload={upload}
                  slot="video"
                  onFile={(file) => void handleUpload("video", file)}
                />
              </div>
              <div>
                <p className={ADMIN_LABEL}>Poster image</p>
                <UploadButton
                  label={page.video_poster_url ? "Replace poster" : "Upload poster"}
                  accept="image/*"
                  disabled={locked}
                  upload={upload}
                  slot="poster"
                  onFile={(file) => void handleUpload("poster", file)}
                />
              </div>
            </div>

            {page.video_url ? (
              <div className="mt-4 overflow-hidden rounded-xl bg-black" style={{ aspectRatio: "16 / 9" }}>
                <video
                  key={page.video_url}
                  src={page.video_url}
                  poster={page.video_poster_url ?? undefined}
                  className="h-full w-full object-contain"
                  controls
                  playsInline
                  preload="metadata"
                />
              </div>
            ) : page.video_poster_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={page.video_poster_url} alt="" className="mt-4 w-full rounded-xl bg-black object-contain" style={{ aspectRatio: "16 / 9" }} />
            ) : (
              <p className="mt-4 text-sm text-white/40">No film. The page shows without a player.</p>
            )}

            <TextField
              label="Or paste a video link"
              value={page.video_url ?? ""}
              placeholder="https://…"
              disabled={locked}
              error={pErr.video_url}
              onChange={(v) => editPage({ video_url: v || null })}
            />
            <TextField
              label="Poster link"
              value={page.video_poster_url ?? ""}
              placeholder="https://…"
              disabled={locked}
              error={pErr.video_poster_url}
              onChange={(v) => editPage({ video_poster_url: v || null })}
            />
            <TextField label="Caption" value={page.video_caption} disabled={locked} onChange={(v) => editPage({ video_caption: v })} />
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className={ADMIN_BTN_DANGER} disabled={locked || !page.video_url} onClick={() => editPage({ video_url: null })}>
                Remove video
              </button>
              <button
                type="button"
                className={ADMIN_BTN_DANGER}
                disabled={locked || !page.video_poster_url}
                onClick={() => editPage({ video_poster_url: null })}
              >
                Remove poster
              </button>
            </div>
          </section>

          <section className={ADMIN_BUBBLE_PAD}>
            <p className={ADMIN_KICKER}>Culture</p>
            <h2 className="mt-1 font-heading text-2xl">How we work</h2>
            <TextField label="Section title" value={page.culture_title} disabled={locked} onChange={(v) => editPage({ culture_title: v })} />
            <TextField label="Body" rows={5} value={page.culture_body} disabled={locked} onChange={(v) => editPage({ culture_body: v })} />
            <PointsEditor label="Values" items={page.values} disabled={locked} addLabel="Add value" onChange={(values) => editPage({ values })} />
            <PointsEditor
              label="Hiring steps"
              items={page.hiring_steps}
              disabled={locked}
              addLabel="Add step"
              onChange={(hiring_steps) => editPage({ hiring_steps })}
            />
          </section>

          <section className={ADMIN_BUBBLE_PAD}>
            <p className={ADMIN_KICKER}>Applying</p>
            <h2 className="mt-1 font-heading text-2xl">Applications</h2>
            <TextField
              label="Apply email"
              type="email"
              value={page.apply_email}
              disabled={locked}
              error={pErr.apply_email}
              hint="Used when a role has no application link."
              onChange={(v) => editPage({ apply_email: v })}
            />
            <TextField label="Inclusion note" rows={3} value={page.inclusion_note} disabled={locked} onChange={(v) => editPage({ inclusion_note: v })} />
          </section>

          <div className="sticky bottom-4 z-10 flex flex-wrap items-center gap-3 rounded-full border border-white/12 bg-black/80 px-4 py-3 backdrop-blur">
            <button type="button" className={ADMIN_BTN} disabled={locked || !pageDirty} onClick={() => void savePage()}>
              {busy ? "Saving…" : "Save page"}
            </button>
            <button
              type="button"
              className={ADMIN_BTN_GHOST}
              disabled={locked || !pageDirty}
              onClick={() => {
                setPage(bundle.page);
                setPageTouched(false);
                setPageSave({ kind: "idle" });
              }}
            >
              Discard
            </button>
            {pageDirty && pageSave.kind === "idle" ? <span className="text-sm text-amber-200/80">Unsaved changes</span> : null}
            <SaveNote state={pageSave} />
          </div>
        </div>
      ) : null}

      {/* ----------------------------------------------------------- roles tab */}
      {bundle && tab === "roles" ? (
        <div className="mt-6 space-y-6">
          <section className={ADMIN_BUBBLE_PAD}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-heading text-2xl">Roles</h2>
                <p className="mt-1 text-sm text-white/45">Order here is the order on the site.</p>
              </div>
              <button
                type="button"
                className={ADMIN_BTN_GHOST}
                disabled={locked}
                onClick={() => openRole({ ...emptyRole(), sort_order: bundle.roles.length })}
              >
                New role
              </button>
            </div>
            {blockedNote ? <p className="mt-3 text-sm text-amber-200/90">{blockedNote}</p> : null}
            <div className="mt-2 min-h-5">
              <SaveNote state={listNote} />
            </div>

            <ul className="mt-3 space-y-3">
              {bundle.roles.map((item, index) => {
                const open = role?.id === item.id && Boolean(item.id);
                return (
                  <li key={item.id} className={`${ADMIN_ROW}${open ? " border-white/35" : ""}`}>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{item.title || "Untitled role"}</p>
                        <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-white/40">
                          {[item.department, item.location, item.employment_type].filter(Boolean).join(" · ") || "No details yet"}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          className={item.published ? CHIP_ON : CHIP}
                          disabled={locked}
                          aria-pressed={item.published}
                          onClick={() => void quickToggle(item, { published: !item.published })}
                        >
                          {item.published ? "Published" : "Draft"}
                        </button>
                        <button
                          type="button"
                          className={item.is_open ? CHIP_ON : CHIP}
                          disabled={locked}
                          aria-pressed={item.is_open}
                          onClick={() => void quickToggle(item, { is_open: !item.is_open })}
                        >
                          {item.is_open ? "Open" : "Closed"}
                        </button>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button type="button" className={CHIP} disabled={locked} onClick={() => openRole(open ? null : item)}>
                        {open ? "Close" : "Edit"}
                      </button>
                      <button
                        type="button"
                        className={CHIP}
                        disabled={locked}
                        onClick={() =>
                          openRole({
                            ...item,
                            id: "",
                            slug: "",
                            title: item.title ? `${item.title} (copy)` : "",
                            published: false,
                            sort_order: bundle.roles.length,
                          })
                        }
                      >
                        Duplicate
                      </button>
                      <button type="button" className={CHIP} disabled={locked || index === 0} onClick={() => void reorder(index, -1)}>
                        Up
                      </button>
                      <button
                        type="button"
                        className={CHIP}
                        disabled={locked || index === bundle.roles.length - 1}
                        onClick={() => void reorder(index, 1)}
                      >
                        Down
                      </button>
                      {item.published && item.slug ? (
                        <Link href={rolePath(item.slug)} target="_blank" className={CHIP}>
                          View on site
                        </Link>
                      ) : null}
                      <button type="button" className={ADMIN_BTN_DANGER} disabled={locked} onClick={() => void deleteRole(item)}>
                        Delete
                      </button>
                    </div>
                  </li>
                );
              })}
              {!bundle.roles.length ? <li className="text-sm text-white/45">No roles yet. Add one with New role.</li> : null}
            </ul>
          </section>

          {role ? (
            <section className={ADMIN_BUBBLE_PAD}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className={ADMIN_KICKER}>{role.id ? "Edit role" : "New role"}</p>
                  <h2 className="mt-1 font-heading text-2xl">{role.title || "Untitled role"}</h2>
                </div>
                {role.id && role.published && role.slug ? (
                  <Link href={rolePath(role.slug)} target="_blank" className="text-sm text-blue-300 underline underline-offset-4">
                    View on site
                  </Link>
                ) : null}
              </div>

              <TextField label="Title" value={role.title} disabled={locked} error={rErr.title} onChange={(v) => editRole({ title: v })} />
              <div className="grid gap-x-4 sm:grid-cols-2">
                <TextField
                  label="Department"
                  value={role.department}
                  disabled={locked}
                  hint="Broad track, used to group roles."
                  onChange={(v) => editRole({ department: v })}
                />
                <TextField label="Focus" value={role.focus} disabled={locked} onChange={(v) => editRole({ focus: v })} />
                <TextField label="Location" value={role.location} disabled={locked} onChange={(v) => editRole({ location: v })} />
                <TextField label="Employment type" value={role.employment_type} disabled={locked} onChange={(v) => editRole({ employment_type: v })} />
                <TextField label="Reports to" value={role.reports_to} disabled={locked} onChange={(v) => editRole({ reports_to: v })} />
                <TextField label="Pay" value={role.pay} disabled={locked} hint="Empty hides it." onChange={(v) => editRole({ pay: v })} />
              </div>
              <TextField
                label="Summary"
                rows={2}
                value={role.summary}
                disabled={locked}
                hint="One sentence, shown on the role card."
                onChange={(v) => editRole({ summary: v })}
              />
              <TextField label="About the role" rows={5} value={role.about} disabled={locked} onChange={(v) => editRole({ about: v })} />
              <PointsEditor
                label="Responsibilities"
                items={role.responsibilities}
                disabled={locked}
                addLabel="Add responsibility"
                onChange={(responsibilities) => editRole({ responsibilities })}
              />
              <StringListEditor
                label="Works with"
                items={role.collaborators}
                disabled={locked}
                addLabel="Add collaborator"
                placeholder="Team or role"
                onChange={(collaborators) => editRole({ collaborators })}
              />
              <TextField label="You own" rows={3} value={role.you_own} disabled={locked} onChange={(v) => editRole({ you_own: v })} />
              <TextField label="You flag" rows={3} value={role.you_flag} disabled={locked} onChange={(v) => editRole({ you_flag: v })} />
              <TextField label="Looking for" rows={4} value={role.looking_for} disabled={locked} onChange={(v) => editRole({ looking_for: v })} />
              <TextField label="AI fit" rows={3} value={role.ai_fit} disabled={locked} onChange={(v) => editRole({ ai_fit: v })} />
              <TextField
                label="How success is measured"
                rows={3}
                value={role.success_measures}
                disabled={locked}
                onChange={(v) => editRole({ success_measures: v })}
              />
              <StringListEditor
                label="First 30 days"
                items={role.first_30_days}
                disabled={locked}
                addLabel="Add item"
                placeholder="What they will do"
                onChange={(first_30_days) => editRole({ first_30_days })}
              />
              <TextField label="How to apply" rows={3} value={role.how_to_apply} disabled={locked} onChange={(v) => editRole({ how_to_apply: v })} />
              <TextField
                label="Application link"
                value={role.apply_url}
                placeholder="https://…"
                disabled={locked}
                error={rErr.apply_url}
                hint={`Empty means applicants email ${page?.apply_email || "the apply address"}.`}
                onChange={(v) => editRole({ apply_url: v })}
              />

              <div className="mt-5 flex flex-wrap gap-5 text-sm text-white/80">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={role.published} disabled={locked} onChange={(e) => editRole({ published: e.target.checked })} />
                  Published
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={role.is_open} disabled={locked} onChange={(e) => editRole({ is_open: e.target.checked })} />
                  Accepting applications
                </label>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button type="button" className={ADMIN_BTN} disabled={locked || (!roleDirty && Boolean(role.id))} onClick={() => void saveRole()}>
                  {busy ? "Saving…" : "Save role"}
                </button>
                <button type="button" className={ADMIN_BTN_GHOST} disabled={busy} onClick={discardRole}>
                  {roleDirty ? "Discard" : "Close"}
                </button>
                {roleDirty && roleSave.kind === "idle" ? <span className="text-sm text-amber-200/80">Unsaved changes</span> : null}
                <SaveNote state={roleSave} />
              </div>
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
