import { useEffect, useRef } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Pencil, Printer, Send } from 'lucide-react';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useApi } from '@/hooks/useApi';
import { useDocumentTitle } from '@/hooks/useMisc';
import { Button } from '@/components/ui/Button';
import { LogoMark } from '@/components/ui/Logo';
import { ErrorState, Skeleton } from '@/components/ui/Primitives';
import { COMPANY, INVOICE_STATUS_LABEL } from '@/lib/constants';
import { calcInvoice, effectiveInvoiceStatus, formatCurrency, formatDate } from '@/lib/utils';
import type { InvoiceStatus } from '@/types';

/** The sheet is always light-on-white so it prints (and exports to PDF) cleanly, even in dark mode. */
const STATUS_STYLE: Record<InvoiceStatus, string> = {
  draft: 'border-slate-400 text-slate-500',
  sent: 'border-sky-500 text-sky-600',
  paid: 'border-emerald-500 text-emerald-600',
  overdue: 'border-rose-500 text-rose-600',
};

export default function InvoicePreviewPage() {
  const { id = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const { isAdmin } = useAuth();
  const toast = useToast();
  const { data: invoice, setData, loading, error, reload } = useApi(() => api.invoices.get(id), [id]);
  useDocumentTitle(invoice ? `${invoice.number} · FlowDesk` : 'Invoice · FlowDesk');

  // "?print=1" (from the list's quick action) opens the print dialog once the invoice is on screen
  const autoPrinted = useRef(false);
  useEffect(() => {
    if (invoice && params.get('print') === '1' && !autoPrinted.current) {
      autoPrinted.current = true;
      const t = window.setTimeout(() => {
        window.print();
        const next = new URLSearchParams(params);
        next.delete('print');
        setParams(next, { replace: true });
      }, 450);
      return () => window.clearTimeout(t);
    }
  }, [invoice, params, setParams]);

  const changeStatus = async (status: InvoiceStatus) => {
    if (!invoice) return;
    try {
      const updated = await api.invoices.setStatus(invoice.id, status);
      setData({ ...invoice, ...updated });
      toast.success(`Marked as ${INVOICE_STATUS_LABEL[status].toLowerCase()}`, invoice.number);
    } catch (err) {
      toast.error('Could not update invoice', err instanceof Error ? err.message : undefined);
    }
  };

  if (loading)
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-[40rem] w-full" />
      </div>
    );
  if (error || !invoice)
    return (
      <div className="mx-auto max-w-4xl">
        <Link to="/invoices" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-brand-600">
          <ArrowLeft className="h-4 w-4" /> Back to invoices
        </Link>
        <ErrorState message={error ?? 'Invoice not found.'} onRetry={() => reload()} />
      </div>
    );

  const status = effectiveInvoiceStatus(invoice);
  const { subtotal, tax, total } = calcInvoice(invoice.items, invoice.taxRate);

  return (
    <div className="mx-auto max-w-4xl">
      {/* Toolbar (hidden when printing) */}
      <div className="no-print mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link to="/invoices" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 transition hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-300">
          <ArrowLeft className="h-4 w-4" /> All invoices
        </Link>
        <div className="flex flex-wrap gap-2.5">
          {isAdmin && invoice.status === 'draft' && (
            <Button variant="outline" leftIcon={<Send className="h-4 w-4" />} onClick={() => changeStatus('sent')}>
              Mark as sent
            </Button>
          )}
          {isAdmin && invoice.status !== 'draft' && status !== 'paid' && (
            <Button variant="outline" leftIcon={<CheckCircle2 className="h-4 w-4" />} onClick={() => changeStatus('paid')}>
              Mark as paid
            </Button>
          )}
          {isAdmin && (
            <Link to={`/invoices/${invoice.id}/edit`}>
              <Button variant="outline" leftIcon={<Pencil className="h-4 w-4" />}>Edit</Button>
            </Link>
          )}
          <Button leftIcon={<Printer className="h-4 w-4" />} onClick={() => window.print()}>
            Print / Save as PDF
          </Button>
        </div>
      </div>

      {/* Invoice sheet */}
      <article className="print-sheet relative animate-fade-up overflow-hidden rounded-2xl bg-white p-6 text-slate-700 shadow-lift ring-1 ring-slate-200 sm:p-10 md:p-12 dark:ring-white/10">
        <div className="absolute inset-x-0 top-0 h-2 bg-gradient-to-r print:hidden from-brand-500 via-violet-500 to-fuchsia-500" />

        <header className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3.5">
            <LogoMark className="h-12 w-12" />
            <div>
              <p className="font-display text-xl font-extrabold text-slate-900">{COMPANY.name}</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                {COMPANY.address}
                <br />
                {COMPANY.city}
                <br />
                {COMPANY.email} · {COMPANY.phone}
              </p>
            </div>
          </div>
          <div className="sm:text-right">
            <h1 className="font-display text-3xl font-extrabold uppercase tracking-[0.12em] text-slate-900 sm:text-4xl">Invoice</h1>
            <p className="mt-1 font-mono text-sm font-semibold text-slate-600">{invoice.number}</p>
            <span className={`mt-3 inline-block -rotate-3 rounded-md border-2 px-3 py-1 text-sm font-extrabold uppercase tracking-widest ${STATUS_STYLE[status]}`}>
              {INVOICE_STATUS_LABEL[status]}
            </span>
          </div>
        </header>

        <section className="avoid-break mt-9 grid gap-6 border-y border-slate-200 py-6 sm:grid-cols-3">
          <div>
            <h2 className="mb-1.5 text-[11px] font-bold uppercase tracking-widest text-slate-400">Billed to</h2>
            <p className="font-bold text-slate-900">{invoice.clientCompany ?? invoice.clientName}</p>
            {invoice.clientCompany && <p className="text-sm text-slate-600">{invoice.clientName}</p>}
            {invoice.clientEmail && <p className="text-sm text-slate-500">{invoice.clientEmail}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4 sm:col-span-2 sm:grid-cols-3">
            <div>
              <h2 className="mb-1.5 text-[11px] font-bold uppercase tracking-widest text-slate-400">Issue date</h2>
              <p className="text-sm font-semibold text-slate-900">{formatDate(invoice.issueDate)}</p>
            </div>
            <div>
              <h2 className="mb-1.5 text-[11px] font-bold uppercase tracking-widest text-slate-400">Due date</h2>
              <p className={`text-sm font-semibold ${status === 'overdue' ? 'text-rose-600' : 'text-slate-900'}`}>{formatDate(invoice.dueDate)}</p>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <h2 className="mb-1.5 text-[11px] font-bold uppercase tracking-widest text-slate-400">Project</h2>
              <p className="text-sm font-semibold text-slate-900">{invoice.projectName ?? '—'}</p>
            </div>
          </div>
        </section>

        {/* Line items */}
        <div className="mt-8 overflow-x-auto">
          <table className="w-full min-w-[30rem] text-left text-sm">
            <thead>
              <tr className="border-b-2 border-slate-900 text-[11px] font-bold uppercase tracking-widest text-slate-500">
                <th className="py-3 pr-3">Description</th>
                <th className="px-3 py-3 text-right">Qty</th>
                <th className="px-3 py-3 text-right">Unit price</th>
                <th className="py-3 pl-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoice.items.map((it) => (
                <tr key={it.id}>
                  <td className="py-3.5 pr-3 font-medium text-slate-800">{it.description}</td>
                  <td className="px-3 py-3.5 text-right tabular-nums">{it.quantity}</td>
                  <td className="px-3 py-3.5 text-right tabular-nums">{formatCurrency(it.unitPrice)}</td>
                  <td className="py-3.5 pl-3 text-right font-semibold tabular-nums text-slate-900">{formatCurrency(it.quantity * it.unitPrice)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="avoid-break mt-6 flex justify-end">
          <dl className="w-full space-y-2.5 text-sm sm:w-72">
            <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd className="font-semibold tabular-nums text-slate-900">{formatCurrency(subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Tax ({invoice.taxRate}%)</dt><dd className="font-semibold tabular-nums text-slate-900">{formatCurrency(tax)}</dd></div>
            <div className="flex items-center justify-between rounded-xl bg-slate-900 px-4 py-3.5 text-white">
              <dt className="text-xs font-bold uppercase tracking-widest text-slate-300">{status === 'paid' ? 'Total paid' : 'Amount due'}</dt>
              <dd className="font-display text-xl font-extrabold tabular-nums">{formatCurrency(total)}</dd>
            </div>
          </dl>
        </div>

        {invoice.notes && (
          <section className="avoid-break mt-9 rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100">
            <h2 className="mb-1 text-[11px] font-bold uppercase tracking-widest text-slate-400">Notes</h2>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-600">{invoice.notes}</p>
          </section>
        )}

        <footer className="mt-10 border-t border-slate-200 pt-5 text-center text-xs text-slate-400">
          Thank you for your business · {COMPANY.name} · {COMPANY.email}
        </footer>
      </article>
    </div>
  );
}
