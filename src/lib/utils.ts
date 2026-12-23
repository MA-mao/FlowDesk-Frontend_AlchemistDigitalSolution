import type { Invoice, InvoiceStatus, LineItem, Project, Task } from '@/types';

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

/* ------------------------------ Dates ------------------------------ */

/** Parses "YYYY-MM-DD" as a *local* date (avoids timezone off-by-one) or a full ISO timestamp. */
export function parseDate(value: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(value);
}

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function addDays(iso: string, days: number): string {
  const d = parseDate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function daysFromToday(days: number): string {
  return addDays(todayISO(), days);
}

export function formatDate(value?: string): string {
  if (!value) return '—';
  const d = parseDate(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatShortDate(value?: string): string {
  if (!value) return '—';
  const d = parseDate(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
}

/** Whole days from today (local midnight) until the given date. Negative = in the past. */
export function daysUntil(value: string): number {
  const target = parseDate(value);
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const t = new Date(target.getFullYear(), target.getMonth(), target.getDate());
  return Math.round((t.getTime() - start.getTime()) / 86_400_000);
}

export function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60_000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day}d ago`;
  return formatDate(iso);
}

export function deadlineLabel(value: string): { text: string; tone: 'danger' | 'warning' | 'neutral' } {
  const d = daysUntil(value);
  if (d < 0) return { text: `${Math.abs(d)}d overdue`, tone: 'danger' };
  if (d === 0) return { text: 'Due today', tone: 'warning' };
  if (d <= 7) return { text: `${d}d left`, tone: 'warning' };
  return { text: `${d}d left`, tone: 'neutral' };
}

/* ----------------------------- Formatting ----------------------------- */

const currencyFmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const compactFmt = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
});

export const formatCurrency = (n: number): string => currencyFmt.format(Number.isFinite(n) ? n : 0);
export const formatCompactCurrency = (n: number): string => compactFmt.format(Number.isFinite(n) ? n : 0);

export function initials(name = ''): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  const first = parts[0][0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] ?? '' : '';
  return (first + last).toUpperCase();
}

export function uid(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`;
}

/* ------------------------------ Domain ------------------------------ */

export function calcInvoice(items: Pick<LineItem, 'quantity' | 'unitPrice'>[], taxRate: number) {
  const subtotal = items.reduce((sum, it) => sum + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0), 0);
  const tax = subtotal * ((Number(taxRate) || 0) / 100);
  return { subtotal, tax, total: subtotal + tax };
}

/** A "sent" invoice whose due date has passed is displayed as overdue. */
export function effectiveInvoiceStatus(inv: Pick<Invoice, 'status' | 'dueDate'>): InvoiceStatus {
  if (inv.status === 'sent' && daysUntil(inv.dueDate) < 0) return 'overdue';
  return inv.status;
}

export function invoiceTotal(inv: Pick<Invoice, 'items' | 'taxRate'>): number {
  return calcInvoice(inv.items, inv.taxRate).total;
}

export function projectProgress(project: Pick<Project, 'milestones' | 'status'>): number {
  if (project.status === 'completed') return 100;
  const total = project.milestones.length;
  if (!total) return 0;
  return Math.round((project.milestones.filter((m) => m.completed).length / total) * 100);
}

export function timelineProgress(project: Pick<Project, 'startDate' | 'deadline'>): number {
  const start = parseDate(project.startDate).getTime();
  const end = parseDate(project.deadline).getTime();
  if (end <= start) return 100;
  const pct = ((Date.now() - start) / (end - start)) * 100;
  return Math.max(0, Math.min(100, Math.round(pct)));
}

export function isTaskOverdue(task: Pick<Task, 'status' | 'dueDate'>): boolean {
  return task.status !== 'done' && daysUntil(task.dueDate) < 0;
}

/* ------------------------------ Misc ------------------------------ */

const AVATAR_GRADIENTS = [
  'from-indigo-500 to-violet-500',
  'from-sky-500 to-indigo-500',
  'from-emerald-500 to-teal-500',
  'from-rose-500 to-orange-400',
  'from-fuchsia-500 to-pink-500',
  'from-amber-500 to-orange-500',
  'from-cyan-500 to-blue-500',
];

export function avatarGradient(seed = ''): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return AVATAR_GRADIENTS[hash % AVATAR_GRADIENTS.length];
}

export function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}
