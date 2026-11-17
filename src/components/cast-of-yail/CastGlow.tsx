import type { ReactNode } from "react";

export default function CastGlow({ children }: { children: ReactNode }) {
  return (
    <div className="relative">
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-8"
        style={{
          background:
            "radial-gradient(ellipse at 50% 46%, rgba(37,99,235,0.55), rgba(34,211,238,0.16) 38%, transparent 70%)",
        }}
      />
      <div className="relative shadow-[0_0_0_1px_rgba(56,189,248,0.35),0_24px_80px_-24px_rgba(37,99,235,0.85)]">
        {children}
      </div>
    </div>
  );
}
