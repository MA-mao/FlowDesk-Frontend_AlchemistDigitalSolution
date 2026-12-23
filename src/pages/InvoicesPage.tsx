import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, FileText, Pencil, Plus, Printer, SearchX, Send, CheckCircle2, Trash2 } from 'lucide-react';
import type { Invoice, InvoiceStatus } from '@/types';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useApi } from '@/hooks/useApi';
import { useDebounce, useDocumentTitle } from '@/hooks/useMisc';
import { Button } from '@/components/ui/Button';
import { InvoiceStatusBadge } from '@/components/ui/Badge';
import { ActionMenu, ConfirmDialog, EmptyState, ErrorState, PageHeader, SearchInput, Segmented, Skeleton } from '@/components/ui/Primitives';
import { INVOICE_STATUS_LABEL } from '@/lib/constants';
import { effectiveInvoiceStatus, formatCurrency, formatDate, invoiceTotal } from '@/lib/utils';

type Filter = 'all' | InvoiceStatus;

function TableSkeleton() {
  return (
    <div className="card divide-y divide-slate-100 overflow-hidden dark:divide-white/[0.06]">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="flex items-center gap-4 p-4">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="h-5 flex-1" />
          <Skeleton className="hidden h-5 w-24 md:block" />
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export default function InvoicesPage() {
  const { isAdmin } = useAuth();
  useDocumentTitle('Invoices · FlowDesk');
  const toast = useToast();
  const navigate = useNavigate();

  const { data, setData, loading, error, reload } = useApi(() => api.invoices.list());
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const [deleting, setDeleting] = useState<Invoice | null>(null);
  const [busy, setBusy] = useState(false);
  const q = useDebounce(search.trim().toLowerCase(), 200);

  const invoices = data ?? [];
  const withStatus = useMemo(() => invoices.map((i) => ({ inv: i, status: effectiveInvoiceStatus(i), total: invoiceTotal(i) })), [invoices]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: withStatus.length };
    withStatus.forEach((x) => {
      c[x.status] = (c[x.status] ?? 0) + 1;
    });
    return c;
  }, [withStatus]);

  const rows = useMemo(
    () =>
      withStatus.filter(({ inv, status }) => {
        if (filter !== 'all' && status !== filter) return false;
        if (!q) return true;
        return [inv.number, inv.clientName, inv.clientCompany, inv.projectName].some((v) => v?.toLowerCase().includes(q));
      }),
    [withStatus, filter, q],
  );

  const outstanding = withStatus.filter((x) => x.status === 'sent' || x.status === 'overdue').reduce((s, x) => s + x.total, 0);
  const paid = withStatus.filter((x) => x.status === 'paid').reduce((s, x) => s + x.total, 0);
  const overdue = withStatus.filter((x) => x.status === 'overdue').reduce((s, x) => s + x.total, 0);

  const changeStatus = async (inv: Invoice, status: InvoiceStatus) => {
    try {
      const updated = await api.invoices.setStatus(inv.id, status);
      setData((d) => (d ? d.map((x) => (x.id === inv.id ? { ...x, ...updated } : x)) : d));
      toast.success(`Invoice marked as ${INVOICE_STATUS_LABEL[status].toLowerCase()}`, inv.number);
    } catch (err) {
      toast.error('Could not update invoice', err instanceof Error ? err.message : undefined);
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await api.invoices.remove(deleting.id);
      setData((d) => (d ? d.filter((x) => x.id !== deleting.id) : d));
      toast.success('Invoice deleted', deleting.number);
      setDeleting(null);
    } catch (err) {
      toast.error('Could not delete invoice', err instanceof Error ? err.message : undefined);
    } finally {
      setBusy(false);
    }
  };

  const summary = [
    { label: 'Outstanding', value: outstanding, tone: 'text-sky-600 dark:text-sky-300' },
    { label: 'Overdue', value: overdue, tone: 'text-rose-600 dark:text-rose-400' },
    { label: 'Paid', value: paid, tone: 'text-emerald-600 dark:text-emerald-400' },
  ];

  return (
    <div>
      <PageHeader
        title="Invoices"
        description={isAdmin ? 'Create, send and track invoices for every client.' : 'Review and print your invoices.'}
        actions={
          isAdmin && (
            <Link to="/invoices/new">
              <Button leftIcon={<Plus className="h-4 w-4" />}>New invoice</Button>
            </Link>
          )
        }
      />

      {!loading && !error && invoices.length > 0 && (
        <div className="mb-6 grid grid-cols-3 gap-3 sm:gap-4">
          {summary.map((s) => (
            <div key={s.label} className="card p-3.5 sm:p-5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 sm:text-xs">{s.label}</p>
              <p className={`mt-1 truncate font-display text-base font-extrabold tabular-nums sm:text-2xl ${s.tone}`}>{formatCurrency(s.value)}</p>
            </div>
          ))}
        </div>
      )}

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Segmented<Filter>
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'All', count: counts.all },
            ...(['draft', 'sent', 'paid', 'overdue'] as InvoiceStatus[])
              .filter((s) => isAdmin || s !== 'draft')
              .map((s) => ({ value: s, label: INVOICE_STATUS_LABEL[s], count: counts[s] ?? 0 })),
          ]}
        />
        <SearchInput className="lg:w-72" value={search} onChange={setSearch} placeholder="Search invoice or client…" />
      </div>

      {loading && <TableSkeleton />}
      {error && !loading && <ErrorState message={error} onRetry={() => reload()} />}

      {!loading && !error && (
        <>
          {invoices.length === 0 ? (
            <EmptyState
              icon={<FileText />}
              title="No invoices yet"
              description={isAdmin ? 'Create your first invoice and send it to a client.' : 'Invoices from your agency will show up here.'}
              action={
                isAdmin && (
                  <Link to="/invoices/new">
                    <Button leftIcon={<Plus className="h-4 w-4" />}>Create invoice</Button>
                  </Link>
                )
              }
            />
          ) : rows.length === 0 ? (
            <EmptyState
              icon={<SearchX />}
              title="No invoices match"
              description="Try another status or search term."
              action={
                <Button
                  variant="outline"
                  onClick={() => {
                    setFilter('all');
                    setSearch('');
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          ) : (
            <>
              {/* Desktop table */}
              <div className="card hidden overflow-visible md:block">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200/80 text-xs font-semibold uppercase tracking-wider text-slate-400 dark:border-white/[0.07]">
                      <th className="px-5 py-3.5">Invoice</th>
                      <th className="px-3 py-3.5">Client</th>
                      <th className="px-3 py-3.5">Issued</th>
                      <th className="px-3 py-3.5">Due</th>
                      <th className="px-3 py-3.5 text-right">Total</th>
                      <th className="px-3 py-3.5">Status</th>
                      <th className="w-14 px-3 py-3.5" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                    {rows.map(({ inv, status, total }) => (
                      <tr
                        key={inv.id}
                        onClick={() => navigate(`/invoices/${inv.id}`)}
                        className="group cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.035]"
                      >
                        <td className="px-5 py-4">
                          <Link to={`/invoices/${inv.id}`} className="font-mono text-[13px] font-semibold text-slate-900 group-hover:text-brand-600 dark:text-white dark:group-hover:text-brand-300" onClick={(e) => e.stopPropagation()}>
                            {inv.number}
                          </Link>
                          {inv.projectName && <p className="mt-0.5 max-w-[14rem] truncate text-xs text-slate-500 dark:text-slate-400">{inv.projectName}</p>}
                        </td>
                        <td className="px-3 py-4">
                          <p className="font-medium text-slate-800 dark:text-slate-200">{inv.clientCompany ?? inv.clientName}</p>
                          {inv.clientCompany && <p className="text-xs text-slate-500 dark:text-slate-400">{inv.clientName}</p>}
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-slate-600 dark:text-slate-300">{formatDate(inv.issueDate)}</td>
                        <td className={`whitespace-nowrap px-3 py-4 ${status === 'overdue' ? 'font-semibold text-rose-600 dark:text-rose-400' : 'text-slate-600 dark:text-slate-300'}`}>{formatDate(inv.dueDate)}</td>
                        <td className="whitespace-nowrap px-3 py-4 text-right font-bold tabular-nums text-slate-900 dark:text-white">{formatCurrency(total)}</td>
                        <td className="px-3 py-4"><InvoiceStatusBadge status={status} /></td>
                        <td className="px-3 py-4 text-right">
                          <RowMenu inv={inv} status={status} isAdmin={!!isAdmin} onChangeStatus={changeStatus} onDelete={setDeleting} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile cards */}
              <div className="space-y-3 md:hidden">
                {rows.map(({ inv, status, total }) => (
                  <div key={inv.id} className="card animate-fade-up p-4">
                    <div className="flex items-start justify-between gap-3">
                      <Link to={`/invoices/${inv.id}`} className="min-w-0">
                        <p className="font-mono text-sm font-bold text-slate-900 dark:text-white">{inv.number}</p>
                        <p className="mt-0.5 truncate text-sm text-slate-600 dark:text-slate-300">{inv.clientCompany ?? inv.clientName}</p>
                      </Link>
                      <div className="flex items-center gap-1">
                        <InvoiceStatusBadge status={status} />
                        <RowMenu inv={inv} status={status} isAdmin={!!isAdmin} onChangeStatus={changeStatus} onDelete={setDeleting} />
                      </div>
                    </div>
                    <div className="mt-4 flex items-end justify-between">
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        <p>Issued {formatDate(inv.issueDate)}</p>
                        <p className={status === 'overdue' ? 'font-semibold text-rose-600 dark:text-rose-400' : ''}>Due {formatDate(inv.dueDate)}</p>
                      </div>
                      <p className="font-display text-xl font-extrabold tabular-nums text-slate-900 dark:text-white">{formatCurrency(total)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}

      <ConfirmDialog
        open={!!deleting}
        title="Delete this invoice?"
        description={`${deleting?.number} will be permanently removed. This can't be undone.`}
        loading={busy}
        onConfirm={remove}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}

function RowMenu({
  inv,
  status,
  isAdmin,
  onChangeStatus,
  onDelete,
}: {
  inv: Invoice;
  status: InvoiceStatus;
  isAdmin: boolean;
  onChangeStatus: (i: Invoice, s: InvoiceStatus) => void;
  onDelete: (i: Invoice) => void;
}) {
  const navigate = useNavigate();
  return (
    <ActionMenu
      items={[
        { label: 'View invoice', icon: <Eye />, onClick: () => navigate(`/invoices/${inv.id}`) },
        { label: 'Print / Save PDF', icon: <Printer />, onClick: () => navigate(`/invoices/${inv.id}?print=1`) },
        { label: 'Edit', icon: <Pencil />, onClick: () => navigate(`/invoices/${inv.id}/edit`), hidden: !isAdmin },
        { label: 'Mark as sent', icon: <Send />, onClick: () => onChangeStatus(inv, 'sent'), hidden: !isAdmin || inv.status !== 'draft' },
        { label: 'Mark as paid', icon: <CheckCircle2 />, onClick: () => onChangeStatus(inv, 'paid'), hidden: !isAdmin || status === 'paid' || inv.status === 'draft' },
        { label: 'Delete', icon: <Trash2 />, onClick: () => onDelete(inv), danger: true, hidden: !isAdmin },
      ]}
    />
  );
}
