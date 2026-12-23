import { useEffect, useState } from 'react';
import { LogoMark } from '@/components/ui/Logo';
import { cn } from '@/lib/utils';

const SPLASH_KEY = 'flowdesk.splash.seen';

export function shouldShowSplash(): boolean {
  try {
    return sessionStorage.getItem(SPLASH_KEY) !== '1';
  } catch {
    return true;
  }
}

/** Branded intro shown once per browser session. Respects reduced-motion by shortening the sequence. */
export function Splash({ onDone }: { onDone: () => void }) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const stay = reduced ? 500 : 3300;
    const t1 = window.setTimeout(() => setLeaving(true), stay);
    const t2 = window.setTimeout(() => {
      try {
        sessionStorage.setItem(SPLASH_KEY, '1');
      } catch {
        /* ignore */
      }
      onDone();
    }, stay + 550);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [onDone]);

  return (
    <div
      aria-label="Loading FlowDesk"
      role="status"
      className={cn(
        'fixed inset-0 z-[200] flex flex-col items-center justify-center overflow-hidden bg-ink-950 transition-all duration-500 ease-out',
        leaving ? 'pointer-events-none scale-[1.04] opacity-0' : 'opacity-100',
      )}
    >
      {/* ambient gradient orbs */}
      <div className="pointer-events-none absolute -left-32 -top-32 h-[28rem] w-[28rem] animate-float-slow rounded-full bg-brand-600/40 blur-[110px]" />
      <div className="pointer-events-none absolute -bottom-40 -right-32 h-[30rem] w-[30rem] animate-float-slow rounded-full bg-fuchsia-600/25 blur-[120px] [animation-delay:-4s]" />
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-[0.35] [mask-image:radial-gradient(circle_at_center,black,transparent_70%)]" />

      <div className="relative flex flex-col items-center">
        <div className="relative">
          <span className="absolute inset-0 rounded-3xl bg-brand-500/50 animate-pulse-ring" />
          <span className="absolute inset-0 rounded-3xl bg-brand-500/40 animate-pulse-ring [animation-delay:.6s]" />
          <div className="relative animate-scale-in rounded-3xl bg-white/5 p-3 ring-1 ring-white/15 backdrop-blur">
            <LogoMark animated className="h-20 w-20 drop-shadow-[0_10px_30px_rgba(99,102,241,.6)]" />
          </div>
        </div>

        <h1 className="mt-8 animate-text-reveal font-display text-5xl font-extrabold text-white sm:text-6xl">
          Flow<span className="bg-gradient-to-r from-brand-300 to-fuchsia-300 bg-clip-text text-transparent">Desk</span>
        </h1>
        <p className="mt-3 animate-fade-up text-sm font-medium tracking-wide text-slate-400 [animation-delay:1s]">
          Projects · Tasks · Invoices , in one place
        </p>

        <div className="mt-10 h-1 w-56 overflow-hidden rounded-full bg-white/10">
          <div className="h-full origin-left animate-splash-bar rounded-full bg-gradient-to-r from-brand-400 via-violet-400 to-fuchsia-400" />
        </div>
      </div>
    </div>
  );
}
