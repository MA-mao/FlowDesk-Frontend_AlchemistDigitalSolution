import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, CheckCircle2, FolderKanban, ListChecks, Plus, SearchX } from 'lucide-react';
import type { Project, ProjectStatus, Task } from '@/types';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useApi } from '@/hooks/useApi';
import { useDebounce, useDocumentTitle } from '@/hooks/useMisc';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Field';
import { ProjectStatusBadge } from '@/components/ui/Badge';
import { Avatar, EmptyState, ErrorState, PageHeader, ProgressBar, SearchInput, Segmented, Skeleton } from '@/components/ui/Primitives';
import { ProjectFormModal } from '@/components/projects/ProjectFormModal';
import { PROJECT_STATUS_LABEL } from '@/lib/constants';
import { cn, deadlineLabel, formatDate, projectProgress } from '@/lib/utils';

type StatusFilter = 'all' | ProjectStatus;
type SortKey = 'recent' | 'deadline' | 'progress' | 'name';

function ProjectCard({ project, tasks, index }: { project: Project; tasks: Task[]; index: number }) {
  const progress = projectProgress(project);
  const dl = deadlineLabel(project.deadline);
  const done = tasks.filter((t) => t.status === 'done').length;
  const finished = project.status === 'completed';
  const doneMs = project.milestones.filter((m) => m.completed).length;

  return (
    <Link
      to={`/projects/${project.id}`}
      className="card card-hover group relative flex animate-fade-up flex-col overflow-hidden p-5"
      style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
    >
      <div className={cn('absolute inset-x-0 top-0 h-1 bg-gradient-to-r', finished ? 'from-emerald-500 to-teal-400' : project.status === 'on_hold' ? 'from-amber-500 to-orange-400' : 'from-brand-500 to-violet-500')} />
      <div className="flex items-start justify-between gap-3">
        <ProjectStatusBadge status={project.status} />
        <span
          className={cn(
            'rounded-full px-2.5 py-0.5 text-[11px] font-bold',
            finished
              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
              : dl.tone === 'danger'
                ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                : dl.tone === 'warning'
                  ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
                  : 'bg-slate-100 text-slate-600 dark:bg-white/[0.07] dark:text-slate-300',
          )}
        >
          {finished ? 'Delivered' : dl.text}
        </span>
      </div>

      <h3 className="mt-4 text-lg font-bold leading-snug text-slate-900 transition-colors group-hover:text-brand-600 dark:text-white dark:group-hover:text-brand-300">{project.name}</h3>
      <p className="mt-1.5 line-clamp-2 min-h-[2.5rem] text-sm text-slate-500 dark:text-slate-400">{project.description || 'No description provided.'}</p>

      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-medium text-slate-500 dark:text-slate-400">
            {doneMs}/{project.milestones.length} milestones
          </span>
        </div>
        <ProgressBar value={progress} showLabel />
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-white/[0.06]">
        <div className="flex min-w-0 items-center gap-2.5">
          <Avatar name={project.clientName} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-slate-800 dark:text-slate-200">{project.clientCompany ?? project.clientName ?? 'Client'}</p>
            <p className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
              <CalendarDays className="h-3 w-3" /> {formatDate(project.deadline)}
            </p>
          </div>
        </div>
        <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
          <ListChecks className="h-4 w-4" />
          {done}/{tasks.length}
        </span>
      </div>
    </Link>
  );
}

function CardsSkeleton() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="card space-y-4 p-5">
          <div className="flex justify-between">
            <Skeleton className="h-6 w-20 rounded-full" />
            <Skeleton className="h-6 w-16 rounded-full" />
          </div>
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-2.5 w-full rounded-full" />
          <div className="flex items-center gap-3 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            <Skeleton className="h-8 w-8 rounded-full" />
            <Skeleton className="h-4 w-32" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function ProjectsPage() {
  const { isAdmin } = useAuth();
  useDocumentTitle(isAdmin ? 'Projects · FlowDesk' : 'My projects · FlowDesk');

  const { data, loading, error, reload } = useApi(async () => {
    const [projects, tasks] = await Promise.all([api.projects.list(), api.tasks.list()]);
    return { projects, tasks };
  });

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [sort, setSort] = useState<SortKey>('recent');
  const [creating, setCreating] = useState(false);
  const q = useDebounce(search.trim().toLowerCase(), 200);

  const projects = data?.projects ?? [];
  const tasksByProject = useMemo(() => {
    const map = new Map<string, Task[]>();
    (data?.tasks ?? []).forEach((t) => map.set(t.projectId, [...(map.get(t.projectId) ?? []), t]));
    return map;
  }, [data]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: projects.length };
    projects.forEach((p) => {
      c[p.status] = (c[p.status] ?? 0) + 1;
    });
    return c;
  }, [projects]);

  const filtered = useMemo(() => {
    const list = projects.filter((p) => {
      if (status !== 'all' && p.status !== status) return false;
      if (!q) return true;
      return [p.name, p.description, p.clientName, p.clientCompany].some((v) => v?.toLowerCase().includes(q));
    });
    const sorters: Record<SortKey, (a: Project, b: Project) => number> = {
      recent: (a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''),
      deadline: (a, b) => a.deadline.localeCompare(b.deadline),
      progress: (a, b) => projectProgress(b) - projectProgress(a),
      name: (a, b) => a.name.localeCompare(b.name),
    };
    return [...list].sort(sorters[sort]);
  }, [projects, status, q, sort]);

  const filtersActive = status !== 'all' || !!q;

  return (
    <div>
      <PageHeader
        title={isAdmin ? 'Projects' : 'My projects'}
        description={isAdmin ? 'Every client engagement, its progress and deadline.' : 'Follow progress, milestones and deadlines for your projects.'}
        actions={
          isAdmin && (
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreating(true)}>
              New project
            </Button>
          )
        }
      />

      <div className="mb-6 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row">
          <SearchInput className="flex-1" value={search} onChange={setSearch} placeholder="Search projects or clients…" />
          <Select
            compact
            aria-label="Sort projects"
            wrapperClassName="sm:w-52"
            selectClassName="!h-10"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
          >
            <option value="recent">Sort: Recently updated</option>
            <option value="deadline">Sort: Nearest deadline</option>
            <option value="progress">Sort: Most progress</option>
            <option value="name">Sort: Name (A–Z)</option>
          </Select>
        </div>
        <Segmented<StatusFilter>
          value={status}
          onChange={setStatus}
          options={[
            { value: 'all', label: 'All', count: counts.all },
            ...(['active', 'planning', 'on_hold', 'completed'] as ProjectStatus[]).map((s) => ({
              value: s,
              label: PROJECT_STATUS_LABEL[s],
              count: counts[s] ?? 0,
            })),
          ]}
        />
      </div>

      {loading && <CardsSkeleton />}
      {error && !loading && <ErrorState message={error} onRetry={() => reload()} />}

      {!loading && !error && (
        <>
          {projects.length === 0 ? (
            <EmptyState
              icon={<FolderKanban />}
              title={isAdmin ? 'No projects yet' : 'No projects assigned to you yet'}
              description={isAdmin ? 'Create your first project to start tracking milestones, tasks and invoices.' : 'When your agency assigns you a project, it will appear here.'}
              action={
                isAdmin && (
                  <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreating(true)}>
                    Create project
                  </Button>
                )
              }
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<SearchX />}
              title="No projects match your filters"
              description="Try a different search term or clear the status filter."
              action={
                filtersActive && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSearch('');
                      setStatus('all');
                    }}
                  >
                    Clear filters
                  </Button>
                )
              }
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((p, i) => (
                <ProjectCard key={p.id} project={p} tasks={tasksByProject.get(p.id) ?? []} index={i} />
              ))}
            </div>
          )}
          {projects.length > 0 && filtered.length > 0 && (
            <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-slate-400">
              <CheckCircle2 className="h-3.5 w-3.5" /> Showing {filtered.length} of {projects.length} projects
            </p>
          )}
        </>
      )}

      <ProjectFormModal open={creating} onClose={() => setCreating(false)} onSaved={() => reload(true)} />
    </div>
  );
}
