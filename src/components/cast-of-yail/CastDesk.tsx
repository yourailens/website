"use client";

import { useState } from "react";
import type { CoyailPerson } from "@/data/cast-of-yail";

const NOTES: { key: keyof CoyailPerson; label: string }[] = [
  { key: "connection", label: "How it sits in them" },
  { key: "hurts", label: "What hurts" },
  { key: "pattern", label: "The difficult pattern" },
  { key: "loves", label: "How they love" },
  { key: "growth", label: "Where they could grow" },
  { key: "revealing_moment", label: "A revealing moment" },
];

export default function CastDesk({ people }: { people: CoyailPerson[] }) {
  const [activeId, setActiveId] = useState(people[0]?.id ?? "");
  const person = people.find((item) => item.id === activeId) ?? people[0] ?? null;

  if (!person) {
    return (
      <div className="px-5 py-10 sm:px-8">
        <h1 className="font-heading text-4xl leading-none">Nobody on the floor yet.</h1>
      </div>
    );
  }

  return (
    <div className="px-5 py-8 sm:px-8 lg:px-12 lg:py-12">
      <h1 className="max-w-md font-heading leading-[0.88]" style={{ fontSize: "clamp(2.4rem, 5vw, 4rem)" }}>
        The people on the floor.
      </h1>

      <ul className="relative mt-8 flex gap-2 overflow-x-auto pb-2" aria-label="Characters">
        {people.map((item) => {
          const on = item.id === person.id;
          return (
            <li key={item.id} className="shrink-0">
              <button
                type="button"
                onClick={() => setActiveId(item.id)}
                className={`flex items-center gap-2 border px-2 py-1.5 text-left ${
                  on
                    ? "border-sky-400/70 bg-sky-400/10 text-white shadow-[0_0_24px_rgba(56,189,248,0.25)]"
                    : "border-white/10 text-white/65 hover:border-white/30 hover:text-white"
                }`}
              >
                <span className="relative h-10 w-8 shrink-0 overflow-hidden bg-black">
                  {item.portrait_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.portrait_url} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center font-heading text-base text-white/80">
                      {item.name.slice(0, 1)}
                    </span>
                  )}
                </span>
                <span className="pr-1 font-heading text-lg leading-none">{item.name}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <article className="relative mt-10 grid items-end gap-8 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <div className="relative w-full" style={{ maxWidth: "16rem" }}>
          <div
            aria-hidden
            className="pointer-events-none absolute -inset-4"
            style={{ background: "radial-gradient(circle at 50% 40%, rgba(56,189,248,0.38), transparent 68%)" }}
          />
          <div className="relative overflow-hidden bg-black shadow-[0_0_0_1px_rgba(56,189,248,0.45)]" style={{ aspectRatio: "3 / 4" }}>
            {person.portrait_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={person.portrait_url} alt={person.name} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-end p-4">
                <p className="font-heading text-7xl leading-none text-white/20">{person.name.slice(0, 1)}</p>
              </div>
            )}
          </div>
        </div>
        <div className="min-w-0">
          <h2 className="font-heading leading-[0.85]" style={{ fontSize: "clamp(2.8rem, 6vw, 4.6rem)" }}>
            {person.name}
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/70">{person.epithet}</p>
          <p className="mt-4 max-w-xl font-heading text-[clamp(1.25rem,2vw,1.7rem)] leading-snug text-sky-200">
            {person.wound_title}
          </p>
        </div>
      </article>

      <dl className="relative mt-12 grid gap-8 sm:grid-cols-2">
        {NOTES.map((note) => {
          const value = person[note.key];
          if (typeof value !== "string" || !value) return null;
          return (
            <div key={note.key} className="border-t border-sky-400/25 pt-4">
              <dt className="text-xs text-sky-300/80">{note.label}</dt>
              <dd className="mt-2 max-w-xl text-sm leading-relaxed text-white/80">{value}</dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
