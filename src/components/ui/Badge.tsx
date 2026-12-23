import type { ReactNode } from 'react';
import type { InvoiceStatus, Priority, ProjectStatus, TaskStatus } from '@/types';
import { INVOICE_STATUS_LABEL, PRIORITY_LABEL, PROJECT_STATUS_LABEL, TASK_STATUS_LABEL } from '@/lib/constants';
import { cn } from '@/lib/utils';

type Tone = 'slate' | 'brand' | 'emerald' | 'amber' | 'rose' | 'sky' | 'violet' | 'orange';

const tones: Record<Tone, { chip: string; dot: string }> = {
  slate: { chip: 'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-white/[0.07] dark:text-slate-300 dark:ring-white/10', dot: 'bg-slate-400' },
  brand: { chip: 'bg-brand-50 text-brand-700 ring-brand-200 dark:bg-brand-500/15 dark:text-brand-200 dark:ring-brand-400/25', dot: 'bg-brand-500' },
  emerald: { chip: 'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25', dot: 'bg-emerald-500' },
  amber: { chip: 'bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25', dot: 'bg-amber-500' },
  rose: { chip: 'bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25', dot: 'bg-rose-500' },
  sky: { chip: 'bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/25', dot: 'bg-sky-500' },
  violet: { chip: 'bg-violet-50 text-violet-700 ring-violet-200 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-400/25', dot: 'bg-violet-500' },
  orange: { chip: 'bg-orange-50 text-orange-700 ring-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:ring-orange-400/25', dot: 'bg-orange-500' },
};

interface BadgeProps {
  tone?: Tone;
  dot?: boolean;
  children: ReactNode;
  className?: string;
}

export function Badge({ tone = 'slate', dot = false, children, className }: BadgeProps) {
  const t = tones[tone];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset',
        t.chip,
        className,
      )}
    >
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full', t.dot)} />}
      {children}
    </span>
  );
}

const priorityTone: Record<Priority, Tone> = { low: 'slate', medium: 'sky', high: 'orange', urgent: 'rose' };
export function PriorityBadge({ priority, className }: { priority: Priority; className?: string }) {
  return (
    <Badge tone={priorityTone[priority]} dot className={className}>
      {PRIORITY_LABEL[priority]}
    </Badge>
  );
}

const invoiceTone: Record<InvoiceStatus, Tone> = { draft: 'slate', sent: 'sky', paid: 'emerald', overdue: 'rose' };
export function InvoiceStatusBadge({ status, className }: { status: InvoiceStatus; className?: string }) {
  return (
    <Badge tone={invoiceTone[status]} dot className={className}>
      {INVOICE_STATUS_LABEL[status]}
    </Badge>
  );
}

const projectTone: Record<ProjectStatus, Tone> = { planning: 'violet', active: 'brand', on_hold: 'amber', completed: 'emerald' };
export function ProjectStatusBadge({ status, className }: { status: ProjectStatus; className?: string }) {
  return (
    <Badge tone={projectTone[status]} dot className={className}>
      {PROJECT_STATUS_LABEL[status]}
    </Badge>
  );
}

const taskTone: Record<TaskStatus, Tone> = { todo: 'slate', in_progress: 'brand', review: 'amber', done: 'emerald' };
export function TaskStatusBadge({ status, className }: { status: TaskStatus; className?: string }) {
  return (
    <Badge tone={taskTone[status]} dot className={className}>
      {TASK_STATUS_LABEL[status]}
    </Badge>
  );
}
