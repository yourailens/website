"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { PlannerClientItem, PlannerClientLink, PlannerClientPage, PlannerClientPrompt } from "@/data/planner";
import { AllClientsLink } from "@/components/planner/ClientWorkDesk";

const LINE =
  "h-12 w-full border-b border-white/15 bg-transparent text-[16px] text-white outline-none placeholder:text-white/30 focus:border-[#2f6cff]";

export default function ClientWorkPage({
  page,
  missing,
  isCeo,
}: {
  page: PlannerClientPage | null;
  missing: boolean;
  isCeo: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [name, setName] = useState(page?.client.name ?? "");
  const [removing, setRemoving] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  async function call(url: string, method: string, body?: unknown) {
    setError("");
    const res = await fetch(url, {
      method,
      headers: body ? { "content-type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      setError(data.error || "Could not save");
      return false;
    }
    router.refresh();
    return true;
  }

  if (missing || !page) {
    return (
      <p className="text-[15px] text-white/70">
        Run supabase/migrations/111_planner_client_work.sql in the Supabase SQL editor, then refresh.
      </p>
    );
  }

  const client = page.client;
  const base = `/api/planner/clients/${client.id}`;
  const videos = page.items.filter((item) => item.kind === "video");
  const work = page.items.filter((item) => item.kind === "work");
  const filmsDone = videos.filter((item) => item.done).length;

  async function rename() {
    const next = name.trim();
    if (!next || next === client.name) {
      setName(client.name);
      return;
    }
    const ok = await call(base, "PATCH", { name: next });
    if (!ok) setName(client.name);
  }

  async function removeClient() {
    setMenuOpen(false);
    if (!window.confirm(`Remove ${client.name}? Checklists, links, and prompts go with it.`)) return;
    setRemoving(true);
    const ok = await call(base, "DELETE");
    if (ok) window.location.assign("/planner/clients");
    else setRemoving(false);
  }

  return (
    <div className="mx-auto w-full max-w-[1080px] text-white">
      <AllClientsLink />
      <div className="mt-8 flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            onBlur={rename}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                (event.target as HTMLInputElement).blur();
              }
            }}
            aria-label="Client name"
            className="w-full bg-transparent text-[clamp(2rem,5vw,3rem)] font-bold leading-none tracking-tight text-white outline-none"
          />
          <p className="mt-3 text-[15px] text-white/45">
            {videos.length ? `${filmsDone} of ${videos.length} films` : "No films yet"}
          </p>
        </div>
        {isCeo ? (
          <div className="relative shrink-0">
            <button
              type="button"
              aria-label="Client actions"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
              className="grid h-10 w-10 place-items-center rounded-full text-white/70 hover:bg-white/10"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
                <circle cx="12" cy="5" r="1.7" />
                <circle cx="12" cy="12" r="1.7" />
                <circle cx="12" cy="19" r="1.7" />
              </svg>
            </button>
            {menuOpen ? (
              <>
                <button type="button" aria-label="Close" className="fixed inset-0 z-10 cursor-default" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 z-20 mt-1 min-w-[180px] rounded-2xl border border-white/15 bg-[#161618] p-1.5 shadow-[0_18px_40px_-16px_rgba(0,0,0,0.85)]">
                  <button
                    type="button"
                    onClick={removeClient}
                    disabled={removing}
                    className="w-full rounded-xl px-3 py-2.5 text-left text-[14px] text-[#ffb4b4] hover:bg-white/10"
                  >
                    Remove client
                  </button>
                </div>
              </>
            ) : null}
          </div>
        ) : null}
      </div>
      {error ? <p className="mt-4 text-[14px] text-[#ffb4b4]">{error}</p> : null}

      <div className="mt-12 grid items-start gap-14 lg:grid-cols-[minmax(0,1.35fr)_minmax(260px,0.75fr)]">
        <Checklist title="Films" kind="video" items={videos} base={base} call={call} numbered />
        <div className="space-y-14">
          <Checklist title="Also doing" kind="work" items={work} base={base} call={call} />
          <Links links={page.links} base={base} call={call} />
        </div>
      </div>

      <div className="mt-16 border-t border-white/10 pt-10">
        {page.promptsLocked ? <LockedPrompts /> : <Prompts page={page} base={base} call={call} />}
      </div>
    </div>
  );
}

function Checklist({
  title,
  kind,
  items,
  base,
  call,
  numbered = false,
}: {
  title: string;
  kind: "video" | "work";
  items: PlannerClientItem[];
  base: string;
  call: (url: string, method: string, body?: unknown) => Promise<boolean>;
  numbered?: boolean;
}) {
  const [titleDraft, setTitleDraft] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const done = items.filter((item) => item.done).length;

  async function add(event: React.FormEvent) {
    event.preventDefault();
    const next = titleDraft.trim();
    if (!next) return;
    const ok = await call(`${base}/items`, "POST", { kind, title: next });
    if (ok) setTitleDraft("");
  }

  async function toggle(item: PlannerClientItem) {
    setPending(item.id);
    await call(`${base}/items/${item.id}`, "PATCH", { done: !item.done });
    setPending(null);
  }

  return (
    <section>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[22px] font-semibold tracking-tight">{title}</h2>
        <span className="text-[14px] text-white/40">
          {done}/{items.length}
        </span>
      </div>
      <ul className="mt-2">
        {items.map((item, index) => (
          <li key={item.id} className="flex items-center gap-3 border-b border-white/10 py-3">
            {numbered ? (
              <span className="w-7 shrink-0 text-[13px] tabular-nums text-white/30">{String(index + 1).padStart(2, "0")}</span>
            ) : null}
            <button
              type="button"
              aria-pressed={item.done}
              aria-label={item.done ? "Mark not done" : "Mark done"}
              disabled={pending === item.id}
              onClick={() => toggle(item)}
              className={`grid h-6 w-6 shrink-0 place-items-center rounded-md border ${
                item.done ? "border-[#2f6cff] bg-[#2f6cff] text-white" : "border-white/30 text-transparent"
              }`}
            >
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" aria-hidden>
                <path d="M6 12.5 10 16.5 18 8" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <span className={`min-w-0 flex-1 text-[16px] leading-6 ${item.done ? "text-white/35 line-through" : "text-white"}`}>
              {item.title}
            </span>
            <button
              type="button"
              aria-label={`Remove ${item.title}`}
              onClick={() => call(`${base}/items/${item.id}`, "DELETE")}
              className="grid h-8 w-8 shrink-0 place-items-center text-[18px] text-white/30 hover:text-white"
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="mt-1 flex items-end gap-3">
        <input
          value={titleDraft}
          onChange={(event) => setTitleDraft(event.target.value)}
          placeholder={kind === "video" ? "Add a film" : "Add a piece of work"}
          className={LINE}
        />
        <button type="submit" disabled={!titleDraft.trim()} className="mb-2 shrink-0 text-[15px] font-semibold text-[#7eb6ff] disabled:opacity-30">
          Add
        </button>
      </form>
    </section>
  );
}

function Links({
  links,
  base,
  call,
}: {
  links: PlannerClientLink[];
  base: string;
  call: (url: string, method: string, body?: unknown) => Promise<boolean>;
}) {
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");

  async function add(event: React.FormEvent) {
    event.preventDefault();
    if (!label.trim() || !url.trim()) return;
    const ok = await call(`${base}/links`, "POST", { label, url });
    if (ok) {
      setLabel("");
      setUrl("");
    }
  }

  return (
    <section>
      <h2 className="text-[22px] font-semibold tracking-tight">From them</h2>
      <ul className="mt-2">
        {links.map((link) => (
          <li key={link.id} className="flex items-center gap-3 border-b border-white/10 py-3">
            <a href={openable(link.url)} target="_blank" rel="noreferrer" className="min-w-0 flex-1">
              <span className="block truncate text-[16px] text-white">{link.label}</span>
              <span className="block truncate text-[13px] text-white/40">{hostOf(link.url)}</span>
            </a>
            <button
              type="button"
              aria-label={`Remove ${link.label}`}
              onClick={() => call(`${base}/links/${link.id}`, "DELETE")}
              className="grid h-8 w-8 shrink-0 place-items-center text-[18px] text-white/30 hover:text-white"
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="mt-3 grid gap-2">
        <input value={label} onChange={(event) => setLabel(event.target.value)} placeholder="Name" className={LINE} />
        <div className="flex items-end gap-3">
          <input value={url} onChange={(event) => setUrl(event.target.value)} placeholder="Paste a link" className={LINE} />
          <button
            type="submit"
            disabled={!label.trim() || !url.trim()}
            className="mb-2 shrink-0 text-[15px] font-semibold text-[#7eb6ff] disabled:opacity-30"
          >
            Add
          </button>
        </div>
      </form>
    </section>
  );
}

function LockedPrompts() {
  return (
    <section>
      <h2 className="text-[22px] font-semibold tracking-tight">Prompts</h2>
      <div className="relative mt-6 min-h-[220px] overflow-hidden">
        <div className="pointer-events-none select-none space-y-4 blur-[7px]" aria-hidden>
          <div className="h-4 w-40 bg-white/25" />
          <div className="h-14 w-full max-w-xl bg-white/10" />
          <div className="h-4 w-28 bg-white/20" />
          <div className="h-14 w-full max-w-lg bg-white/10" />
        </div>
        <div className="absolute inset-0 flex items-center gap-4">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full border border-white/20 bg-black/80 text-white">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" aria-hidden>
              <rect x="5" y="10" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="1.8" />
              <path d="M8 10V7.5a4 4 0 0 1 8 0V10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </span>
          <p className="text-[16px] text-white">Only Sushmith can open these prompts.</p>
        </div>
      </div>
    </section>
  );
}

function Prompts({
  page,
  base,
  call,
}: {
  page: PlannerClientPage;
  base: string;
  call: (url: string, method: string, body?: unknown) => Promise<boolean>;
}) {
  const [groupName, setGroupName] = useState("");
  const [filter, setFilter] = useState("all");
  const [draft, setDraft] = useState({ title: "", category: "", group_id: "", body: "" });
  const categories = useMemo(() => {
    const found = new Set<string>();
    for (const prompt of page.prompts) {
      const category = prompt.category?.trim();
      if (category) found.add(category);
    }
    return [...found].sort((a, b) => a.localeCompare(b));
  }, [page.prompts]);
  const visible = page.prompts.filter((prompt) => filter === "all" || prompt.category === filter);
  const buckets = [
    ...page.groups.map((group) => ({
      id: group.id,
      name: group.name,
      prompts: visible.filter((prompt) => prompt.group_id === group.id),
    })),
    { id: "none", name: "Ungrouped", prompts: visible.filter((prompt) => !prompt.group_id) },
  ].filter((bucket) => bucket.id !== "none" || bucket.prompts.length > 0);

  async function addGroup(event: React.FormEvent) {
    event.preventDefault();
    const next = groupName.trim();
    if (!next) return;
    const ok = await call(`${base}/groups`, "POST", { name: next });
    if (ok) setGroupName("");
  }

  async function addPrompt(event: React.FormEvent) {
    event.preventDefault();
    if (!draft.title.trim() || !draft.body.trim()) return;
    const ok = await call(`${base}/prompts`, "POST", {
      title: draft.title,
      body: draft.body,
      category: draft.category,
      group_id: draft.group_id || null,
    });
    if (ok) setDraft({ title: "", category: "", group_id: draft.group_id, body: "" });
  }

  return (
    <section>
      <h2 className="text-[22px] font-semibold tracking-tight">Prompts</h2>
      <div className="mt-4 flex gap-4 overflow-x-auto">
        <FilterText on={filter === "all"} onClick={() => setFilter("all")}>
          All
        </FilterText>
        {categories.map((category) => (
          <FilterText key={category} on={filter === category} onClick={() => setFilter(category)}>
            {category}
          </FilterText>
        ))}
      </div>

      <form onSubmit={addGroup} className="mt-6 flex max-w-md items-end gap-3">
        <input value={groupName} onChange={(event) => setGroupName(event.target.value)} placeholder="New group" className={LINE} />
        <button type="submit" disabled={!groupName.trim()} className="mb-2 shrink-0 text-[15px] font-semibold text-[#7eb6ff] disabled:opacity-30">
          Add
        </button>
      </form>

      <div className="mt-8 space-y-10">
        {buckets.map((bucket) => (
          <div key={bucket.id}>
            {bucket.id === "none" ? (
              <h3 className="text-[16px] text-white/45">{bucket.name}</h3>
            ) : (
              <GroupName
                name={bucket.name}
                onSave={(name) => call(`${base}/groups/${bucket.id}`, "PATCH", { name })}
                onRemove={() => call(`${base}/groups/${bucket.id}`, "DELETE")}
              />
            )}
            <ul className="mt-3 divide-y divide-white/10 border-y border-white/10">
              {bucket.prompts.map((prompt) => (
                <PromptRow key={prompt.id} prompt={prompt} page={page} base={base} call={call} />
              ))}
            </ul>
            {!bucket.prompts.length ? <p className="mt-3 text-[14px] text-white/35">Nothing in this group.</p> : null}
          </div>
        ))}
      </div>

      <form onSubmit={addPrompt} className="mt-10 grid max-w-2xl gap-2">
        <div className="grid gap-2 sm:grid-cols-3">
          <input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} placeholder="Label" className={LINE} />
          <input
            value={draft.category}
            onChange={(event) => setDraft({ ...draft, category: event.target.value })}
            placeholder="Category"
            list="client-prompt-categories"
            className={LINE}
          />
          <select value={draft.group_id} onChange={(event) => setDraft({ ...draft, group_id: event.target.value })} className={`${LINE} [color-scheme:dark]`}>
            <option value="">No group</option>
            {page.groups.map((group) => (
              <option key={group.id} value={group.id}>
                {group.name}
              </option>
            ))}
          </select>
        </div>
        <datalist id="client-prompt-categories">
          {categories.map((category) => (
            <option key={category} value={category} />
          ))}
        </datalist>
        <textarea
          value={draft.body}
          onChange={(event) => setDraft({ ...draft, body: event.target.value })}
          placeholder="The prompt"
          rows={4}
          className="mt-2 w-full resize-y border-b border-white/15 bg-transparent py-3 text-[16px] leading-7 text-white outline-none placeholder:text-white/30 focus:border-[#2f6cff]"
        />
        <button
          type="submit"
          disabled={!draft.title.trim() || !draft.body.trim()}
          className="mt-3 h-11 w-fit rounded-full bg-[#2f6cff] px-5 text-[15px] font-semibold text-white disabled:opacity-40"
        >
          Save prompt
        </button>
      </form>
    </section>
  );
}

function FilterText({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`shrink-0 border-b pb-1 text-[15px] ${on ? "border-[#2f6cff] text-white" : "border-transparent text-white/45"}`}
    >
      {children}
    </button>
  );
}

function GroupName({
  name,
  onSave,
  onRemove,
}: {
  name: string;
  onSave: (name: string) => Promise<boolean>;
  onRemove: () => Promise<boolean>;
}) {
  const [value, setValue] = useState(name);
  return (
    <div className="flex min-w-0 items-center gap-4 border-l-2 border-[#2f6cff] pl-3">
      <input
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onBlur={() => {
          const next = value.trim();
          if (!next || next === name) {
            setValue(name);
            return;
          }
          void onSave(next).then((ok) => {
            if (!ok) setValue(name);
          });
        }}
        aria-label="Group name"
        className="min-w-0 flex-1 bg-transparent text-[18px] font-semibold text-white outline-none"
      />
      <button type="button" onClick={onRemove} className="text-[13px] text-white/35 hover:text-white">
        Remove
      </button>
    </div>
  );
}

function PromptRow({
  prompt,
  page,
  base,
  call,
}: {
  prompt: PlannerClientPrompt;
  page: PlannerClientPage;
  base: string;
  call: (url: string, method: string, body?: unknown) => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [draft, setDraft] = useState({
    title: prompt.title,
    category: prompt.category ?? "",
    group_id: prompt.group_id ?? "",
    body: prompt.body,
  });

  async function save(event: React.FormEvent) {
    event.preventDefault();
    const ok = await call(`${base}/prompts/${prompt.id}`, "PATCH", {
      title: draft.title,
      category: draft.category,
      group_id: draft.group_id || null,
      body: draft.body,
    });
    if (ok) setOpen(false);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(prompt.body);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } catch {
      setCopied(false);
    }
  }

  return (
    <li className="py-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 max-w-[68ch]">
          <p className="text-[17px] font-medium text-white">{prompt.title}</p>
          {prompt.category ? <p className="mt-1 text-[13px] text-[#9cc0ff]">{prompt.category}</p> : null}
          {open ? null : <p className="mt-2 whitespace-pre-wrap text-[15px] leading-7 text-white/70">{prompt.body}</p>}
        </div>
        <div className="flex shrink-0 gap-3 pt-1">
          <button type="button" onClick={copy} className="text-[13px] text-white/50 hover:text-white">
            {copied ? "Copied" : "Copy"}
          </button>
          <button type="button" onClick={() => setOpen((value) => !value)} className="text-[13px] text-white/50 hover:text-white">
            {open ? "Close" : "Edit"}
          </button>
        </div>
      </div>
      {open ? (
        <form onSubmit={save} className="mt-4 grid max-w-2xl gap-2">
          <div className="grid gap-2 sm:grid-cols-3">
            <input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} className={LINE} />
            <input
              value={draft.category}
              onChange={(event) => setDraft({ ...draft, category: event.target.value })}
              placeholder="Category"
              className={LINE}
            />
            <select value={draft.group_id} onChange={(event) => setDraft({ ...draft, group_id: event.target.value })} className={`${LINE} [color-scheme:dark]`}>
              <option value="">No group</option>
              {page.groups.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ))}
            </select>
          </div>
          <textarea
            value={draft.body}
            onChange={(event) => setDraft({ ...draft, body: event.target.value })}
            rows={4}
            className="mt-2 w-full resize-y border-b border-white/15 bg-transparent py-3 text-[16px] leading-7 text-white outline-none focus:border-[#2f6cff]"
          />
          <div className="mt-3 flex gap-4">
            <button type="submit" disabled={!draft.title.trim() || !draft.body.trim()} className="h-10 rounded-full bg-[#2f6cff] px-4 text-[14px] font-semibold text-white disabled:opacity-40">
              Save
            </button>
            <button type="button" onClick={() => call(`${base}/prompts/${prompt.id}`, "DELETE")} className="text-[14px] text-[#ffb4b4]">
              Delete
            </button>
          </div>
        </form>
      ) : null}
    </li>
  );
}

function hostOf(url: string) {
  try {
    return new URL(openable(url)).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function openable(url: string) {
  if (/^[a-z][a-z0-9+.-]*:/i.test(url)) return url;
  return `https://${url}`;
}
