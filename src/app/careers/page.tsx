import type { Metadata } from "next";
import { cache } from "react";
import Navbar from "@/components/Navbar";
import HeroFilm from "@/components/careers/HeroFilm";
import RoleBoard from "@/components/careers/RoleBoard";
import { CAREERS_HOME } from "@/data/careers";
import { getCareers, publishedCareers } from "@/lib/careers/load";

export const dynamic = "force-dynamic";

/** One DB read per request, shared by generateMetadata and the page. */
const loadCareers = cache(getCareers);

const FALLBACK_DESCRIPTION = "Open roles at YourAILens Studios.";

function clip(text: string, max = 160) {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
}

export async function generateMetadata(): Promise<Metadata> {
  const { page } = await loadCareers();
  const title = "Careers | YourAILens Studios";
  const description = clip(page.intro) || FALLBACK_DESCRIPTION;
  return {
    title,
    description,
    alternates: { canonical: CAREERS_HOME },
    openGraph: { title, description, url: CAREERS_HOME },
  };
}

const sectionPad = "mx-auto max-w-[90rem] px-5 sm:px-8 lg:px-16";

export default async function CareersPage() {
  const { page, roles } = publishedCareers(await loadCareers());
  const hasFilm = Boolean(page.video_url || page.video_poster_url);
  const hasCulture = Boolean(page.culture_body.trim() || page.values.length);

  return (
    <div className="ott-home relative min-h-screen overflow-x-hidden bg-black font-body text-white">
      <Navbar />

      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-40 left-1/2 h-[36rem] w-[60rem] -translate-x-1/2 rounded-full bg-blue-600/15 blur-[120px]"
        />
        <div className={`relative ${sectionPad} pb-14 pt-28 sm:pb-20 sm:pt-32`}>
          <div className={hasFilm ? "grid items-end gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14" : ""}>
            <div>
              {page.eyebrow ? <p className="text-sm text-blue-400">{page.eyebrow}</p> : null}
              <h1 className="mt-4 max-w-3xl font-body text-[clamp(2.4rem,6.5vw,4.8rem)] font-semibold leading-[0.98] tracking-tight">
                {page.headline}
              </h1>
              {page.intro ? (
                <p className="mt-6 max-w-xl whitespace-pre-line text-base font-light leading-relaxed text-white/65 sm:text-lg">
                  {page.intro}
                </p>
              ) : null}
              <a
                href="#open-roles"
                className="mt-8 inline-flex items-center gap-3 text-sm font-semibold text-white"
              >
                <span className="h-2 w-2 rounded-full bg-blue-400 shadow-[0_0_12px_rgba(96,165,250,0.9)]" aria-hidden />
                {roles.length ? `See open roles (${roles.length})` : "See open roles"}
              </a>
            </div>
            {hasFilm ? (
              <HeroFilm src={page.video_url} poster={page.video_poster_url} caption={page.video_caption} />
            ) : null}
          </div>
        </div>
      </section>

      {hasCulture ? (
        <section className="relative border-t border-white/10 bg-white/[0.02]">
          <div className={`${sectionPad} py-16 sm:py-20`}>
            <h2 className="font-body text-[clamp(1.6rem,3.4vw,2.6rem)] font-semibold leading-none tracking-tight">
              {page.culture_title || "How we work"}
            </h2>
            {page.culture_body.trim() ? (
              <p className="mt-5 max-w-2xl whitespace-pre-line text-sm font-light leading-relaxed text-white/60 sm:text-base">
                {page.culture_body}
              </p>
            ) : null}
            {page.values.length ? (
              <ul className="mt-10 grid gap-px overflow-hidden border border-white/10 bg-white/10 sm:grid-cols-2 xl:grid-cols-3">
                {page.values.map((value, index) => (
                  <li key={`${value.title}-${index}`} className="bg-black px-5 py-6 sm:px-6">
                    <p className="font-body text-lg font-semibold leading-snug tracking-tight">{value.title}</p>
                    {value.body ? (
                      <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-white/55">{value.body}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </section>
      ) : null}

      <section id="open-roles" className="relative scroll-mt-24 border-t border-white/10">
        <div className={`${sectionPad} py-16 sm:py-20`}>
          <h2 className="font-body text-[clamp(1.6rem,3.4vw,2.6rem)] font-semibold leading-none tracking-tight">
            Open roles
          </h2>
          {roles.length ? (
            <div className="mt-8">
              <RoleBoard roles={roles} />
            </div>
          ) : (
            <div className="mt-8 max-w-2xl border border-white/10 bg-white/[0.02] px-6 py-8">
              <p className="font-body text-lg font-semibold">No open roles right now</p>
              <p className="mt-2 text-sm leading-relaxed text-white/60">
                You can still write to us. Send a short note and links to your work to{" "}
                <a
                  href={`mailto:${page.apply_email}?subject=${encodeURIComponent("Speculative application")}`}
                  className="text-sky-300 underline decoration-sky-400/40 underline-offset-4 hover:text-white"
                >
                  {page.apply_email}
                </a>
                .
              </p>
            </div>
          )}
        </div>
      </section>

      {page.hiring_steps.length ? (
        <section className="relative border-t border-white/10 bg-white/[0.02]">
          <div className={`${sectionPad} py-16 sm:py-20`}>
            <h2 className="font-body text-[clamp(1.6rem,3.4vw,2.6rem)] font-semibold leading-none tracking-tight">
              How hiring works
            </h2>
            <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {page.hiring_steps.map((step, index) => (
                <li key={`${step.title}-${index}`} className="border-t border-blue-400/40 pt-4">
                  <p className="font-heading text-3xl leading-none text-blue-300">{index + 1}</p>
                  <p className="mt-3 font-body text-lg font-semibold leading-snug tracking-tight">{step.title}</p>
                  {step.body ? (
                    <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-white/55">{step.body}</p>
                  ) : null}
                </li>
              ))}
            </ol>
          </div>
        </section>
      ) : null}

      {page.inclusion_note.trim() ? (
        <section className="relative border-t border-white/10">
          <div className={`${sectionPad} py-12 sm:py-14`}>
            <p className="max-w-2xl whitespace-pre-line text-sm leading-relaxed text-white/55">{page.inclusion_note}</p>
          </div>
        </section>
      ) : null}
    </div>
  );
}
