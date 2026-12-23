import type { InvoiceStatus, Priority, ProjectStatus, TaskStatus } from '@/types';

export const TASK_COLUMNS: { id: TaskStatus; label: string; accent: string; dot: string }[] = [
  { id: 'todo', label: 'To Do', accent: 'border-t-slate-400', dot: 'bg-slate-400' },
  { id: 'in_progress', label: 'In Progress', accent: 'border-t-brand-500', dot: 'bg-brand-500' },
  { id: 'review', label: 'Review', accent: 'border-t-amber-500', dot: 'bg-amber-500' },
  { id: 'done', label: 'Done', accent: 'border-t-emerald-500', dot: 'bg-emerald-500' },
];

export const TASK_STATUS_LABEL: Record<TaskStatus, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  review: 'Review',
  done: 'Done',
};

export const PRIORITIES: Priority[] = ['low', 'medium', 'high', 'urgent'];
export const PRIORITY_LABEL: Record<Priority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
};

export const PROJECT_STATUSES: ProjectStatus[] = ['planning', 'active', 'on_hold', 'completed'];
export const PROJECT_STATUS_LABEL: Record<ProjectStatus, string> = {
  planning: 'Planning',
  active: 'Active',
  on_hold: 'On hold',
  completed: 'Completed',
};

export const INVOICE_STATUS_LABEL: Record<InvoiceStatus, string> = {
  draft: 'Draft',
  sent: 'Sent',
  paid: 'Paid',
  overdue: 'Overdue',
};

export const COMPANY = {
  name: 'FlowDesk Studio',
  address: '221B Innovation Avenue, Suite 400',
  city: 'Karachi, Sindh 75500, Pakistan',
  email: 'billing@flowdesk.studio',
  phone: '+92 21 3555 0142',
};

export const DEFAULT_TAX_RATE = 10;
