import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache, type ReactNode } from "react";
import Navbar from "@/components/Navbar";
import { CAREERS_HOME, applyHref, rolePath, type CareersRole } from "@/data/careers";
import { getCareers, publishedCareers } from "@/lib/careers/load";

export const dynamic = "force-static";

type Params = { params: Promise<{ slug: string }> };

const loadPublished = cache(async () => publishedCareers(await getCareers()));

export async function generateStaticParams() {
  return (await loadPublished()).roles.map((role) => ({ slug: role.slug }));
}

async function findRole(slug: string) {
  const bundle = await loadPublished();
  const role = bundle.roles.find((r) => r.slug === slug) ?? null;
  return { page: bundle.page, role };
}

function siteUrl() {
  return (process.env.PUBLIC_SITE_URL?.trim() || "https://yourailens.studio").replace(/\/+$/, "");
}

function clip(text: string, max = 160) {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
}

/** Loose mapping from the free-text type to schema.org employmentType values. */
function employmentTypeLd(value: string): string | undefined {
  const v = value.toLowerCase();
  if (v.includes("intern")) return "INTERN";
  if (v.includes("part")) return "PART_TIME";
  if (v.includes("contract") || v.includes("freelance")) return "CONTRACTOR";
  if (v.includes("temp")) return "TEMPORARY";
  if (v.includes("full")) return "FULL_TIME";
  return undefined;
}

function jobPostingLd(role: CareersRole) {
  const description = [role.summary, role.about, role.looking_for].filter((part) => part.trim()).join("\n\n");
  const locality = role.location.split(",")[0]?.trim();
  const remote = /remote/i.test(role.location);
  const ld: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: role.title,
    description: description || role.title,
    url: `${siteUrl()}${rolePath(role.slug)}`,
    hiringOrganization: {
      "@type": "Organization",
      name: "YAIL Studios",
      sameAs: "https://yourailensstudios.com",
    },
  };
  const type = employmentTypeLd(role.employment_type);
  if (type) ld.employmentType = type;
  if (remote) ld.jobLocationType = "TELECOMMUTE";
  if (locality && !/^remote$/i.test(locality)) {
    ld.jobLocation = {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        addressLocality: locality,
        addressCountry: /india/i.test(role.location) || /bengaluru|bangalore/i.test(locality) ? "IN" : undefined,
      },
    };
  }
  return ld;
}

/** JSON for a <script> tag: escape "<" so DB text cannot close the tag. */
function safeJson(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const { role } = await findRole(slug);
  if (!role) return { title: "Role not found | YourAILens Studios" };
  const title = `${role.title} | Careers | YourAILens Studios`;
  const description = clip(role.summary || role.about) || `${role.title} at YourAILens Studios.`;
  const url = rolePath(role.slug);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url },
  };
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-white/10 py-10 sm:grid sm:grid-cols-[14rem_minmax(0,1fr)] sm:gap-10 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <h2 className="font-heading text-2xl leading-none text-white/90">{title}</h2>
      <div className="mt-4 max-w-2xl sm:mt-0">{children}</div>
    </section>
  );
}

function Prose({ text }: { text: string }) {
  return <p className="whitespace-pre-line text-[15px] leading-relaxed text-white/70">{text}</p>;
}

function has(text: string) {
  return Boolean(text.trim());
}

export default async function RolePage({ params }: Params) {
  const { slug } = await params;
  const { page, role } = await findRole(slug);
  if (!role) notFound();

  const href = applyHref(role, page);
  const external = /^https?:\/\//i.test(href);
  const meta: { label: string; value: string }[] = [
    { label: "Location", value: role.location },
    { label: "Type", value: role.employment_type },
    { label: "Reports to", value: role.reports_to },
    { label: "Pay", value: role.pay },
  ].filter((item) => has(item.value));
  const collaborators = role.collaborators.filter(has);
  const firstMonth = role.first_30_days.filter(has);

  const applyButton = role.is_open ? (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="inline-flex items-center rounded-md border border-blue-400/70 bg-blue-500/15 px-5 py-3 text-sm font-semibold text-white shadow-[inset_0_1px_0_rgba(96,165,250,0.3)] transition hover:border-blue-300 hover:bg-blue-500/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
    >
      Apply for this role
    </a>
  ) : (
    <span
      aria-disabled="true"
      className="inline-flex cursor-not-allowed items-center rounded-md border border-white/15 px-5 py-3 text-sm font-semibold text-white/40"
    >
      Applications closed
    </span>
  );

  return (
    <div className="ott-home relative min-h-screen overflow-x-hidden bg-black font-body text-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(jobPostingLd(role)) }} />
      <Navbar />

      <article className="mx-auto max-w-[90rem] px-5 pb-20 pt-28 sm:px-8 sm:pt-32 lg:px-16">
        <Link
          href={CAREERS_HOME}
          className="text-sm text-white/55 underline decoration-white/20 underline-offset-4 hover:text-white"
        >
          All roles
        </Link>

        <header className="mt-8 pb-10">
          {role.department || role.focus ? (
            <p className="text-sm text-blue-300">
              {[role.department, role.focus].filter(has).join(", ")}
            </p>
          ) : null}
          <h1 className="mt-3 max-w-4xl font-body text-[clamp(2.2rem,5.5vw,4.2rem)] font-semibold leading-[1.02] tracking-tight">
            {role.title}
          </h1>
          {has(role.summary) ? (
            <p className="mt-5 max-w-2xl text-base font-light leading-relaxed text-white/65 sm:text-lg">{role.summary}</p>
          ) : null}
          {!role.is_open ? (
            <p className="mt-5 inline-flex rounded-md border border-amber-300/40 px-2.5 py-1 text-xs font-semibold text-amber-200">
              Applications closed
            </p>
          ) : null}

          {meta.length ? (
            <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden border border-white/10 bg-white/10 lg:grid-cols-4">
              {meta.map((item) => (
                <div key={item.label} className="bg-black px-4 py-4 sm:px-5">
                  <dt className="text-xs text-white/45">{item.label}</dt>
                  <dd className="mt-1.5 text-sm font-semibold text-white">{item.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}

          <div className="mt-8">{applyButton}</div>
        </header>

        {has(role.about) ? (
          <Section title="About the role">
            <Prose text={role.about} />
          </Section>
        ) : null}

        {role.responsibilities.length ? (
          <Section title="What you will do">
            <ol className="space-y-6">
              {role.responsibilities.map((item, index) => (
                <li key={`${item.title}-${index}`} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-3">
                  <span className="font-heading text-2xl leading-none text-blue-300">{index + 1}</span>
                  <div>
                    {has(item.title) ? <p className="font-semibold leading-snug text-white">{item.title}</p> : null}
                    {has(item.body) ? (
                      <p className="mt-1.5 whitespace-pre-line text-[15px] leading-relaxed text-white/65">{item.body}</p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ol>
          </Section>
        ) : null}

        {collaborators.length ? (
          <Section title="Who you work with">
            <ul className="flex flex-wrap gap-2">
              {collaborators.map((name) => (
                <li key={name} className="rounded-md border border-white/15 px-3 py-1.5 text-sm text-white/75">
                  {name}
                </li>
              ))}
            </ul>
          </Section>
        ) : null}

        {has(role.you_own) || has(role.you_flag) ? (
          <Section title="Ownership">
            <div className="grid gap-8 lg:grid-cols-2">
              {has(role.you_own) ? (
                <div>
                  <h3 className="text-sm font-semibold text-blue-300">You own</h3>
                  <div className="mt-2">
                    <Prose text={role.you_own} />
                  </div>
                </div>
              ) : null}
              {has(role.you_flag) ? (
                <div>
                  <h3 className="text-sm font-semibold text-blue-300">You flag early</h3>
                  <div className="mt-2">
                    <Prose text={role.you_flag} />
                  </div>
                </div>
              ) : null}
            </div>
          </Section>
        ) : null}

        {has(role.looking_for) ? (
          <Section title="Who we are looking for">
            <Prose text={role.looking_for} />
          </Section>
        ) : null}

        {has(role.ai_fit) ? (
          <Section title="How AI fits">
            <Prose text={role.ai_fit} />
          </Section>
        ) : null}

        {has(role.success_measures) ? (
          <Section title="How success is measured">
            <Prose text={role.success_measures} />
          </Section>
        ) : null}

        {firstMonth.length ? (
          <Section title="Your first 30 days">
            <ul className="space-y-3">
              {firstMonth.map((item, index) => (
                <li key={`${item}-${index}`} className="flex gap-3 text-[15px] leading-relaxed text-white/70">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-400" aria-hidden />
                  <span className="whitespace-pre-line">{item}</span>
                </li>
              ))}
            </ul>
          </Section>
        ) : null}

        <Section title="How to apply">
          {has(role.how_to_apply) ? <Prose text={role.how_to_apply} /> : null}
          {!role.is_open ? (
            <p className="text-[15px] leading-relaxed text-white/60">
              This role is not taking applications right now. You can still write to{" "}
              <a
                href={`mailto:${page.apply_email}`}
                className="text-sky-300 underline decoration-sky-400/40 underline-offset-4 hover:text-white"
              >
                {page.apply_email}
              </a>
              .
            </p>
          ) : null}
          <div className="mt-6">{applyButton}</div>
        </Section>

        {has(page.inclusion_note) ? (
          <p className="mt-6 max-w-2xl border-t border-white/10 pt-8 text-sm leading-relaxed text-white/50">
            {page.inclusion_note}
          </p>
        ) : null}
      </article>
    </div>
  );
}
