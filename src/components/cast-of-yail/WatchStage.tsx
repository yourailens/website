import type { ReactNode } from "react";

export default function WatchStage({
  kicker,
  title,
  detail,
  action,
  children,
}: {
  kicker?: string;
  title: ReactNode;
  detail?: string | null;
  action?: ReactNode;
  children: ReactNode;
}) {
  const reserve = detail ? "8.25rem" : "5.5rem";

  return (
    <div className="coyail-stage-box w-full px-3 py-4 sm:px-6">
      <style>{`
        @media (min-width: 1024px) {
          .coyail-stage-box {
            container-type: size;
            display: flex;
            align-items: center;
            justify-content: center;
            height: 100%;
            min-height: 0;
            overflow: hidden;
          }
          .coyail-stage-fit {
            width: min(100cqw, calc((100cqh - ${reserve}) * 4 / 3));
            max-height: 100%;
          }
        }
      `}</style>
      <div className="coyail-stage-fit flex w-full flex-col justify-center">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div className="min-w-0">
            {kicker ? <p className="truncate text-[11px] tracking-[0.42em] text-sky-300">{kicker}</p> : null}
            <h1 className="truncate font-heading text-3xl leading-none sm:text-4xl">{title}</h1>
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
        {detail ? <p className="mb-3 line-clamp-2 text-sm leading-snug text-white/60">{detail}</p> : null}
        {children}
      </div>
    </div>
  );
}
