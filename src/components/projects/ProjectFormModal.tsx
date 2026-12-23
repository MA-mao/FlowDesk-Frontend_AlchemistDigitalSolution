import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { Client, Milestone, Project, ProjectInput, ProjectStatus } from '@/types';
import { api } from '@/services/api';
import { useToast } from '@/context/ToastContext';
import { Modal } from '@/components/ui/Overlay';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Field';
import { PROJECT_STATUSES, PROJECT_STATUS_LABEL } from '@/lib/constants';
import { daysFromToday, todayISO, uid } from '@/lib/utils';

interface Props {
  open: boolean;
  project?: Project | null;
  onClose: () => void;
  onSaved: (p: Project) => void;
}

interface FormState {
  name: string;
  description: string;
  clientId: string;
  status: ProjectStatus;
  startDate: string;
  deadline: string;
  budget: string;
  milestones: Milestone[];
}

const blank = (): FormState => ({
  name: '',
  description: '',
  clientId: '',
  status: 'planning',
  startDate: todayISO(),
  deadline: daysFromToday(60),
  budget: '',
  milestones: [{ id: uid('m'), title: '', dueDate: daysFromToday(14), completed: false }],
});

const fromProject = (p: Project): FormState => ({
  name: p.name,
  description: p.description,
  clientId: p.clientId,
  status: p.status,
  startDate: p.startDate,
  deadline: p.deadline,
  budget: String(p.budget),
  milestones: p.milestones.map((m) => ({ ...m })),
});

type Errors = Partial<Record<'name' | 'clientId' | 'startDate' | 'deadline' | 'budget' | 'milestones', string>>;

export function ProjectFormModal({ open, project, onClose, onSaved }: Props) {
  const toast = useToast();
  const [form, setForm] = useState<FormState>(blank);
  const [errors, setErrors] = useState<Errors>({});
  const [clients, setClients] = useState<Client[]>([]);
  const [saving, setSaving] = useState(false);
  const editing = !!project;

  useEffect(() => {
    if (!open) return;
    setForm(project ? fromProject(project) : blank());
    setErrors({});
    api.clients
      .list()
      .then(setClients)
      .catch(() => toast.error('Could not load clients', 'Please close and reopen this form.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, project]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const updateMilestone = (id: string, patch: Partial<Milestone>) =>
    set('milestones', form.milestones.map((m) => (m.id === id ? { ...m, ...patch } : m)));

  const validate = (): Errors => {
    const e: Errors = {};
    if (!form.name.trim()) e.name = 'Project name is required.';
    if (!form.clientId) e.clientId = 'Select a client.';
    if (!form.startDate) e.startDate = 'Start date is required.';
    if (!form.deadline) e.deadline = 'Deadline is required.';
    else if (form.startDate && form.deadline < form.startDate) e.deadline = 'Deadline must be after the start date.';
    const budget = Number(form.budget);
    if (form.budget === '' || Number.isNaN(budget) || budget < 0) e.budget = 'Enter a valid budget.';
    if (form.milestones.some((m) => !m.title.trim())) e.milestones = 'Every milestone needs a title (or remove the empty ones).';
    return e;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    const v = validate();
    setErrors(v);
    if (Object.values(v).some(Boolean)) return;

    const payload: ProjectInput = {
      name: form.name.trim(),
      description: form.description.trim(),
      clientId: form.clientId,
      status: form.status,
      startDate: form.startDate,
      deadline: form.deadline,
      budget: Number(form.budget),
      milestones: form.milestones,
    };
    setSaving(true);
    try {
      const saved = editing ? await api.projects.update(project!.id, payload) : await api.projects.create(payload);
      toast.success(editing ? 'Project updated' : 'Project created', saved.name);
      onSaved(saved);
      onClose();
    } catch (err) {
      toast.error(editing ? 'Could not update project' : 'Could not create project', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={editing ? 'Edit project' : 'New project'}
      description={editing ? 'Update scope, dates and milestones.' : 'Set up a project and give your client visibility.'}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="project-form" loading={saving}>
            {editing ? 'Save changes' : 'Create project'}
          </Button>
        </>
      }
    >
      <form id="project-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Input wrapperClassName="sm:col-span-2" label="Project name" required placeholder="e.g. Website redesign" value={form.name} error={errors.name} onChange={(e) => set('name', e.target.value)} />
        <Textarea wrapperClassName="sm:col-span-2" label="Description" rows={3} placeholder="What is this project about?" value={form.description} onChange={(e) => set('description', e.target.value)} />

        <Select label="Client" required value={form.clientId} error={errors.clientId} onChange={(e) => set('clientId', e.target.value)}>
          <option value="">Select a client…</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.company ? `${c.company} — ${c.name}` : c.name}
            </option>
          ))}
        </Select>
        <Select label="Status" value={form.status} onChange={(e) => set('status', e.target.value as ProjectStatus)}>
          {PROJECT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {PROJECT_STATUS_LABEL[s]}
            </option>
          ))}
        </Select>

        <Input label="Start date" type="date" required value={form.startDate} error={errors.startDate} onChange={(e) => set('startDate', e.target.value)} />
        <Input label="Deadline" type="date" required value={form.deadline} error={errors.deadline} onChange={(e) => set('deadline', e.target.value)} />
        <Input wrapperClassName="sm:col-span-2" label="Budget (USD)" type="number" min={0} step="100" required placeholder="0" value={form.budget} error={errors.budget} onChange={(e) => set('budget', e.target.value)} />

        <div className="sm:col-span-2">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[13px] font-medium text-slate-700 dark:text-slate-200">Milestones</span>
            <Button
              size="sm"
              variant="soft"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={() => set('milestones', [...form.milestones, { id: uid('m'), title: '', dueDate: form.deadline, completed: false }])}
            >
              Add milestone
            </Button>
          </div>
          <div className="space-y-2.5">
            {form.milestones.map((m, i) => (
              <div key={m.id} className="grid grid-cols-[1fr_auto] gap-2 rounded-xl border border-slate-200 p-2.5 dark:border-white/[0.08] sm:grid-cols-[1fr_9.5rem_auto_auto] sm:items-center">
                <input
                  aria-label={`Milestone ${i + 1} title`}
                  placeholder={`Milestone ${i + 1}`}
                  value={m.title}
                  onChange={(e) => updateMilestone(m.id, { title: e.target.value })}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15 dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => set('milestones', form.milestones.filter((x) => x.id !== m.id))}
                  aria-label={`Remove milestone ${i + 1}`}
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 sm:order-4"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                <input
                  type="date"
                  aria-label={`Milestone ${i + 1} due date`}
                  value={m.dueDate}
                  onChange={(e) => updateMilestone(m.id, { dueDate: e.target.value })}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15 dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                />
                <label className="flex cursor-pointer items-center gap-2 whitespace-nowrap text-sm text-slate-600 dark:text-slate-300 sm:order-3">
                  <input
                    type="checkbox"
                    checked={m.completed}
                    onChange={(e) => updateMilestone(m.id, { completed: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  />
                  Done
                </label>
              </div>
            ))}
            {!form.milestones.length && <p className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-500 dark:border-white/10">No milestones yet.</p>}
          </div>
          {errors.milestones && <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">{errors.milestones}</p>}
        </div>
      </form>
    </Modal>
  );
}
