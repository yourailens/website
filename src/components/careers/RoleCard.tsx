import Link from "next/link";
import { rolePath, type CareersRole } from "@/data/careers";

/** One opening in the roles list. Presentational, safe in server and client trees. */
export default function RoleCard({ role }: { role: CareersRole }) {
  const meta = [role.location, role.employment_type].filter((part) => part.trim());

  return (
    <li>
      <Link
        href={rolePath(role.slug)}
        className="group grid gap-4 border-b border-white/10 px-1 py-7 transition-colors hover:bg-white/[0.025] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-10 sm:px-4"
      >
        <div className="min-w-0">
          {role.focus ? <p className="text-xs text-blue-300">{role.focus}</p> : null}
          <h3 className="mt-1.5 font-body text-xl font-semibold leading-tight tracking-tight text-white transition-colors group-hover:text-sky-200 sm:text-2xl">
            {role.title}
          </h3>
          {role.summary ? (
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/60">{role.summary}</p>
          ) : null}
        </div>
        <div className="flex flex-col gap-1.5 text-sm text-white/55 sm:items-end sm:text-right">
          {!role.is_open ? (
            <span className="mb-1 inline-flex w-fit items-center rounded-md border border-amber-300/40 px-2 py-0.5 text-[11px] font-semibold text-amber-200">
              Applications closed
            </span>
          ) : null}
          {meta.map((part) => (
            <span key={part}>{part}</span>
          ))}
          {role.pay.trim() ? <span className="text-white/80">{role.pay}</span> : null}
        </div>
      </Link>
    </li>
  );
}
