import { Link } from 'react-router-dom';
import { ArrowRight, CalendarClock, CheckSquare, DollarSign, FileWarning, FolderKanban, Receipt, type LucideIcon } from 'lucide-react';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useApi } from '@/hooks/useApi';
import { useDocumentTitle } from '@/hooks/useMisc';
import { BarChart, DonutChart } from '@/components/charts/Charts';
import { AnimatedNumber, EmptyState, ErrorState, PageHeader, ProgressBar, Skeleton } from '@/components/ui/Primitives';
import { InvoiceStatusBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  cn,
  deadlineLabel,
  effectiveInvoiceStatus,
  formatCompactCurrency,
  formatCurrency,
  formatDate,
  greeting,
  invoiceTotal,
  projectProgress,
} from '@/lib/utils';
import type { Invoice, Project } from '@/types';

interface StatProps {
  label: string;
  value: number;
  format?: (n: number) => string;
  sub: string;
  icon: LucideIcon;
  gradient: string;
  alert?: boolean;
  delay: number;
}

function StatCard({ label, value, format, sub, icon: Icon, gradient, alert, delay }: StatProps) {
  return (
    <div className="card card-hover relative animate-fade-up overflow-hidden p-5" style={{ animationDelay: `${delay}ms` }}>
      <div className={cn('absolute -right-6 -top-6 h-24 w-24 rounded-full opacity-[0.12] blur-xl', gradient)} />
      <div className="flex items-start justify-between">
        <div className={cn('flex h-11 w-11 items-center justify-center rounded-xl text-white shadow-lg bg-gradient-to-br', gradient)}>
          <Icon className="h-5 w-5" />
        </div>
        {alert && (
          <span className="flex items-center gap-1.5 rounded-full bg-rose-100 px-2.5 py-1 text-[11px] font-bold text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-500" /> Needs attention
          </span>
        )}
      </div>
      <p className="mt-4 text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-1 font-display text-[1.75rem] font-extrabold leading-none tabular-nums text-slate-900 dark:text-white sm:text-3xl">
        <AnimatedNumber value={value} format={format} />
      </p>
      <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">{sub}</p>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card p-5">
            <Skeleton className="h-11 w-11 rounded-xl" />
            <Skeleton className="mt-4 h-4 w-24" />
            <Skeleton className="mt-2 h-8 w-32" />
            <Skeleton className="mt-3 h-3 w-36" />
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card p-6 lg:col-span-2">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="mt-6 h-56 w-full" />
        </div>
        <div className="card p-6">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="mx-auto mt-6 h-44 w-44 rounded-full" />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {[0, 1].map((i) => (
          <div key={i} className="card space-y-4 p-6">
            <Skeleton className="h-5 w-36" />
            {[0, 1, 2].map((j) => (
              <Skeleton key={j} className="h-14 w-full" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function ProjectRow({ p }: { p: Project }) {
  const progress = projectProgress(p);
  const dl = deadlineLabel(p.deadline);
  return (
    <Link
      to={`/projects/${p.id}`}
      className="group block rounded-xl border border-transparent p-3 transition hover:border-slate-200 hover:bg-slate-50 dark:hover:border-white/10 dark:hover:bg-white/[0.04]"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900 group-hover:text-brand-600 dark:text-white dark:group-hover:text-brand-300">{p.name}</p>
          <p className="truncate text-xs text-slate-500 dark:text-slate-400">{p.clientCompany ?? p.clientName ?? '—'}</p>
        </div>
        <span
          className={cn(
            'shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold',
            dl.tone === 'danger' && 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
            dl.tone === 'warning' && 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
            dl.tone === 'neutral' && 'bg-slate-100 text-slate-600 dark:bg-white/[0.07] dark:text-slate-300',
          )}
        >
          {dl.text}
        </span>
      </div>
      <ProgressBar value={progress} size="sm" showLabel className="mt-3" />
    </Link>
  );
}

function InvoiceRow({ inv }: { inv: Invoice }) {
  return (
    <Link
      to={`/invoices/${inv.id}`}
      className="group flex items-center justify-between gap-3 rounded-xl border border-transparent p-3 transition hover:border-slate-200 hover:bg-slate-50 dark:hover:border-white/10 dark:hover:bg-white/[0.04]"
    >
      <div className="min-w-0">
        <p className="truncate font-mono text-[13px] font-semibold text-slate-900 dark:text-white">{inv.number}</p>
        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
          {inv.clientCompany ?? inv.clientName} · due {formatDate(inv.dueDate)}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1.5">
        <span className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">{formatCurrency(invoiceTotal(inv))}</span>
        <InvoiceStatusBadge status={effectiveInvoiceStatus(inv)} />
      </div>
    </Link>
  );
}

export default function DashboardPage() {
  useDocumentTitle('Dashboard · FlowDesk');
  const { user, isAdmin } = useAuth();

  const { data, loading, error, reload } = useApi(async () => {
    const [summary, projects, invoices] = await Promise.all([api.dashboard.summary(), api.projects.list(), api.invoices.list()]);
    return { summary, projects, invoices };
  });

  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <div>
      <PageHeader
        title={
          <>
            {greeting()}, <span className="text-gradient">{user?.name.split(' ')[0]}</span> 👋
          </>
        }
        description={`${today} — ${isAdmin ? "here's how your agency is doing." : "here's where your projects stand."}`}
        actions={
          isAdmin ? (
            <Link to="/invoices/new">
              <Button leftIcon={<Receipt className="h-4 w-4" />}>New invoice</Button>
            </Link>
          ) : (
            <Link to="/projects">
              <Button variant="outline" rightIcon={<ArrowRight className="h-4 w-4" />}>
                View my projects
              </Button>
            </Link>
          )
        }
      />

      {loading && <DashboardSkeleton />}
      {error && !loading && <ErrorState message={error} onRetry={() => reload()} />}

      {data && !loading && (
        <DashboardBody data={data} isAdmin={!!isAdmin} />
      )}
    </div>
  );
}

function DashboardBody({
  data,
  isAdmin,
}: {
  data: { summary: Awaited<ReturnType<typeof api.dashboard.summary>>; projects: Project[]; invoices: Invoice[] };
  isAdmin: boolean;
}) {
  const { summary, projects, invoices } = data;
  const overdueInvoices = invoices.filter((i) => effectiveInvoiceStatus(i) === 'overdue');
  const overdueAmount = overdueInvoices.reduce((s, i) => s + invoiceTotal(i), 0);
  const totalTasks = Object.values(summary.tasksByStatus).reduce((a, b) => a + b, 0);

  const focusProjects = projects
    .filter((p) => p.status === 'active' || p.status === 'planning')
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
    .slice(0, 4);

  const attentionInvoices = invoices
    .filter((i) => ['overdue', 'sent'].includes(effectiveInvoiceStatus(i)))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 4);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Active projects"
          value={summary.activeProjects}
          sub={`${projects.length} project${projects.length === 1 ? '' : 's'} in total`}
          icon={FolderKanban}
          gradient="from-brand-500 to-violet-500"
          delay={0}
        />
        <StatCard
          label="Pending tasks"
          value={summary.pendingTasks}
          sub={`${summary.tasksByStatus.review} waiting for review`}
          icon={CheckSquare}
          gradient="from-sky-500 to-cyan-400"
          delay={70}
        />
        <StatCard
          label="Overdue invoices"
          value={summary.overdueInvoices}
          sub={summary.overdueInvoices ? `${formatCurrency(overdueAmount)} past due` : 'Nothing overdue — nice!'}
          icon={FileWarning}
          gradient="from-rose-500 to-orange-400"
          alert={summary.overdueInvoices > 0}
          delay={140}
        />
        {isAdmin ? (
          <StatCard
            label="Total revenue"
            value={summary.totalRevenue}
            format={formatCurrency}
            sub={`${formatCurrency(summary.outstandingBalance)} still outstanding`}
            icon={DollarSign}
            gradient="from-emerald-500 to-teal-400"
            delay={210}
          />
        ) : (
          <StatCard
            label="Balance due"
            value={summary.outstandingBalance}
            format={formatCurrency}
            sub={`${formatCurrency(summary.totalRevenue)} paid to date`}
            icon={DollarSign}
            gradient="from-emerald-500 to-teal-400"
            delay={210}
          />
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card animate-fade-up p-5 sm:p-6 lg:col-span-2" style={{ animationDelay: '120ms' }}>
          <div className="mb-6 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold">{isAdmin ? 'Revenue' : 'Payments made'}</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">Paid invoices over the last 6 months</p>
            </div>
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold tabular-nums text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
              {formatCompactCurrency(summary.revenueByMonth.reduce((s, m) => s + m.value, 0))}
            </span>
          </div>
          <BarChart data={summary.revenueByMonth} format={formatCurrency} compactFormat={formatCompactCurrency} />
        </section>

        <section className="card animate-fade-up p-5 sm:p-6" style={{ animationDelay: '180ms' }}>
          <div className="mb-6">
            <h2 className="text-base font-bold">Tasks by status</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">Where the work is right now</p>
          </div>
          <DonutChart
            centerValue={String(totalTasks)}
            centerLabel="total tasks"
            segments={[
              { label: 'To Do', value: summary.tasksByStatus.todo, color: '#94a3b8' },
              { label: 'In Progress', value: summary.tasksByStatus.in_progress, color: '#6366f1' },
              { label: 'Review', value: summary.tasksByStatus.review, color: '#f59e0b' },
              { label: 'Done', value: summary.tasksByStatus.done, color: '#10b981' },
            ]}
          />
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card animate-fade-up p-5 sm:p-6" style={{ animationDelay: '220ms' }}>
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold">
                <CalendarClock className="h-4 w-4 text-brand-500" /> Upcoming deadlines
              </h2>
            </div>
            <Link to="/projects" className="text-sm font-semibold text-brand-600 hover:underline dark:text-brand-300">
              All projects
            </Link>
          </div>
          {focusProjects.length ? (
            <div className="-mx-1 space-y-1">
              {focusProjects.map((p) => (
                <ProjectRow key={p.id} p={p} />
              ))}
            </div>
          ) : (
            <EmptyState className="border-0 py-8" icon={<FolderKanban />} title="No active projects" description="Active projects and their deadlines will show up here." />
          )}
        </section>

        <section className="card animate-fade-up p-5 sm:p-6" style={{ animationDelay: '260ms' }}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Receipt className="h-4 w-4 text-brand-500" /> {isAdmin ? 'Invoices to follow up' : 'Invoices awaiting payment'}
            </h2>
            <Link to="/invoices" className="text-sm font-semibold text-brand-600 hover:underline dark:text-brand-300">
              All invoices
            </Link>
          </div>
          {attentionInvoices.length ? (
            <div className="-mx-1 space-y-1">
              {attentionInvoices.map((i) => (
                <InvoiceRow key={i.id} inv={i} />
              ))}
            </div>
          ) : (
            <EmptyState className="border-0 py-8" icon={<Receipt />} title="You're all caught up" description="Unpaid and overdue invoices will appear here." />
          )}
        </section>
      </div>
    </div>
  );
}
