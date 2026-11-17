"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { CAST_CAST, CAST_EPISODES, CAST_HOME, type CoyailShow } from "@/data/cast-of-yail";

const LINKS = [
  { href: CAST_HOME, id: "show", label: "The show" },
  { href: CAST_EPISODES, id: "episodes", label: "Episodes" },
  { href: CAST_CAST, id: "cast", label: "The cast" },
] as const;

export default function CastShell({
  show,
  active,
  gallery,
  children,
}: {
  show: CoyailShow;
  active: "show" | "episodes" | "cast";
  gallery?: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [menuOpen]);

  const brand = (
    <Link href={CAST_HOME} onClick={() => setMenuOpen(false)} className="block px-3 py-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={show.logo_url}
        alt={show.title}
        className="w-full object-contain"
        style={{ mixBlendMode: "screen" }}
      />
    </Link>
  );

  const nav = (
    <nav className="flex flex-col gap-0.5 px-2" aria-label="The Cast of YAIL">
      {LINKS.map((link) => {
        const on = link.id === active;
        return (
          <Link
            key={link.id}
            href={link.href}
            onClick={() => setMenuOpen(false)}
            aria-current={on ? "page" : undefined}
            className={`px-2.5 py-2 text-sm ${
              on
                ? "bg-blue-500/15 text-white shadow-[inset_2px_0_0_#38bdf8]"
                : "text-white/55 hover:bg-white/[0.04] hover:text-white"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );

  const rail = (close?: ReactNode) => (
    <>
      <div className="shrink-0 border-b border-white/10">
        <div className="flex items-center justify-between gap-2 px-3 py-3">
          <Link href="/" onClick={() => setMenuOpen(false)} className="min-w-0">
            <span className="block font-heading text-[0.95rem] leading-none tracking-wide text-white">
              YOUR<span className="text-sky-400">AI</span>LENS
            </span>
            <span className="mt-1 block text-[10px] text-white/40">Studios</span>
          </Link>
          {close}
        </div>
        {brand}
      </div>
      <div className="min-h-0 flex-1 py-3">{nav}</div>
      <Link
        href="/"
        onClick={() => setMenuOpen(false)}
        className="shrink-0 border-t border-white/10 px-4 py-3 text-xs text-white/45 hover:text-white"
      >
        Back to the studio
      </Link>
    </>
  );

  return (
    <div className="flex h-[100dvh] max-h-[100dvh] overflow-hidden bg-black font-body text-white">
      <aside className="hidden h-full w-44 shrink-0 flex-col border-r border-white/10 bg-black lg:flex">
        {rail()}
      </aside>

      <div
        className={`fixed inset-0 z-[80] lg:hidden ${menuOpen ? "pointer-events-auto" : "pointer-events-none"}`}
        aria-hidden={!menuOpen}
      >
        <button
          type="button"
          className={`absolute inset-0 bg-black/70 transition ${menuOpen ? "opacity-100" : "opacity-0"}`}
          aria-label="Close menu"
          onClick={() => setMenuOpen(false)}
        />
        <aside
          className={`absolute inset-y-0 left-0 flex h-full w-[min(16rem,86vw)] flex-col border-r border-white/10 bg-black transition ${
            menuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          {rail(
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="flex h-8 w-8 items-center justify-center border border-white/15 text-white/70"
              aria-label="Close"
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                <path d="M2 2l8 8M10 2L2 10" />
              </svg>
            </button>
          )}
        </aside>
      </div>

      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 55% 42% at 0% 0%, rgba(37,99,235,0.28), transparent 58%), radial-gradient(ellipse 40% 36% at 100% 8%, rgba(34,211,238,0.14), transparent 52%)",
          }}
        />
        <header className="relative z-20 flex h-12 shrink-0 items-center gap-3 border-b border-white/10 px-3 lg:hidden">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="flex h-9 w-9 flex-col items-center justify-center gap-1 border border-white/20"
            aria-label="Open menu"
          >
            <span className="block h-px w-4 bg-white" />
            <span className="block h-px w-4 bg-white" />
            <span className="block h-px w-4 bg-white" />
          </button>
          <p className="truncate font-heading text-lg leading-none">The Cast</p>
        </header>
        {gallery ? (
          <div className="relative z-10 min-h-0 flex-1 overflow-x-hidden overflow-y-auto lg:flex lg:flex-row lg:overflow-hidden">
            <div className="min-w-0 lg:min-h-0 lg:flex-1 lg:overflow-hidden">{children}</div>
            <aside className="border-t border-white/10 bg-black lg:flex lg:h-full lg:w-72 lg:shrink-0 lg:flex-col lg:overflow-hidden lg:border-l lg:border-t-0 xl:w-80">
              {gallery}
            </aside>
          </div>
        ) : (
          <div className="relative z-10 min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
        )}
      </div>
    </div>
  );
}
