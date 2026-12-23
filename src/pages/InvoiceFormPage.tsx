import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import type { Client, InvoiceStatus, LineItem, Project } from '@/types';
import { api } from '@/services/api';
import { useToast } from '@/context/ToastContext';
import { useApi } from '@/hooks/useApi';
import { useDocumentTitle } from '@/hooks/useMisc';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Field';
import { ErrorState, Skeleton } from '@/components/ui/Primitives';
import { DEFAULT_TAX_RATE, INVOICE_STATUS_LABEL } from '@/lib/constants';
import { addDays, calcInvoice, formatCurrency, todayISO, uid } from '@/lib/utils';

interface Lookups {
  clients: Client[];
  projects: Project[];
}

const newItem = (): LineItem => ({ id: uid('li'), description: '', quantity: 1, unitPrice: 0 });

export default function InvoiceFormPage() {
  const { id } = useParams();
  const editing = !!id;
  useDocumentTitle(editing ? 'Edit invoice · FlowDesk' : 'New invoice · FlowDesk');
  const navigate = useNavigate();
  const toast = useToast();

  const { data, loading, error, reload } = useApi(async () => {
    const [clients, projects, invoice] = await Promise.all([api.clients.list(), api.projects.list(), editing ? api.invoices.get(id!) : Promise.resolve(null)]);
    return { clients, projects, invoice };
  }, [id]);

  const [clientId, setClientId] = useState('');
  const [projectId, setProjectId] = useState('');
  const [issueDate, setIssueDate] = useState(todayISO());
  const [dueDate, setDueDate] = useState(addDays(todayISO(), 14));
  const [status, setStatus] = useState<InvoiceStatus>('draft');
  const [taxRate, setTaxRate] = useState(String(DEFAULT_TAX_RATE));
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<LineItem[]>([newItem()]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  // hydrate when editing
  useEffect(() => {
    const inv = data?.invoice;
    if (!inv) return;
    setClientId(inv.clientId);
    setProjectId(inv.projectId ?? '');
    setIssueDate(inv.issueDate);
    setDueDate(inv.dueDate);
    setStatus(inv.status);
    setTaxRate(String(inv.taxRate));
    setNotes(inv.notes ?? '');
    setItems(inv.items.length ? inv.items.map((i) => ({ ...i })) : [newItem()]);
  }, [data?.invoice]);

  const clientProjects = useMemo(() => (data as Lookups | null)?.projects.filter((p) => p.clientId === clientId) ?? [], [data, clientId]);
  const totals = useMemo(() => calcInvoice(items, Number(taxRate)), [items, taxRate]);

  const updateItem = (itemId: string, patch: Partial<LineItem>) => {
    setItems((list) => list.map((it) => (it.id === itemId ? { ...it, ...patch } : it)));
    setErrors((e) => ({ ...e, items: '' }));
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!clientId) e.clientId = 'Select a client.';
    if (!issueDate) e.issueDate = 'Issue date is required.';
    if (!dueDate) e.dueDate = 'Due date is required.';
    else if (issueDate && dueDate < issueDate) e.dueDate = 'Due date cannot be before the issue date.';
    const rate = Number(taxRate);
    if (taxRate === '' || Number.isNaN(rate) || rate < 0 || rate > 100) e.taxRate = 'Enter a rate between 0 and 100.';
    if (items.some((i) => !i.description.trim())) e.items = 'Every line item needs a description.';
    else if (items.some((i) => !(Number(i.quantity) > 0))) e.items = 'Quantity must be greater than zero.';
    else if (items.some((i) => Number(i.unitPrice) < 0 || Number.isNaN(Number(i.unitPrice)))) e.items = 'Unit price cannot be negative.';
    if (!items.length) e.items = 'Add at least one line item.';
    return e;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    const v = validate();
    setErrors(v);
    if (Object.values(v).some(Boolean)) {
      toast.error('Please fix the highlighted fields');
      return;
    }
    const payload = {
      clientId,
      projectId: projectId || undefined,
      issueDate,
      dueDate,
      status,
      taxRate: Number(taxRate),
      notes: notes.trim() || undefined,
      items: items.map((i) => ({ ...i, description: i.description.trim(), quantity: Number(i.quantity), unitPrice: Number(i.unitPrice) })),
    };
    setSaving(true);
    try {
      const saved = editing ? await api.invoices.update(id!, payload) : await api.invoices.create(payload);
      toast.success(editing ? 'Invoice updated' : 'Invoice created', saved.number);
      navigate(`/invoices/${saved.id}`, { replace: true });
    } catch (err) {
      toast.error('Could not save invoice', err instanceof Error ? err.message : undefined);
      setSaving(false);
    }
  };

  if (loading)
    return (
      <div className="space-y-5">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  if (error || !data) return <ErrorState message={error ?? 'Unable to load the form.'} onRetry={() => reload()} />;

  return (
    <form onSubmit={submit} noValidate>
      <Link to={editing ? `/invoices/${id}` : '/invoices'} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 transition hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-300">
        <ArrowLeft className="h-4 w-4" /> {editing ? 'Back to invoice' : 'All invoices'}
      </Link>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">{editing ? `Edit ${data.invoice?.number ?? 'invoice'}` : 'New invoice'}</h1>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">Totals update automatically as you add line items.</p>
        </div>
        <div className="hidden gap-2.5 sm:flex">
          <Button variant="outline" onClick={() => navigate(-1)} disabled={saving}>Cancel</Button>
          <Button type="submit" loading={saving}>{editing ? 'Save changes' : 'Create invoice'}</Button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <section className="card p-5 sm:p-6">
            <h2 className="mb-4 text-base font-bold">Invoice details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Client"
                required
                value={clientId}
                error={errors.clientId}
                onChange={(e) => {
                  setClientId(e.target.value);
                  setProjectId('');
                  setErrors((x) => ({ ...x, clientId: '' }));
                }}
              >
                <option value="">Select a client…</option>
                {data.clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.company ? `${c.company} — ${c.name}` : c.name}</option>
                ))}
              </Select>
              <Select label="Project (optional)" value={projectId} disabled={!clientId} onChange={(e) => setProjectId(e.target.value)} hint={!clientId ? 'Choose a client first.' : undefined}>
                <option value="">No linked project</option>
                {clientProjects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </Select>
              <Input label="Issue date" type="date" required value={issueDate} error={errors.issueDate} onChange={(e) => setIssueDate(e.target.value)} />
              <Input label="Due date" type="date" required value={dueDate} error={errors.dueDate} onChange={(e) => setDueDate(e.target.value)} />
              <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value as InvoiceStatus)} hint="Clients can only see invoices once they are no longer drafts.">
                {(['draft', 'sent', 'paid', 'overdue'] as InvoiceStatus[]).map((s) => (
                  <option key={s} value={s}>{INVOICE_STATUS_LABEL[s]}</option>
                ))}
              </Select>
              <Input label="Tax rate (%)" type="number" min={0} max={100} step="0.5" value={taxRate} error={errors.taxRate} onChange={(e) => setTaxRate(e.target.value)} />
            </div>
          </section>

          <section className="card p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold">Line items</h2>
              <Button size="sm" variant="soft" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={() => setItems((l) => [...l, newItem()])}>
                Add item
              </Button>
            </div>

            <div className="mb-2 hidden grid-cols-[1fr_6rem_8rem_7rem_2.5rem] gap-3 px-1 text-xs font-semibold uppercase tracking-wider text-slate-400 md:grid">
              <span>Description</span>
              <span>Qty</span>
              <span>Unit price</span>
              <span className="text-right">Amount</span>
              <span />
            </div>

            <ul className="space-y-3">
              {items.map((it, idx) => {
                const amount = (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0);
                const field = 'h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 transition focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15 dark:border-white/10 dark:bg-white/[0.04] dark:text-white';
                return (
                  <li key={it.id} className="animate-scale-in rounded-xl border border-slate-200 p-3 dark:border-white/[0.08] md:grid md:grid-cols-[1fr_6rem_8rem_7rem_2.5rem] md:items-center md:gap-3 md:border-0 md:p-0">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-500 md:sr-only">Description</label>
                      <input className={field} placeholder={`Item ${idx + 1} description`} aria-label={`Item ${idx + 1} description`} value={it.description} onChange={(e) => updateItem(it.id, { description: e.target.value })} />
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-3 md:contents">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-500 md:sr-only">Qty</label>
                        <input className={field} type="number" min={0} step="any" inputMode="decimal" aria-label={`Item ${idx + 1} quantity`} value={it.quantity} onChange={(e) => updateItem(it.id, { quantity: e.target.value === '' ? ('' as unknown as number) : Number(e.target.value) })} />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-500 md:sr-only">Unit price</label>
                        <input className={field} type="number" min={0} step="any" inputMode="decimal" aria-label={`Item ${idx + 1} unit price`} value={it.unitPrice} onChange={(e) => updateItem(it.id, { unitPrice: e.target.value === '' ? ('' as unknown as number) : Number(e.target.value) })} />
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between md:contents">
                      <p className="text-right text-sm font-bold tabular-nums text-slate-900 dark:text-white md:order-none">
                        <span className="mr-2 text-xs font-medium text-slate-400 md:hidden">Amount</span>
                        {formatCurrency(amount)}
                      </p>
                      <button
                        type="button"
                        disabled={items.length === 1}
                        onClick={() => setItems((l) => l.filter((x) => x.id !== it.id))}
                        aria-label={`Remove item ${idx + 1}`}
                        className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:pointer-events-none disabled:opacity-30 dark:hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
            {errors.items && <p role="alert" className="mt-3 text-xs font-medium text-rose-600 dark:text-rose-400">{errors.items}</p>}
          </section>

          <section className="card p-5 sm:p-6">
            <Textarea label="Notes / payment terms" rows={3} placeholder="Bank details, payment terms, thank-you note…" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </section>
        </div>

        {/* Live totals */}
        <aside className="xl:sticky xl:top-24 xl:self-start">
          <div className="card overflow-hidden">
            <div className="bg-gradient-to-br from-brand-600 to-violet-600 p-5 text-white">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-100">Grand total</p>
              <p className="mt-1 font-display text-3xl font-extrabold tabular-nums">{formatCurrency(totals.total)}</p>
            </div>
            <dl className="space-y-3 p-5 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500 dark:text-slate-400">Subtotal</dt><dd className="font-semibold tabular-nums text-slate-900 dark:text-white">{formatCurrency(totals.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500 dark:text-slate-400">Tax ({Number(taxRate) || 0}%)</dt><dd className="font-semibold tabular-nums text-slate-900 dark:text-white">{formatCurrency(totals.tax)}</dd></div>
              <div className="flex justify-between border-t border-slate-200 pt-3 text-base dark:border-white/10"><dt className="font-bold text-slate-900 dark:text-white">Total</dt><dd className="font-extrabold tabular-nums text-slate-900 dark:text-white">{formatCurrency(totals.total)}</dd></div>
            </dl>
          </div>
        </aside>
      </div>

      {/* Mobile action bar */}
      <div className="no-print fixed inset-x-0 bottom-[calc(4.1rem+env(safe-area-inset-bottom))] z-20 flex gap-2.5 border-t border-slate-200/80 bg-white/95 p-3 backdrop-blur dark:border-white/[0.07] dark:bg-ink-900/95 sm:hidden">
        <Button variant="outline" className="flex-1" onClick={() => navigate(-1)} disabled={saving}>Cancel</Button>
        <Button type="submit" className="flex-1" loading={saving}>{editing ? 'Save' : 'Create'}</Button>
      </div>
      <div className="h-16 sm:hidden" />
    </form>
  );
}
