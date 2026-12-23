import { useEffect, useState, type FormEvent } from 'react';
import type { Priority, Task, TaskInput, TaskStatus, User } from '@/types';
import { api } from '@/services/api';
import { useToast } from '@/context/ToastContext';
import { Modal } from '@/components/ui/Overlay';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Field';
import { PRIORITIES, PRIORITY_LABEL, TASK_COLUMNS } from '@/lib/constants';
import { daysFromToday } from '@/lib/utils';

interface Props {
  open: boolean;
  projectId: string;
  team: User[];
  task?: Task | null;
  defaultStatus?: TaskStatus;
  onClose: () => void;
  onSaved: (t: Task, created: boolean) => void;
}

export function TaskFormModal({ open, projectId, team, task, defaultStatus = 'todo', onClose, onSaved }: Props) {
  const toast = useToast();
  const editing = !!task;
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [priority, setPriority] = useState<Priority>('medium');
  const [dueDate, setDueDate] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [errors, setErrors] = useState<{ title?: string; dueDate?: string }>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTitle(task?.title ?? '');
    setDescription(task?.description ?? '');
    setStatus(task?.status ?? defaultStatus);
    setPriority(task?.priority ?? 'medium');
    setDueDate(task?.dueDate ?? daysFromToday(7));
    setAssigneeId(task?.assigneeId ?? '');
    setErrors({});
  }, [open, task, defaultStatus]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const v = { title: title.trim() ? undefined : 'Task title is required.', dueDate: dueDate ? undefined : 'Pick a due date.' };
    setErrors(v);
    if (v.title || v.dueDate) return;

    const payload: TaskInput = {
      title: title.trim(),
      description: description.trim(),
      status,
      priority,
      dueDate,
      assigneeId: assigneeId || undefined,
    };
    setSaving(true);
    try {
      const saved = editing ? await api.tasks.update(task!.id, payload) : await api.tasks.create(projectId, payload);
      toast.success(editing ? 'Task updated' : 'Task created', saved.title);
      onSaved(saved, !editing);
      onClose();
    } catch (err) {
      toast.error(editing ? 'Could not update task' : 'Could not create task', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit task' : 'New task'}
      description={editing ? undefined : 'Add work to this project and assign it to a teammate.'}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="task-form" loading={saving}>
            {editing ? 'Save changes' : 'Create task'}
          </Button>
        </>
      }
    >
      <form id="task-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Input wrapperClassName="sm:col-span-2" label="Title" required placeholder="e.g. Build checkout page" value={title} error={errors.title} onChange={(e) => { setTitle(e.target.value); setErrors((x) => ({ ...x, title: undefined })); }} autoFocus />
        <Textarea wrapperClassName="sm:col-span-2" label="Description" rows={4} placeholder="Add context, acceptance criteria or links…" value={description} onChange={(e) => setDescription(e.target.value)} />
        <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}>
          {TASK_COLUMNS.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </Select>
        <Select label="Priority" value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {PRIORITY_LABEL[p]}
            </option>
          ))}
        </Select>
        <Input label="Due date" type="date" required value={dueDate} error={errors.dueDate} onChange={(e) => { setDueDate(e.target.value); setErrors((x) => ({ ...x, dueDate: undefined })); }} />
        <Select label="Assignee" value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
          <option value="">Unassigned</option>
          {team.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </Select>
      </form>
    </Modal>
  );
}
