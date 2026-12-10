"use client";

import { useState } from "react";
import type { PlannerClient } from "@/data/planner";
import { useSetPlannerHeader } from "@/components/planner/planner-header";

type Video = PlannerClient["videos"][number];

export function AllClientsLink() {
  return (
    <a
      href="/planner/clients"
      className="inline-flex h-10 items-center gap-1 rounded-full border border-white/15 bg-white/[0.04] pl-2.5 pr-3.5 text-[14px] font-medium text-white hover:border-white/30"
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden>
        <path d="M14.5 6.5 9 12l5.5 5.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      All clients
    </a>
  );
}

export default function ClientWorkDesk({
  clients,
  missing,
}: {
  clients: PlannerClient[];
  missing: boolean;
}) {
  useSetPlannerHeader({ kind: "clients", count: clients.length });
  const shape = clients.map((client) => `${client.id}:${client.videos.map((video) => video.id).join(",")}`).join("|");
  const [seen, setSeen] = useState(shape);
  const [rows, setRows] = useState(clients);
  if (shape !== seen) {
    setSeen(shape);
    setRows(clients);
  }

  function toggle(clientId: string, video: Video) {
    const next = !video.done;
    setRows((current) =>
      current.map((client) => {
        if (client.id !== clientId) return client;
        return {
          ...client,
          videos_done: client.videos_done + (next ? 1 : -1),
          videos: client.videos.map((item) => (item.id === video.id ? { ...item, done: next } : item)),
        };
      }),
    );
    void fetch(`/api/planner/clients/${clientId}/items/${video.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ done: next }),
    }).then((res) => {
      if (res.ok) return;
      setRows((current) =>
        current.map((client) => {
          if (client.id !== clientId) return client;
          return {
            ...client,
            videos_done: client.videos_done + (next ? -1 : 1),
            videos: client.videos.map((item) => (item.id === video.id ? { ...item, done: video.done } : item)),
          };
        }),
      );
    });
  }

  return (
    <div className="mx-auto w-full max-w-[1080px] text-white">
      <div className="flex items-end justify-between gap-4">
        <h2 className="text-[clamp(2rem,5vw,3rem)] font-bold leading-none tracking-tight">Clients</h2>
        <p className="pb-1 text-[15px] text-white/40">{clients.length}</p>
      </div>

      {missing ? (
        <p className="mt-8 text-[15px] text-white/70">
          Run supabase/migrations/111_planner_client_work.sql in the Supabase SQL editor, then refresh.
        </p>
      ) : null}

      {rows.length ? (
        <ul className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((client) => (
            <li key={client.id} className="min-w-0">
              <article className="flex aspect-square flex-col overflow-hidden rounded-[28px] border border-white/25 bg-white/[0.07] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] backdrop-blur-2xl">
                <a href={`/planner/clients/${client.id}`} className="block truncate text-[22px] font-bold leading-tight hover:text-white/80">
                  {client.name}
                </a>
                <p className="mt-1 text-[13px] text-white/40">
                  {client.videos_done}/{client.videos_total} films
                </p>
                {client.videos.length ? (
                  <ul className="scrollbar-hide mt-4 min-h-0 flex-1 space-y-1 overflow-y-auto">
                    {client.videos.map((video) => (
                      <li key={video.id} className="flex min-w-0 items-center gap-2.5 py-1.5">
                        <button
                          type="button"
                          aria-pressed={video.done}
                          aria-label={video.done ? `Mark not done: ${video.title}` : `Mark done: ${video.title}`}
                          onClick={() => toggle(client.id, video)}
                          className={`grid h-6 w-6 shrink-0 place-items-center rounded-md border ${
                            video.done ? "border-[#2f6cff] bg-[#2f6cff] text-white" : "border-white/30 text-transparent"
                          }`}
                        >
                          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" aria-hidden>
                            <path d="M6 12.5 10 16.5 18 8" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </button>
                        <span title={video.title} className={`min-w-0 flex-1 truncate text-[15px] ${video.done ? "text-white/35 line-through" : "text-white"}`}>
                          {video.title}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 text-[14px] text-white/35">No films yet.</p>
                )}
              </article>
            </li>
          ))}
        </ul>
      ) : missing ? null : (
        <p className="mt-10 text-[16px] text-white/50">No clients yet.</p>
      )}
    </div>
  );
}
