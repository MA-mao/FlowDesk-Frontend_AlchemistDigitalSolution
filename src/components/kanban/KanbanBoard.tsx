import { useState, type DragEvent } from 'react';
import { CalendarDays, GripVertical, MessageSquare, Plus } from 'lucide-react';
import type { Task, TaskStatus } from '@/types';
import { TASK_COLUMNS, TASK_STATUS_LABEL } from '@/lib/constants';
import { cn, formatShortDate, isTaskOverdue } from '@/lib/utils';
import { PriorityBadge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Primitives';

interface BoardProps {
  tasks: Task[];
  canEdit: boolean;
  /** Only show this column (status filter) */
  onlyStatus?: TaskStatus | 'all';
  onMove: (taskId: string, status: TaskStatus) => void;
  onOpen: (task: Task) => void;
  onAdd?: (status: TaskStatus) => void;
}

function TaskCard({
  task,
  canEdit,
  dragging,
  onDragStart,
  onDragEnd,
  onOpen,
  onMove,
}: {
  task: Task;
  canEdit: boolean;
  dragging: boolean;
  onDragStart: (e: DragEvent<HTMLElement>, id: string) => void;
  onDragEnd: () => void;
  onOpen: (t: Task) => void;
  onMove: (id: string, s: TaskStatus) => void;
}) {
  const overdue = isTaskOverdue(task);
  return (
    <article
      draggable={canEdit}
      onDragStart={(e) => onDragStart(e, task.id)}
      onDragEnd={onDragEnd}
      onClick={() => onOpen(task)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen(task);
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`Open task: ${task.title}`}
      className={cn(
        'group relative animate-scale-in rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-sm transition-all duration-200',
        'hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-lift dark:border-white/[0.08] dark:bg-ink-800 dark:hover:border-brand-400/40',
        canEdit && 'cursor-grab active:cursor-grabbing',
        !canEdit && 'cursor-pointer',
        dragging && 'rotate-1 scale-[.97] opacity-40',
      )}
    >
      {canEdit && <GripVertical className="absolute right-2 top-3 hidden h-4 w-4 text-slate-300 opacity-0 transition group-hover:opacity-100 md:block dark:text-slate-600" />}
      <div className="flex items-start justify-between gap-2 pr-4">
        <PriorityBadge priority={task.priority} />
      </div>
      <h4 className="mt-2.5 text-[14px] font-semibold leading-snug text-slate-900 dark:text-white">{task.title}</h4>

      <div className="mt-3.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span className={cn('flex items-center gap-1 font-medium', overdue && 'text-rose-600 dark:text-rose-400')}>
            <CalendarDays className="h-3.5 w-3.5" />
            {formatShortDate(task.dueDate)}
          </span>
          {task.comments.length > 0 && (
            <span className="flex items-center gap-1 font-medium">
              <MessageSquare className="h-3.5 w-3.5" />
              {task.comments.length}
            </span>
          )}
        </div>
        {task.assigneeName ? <Avatar name={task.assigneeName} size="xs" /> : <span className="text-[11px] italic text-slate-400">Unassigned</span>}
      </div>

      {canEdit && (
        <div className="mt-3 md:hidden" onClick={(e) => e.stopPropagation()}>
          <label className="sr-only" htmlFor={`move-${task.id}`}>
            Move task to
          </label>
          <select
            id={`move-${task.id}`}
            value={task.status}
            onChange={(e) => onMove(task.id, e.target.value as TaskStatus)}
            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-200"
          >
            {TASK_COLUMNS.map((c) => (
              <option key={c.id} value={c.id}>
                Move to: {TASK_STATUS_LABEL[c.id]}
              </option>
            ))}
          </select>
        </div>
      )}
    </article>
  );
}

export function KanbanBoard({ tasks, canEdit, onlyStatus = 'all', onMove, onOpen, onAdd }: BoardProps) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<TaskStatus | null>(null);

  const columns = onlyStatus === 'all' ? TASK_COLUMNS : TASK_COLUMNS.filter((c) => c.id === onlyStatus);

  const handleDragStart = (e: DragEvent<HTMLElement>, id: string) => {
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
    setDraggingId(id);
  };
  const handleDrop = (e: DragEvent<HTMLElement>, status: TaskStatus) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain') || draggingId;
    setOverCol(null);
    setDraggingId(null);
    if (!id) return;
    const task = tasks.find((t) => t.id === id);
    if (task && task.status !== status) onMove(id, status);
  };

  return (
    <div
      className={cn(
        '-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:snap-none lg:px-0',
        onlyStatus === 'all' ? 'lg:grid lg:grid-cols-4 lg:overflow-visible' : 'lg:grid lg:grid-cols-1',
      )}
    >
      {columns.map((col) => {
        const items = tasks.filter((t) => t.status === col.id);
        const isOver = overCol === col.id && draggingId !== null;
        return (
          <section
            key={col.id}
            aria-label={`${col.label} column`}
            onDragOver={(e) => {
              if (!canEdit) return;
              e.preventDefault();
              e.dataTransfer.dropEffect = 'move';
              if (overCol !== col.id) setOverCol(col.id);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) setOverCol((c) => (c === col.id ? null : c));
            }}
            onDrop={(e) => canEdit && handleDrop(e, col.id)}
            className={cn(
              'flex min-h-[18rem] w-[84vw] max-w-[22rem] shrink-0 snap-center flex-col rounded-2xl border-t-[3px] bg-slate-100/70 p-3 transition-all duration-200 sm:w-80 lg:w-auto lg:max-w-none',
              'dark:bg-white/[0.035]',
              col.accent,
              isOver && 'bg-brand-50 ring-2 ring-brand-400/60 ring-offset-2 ring-offset-slate-50 dark:bg-brand-500/10 dark:ring-offset-ink-950',
            )}
          >
            <header className="mb-3 flex items-center justify-between px-1">
              <h3 className="flex items-center gap-2 font-display text-sm font-bold text-slate-800 dark:text-slate-100">
                <span className={cn('h-2 w-2 rounded-full', col.dot)} />
                {col.label}
                <span className="rounded-md bg-white px-1.5 py-0.5 text-xs font-bold tabular-nums text-slate-500 shadow-sm dark:bg-white/10 dark:text-slate-300">{items.length}</span>
              </h3>
              {canEdit && onAdd && (
                <button
                  onClick={() => onAdd(col.id)}
                  aria-label={`Add task to ${col.label}`}
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white hover:text-brand-600 dark:hover:bg-white/10 dark:hover:text-brand-300"
                >
                  <Plus className="h-4 w-4" />
                </button>
              )}
            </header>

            <div className="flex flex-1 flex-col gap-3">
              {items.map((t) => (
                <TaskCard
                  key={t.id}
                  task={t}
                  canEdit={canEdit}
                  dragging={draggingId === t.id}
                  onDragStart={handleDragStart}
                  onDragEnd={() => {
                    setDraggingId(null);
                    setOverCol(null);
                  }}
                  onOpen={onOpen}
                  onMove={onMove}
                />
              ))}
              {items.length === 0 && (
                <div
                  className={cn(
                    'flex flex-1 items-center justify-center rounded-xl border-2 border-dashed px-3 py-8 text-center text-xs font-medium transition-colors',
                    isOver ? 'border-brand-400 text-brand-600 dark:text-brand-300' : 'border-slate-300/80 text-slate-400 dark:border-white/10',
                  )}
                >
                  {canEdit ? 'Drop tasks here' : 'No tasks'}
                </div>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
