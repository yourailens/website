function reelCells(digit: number, turns: number) {
  const cells: number[] = [];
  for (let turn = 0; turn < turns; turn += 1) {
    for (let n = 0; n < 10; n += 1) cells.push(n);
  }
  for (let n = 0; n <= digit; n += 1) cells.push(n);
  return cells;
}

function SlotDigit({
  digit,
  turns,
  duration,
  size,
}: {
  digit: number;
  turns: number;
  duration: string;
  size: string;
}) {
  const cells = reelCells(digit, turns);
  const end = `calc(${cells.length - 1} * -1 * ${size})`;
  return (
    <span className="relative block overflow-hidden" style={{ height: size, width: "0.78em", fontSize: size }} aria-hidden>
      <span
        className="trust-slot flex flex-col"
        style={{ ["--slot-end" as string]: end, ["--slot-dur" as string]: duration }}
      >
        {cells.map((n, index) => (
          <span
            key={index}
            className="flex items-center justify-center font-heading leading-none text-white"
            style={{ height: size, fontSize: `calc(${size} * 0.82)` }}
          >
            {n}
          </span>
        ))}
      </span>
    </span>
  );
}

export default function HomeTrustStrip() {
  const size = "clamp(4.5rem, 12vw, 7.5rem)";
  const digits = [
    { n: 2, turns: 2, duration: "1.5s" },
    { n: 3, turns: 3, duration: "1.95s" },
    { n: 0, turns: 4, duration: "2.4s" },
  ];

  return (
    <section aria-label="AI content generated" className="border-y border-white/10 bg-black">
      <style>{`
        @keyframes trust-slot {
          from { transform: translateY(0); }
          to { transform: translateY(var(--slot-end)); }
        }
        .trust-slot {
          animation-name: trust-slot;
          animation-duration: var(--slot-dur, 1.8s);
          animation-timing-function: cubic-bezier(0.12, 0.72, 0.08, 1);
          animation-fill-mode: forwards;
        }
        @media (prefers-reduced-motion: reduce) {
          .trust-slot { animation: none; transform: translateY(var(--slot-end)); }
        }
      `}</style>
      <div className="flex items-end justify-center gap-3 px-5 py-8 sm:gap-5 sm:px-8">
        <p className="sr-only">230 minutes of AI content generated</p>
        <span className="relative flex items-end">
          <span className="pointer-events-none absolute inset-x-0 top-0 z-10 h-3 bg-gradient-to-b from-black to-transparent" />
          <span className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-3 bg-gradient-to-t from-black to-transparent" />
          {digits.map((digit) => (
            <SlotDigit key={digit.duration} digit={digit.n} turns={digit.turns} duration={digit.duration} size={size} />
          ))}
        </span>
        <div className="pb-1 sm:pb-2">
          <p className="font-heading leading-none text-blue-300" style={{ fontSize: "clamp(2.4rem, 6vw, 4.2rem)" }}>
            mins
          </p>
          <p className="mt-2 max-w-[12rem] font-body text-sm font-light leading-tight text-white/60">
            of AI content generated
          </p>
        </div>
      </div>
    </section>
  );
}
