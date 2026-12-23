import type {
  AuthResponse,
  Client,
  ClientInput,
  Comment,
  DashboardSummary,
  Invoice,
  InvoiceInput,
  InvoiceStatus,
  LoginPayload,
  Project,
  ProjectInput,
  RegisterPayload,
  Task,
  TaskInput,
  TaskStatus,
  User,
} from '@/types';
import { getToken } from '@/lib/storage';
import { computeSummary } from '@/lib/summary';
import { uid } from '@/lib/utils';
import { createSeed, type MockDb, type MockUser } from './seed';

const DB_KEY = 'flowdesk.mockdb.v1';

export class MockApiError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const delay = (min = 220, max = 520) =>
  new Promise<void>((r) => setTimeout(r, min + Math.random() * (max - min)));

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

/* ------------------------------ DB ------------------------------ */

let cache: MockDb | null = null;

function load(): MockDb {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      cache = JSON.parse(raw) as MockDb;
      return cache;
    }
  } catch {
    /* fall through to seed */
  }
  cache = createSeed();
  save();
  return cache;
}

function save() {
  try {
    if (cache) localStorage.setItem(DB_KEY, JSON.stringify(cache));
  } catch {
    /* storage full / unavailable – keep in-memory only */
  }
}

export function resetMockDb() {
  cache = createSeed();
  save();
}

/* ------------------------------ Helpers ------------------------------ */

const publicUser = (u: MockUser): User => ({
  id: u.id,
  name: u.name,
  email: u.email,
  role: u.role,
  company: u.company,
});

function currentUser(db: MockDb): MockUser {
  const token = getToken();
  const id = token?.startsWith('mock.') ? token.split('.')[1] : undefined;
  const user = db.users.find((u) => u.id === id);
  if (!user) throw new MockApiError('Your session has expired. Please sign in again.', 401);
  return user;
}

function requireAdmin(user: MockUser) {
  if (user.role !== 'admin') throw new MockApiError('You do not have permission to do that.', 403);
}

const makeToken = (u: MockUser) => `mock.${u.id}.${Math.random().toString(36).slice(2, 10)}`;

function visibleProjects(db: MockDb, user: MockUser): Project[] {
  return user.role === 'admin' ? db.projects : db.projects.filter((p) => p.clientId === user.id);
}

function enrichProject(db: MockDb, p: Project): Project {
  const c = db.users.find((u) => u.id === p.clientId);
  return { ...clone(p), clientName: c?.name, clientCompany: c?.company };
}

function enrichInvoice(db: MockDb, inv: Invoice): Invoice {
  const c = db.users.find((u) => u.id === inv.clientId);
  const p = db.projects.find((x) => x.id === inv.projectId);
  return {
    ...clone(inv),
    clientName: c?.name,
    clientCompany: c?.company,
    clientEmail: c?.email,
    projectName: p?.name,
  };
}

function enrichTask(db: MockDb, t: Task): Task {
  const a = db.users.find((u) => u.id === t.assigneeId);
  return { ...clone(t), assigneeName: a?.name };
}

function nextInvoiceNumber(db: MockDb): string {
  const year = new Date().getFullYear();
  const max = db.invoices
    .map((i) => Number(i.number.split('-').pop()))
    .filter((n) => Number.isFinite(n))
    .reduce((a, b) => Math.max(a, b), 0);
  return `INV-${year}-${String(max + 1).padStart(3, '0')}`;
}

/* ------------------------------ API ------------------------------ */

export const mockApi = {
  auth: {
    async login({ email, password }: LoginPayload): Promise<AuthResponse> {
      await delay();
      const db = load();
      const user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
      if (!user || user.password !== password) throw new MockApiError('Incorrect email or password.', 401);
      return { token: makeToken(user), user: publicUser(user) };
    },
    async register(payload: RegisterPayload): Promise<AuthResponse> {
      await delay();
      const db = load();
      if (db.users.some((u) => u.email.toLowerCase() === payload.email.trim().toLowerCase())) {
        throw new MockApiError('An account with this email already exists.', 409);
      }
      const user: MockUser = {
        id: uid('u'),
        name: payload.name.trim(),
        email: payload.email.trim().toLowerCase(),
        password: payload.password,
        role: payload.role,
        company: payload.company?.trim() || undefined,
      };
      db.users.push(user);
      save();
      return { token: makeToken(user), user: publicUser(user) };
    },
    async me(): Promise<User> {
      await delay(120, 260);
      return publicUser(currentUser(load()));
    },
  },

  dashboard: {
    async summary(): Promise<DashboardSummary> {
      await delay();
      const db = load();
      const user = currentUser(db);
      const projects = visibleProjects(db, user);
      const ids = new Set(projects.map((p) => p.id));
      const tasks = db.tasks.filter((t) => ids.has(t.projectId));
      const invoices = db.invoices.filter((i) => (user.role === 'admin' ? true : i.clientId === user.id && i.status !== 'draft'));
      return computeSummary(projects, tasks, invoices);
    },
  },

  projects: {
    async list(): Promise<Project[]> {
      await delay();
      const db = load();
      const user = currentUser(db);
      return visibleProjects(db, user)
        .map((p) => enrichProject(db, p))
        .sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''));
    },
    async get(id: string): Promise<Project> {
      await delay();
      const db = load();
      const user = currentUser(db);
      const p = visibleProjects(db, user).find((x) => x.id === id);
      if (!p) throw new MockApiError('Project not found.', 404);
      return enrichProject(db, p);
    },
    async create(input: ProjectInput): Promise<Project> {
      await delay();
      const db = load();
      requireAdmin(currentUser(db));
      const p: Project = { ...clone(input), id: uid('p'), updatedAt: new Date().toISOString() };
      db.projects.unshift(p);
      save();
      return enrichProject(db, p);
    },
    async update(id: string, input: Partial<ProjectInput>): Promise<Project> {
      await delay(160, 360);
      const db = load();
      requireAdmin(currentUser(db));
      const idx = db.projects.findIndex((p) => p.id === id);
      if (idx < 0) throw new MockApiError('Project not found.', 404);
      db.projects[idx] = { ...db.projects[idx], ...clone(input), updatedAt: new Date().toISOString() };
      save();
      return enrichProject(db, db.projects[idx]);
    },
    async remove(id: string): Promise<void> {
      await delay();
      const db = load();
      requireAdmin(currentUser(db));
      db.projects = db.projects.filter((p) => p.id !== id);
      db.tasks = db.tasks.filter((t) => t.projectId !== id);
      db.invoices = db.invoices.map((i) => (i.projectId === id ? { ...i, projectId: undefined } : i));
      save();
    },
  },

  tasks: {
    async list(projectId?: string): Promise<Task[]> {
      await delay();
      const db = load();
      const user = currentUser(db);
      const ids = new Set(visibleProjects(db, user).map((p) => p.id));
      return db.tasks
        .filter((t) => ids.has(t.projectId) && (!projectId || t.projectId === projectId))
        .map((t) => enrichTask(db, t));
    },
    async create(projectId: string, input: TaskInput): Promise<Task> {
      await delay(160, 360);
      const db = load();
      requireAdmin(currentUser(db));
      const t: Task = { ...clone(input), id: uid('t'), projectId, comments: [], createdAt: new Date().toISOString() };
      db.tasks.push(t);
      touchProject(db, projectId);
      save();
      return enrichTask(db, t);
    },
    async update(id: string, input: Partial<TaskInput>): Promise<Task> {
      await delay(120, 300);
      const db = load();
      requireAdmin(currentUser(db));
      const idx = db.tasks.findIndex((t) => t.id === id);
      if (idx < 0) throw new MockApiError('Task not found.', 404);
      db.tasks[idx] = { ...db.tasks[idx], ...clone(input) };
      touchProject(db, db.tasks[idx].projectId);
      save();
      return enrichTask(db, db.tasks[idx]);
    },
    async setStatus(id: string, status: TaskStatus): Promise<Task> {
      return mockApi.tasks.update(id, { status });
    },
    async remove(id: string): Promise<void> {
      await delay(120, 300);
      const db = load();
      requireAdmin(currentUser(db));
      db.tasks = db.tasks.filter((t) => t.id !== id);
      save();
    },
    async addComment(id: string, body: string): Promise<Task> {
      await delay(140, 320);
      const db = load();
      const user = currentUser(db);
      const idx = db.tasks.findIndex((t) => t.id === id);
      if (idx < 0) throw new MockApiError('Task not found.', 404);
      const accessible = visibleProjects(db, user).some((p) => p.id === db.tasks[idx].projectId);
      if (!accessible) throw new MockApiError('You do not have access to this task.', 403);
      const c: Comment = {
        id: uid('c'),
        taskId: id,
        authorId: user.id,
        authorName: user.name,
        authorRole: user.role,
        body: body.trim(),
        createdAt: new Date().toISOString(),
      };
      db.tasks[idx].comments.push(c);
      save();
      return enrichTask(db, db.tasks[idx]);
    },
  },

  invoices: {
    async list(): Promise<Invoice[]> {
      await delay();
      const db = load();
      const user = currentUser(db);
      return db.invoices
        .filter((i) => (user.role === 'admin' ? true : i.clientId === user.id && i.status !== 'draft'))
        .map((i) => enrichInvoice(db, i))
        .sort((a, b) => b.issueDate.localeCompare(a.issueDate) || b.number.localeCompare(a.number));
    },
    async get(id: string): Promise<Invoice> {
      await delay();
      const db = load();
      const user = currentUser(db);
      const inv = db.invoices.find((i) => i.id === id);
      if (!inv || (user.role === 'client' && (inv.clientId !== user.id || inv.status === 'draft'))) {
        throw new MockApiError('Invoice not found.', 404);
      }
      return enrichInvoice(db, inv);
    },
    async create(input: InvoiceInput): Promise<Invoice> {
      await delay();
      const db = load();
      requireAdmin(currentUser(db));
      const inv: Invoice = { ...clone(input), id: uid('i'), number: nextInvoiceNumber(db) };
      db.invoices.push(inv);
      save();
      return enrichInvoice(db, inv);
    },
    async update(id: string, input: Partial<InvoiceInput>): Promise<Invoice> {
      await delay();
      const db = load();
      requireAdmin(currentUser(db));
      const idx = db.invoices.findIndex((i) => i.id === id);
      if (idx < 0) throw new MockApiError('Invoice not found.', 404);
      db.invoices[idx] = { ...db.invoices[idx], ...clone(input) };
      save();
      return enrichInvoice(db, db.invoices[idx]);
    },
    async setStatus(id: string, status: InvoiceStatus): Promise<Invoice> {
      return mockApi.invoices.update(id, { status });
    },
    async remove(id: string): Promise<void> {
      await delay();
      const db = load();
      requireAdmin(currentUser(db));
      db.invoices = db.invoices.filter((i) => i.id !== id);
      save();
    },
  },

  clients: {
    async list(): Promise<Client[]> {
      await delay();
      const db = load();
      requireAdmin(currentUser(db));
      return db.users.filter((u) => u.role === 'client').map((u) => publicUser(u) as Client);
    },
    async create(input: ClientInput): Promise<Client> {
      await delay();
      const db = load();
      requireAdmin(currentUser(db));
      if (db.users.some((u) => u.email.toLowerCase() === input.email.trim().toLowerCase())) {
        throw new MockApiError('A user with this email already exists.', 409);
      }
      const u: MockUser = {
        id: uid('u'),
        name: input.name.trim(),
        email: input.email.trim().toLowerCase(),
        company: input.company?.trim() || undefined,
        password: 'Client@123',
        role: 'client',
      };
      db.users.push(u);
      save();
      return publicUser(u) as Client;
    },
  },

  team: {
    async list(): Promise<User[]> {
      await delay(100, 240);
      const db = load();
      currentUser(db);
      return db.users.filter((u) => u.role === 'admin').map(publicUser);
    },
  },
};

function touchProject(db: MockDb, projectId: string) {
  const p = db.projects.find((x) => x.id === projectId);
  if (p) p.updatedAt = new Date().toISOString();
}
