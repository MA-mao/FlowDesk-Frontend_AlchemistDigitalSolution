import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ */
/* Bar chart – plain HTML/CSS so it is fully responsive and accessible */
/* ------------------------------------------------------------------ */
function niceMax(v: number): number {
  if (v <= 0) return 100;
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * pow;
}

export function BarChart({
  data,
  format,
  compactFormat,
  height = 232,
}: {
  data: { label: string; value: number }[];
  format: (n: number) => string;
  compactFormat?: (n: number) => string;
  height?: number;
}) {
  const max = niceMax(Math.max(...data.map((d) => d.value), 0));
  const ticks = [1, 0.75, 0.5, 0.25, 0].map((t) => t * max);
  const total = data.reduce((s, d) => s + d.value, 0);

  return (
    <div role="img" aria-label={`Bar chart. Total ${format(total)}.`}>
      <div className="flex gap-3" style={{ height }}>
        <div className="flex w-12 shrink-0 flex-col justify-between pb-6 text-right text-[11px] tabular-nums text-slate-400 sm:w-14">
          {ticks.map((t) => (
            <span key={t}>{(compactFormat ?? format)(t)}</span>
          ))}
        </div>
        <div className="relative flex-1 pb-6">
          {/* grid lines */}
          <div className="absolute inset-x-0 bottom-6 top-[7px] flex flex-col justify-between">
            {ticks.map((t) => (
              <div key={t} className="h-px w-full bg-slate-200/80 dark:bg-white/[0.07]" />
            ))}
          </div>
          {/* bars */}
          <div className="relative flex h-full items-end justify-between gap-2 px-1 sm:gap-4">
            {data.map((d, i) => {
              const pct = max ? (d.value / max) * 100 : 0;
              return (
                <div key={d.label} className="group relative flex h-full flex-1 flex-col justify-end">
                  <div className="relative flex flex-1 items-end">
                    <button
                      type="button"
                      aria-label={`${d.label}: ${format(d.value)}`}
                      className="peer relative w-full origin-bottom animate-grow-y rounded-t-lg bg-gradient-to-t from-brand-600 to-violet-400 outline-none transition-all duration-200 hover:brightness-110 focus-visible:ring-2 focus-visible:ring-brand-400"
                      style={{ height: `${Math.max(pct, d.value > 0 ? 3 : 0)}%`, animationDelay: `${i * 70}ms` }}
                    />
                    <span className="pointer-events-none absolute -top-9 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white opacity-0 shadow-lift transition-opacity peer-hover:opacity-100 peer-focus-visible:opacity-100 dark:bg-white dark:text-slate-900">
                      {format(d.value)}
                    </span>
                  </div>
                  <span className="absolute -bottom-6 left-0 right-0 text-center text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {d.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Donut chart                                                        */
/* ------------------------------------------------------------------ */
export interface DonutSegment {
  label: string;
  value: number;
  color: string; // hex
}

export function DonutChart({
  segments,
  centerValue,
  centerLabel,
  className,
}: {
  segments: DonutSegment[];
  centerValue: string;
  centerLabel: string;
  className?: string;
}) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(t);
  }, []);

  const total = segments.reduce((s, x) => s + x.value, 0);
  const r = 70;
  const c = 2 * Math.PI * r;
  const gap = total > 0 && segments.filter((s) => s.value > 0).length > 1 ? 4 : 0;
  let offset = 0;

  return (
    <div className={cn('flex flex-col items-center gap-6 sm:flex-row lg:flex-col xl:flex-row', className)}>
      <div className="relative h-44 w-44 shrink-0" role="img" aria-label={segments.map((s) => `${s.label}: ${s.value}`).join(', ')}>
        <svg viewBox="0 0 180 180" className="h-full w-full -rotate-90">
          <circle cx="90" cy="90" r={r} fill="none" strokeWidth="18" className="stroke-slate-200/80 dark:stroke-white/[0.07]" />
          {total > 0 &&
            segments.map((s) => {
              if (s.value <= 0) return null;
              const len = Math.max((s.value / total) * c - gap, 0);
              const el = (
                <circle
                  key={s.label}
                  cx="90"
                  cy="90"
                  r={r}
                  fill="none"
                  stroke={s.color}
                  strokeWidth="18"
                  strokeLinecap="round"
                  strokeDasharray={`${ready ? len : 0} ${c}`}
                  strokeDashoffset={-offset}
                  style={{ transition: 'stroke-dasharray 1s cubic-bezier(.2,.8,.2,1)' }}
                />
              );
              offset += (s.value / total) * c;
              return el;
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">{centerValue}</span>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{centerLabel}</span>
        </div>
      </div>

      <ul className="grid w-full flex-1 grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-1 lg:grid-cols-2 xl:grid-cols-1">
        {segments.map((s) => (
          <li key={s.label} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
              {s.label}
            </span>
            <span className="font-semibold tabular-nums text-slate-900 dark:text-white">{s.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
