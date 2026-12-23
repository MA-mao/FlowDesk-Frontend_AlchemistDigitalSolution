import type { DashboardSummary, Invoice, Project, Task, TaskStatus } from '@/types';
import { effectiveInvoiceStatus, invoiceTotal, parseDate } from './utils';

/** Builds the dashboard numbers from plain list data, so it works with any backend that exposes the lists. */
export function computeSummary(projects: Project[], tasks: Task[], invoices: Invoice[]): DashboardSummary {
  const tasksByStatus: Record<TaskStatus, number> = { todo: 0, in_progress: 0, review: 0, done: 0 };
  tasks.forEach((t) => {
    tasksByStatus[t.status] += 1;
  });

  const visibleInvoices = invoices.filter((i) => i.status !== 'draft');
  const paid = visibleInvoices.filter((i) => effectiveInvoiceStatus(i) === 'paid');
  const overdue = visibleInvoices.filter((i) => effectiveInvoiceStatus(i) === 'overdue');
  const outstanding = visibleInvoices.filter((i) => ['sent', 'overdue'].includes(effectiveInvoiceStatus(i)));

  // Revenue per month for the last 6 months (based on paid invoices' issue date)
  const now = new Date();
  const months: { key: string; label: string; value: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      key: `${d.getFullYear()}-${d.getMonth()}`,
      label: d.toLocaleDateString('en-US', { month: 'short' }),
      value: 0,
    });
  }
  paid.forEach((inv) => {
    const d = parseDate(inv.issueDate);
    const m = months.find((x) => x.key === `${d.getFullYear()}-${d.getMonth()}`);
    if (m) m.value += invoiceTotal(inv);
  });

  return {
    activeProjects: projects.filter((p) => p.status === 'active').length,
    pendingTasks: tasks.filter((t) => t.status !== 'done').length,
    overdueInvoices: overdue.length,
    totalRevenue: paid.reduce((s, i) => s + invoiceTotal(i), 0),
    outstandingBalance: outstanding.reduce((s, i) => s + invoiceTotal(i), 0),
    revenueByMonth: months.map(({ label, value }) => ({ label, value })),
    tasksByStatus,
  };
}
