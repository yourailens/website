import Link from "next/link";

function ringLabel(fraction: number, label: string) {
  const angle = fraction * Math.PI * 2 - Math.PI / 2;
  const radius = 136;
  return (
    <text
      key={label}
      x={200 + Math.cos(angle) * radius}
      y={200 + Math.sin(angle) * radius}
      fill="rgba(248,250,252,0.72)"
      fontFamily="var(--font-comfortaa), system-ui, sans-serif"
      fontSize="12"
      letterSpacing="2.4"
      textAnchor="middle"
      dominantBaseline="middle"
    >
      {label}
    </text>
  );
}

function barrelTicks() {
  const ticks = [];
  for (let i = 0; i < 72; i += 1) {
    const major = i % 6 === 0;
    const angle = (i / 72) * Math.PI * 2 - Math.PI / 2;
    const inner = major ? 154 : 162;
    const outer = 176;
    ticks.push(
      <line
        key={i}
        x1={200 + Math.cos(angle) * inner}
        y1={200 + Math.sin(angle) * inner}
        x2={200 + Math.cos(angle) * outer}
        y2={200 + Math.sin(angle) * outer}
        stroke={major ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.28)"}
        strokeWidth={major ? 1.6 : 0.8}
      />
    );
  }
  return ticks;
}

function RateLens() {
  return (
    <div className="relative mx-auto aspect-square w-[min(100%,20.5rem)] sm:w-[22rem]">
      <style>{`
        @keyframes rate-barrel {
          to { transform: rotate(360deg); }
        }
        .rate-barrel {
          transform-origin: 200px 200px;
          animation: rate-barrel 64s linear infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .rate-barrel { animation: none; }
        }
      `}</style>
      <svg viewBox="0 0 400 400" className="h-full w-full" aria-hidden>
        <circle cx="200" cy="200" r="188" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
        <circle cx="200" cy="200" r="118" fill="#05070d" stroke="rgba(96,165,250,0.45)" strokeWidth="1.25" />
        <ellipse cx="168" cy="156" rx="46" ry="22" fill="rgba(255,255,255,0.05)" transform="rotate(-28 168 156)" />
        <g className="rate-barrel">{barrelTicks()}</g>
        <circle cx="200" cy="200" r="146" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="16" />
        {ringLabel(0, "ADS")}
        {ringLabel(0.33, "FILMS")}
        {ringLabel(0.66, "STILLS")}
        <path d="M200 18 L206 32 H194 Z" fill="white" />
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <p className="font-heading text-[4.6rem] leading-none tracking-[-0.04em] text-white sm:text-[5.1rem]">
          <span className="mr-[0.04em] font-body text-[0.46em] font-medium tracking-normal">₹</span>
          40k
        </p>
        <p className="mt-1 font-body text-sm font-light text-white/55">onwards</p>
      </div>
    </div>
  );
}

/** Closing rate. The lens animation is the price; the line says it is per minute. */
export default function HomeRate() {
  return (
    <section aria-label="Pricing per minute of video" className="bg-black px-5 pb-28 pt-4 sm:px-8 lg:px-16 xl:pl-52 xl:pr-10">
      <div className="border-t border-white/15 pt-16 sm:pt-20">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,28rem)_auto] lg:gap-x-16">
          <div>
            <p className="font-mono text-[10px] tracking-[0.32em] text-sky-300">PRICING</p>
            <h2 className="mt-4 max-w-[22rem] font-body text-[clamp(1.7rem,3.2vw,2.55rem)] font-semibold leading-[1.12] tracking-tight text-white">
              ₹40k onwards, per 1 minute of video.
            </h2>
            <p className="mt-8 font-body text-[clamp(1.45rem,2.8vw,2.05rem)] font-semibold leading-[1.15] tracking-tight">
            Start the minute.{" "}
            <Link
              href="/contact"
              className="group relative inline-flex items-baseline gap-2 rounded-md px-1 py-0.5 font-heading text-[1.05em] font-normal italic tracking-[0.04em] text-sky-300 transition hover:bg-sky-300/10 hover:text-sky-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-400"
            >
              <span
                aria-hidden
                className="pointer-events-none absolute inset-x-1 -bottom-0.5 h-px origin-left scale-x-100 bg-sky-300/70 transition duration-300 group-hover:scale-x-110 group-hover:bg-sky-200"
              />
              Contact now
              <span
                aria-hidden
                className="relative ml-0.5 inline-flex h-[0.95em] w-[1.35em] translate-y-[0.12em] items-center not-italic"
              >
                <span className="absolute left-0 top-1/2 h-[1.5px] w-[0.45em] -translate-y-1/2 origin-left rounded-full bg-sky-300/80 transition duration-300 group-hover:w-[0.75em] group-hover:bg-sky-200" />
                <svg
                  viewBox="0 0 18 18"
                  className="absolute right-0 top-1/2 h-[0.72em] w-[0.72em] -translate-y-1/2 text-sky-300 transition duration-300 group-hover:translate-x-0.5 group-hover:text-sky-200"
                  fill="none"
                >
                  <path
                    d="M6 3.5L12.5 9L6 14.5"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="absolute right-[-0.15em] top-1/2 h-[1.05em] w-[1.05em] -translate-y-1/2 rounded-full border border-sky-300/25 opacity-70 transition duration-300 group-hover:scale-110 group-hover:border-sky-200/50 group-hover:opacity-100" />
              </span>
            </Link>
            </p>
          </div>
          <RateLens />
        </div>
      </div>
    </section>
  );
}
