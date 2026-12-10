"use client";

import { useMemo, useState } from "react";
import type { CareersRole } from "@/data/careers";
import RoleCard from "./RoleCard";

const ALL = "All";

function departmentOf(role: CareersRole) {
  return role.department.trim() || "Other";
}

/** Open roles grouped by department, with a department filter when there is more than one. */
export default function RoleBoard({ roles }: { roles: CareersRole[] }) {
  const departments = useMemo(() => {
    const seen: string[] = [];
    for (const role of roles) {
      const dept = departmentOf(role);
      if (!seen.includes(dept)) seen.push(dept);
    }
    return seen;
  }, [roles]);

  const [active, setActive] = useState<string>(ALL);
  const shown = active === ALL ? departments : departments.filter((dept) => dept === active);

  return (
    <div>
      {departments.length > 1 ? (
        <div role="group" aria-label="Filter by department" className="flex flex-wrap gap-2">
          {[ALL, ...departments].map((dept) => {
            const on = dept === active;
            const count = dept === ALL ? roles.length : roles.filter((role) => departmentOf(role) === dept).length;
            return (
              <button
                key={dept}
                type="button"
                onClick={() => setActive(dept)}
                aria-pressed={on}
                className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                  on
                    ? "border-blue-400/70 bg-blue-500/15 text-white"
                    : "border-white/15 text-white/60 hover:border-white/35 hover:text-white"
                }`}
              >
                {dept}
                <span className={on ? "text-blue-300" : "text-white/35"}>{count}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      <div className="mt-8 space-y-12">
        {shown.map((dept) => (
          <section key={dept} aria-labelledby={`dept-${slugify(dept)}`}>
            <h3
              id={`dept-${slugify(dept)}`}
              className="border-b border-white/15 pb-3 font-heading text-2xl leading-none text-white/90"
            >
              {dept}
            </h3>
            <ul>
              {roles
                .filter((role) => departmentOf(role) === dept)
                .map((role) => (
                  <RoleCard key={role.id || role.slug} role={role} />
                ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

function slugify(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
