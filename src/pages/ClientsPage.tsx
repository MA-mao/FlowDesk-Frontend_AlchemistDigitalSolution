import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Building2, FolderKanban, Mail, Plus, SearchX, UserPlus, Users } from 'lucide-react';
import type { Client } from '@/types';
import { api } from '@/services/api';
import { useToast } from '@/context/ToastContext';
import { useApi } from '@/hooks/useApi';
import { useDebounce, useDocumentTitle } from '@/hooks/useMisc';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Overlay';
import { Avatar, EmptyState, ErrorState, PageHeader, SearchInput, Skeleton } from '@/components/ui/Primitives';
import { formatCurrency, invoiceTotal, effectiveInvoiceStatus } from '@/lib/utils';
import { validateEmail, validateRequired } from '@/lib/validators';

export default function ClientsPage() {
  useDocumentTitle('Clients · FlowDesk');
  const toast = useToast();
  const { data, loading, error, reload } = useApi(async () => {
    const [clients, projects, invoices] = await Promise.all([api.clients.list(), api.projects.list(), api.invoices.list()]);
    return { clients, projects, invoices };
  });

  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const q = useDebounce(search.trim().toLowerCase(), 200);

  const rows = useMemo(() => {
    if (!data) return [];
    return data.clients
      .map((c) => {
        const projects = data.projects.filter((p) => p.clientId === c.id);
        const invoices = data.invoices.filter((i) => i.clientId === c.id);
        const billed = invoices.filter((i) => effectiveInvoiceStatus(i) === 'paid').reduce((s, i) => s + invoiceTotal(i), 0);
        const due = invoices.filter((i) => ['sent', 'overdue'].includes(effectiveInvoiceStatus(i))).reduce((s, i) => s + invoiceTotal(i), 0);
        return { client: c, projects: projects.length, active: projects.filter((p) => p.status === 'active').length, billed, due };
      })
      .filter(({ client }) => !q || [client.name, client.email, client.company].some((v) => v?.toLowerCase().includes(q)));
  }, [data, q]);

  return (
    <div>
      <PageHeader
        title="Clients"
        description="Everyone you work with, and what they owe."
        actions={
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
            Add client
          </Button>
        }
      />
      <SearchInput className="mb-6 sm:max-w-sm" value={search} onChange={setSearch} placeholder="Search clients…" />

      {loading && (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="card space-y-4 p-5">
              <div className="flex items-center gap-3"><Skeleton className="h-14 w-14 rounded-full" /><div className="space-y-2"><Skeleton className="h-4 w-32" /><Skeleton className="h-3 w-40" /></div></div>
              <Skeleton className="h-16 w-full" />
            </div>
          ))}
        </div>
      )}
      {error && !loading && <ErrorState message={error} onRetry={() => reload()} />}

      {data && !loading && (
        data.clients.length === 0 ? (
          <EmptyState icon={<Users />} title="No clients yet" description="Add a client so you can start projects and invoices for them." action={<Button leftIcon={<UserPlus className="h-4 w-4" />} onClick={() => setOpen(true)}>Add your first client</Button>} />
        ) : rows.length === 0 ? (
          <EmptyState icon={<SearchX />} title="No clients found" description="Try a different name or company." />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {rows.map(({ client, projects, active, billed, due }, i) => (
              <article key={client.id} className="card card-hover animate-fade-up p-5" style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}>
                <div className="flex items-center gap-4">
                  <Avatar name={client.name} size="lg" />
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-bold">{client.name}</h3>
                    <p className="flex items-center gap-1.5 truncate text-sm text-slate-500 dark:text-slate-400"><Building2 className="h-3.5 w-3.5 shrink-0" /> {client.company ?? 'Independent'}</p>
                    <p className="flex items-center gap-1.5 truncate text-xs text-slate-500 dark:text-slate-400"><Mail className="h-3.5 w-3.5 shrink-0" /> {client.email}</p>
                  </div>
                </div>
                <dl className="mt-5 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center dark:bg-white/[0.04]">
                  <div><dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Projects</dt><dd className="mt-0.5 font-display text-lg font-extrabold">{projects}</dd></div>
                  <div><dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Paid</dt><dd className="mt-0.5 truncate font-display text-sm font-extrabold leading-7 text-emerald-600 dark:text-emerald-400">{formatCurrency(billed)}</dd></div>
                  <div><dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Due</dt><dd className={`mt-0.5 truncate font-display text-sm font-extrabold leading-7 ${due ? 'text-amber-600 dark:text-amber-400' : ''}`}>{formatCurrency(due)}</dd></div>
                </dl>
                <Link to="/projects" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:underline dark:text-brand-300">
                  <FolderKanban className="h-4 w-4" /> {active} active project{active === 1 ? '' : 's'}
                </Link>
              </article>
            ))}
          </div>
        )
      )}

      <AddClientModal open={open} onClose={() => setOpen(false)} onCreated={(c) => { toast.success('Client added', c.name); reload(true); }} />
    </div>
  );
}

function AddClientModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (c: Client) => void }) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({});
  const [saving, setSaving] = useState(false);

  const reset = () => { setName(''); setEmail(''); setCompany(''); setErrors({}); };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const v = { name: validateRequired(name, 'Name'), email: validateEmail(email) };
    setErrors(v);
    if (v.name || v.email) return;
    setSaving(true);
    try {
      const c = await api.clients.create({ name, email, company });
      onCreated(c);
      reset();
      onClose();
    } catch (err) {
      toast.error('Could not add client', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => { reset(); onClose(); }}
      size="sm"
      title="Add client"
      description="They'll get access to their own projects and invoices."
      footer={<><Button variant="outline" onClick={() => { reset(); onClose(); }} disabled={saving}>Cancel</Button><Button type="submit" form="client-form" loading={saving}>Add client</Button></>}
    >
      <form id="client-form" onSubmit={submit} noValidate className="space-y-4">
        <Input label="Full name" required autoFocus value={name} error={errors.name} onChange={(e) => setName(e.target.value)} />
        <Input label="Email" type="email" required value={email} error={errors.email} onChange={(e) => setEmail(e.target.value)} />
        <Input label="Company (optional)" value={company} onChange={(e) => setCompany(e.target.value)} />
      </form>
    </Modal>
  );
}
