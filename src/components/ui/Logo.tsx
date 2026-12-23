import { useId } from 'react';
import { cn } from '@/lib/utils';

export function LogoMark({ className, animated = false }: { className?: string; animated?: boolean }) {
  const gid = useId();
  return (
    <svg viewBox="0 0 64 64" className={cn('h-9 w-9', className)} aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#818cf8" />
          <stop offset="1" stopColor="#4741cc" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${gid})`} />
      <path
        d="M18 20h20a6 6 0 0 1 0 12H26"
        fill="none"
        stroke="#fff"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={animated ? 'animate-draw-stroke' : undefined}
        style={animated ? { strokeDasharray: 120 } : undefined}
      />
      <path
        d="M26 32h12a6 6 0 0 1 0 12H22"
        fill="none"
        stroke="#fff"
        strokeOpacity=".72"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={animated ? 'animate-draw-stroke' : undefined}
        style={animated ? { strokeDasharray: 120, animationDelay: '.45s' } : undefined}
      />
    </svg>
  );
}

export function Logo({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark />
      <span className={cn('font-display text-xl font-extrabold tracking-tight', light ? 'text-white' : 'text-slate-900 dark:text-white')}>
        Flow<span className={light ? 'text-brand-200' : 'text-brand-600 dark:text-brand-400'}>Desk</span>
      </span>
    </span>
  );
}
