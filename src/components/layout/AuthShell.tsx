import type { ReactNode } from 'react';
import { CheckCircle2, FileText, KanbanSquare, MessageSquare, TrendingUp } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { ThemeToggle } from './ThemeToggle';

const FEATURES = [
  { icon: KanbanSquare, text: 'Kanban boards that keep every task moving' },
  { icon: TrendingUp, text: 'Milestones & deadlines clients can actually follow' },
  { icon: FileText, text: 'Print-ready invoices, always one click away' },
  { icon: MessageSquare, text: 'Comments on every task — no more email chains' },
];

export function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-brand-700 via-brand-800 to-ink-900 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="bg-grid absolute inset-0 opacity-30 [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_75%)]" />
        <div className="absolute -right-24 top-1/3 h-96 w-96 animate-float-slow rounded-full bg-fuchsia-500/30 blur-[100px]" />
        <div className="absolute -bottom-24 -left-10 h-80 w-80 animate-float-slow rounded-full bg-sky-400/20 blur-[90px] [animation-delay:-5s]" />

        <Logo light className="relative" />

        <div className="relative max-w-lg">
          <h2 className="font-display text-4xl font-extrabold leading-[1.1] text-white xl:text-5xl">
            Run client work
            <br />
            <span className="bg-gradient-to-r from-brand-200 to-fuchsia-200 bg-clip-text text-transparent">without the chaos.</span>
          </h2>
          <p className="mt-5 text-base text-brand-100/80">
            One calm workspace where your agency and your clients track projects, review progress and settle invoices.
          </p>
          <ul className="mt-9 space-y-4">
            {FEATURES.map(({ icon: Icon, text }, i) => (
              <li key={text} className="flex animate-fade-up items-center gap-3.5 text-[15px] text-brand-50" style={{ animationDelay: `${0.15 + i * 0.1}s` }}>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15 backdrop-blur">
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        {/* floating preview cards */}
        <div className="pointer-events-none absolute right-10 top-24 hidden w-60 animate-float rounded-2xl bg-white/10 p-4 ring-1 ring-white/20 backdrop-blur-md xl:block">
          <p className="text-xs font-medium text-brand-100/80">Website redesign</p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/15">
            <div className="h-full w-[68%] rounded-full bg-gradient-to-r from-emerald-300 to-teal-200" />
          </div>
          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="text-brand-100/80">3 of 5 milestones</span>
            <span className="font-bold text-white">68%</span>
          </div>
        </div>
        <div className="pointer-events-none absolute bottom-40 right-14 hidden animate-float rounded-2xl bg-white/10 p-4 ring-1 ring-white/20 backdrop-blur-md [animation-delay:-2.5s] xl:block">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-200">
              <CheckCircle2 className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs text-brand-100/80">INV-2026-005</p>
              <p className="text-sm font-bold">Paid · $9,020.00</p>
            </div>
          </div>
        </div>

        <p className="relative text-xs text-brand-200/60">© {new Date().getFullYear()} FlowDesk. Built for agencies and the clients they love.</p>
      </aside>

      {/* Form panel */}
      <main className="relative flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between lg:justify-end">
          <Logo className="lg:hidden" />
          <ThemeToggle />
        </div>

        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-8">
          <div className="animate-fade-up">
            <h1 className="text-3xl font-extrabold sm:text-[2rem]">{title}</h1>
            <p className="mt-2 text-[15px] text-slate-500 dark:text-slate-400">{subtitle}</p>
          </div>
          <div className="mt-8 animate-fade-up [animation-delay:.08s]">{children}</div>
          <div className="mt-8 animate-fade-up text-center text-sm text-slate-500 [animation-delay:.16s] dark:text-slate-400">{footer}</div>
        </div>
      </main>
    </div>
  );
}
