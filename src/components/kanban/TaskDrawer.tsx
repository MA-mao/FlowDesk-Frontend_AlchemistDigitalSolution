import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CalendarDays, Flag, MessageSquare, Pencil, Send, Trash2, UserRound } from 'lucide-react';
import type { Task, TaskStatus } from '@/types';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Drawer } from '@/components/ui/Overlay';
import { Button } from '@/components/ui/Button';
import { PriorityBadge, TaskStatusBadge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Primitives';
import { TASK_COLUMNS, TASK_STATUS_LABEL } from '@/lib/constants';
import { cn, daysUntil, formatDate, isTaskOverdue, relativeTime } from '@/lib/utils';

interface Props {
  task: Task | null;
  onClose: () => void;
  onChange: (t: Task) => void;
  onStatusChange: (id: string, status: TaskStatus) => void;
  onEdit: (t: Task) => void;
  onDelete: (t: Task) => void;
}

function Meta({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-white/[0.07] dark:bg-white/[0.03]">
      <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 [&>svg]:h-3.5 [&>svg]:w-3.5">
        {icon}
        {label}
      </p>
      <div className="text-sm font-semibold text-slate-900 dark:text-white">{children}</div>
    </div>
  );
}

export function TaskDrawer({ task, onClose, onChange, onStatusChange, onEdit, onDelete }: Props) {
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const [body, setBody] = useState('');
  const [posting, setPosting] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const count = task?.comments.length ?? 0;

  useEffect(() => {
    setBody('');
  }, [task?.id]);

  useEffect(() => {
    if (count) endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [count]);

  if (!task) return null;
  const overdue = isTaskOverdue(task);
  const due = daysUntil(task.dueDate);

  const postComment = async (e: FormEvent) => {
    e.preventDefault();
    const text = body.trim();
    if (!text) return;
    setPosting(true);
    try {
      const updated = await api.tasks.addComment(task.id, text);
      onChange(updated);
      setBody('');
    } catch (err) {
      toast.error('Comment not posted', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setPosting(false);
    }
  };

  return (
    <Drawer
      open
      onClose={onClose}
      title="Task details"
      headerActions={
        isAdmin && (
          <>
            <button
              onClick={() => onEdit(task)}
              aria-label="Edit task"
              className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-brand-600 dark:hover:bg-white/10 dark:hover:text-brand-300"
            >
              <Pencil className="h-[18px] w-[18px]" />
            </button>
            <button
              onClick={() => onDelete(task)}
              aria-label="Delete task"
              className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
            >
              <Trash2 className="h-[18px] w-[18px]" />
            </button>
          </>
        )
      }
      footer={
        <form onSubmit={postComment} className="flex items-end gap-2.5">
          <Avatar name={user?.name} size="sm" className="mb-1 hidden sm:inline-flex" />
          <div className="flex-1">
            <label htmlFor="comment-box" className="sr-only">
              Write a comment
            </label>
            <textarea
              id="comment-box"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') postComment(e as unknown as FormEvent);
              }}
              rows={2}
              placeholder="Write a comment…  (Ctrl/⌘ + Enter to send)"
              className="w-full resize-none rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15 dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
            />
          </div>
          <Button type="submit" size="icon" loading={posting} disabled={!body.trim()} aria-label="Send comment">
            <Send className="h-4 w-4" />
          </Button>
        </form>
      }
    >
      <div className="space-y-6 p-5 sm:p-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <TaskStatusBadge status={task.status} />
            <PriorityBadge priority={task.priority} />
            {overdue && <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">Overdue</span>}
          </div>
          <h3 className="mt-3 text-xl font-extrabold leading-snug">{task.title}</h3>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Meta icon={<CalendarDays />} label="Due date">
            <span className={cn(overdue && 'text-rose-600 dark:text-rose-400')}>{formatDate(task.dueDate)}</span>
            <span className="mt-0.5 block text-xs font-medium text-slate-500 dark:text-slate-400">
              {task.status === 'done' ? 'Completed' : due < 0 ? `${Math.abs(due)} days overdue` : due === 0 ? 'Due today' : `in ${due} days`}
            </span>
          </Meta>
          <Meta icon={<UserRound />} label="Assignee">
            {task.assigneeName ? (
              <span className="flex items-center gap-2">
                <Avatar name={task.assigneeName} size="xs" />
                <span className="truncate">{task.assigneeName}</span>
              </span>
            ) : (
              <span className="font-medium text-slate-400">Unassigned</span>
            )}
          </Meta>
          <Meta icon={<Flag />} label="Priority">
            <PriorityBadge priority={task.priority} />
          </Meta>
          <Meta icon={<MessageSquare />} label="Status">
            {isAdmin ? (
              <select
                aria-label="Change status"
                value={task.status}
                onChange={(e) => onStatusChange(task.id, e.target.value as TaskStatus)}
                className="-ml-1 w-full cursor-pointer rounded-md bg-transparent py-0.5 pl-1 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500/40"
              >
                {TASK_COLUMNS.map((c) => (
                  <option key={c.id} value={c.id} className="text-slate-900">
                    {c.label}
                  </option>
                ))}
              </select>
            ) : (
              TASK_STATUS_LABEL[task.status]
            )}
          </Meta>
        </div>

        <div>
          <h4 className="mb-2 text-sm font-bold">Description</h4>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {task.description || <span className="italic text-slate-400">No description provided.</span>}
          </p>
        </div>

        <div>
          <h4 className="mb-3 flex items-center gap-2 text-sm font-bold">
            Comments
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-xs font-bold tabular-nums text-slate-500 dark:bg-white/10 dark:text-slate-300">{count}</span>
          </h4>
          {count === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center dark:border-white/10">
              <MessageSquare className="mx-auto h-6 w-6 text-slate-300 dark:text-slate-600" />
              <p className="mt-2 text-sm font-medium text-slate-500 dark:text-slate-400">No comments yet</p>
              <p className="text-xs text-slate-400">Start the conversation below.</p>
            </div>
          ) : (
            <ul className="space-y-4">
              {task.comments.map((c) => {
                const mine = c.authorId === user?.id;
                return (
                  <li key={c.id} className="flex animate-fade-up gap-3">
                    <Avatar name={c.authorName} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 text-xs">
                        <span className="text-[13px] font-bold text-slate-900 dark:text-white">{mine ? 'You' : c.authorName}</span>
                        <span className={cn('rounded-full px-1.5 py-px text-[10px] font-bold uppercase tracking-wide', c.authorRole === 'admin' ? 'bg-brand-100 text-brand-700 dark:bg-brand-500/20 dark:text-brand-200' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300')}>
                          {c.authorRole === 'admin' ? 'Team' : 'Client'}
                        </span>
                        <span className="text-slate-400">{relativeTime(c.createdAt)}</span>
                      </div>
                      <p className={cn('mt-1.5 whitespace-pre-wrap rounded-2xl rounded-tl-md px-3.5 py-2.5 text-sm leading-relaxed', mine ? 'bg-brand-50 text-slate-800 dark:bg-brand-500/15 dark:text-slate-100' : 'bg-slate-100 text-slate-700 dark:bg-white/[0.06] dark:text-slate-200')}>
                        {c.body}
                      </p>
                    </div>
                  </li>
                );
              })}
              <div ref={endRef} />
            </ul>
          )}
        </div>
      </div>
    </Drawer>
  );
}
