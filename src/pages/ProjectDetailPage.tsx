import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, CircleDollarSign, Clock, Flag, ListChecks, Pencil, Plus, SearchX, Trash2, Target } from 'lucide-react';
import type { Milestone, Priority, Project, Task, TaskStatus, User } from '@/types';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useApi } from '@/hooks/useApi';
import { useDebounce, useDocumentTitle } from '@/hooks/useMisc';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Field';
import { ProjectStatusBadge } from '@/components/ui/Badge';
import { Avatar, ConfirmDialog, EmptyState, ErrorState, ProgressBar, SearchInput, Skeleton } from '@/components/ui/Primitives';
import { KanbanBoard } from '@/components/kanban/KanbanBoard';
import { TaskDrawer } from '@/components/kanban/TaskDrawer';
import { TaskFormModal } from '@/components/kanban/TaskFormModal';
import { ProjectFormModal } from '@/components/projects/ProjectFormModal';
import { PRIORITIES, PRIORITY_LABEL, TASK_COLUMNS, TASK_STATUS_LABEL } from '@/lib/constants';
import { cn, daysUntil, deadlineLabel, formatCurrency, formatDate, formatShortDate, parseDate, projectProgress, timelineProgress } from '@/lib/utils';

interface PageData {
  project: Project;
  tasks: Task[];
  team: User[];
}

function DetailSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-5 w-32" />
      <div className="card space-y-4 p-6">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
        <div className="grid gap-4 pt-2 sm:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-5">
        <Skeleton className="h-72 lg:col-span-3" />
        <Skeleton className="h-72 lg:col-span-2" />
      </div>
      <div className="grid gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-80" />
        ))}
      </div>
    </div>
  );
}

function milestoneState(m: Milestone): { label: string; tone: 'done' | 'late' | 'soon' | 'later' } {
  if (m.completed) return { label: 'Completed', tone: 'done' };
  const d = daysUntil(m.dueDate);
  if (d < 0) return { label: `${Math.abs(d)}d overdue`, tone: 'late' };
  if (d === 0) return { label: 'Due today', tone: 'soon' };
  if (d <= 7) return { label: `Due in ${d}d`, tone: 'soon' };
  return { label: `Due in ${d}d`, tone: 'later' };
}

function TimelineCard({ project }: { project: Project }) {
  const total = Math.max(1, parseDate(project.deadline).getTime() - parseDate(project.startDate).getTime());
  const elapsed = timelineProgress(project);
  const progress = projectProgress(project);
  const finished = project.status === 'completed';
  const behind = !finished && progress + 15 < elapsed;
  const dl = deadlineLabel(project.deadline);

  return (
    <section className="card p-5 sm:p-6 lg:col-span-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold">
            <Target className="h-4 w-4 text-brand-500" /> Timeline
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {formatDate(project.startDate)} → {formatDate(project.deadline)}
          </p>
        </div>
        <span
          className={cn(
            'rounded-full px-3 py-1 text-xs font-bold',
            finished
              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
              : behind || dl.tone === 'danger'
                ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
          )}
        >
          {finished ? 'Delivered' : dl.tone === 'danger' ? 'Past deadline' : behind ? 'Behind schedule' : 'On track'}
        </span>
      </div>

      <div className="mt-10 px-1">
        <div className="relative h-3 rounded-full bg-slate-200/80 dark:bg-white/10">
          <div className="absolute inset-y-0 left-0 origin-left animate-grow-x rounded-full bg-slate-300 dark:bg-white/20" style={{ width: `${elapsed}%` }} />
          <div className="absolute inset-y-0 left-0 origin-left animate-grow-x rounded-full bg-gradient-to-r from-brand-500 to-violet-500" style={{ width: `${progress}%`, animationDelay: '.15s' }} />

          {project.milestones.map((m) => {
            const pos = Math.max(0, Math.min(100, ((parseDate(m.dueDate).getTime() - parseDate(project.startDate).getTime()) / total) * 100));
            const st = milestoneState(m);
            return (
              <span
                key={m.id}
                title={`${m.title} · ${formatShortDate(m.dueDate)}`}
                className={cn(
                  'absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow dark:border-ink-850',
                  st.tone === 'done' ? 'bg-emerald-500' : st.tone === 'late' ? 'bg-rose-500' : 'bg-slate-400 dark:bg-slate-500',
                )}
                style={{ left: `${pos}%` }}
              />
            );
          })}

          {!finished && elapsed > 0 && elapsed < 100 && (
            <div className="absolute -top-7 -translate-x-1/2 text-center" style={{ left: `${elapsed}%` }}>
              <span className="block rounded-md bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold text-white dark:bg-white dark:text-slate-900">Today</span>
              <span className="mx-auto mt-0.5 block h-5 w-px bg-slate-900 dark:bg-white" />
            </div>
          )}
        </div>
        <div className="mt-3 flex justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
          <span>{formatShortDate(project.startDate)}</span>
          <span>{formatShortDate(project.deadline)}</span>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
        <span className="flex items-center gap-2"><span className="h-2.5 w-5 rounded-full bg-gradient-to-r from-brand-500 to-violet-500" /> Work completed ({progress}%)</span>
        <span className="flex items-center gap-2"><span className="h-2.5 w-5 rounded-full bg-slate-300 dark:bg-white/20" /> Time elapsed ({elapsed}%)</span>
      </div>

      <div className="mt-7 grid grid-cols-3 gap-3 border-t border-slate-100 pt-5 dark:border-white/[0.06]">
        {[
          { label: 'Total duration', value: `${Math.round(total / 86_400_000)} days` },
          { label: finished ? 'Delivered' : 'Days remaining', value: finished ? formatShortDate(project.deadline) : daysUntil(project.deadline) < 0 ? `${Math.abs(daysUntil(project.deadline))} late` : `${daysUntil(project.deadline)} days` },
          { label: 'Next milestone', value: (() => { const n = [...project.milestones].filter((m) => !m.completed).sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0]; return n ? formatShortDate(n.dueDate) : 'All done'; })() },
        ].map((s) => (
          <div key={s.label} className="rounded-xl bg-slate-50 p-3 dark:bg-white/[0.04]">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{s.label}</p>
            <p className="mt-1 font-display text-base font-extrabold tabular-nums text-slate-900 dark:text-white sm:text-lg">{s.value}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function MilestonesCard({ project, canEdit, onToggle }: { project: Project; canEdit: boolean; onToggle: (id: string) => void }) {
  const done = project.milestones.filter((m) => m.completed).length;
  const progress = projectProgress(project);
  const ordered = [...project.milestones].sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  return (
    <section className="card p-5 sm:p-6 lg:col-span-2">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-base font-bold">
          <Flag className="h-4 w-4 text-brand-500" /> Milestones
        </h2>
        <span className="text-xs font-bold tabular-nums text-slate-500 dark:text-slate-400">
          {done}/{project.milestones.length}
        </span>
      </div>
      <ProgressBar value={progress} size="lg" showLabel className="mb-5" />

      {ordered.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-white/10">No milestones defined yet.</p>
      ) : (
        <ol className="relative space-y-1">
          {ordered.map((m, i) => {
            const st = milestoneState(m);
            const Wrapper = canEdit ? 'button' : 'div';
            return (
              <li key={m.id} className="relative">
                {i < ordered.length - 1 && <span className={cn('absolute left-[15px] top-9 h-[calc(100%-1.25rem)] w-0.5', m.completed ? 'bg-emerald-400/70' : 'bg-slate-200 dark:bg-white/10')} />}
                <Wrapper
                  {...(canEdit ? { type: 'button' as const, onClick: () => onToggle(m.id), 'aria-pressed': m.completed, 'aria-label': `${m.completed ? 'Mark incomplete' : 'Mark complete'}: ${m.title}` } : {})}
                  className={cn('flex w-full items-start gap-3 rounded-xl p-2 text-left transition', canEdit && 'hover:bg-slate-50 dark:hover:bg-white/[0.04]')}
                >
                  <span
                    className={cn(
                      'relative z-10 mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-2 transition-all duration-300',
                      m.completed ? 'scale-100 border-emerald-500 bg-emerald-500 text-white' : st.tone === 'late' ? 'border-rose-400 bg-white dark:bg-ink-850' : 'border-slate-300 bg-white dark:border-white/20 dark:bg-ink-850',
                    )}
                  >
                    {m.completed && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn('block text-sm font-semibold', m.completed ? 'text-slate-500 line-through decoration-slate-300 dark:text-slate-400 dark:decoration-slate-600' : 'text-slate-900 dark:text-white')}>{m.title}</span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                      <Clock className="h-3 w-3" /> {formatShortDate(m.dueDate)}
                      <span
                        className={cn(
                          'font-bold',
                          st.tone === 'done' && 'text-emerald-600 dark:text-emerald-400',
                          st.tone === 'late' && 'text-rose-600 dark:text-rose-400',
                          st.tone === 'soon' && 'text-amber-600 dark:text-amber-400',
                        )}
                      >
                        {st.label}
                      </span>
                    </span>
                  </span>
                </Wrapper>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

export default function ProjectDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { isAdmin } = useAuth();

  const { data, setData, loading, error, reload } = useApi<PageData>(async () => {
    const [project, tasks, team] = await Promise.all([api.projects.get(id), api.tasks.list(id), api.team.list().catch(() => [] as User[])]);
    return { project, tasks, team };
  }, [id]);

  useDocumentTitle(data ? `${data.project.name} · FlowDesk` : 'Project · FlowDesk');

  const [search, setSearch] = useState('');
  const [priority, setPriority] = useState<'all' | Priority>('all');
  const [status, setStatus] = useState<'all' | TaskStatus>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [creatingStatus, setCreatingStatus] = useState<TaskStatus | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const [editingProject, setEditingProject] = useState(false);
  const [deletingProject, setDeletingProject] = useState(false);
  const [busy, setBusy] = useState(false);
  const q = useDebounce(search.trim().toLowerCase(), 200);

  const tasks = data?.tasks ?? [];
  const selected = tasks.find((t) => t.id === selectedId) ?? null;

  const filtered = useMemo(
    () =>
      tasks.filter((t) => {
        if (priority !== 'all' && t.priority !== priority) return false;
        if (status !== 'all' && t.status !== status) return false;
        if (!q) return true;
        return [t.title, t.description, t.assigneeName].some((v) => v?.toLowerCase().includes(q));
      }),
    [tasks, priority, status, q],
  );

  const filtersActive = priority !== 'all' || status !== 'all' || !!q;

  const replaceTask = (updated: Task) =>
    setData((d) => (d ? { ...d, tasks: d.tasks.map((t) => (t.id === updated.id ? updated : t)) } : d));

  const moveTask = async (taskId: string, next: TaskStatus) => {
    const before = tasks.find((t) => t.id === taskId);
    if (!before || before.status === next) return;
    // optimistic update, roll back for this task only if the request fails
    setData((d) => (d ? { ...d, tasks: d.tasks.map((t) => (t.id === taskId ? { ...t, status: next } : t)) } : d));
    try {
      const updated = await api.tasks.setStatus(taskId, next);
      replaceTask({ ...before, ...updated, comments: updated.comments ?? before.comments });
      toast.success('Task moved', `"${before.title}" → ${TASK_STATUS_LABEL[next]}`);
    } catch (err) {
      setData((d) => (d ? { ...d, tasks: d.tasks.map((t) => (t.id === taskId ? { ...t, status: before.status } : t)) } : d));
      toast.error('Could not move task', err instanceof Error ? err.message : undefined);
    }
  };

  const toggleMilestone = async (mid: string) => {
    if (!data) return;
    const prev = data.project.milestones;
    const next = prev.map((m) => (m.id === mid ? { ...m, completed: !m.completed } : m));
    setData((d) => (d ? { ...d, project: { ...d.project, milestones: next } } : d));
    try {
      await api.projects.update(id, { milestones: next });
      const m = next.find((x) => x.id === mid)!;
      toast.success(m.completed ? 'Milestone completed' : 'Milestone reopened', m.title);
    } catch (err) {
      setData((d) => (d ? { ...d, project: { ...d.project, milestones: prev } } : d));
      toast.error('Could not update milestone', err instanceof Error ? err.message : undefined);
    }
  };

  const confirmDeleteTask = async () => {
    if (!deletingTask) return;
    setBusy(true);
    try {
      await api.tasks.remove(deletingTask.id);
      setData((d) => (d ? { ...d, tasks: d.tasks.filter((t) => t.id !== deletingTask.id) } : d));
      if (selectedId === deletingTask.id) setSelectedId(null);
      toast.success('Task deleted');
      setDeletingTask(null);
    } catch (err) {
      toast.error('Could not delete task', err instanceof Error ? err.message : undefined);
    } finally {
      setBusy(false);
    }
  };

  const confirmDeleteProject = async () => {
    setBusy(true);
    try {
      await api.projects.remove(id);
      toast.success('Project deleted');
      navigate('/projects', { replace: true });
    } catch (err) {
      toast.error('Could not delete project', err instanceof Error ? err.message : undefined);
      setBusy(false);
    }
  };

  if (loading) return <DetailSkeleton />;
  if (error || !data)
    return (
      <div>
        <Link to="/projects" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-brand-600">
          <ArrowLeft className="h-4 w-4" /> Back to projects
        </Link>
        <ErrorState message={error ?? 'Project not found.'} onRetry={() => reload()} />
      </div>
    );

  const { project, team } = data;
  const progress = projectProgress(project);
  const dl = deadlineLabel(project.deadline);
  const finished = project.status === 'completed';
  const doneTasks = tasks.filter((t) => t.status === 'done').length;

  return (
    <div>
      <Link to="/projects" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 transition hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-300">
        <ArrowLeft className="h-4 w-4" /> {isAdmin ? 'All projects' : 'My projects'}
      </Link>

      {/* Header */}
      <section className="card relative mb-6 overflow-hidden p-5 sm:p-7">
        <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-brand-500 via-violet-500 to-fuchsia-500" />
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <ProjectStatusBadge status={project.status} />
              <span className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                <Avatar name={project.clientName} size="xs" /> {project.clientCompany ?? project.clientName}
              </span>
            </div>
            <h1 className="mt-3 text-2xl font-extrabold sm:text-3xl">{project.name}</h1>
            <p className="mt-2 text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">{project.description || 'No description provided.'}</p>
          </div>
          {isAdmin && (
            <div className="flex shrink-0 gap-2.5">
              <Button variant="outline" leftIcon={<Pencil className="h-4 w-4" />} onClick={() => setEditingProject(true)}>
                Edit
              </Button>
              <Button variant="outline" className="!text-rose-600 hover:!border-rose-300 hover:!bg-rose-50 dark:!text-rose-400 dark:hover:!bg-rose-500/10" leftIcon={<Trash2 className="h-4 w-4" />} onClick={() => setDeletingProject(true)}>
                Delete
              </Button>
            </div>
          )}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { icon: <Target />, label: 'Progress', value: `${progress}%`, sub: `${project.milestones.filter((m) => m.completed).length}/${project.milestones.length} milestones` },
            {
              icon: <Clock />,
              label: 'Deadline',
              value: formatShortDate(project.deadline),
              sub: finished ? 'Delivered' : dl.text,
              tone: !finished && dl.tone === 'danger' ? 'text-rose-600 dark:text-rose-400' : !finished && dl.tone === 'warning' ? 'text-amber-600 dark:text-amber-400' : undefined,
            },
            { icon: <ListChecks />, label: 'Tasks done', value: `${doneTasks}/${tasks.length}`, sub: `${tasks.length - doneTasks} remaining` },
            { icon: <CircleDollarSign />, label: 'Budget', value: formatCurrency(project.budget), sub: 'Agreed scope' },
          ].map((s) => (
            <div key={s.label} className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-white/[0.07] dark:bg-white/[0.03]">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 [&>svg]:h-3.5 [&>svg]:w-3.5">
                {s.icon}
                {s.label}
              </p>
              <p className="mt-1.5 font-display text-xl font-extrabold tabular-nums text-slate-900 dark:text-white">{s.value}</p>
              <p className={cn('text-xs font-medium text-slate-500 dark:text-slate-400', s.tone)}>{s.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Timeline + milestones */}
      <div className="mb-8 grid gap-6 lg:grid-cols-5">
        <TimelineCard project={project} />
        <MilestonesCard project={project} canEdit={!!isAdmin} onToggle={toggleMilestone} />
      </div>

      {/* Task board */}
      <section>
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-xl font-extrabold">Task board</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {isAdmin ? 'Drag cards between columns to update their status.' : 'Open a task to read the details and leave a comment.'}
            </p>
          </div>
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <SearchInput className="sm:w-56" value={search} onChange={setSearch} placeholder="Search tasks…" />
            <div className="grid grid-cols-2 gap-2.5 sm:flex">
              <Select compact aria-label="Filter by status" selectClassName="!h-10 sm:w-36" value={status} onChange={(e) => setStatus(e.target.value as 'all' | TaskStatus)}>
                <option value="all">All statuses</option>
                {TASK_COLUMNS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </Select>
              <Select compact aria-label="Filter by priority" selectClassName="!h-10 sm:w-36" value={priority} onChange={(e) => setPriority(e.target.value as 'all' | Priority)}>
                <option value="all">All priorities</option>
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {PRIORITY_LABEL[p]}
                  </option>
                ))}
              </Select>
            </div>
            {isAdmin && (
              <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreatingStatus('todo')}>
                Add task
              </Button>
            )}
          </div>
        </div>

        {tasks.length === 0 ? (
          <EmptyState
            icon={<ListChecks />}
            title="No tasks yet"
            description={isAdmin ? 'Break this project into tasks and assign them to your team.' : 'Tasks for this project will appear here once your agency adds them.'}
            action={
              isAdmin && (
                <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreatingStatus('todo')}>
                  Create first task
                </Button>
              )
            }
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<SearchX />}
            title="No tasks match your filters"
            description="Try a different keyword, status or priority."
            action={
              <Button
                variant="outline"
                onClick={() => {
                  setSearch('');
                  setStatus('all');
                  setPriority('all');
                }}
              >
                Clear filters
              </Button>
            }
          />
        ) : (
          <>
            {filtersActive && (
              <p className="mb-3 text-xs font-medium text-slate-500 dark:text-slate-400">
                Showing {filtered.length} of {tasks.length} tasks
              </p>
            )}
            <KanbanBoard
              tasks={filtered}
              canEdit={!!isAdmin}
              onlyStatus={status}
              onMove={moveTask}
              onOpen={(t) => setSelectedId(t.id)}
              onAdd={(s) => setCreatingStatus(s)}
            />
          </>
        )}
      </section>

      <TaskDrawer
        task={selected}
        onClose={() => setSelectedId(null)}
        onChange={replaceTask}
        onStatusChange={moveTask}
        onEdit={(t) => setEditingTask(t)}
        onDelete={(t) => setDeletingTask(t)}
      />

      <TaskFormModal
        open={creatingStatus !== null || editingTask !== null}
        projectId={id}
        team={team}
        task={editingTask}
        defaultStatus={creatingStatus ?? 'todo'}
        onClose={() => {
          setCreatingStatus(null);
          setEditingTask(null);
        }}
        onSaved={(saved, created) => {
          if (created) setData((d) => (d ? { ...d, tasks: [...d.tasks, saved] } : d));
          else replaceTask(saved);
        }}
      />

      <ProjectFormModal open={editingProject} project={project} onClose={() => setEditingProject(false)} onSaved={() => reload(true)} />

      <ConfirmDialog
        open={!!deletingTask}
        title="Delete this task?"
        description={`"${deletingTask?.title}" and its comments will be permanently removed.`}
        loading={busy}
        onConfirm={confirmDeleteTask}
        onClose={() => setDeletingTask(null)}
      />
      <ConfirmDialog
        open={deletingProject}
        title="Delete this project?"
        description="All tasks in this project will be removed. Linked invoices are kept but unlinked from the project."
        loading={busy}
        onConfirm={confirmDeleteProject}
        onClose={() => setDeletingProject(false)}
      />
    </div>
  );
}
