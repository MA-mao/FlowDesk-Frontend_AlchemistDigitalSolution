/**
 * FlowDesk API service layer.
 *
 * Every network call in the app goes through the `api` object exported from this file.
 *
 *  - Set `VITE_API_URL` to talk to the live FlowDesk Backend API.
 *  - Leave it empty (or set `VITE_USE_MOCK=true`) to use the built-in, localStorage-backed demo API.
 *
 * Both implementations share exactly the same interface (`FlowDeskApi`), so no UI code changes.
 * Expected REST endpoints are documented in the README.
 */
import type {
  AuthResponse,
  Client,
  ClientInput,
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
import { mockApi, resetMockDb } from './mock/mockApi';

const RAW_URL = (import.meta.env.VITE_API_URL ?? '').trim();
export const API_BASE_URL = RAW_URL.replace(/\/+$/, '');
export const IS_MOCK = !API_BASE_URL || import.meta.env.VITE_USE_MOCK === 'true';

export const UNAUTHORIZED_EVENT = 'flowdesk:unauthorized';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export interface FlowDeskApi {
  auth: {
    login(p: LoginPayload): Promise<AuthResponse>;
    register(p: RegisterPayload): Promise<AuthResponse>;
    me(): Promise<User>;
  };
  dashboard: { summary(): Promise<DashboardSummary> };
  projects: {
    list(): Promise<Project[]>;
    get(id: string): Promise<Project>;
    create(input: ProjectInput): Promise<Project>;
    update(id: string, input: Partial<ProjectInput>): Promise<Project>;
    remove(id: string): Promise<void>;
  };
  tasks: {
    list(projectId?: string): Promise<Task[]>;
    create(projectId: string, input: TaskInput): Promise<Task>;
    update(id: string, input: Partial<TaskInput>): Promise<Task>;
    setStatus(id: string, status: TaskStatus): Promise<Task>;
    remove(id: string): Promise<void>;
    addComment(id: string, body: string): Promise<Task>;
  };
  invoices: {
    list(): Promise<Invoice[]>;
    get(id: string): Promise<Invoice>;
    create(input: InvoiceInput): Promise<Invoice>;
    update(id: string, input: Partial<InvoiceInput>): Promise<Invoice>;
    setStatus(id: string, status: InvoiceStatus): Promise<Invoice>;
    remove(id: string): Promise<void>;
  };
  clients: {
    list(): Promise<Client[]>;
    create(input: ClientInput): Promise<Client>;
  };
  team: { list(): Promise<User[]> };
}

/* ------------------------------ HTTP core ------------------------------ */

/** Maps Mongo-style `_id` to `id` so the UI works with either convention. */
function normalize<T>(value: unknown): T {
  if (Array.isArray(value)) return value.map((v) => normalize(v)) as unknown as T;
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k === '_id' ? 'id' : k] = normalize(v);
    }
    if (out.id === undefined && (value as Record<string, unknown>)._id !== undefined) {
      out.id = (value as Record<string, unknown>)._id;
    }
    return out as T;
  }
  return value as T;
}

function unwrap<T>(json: unknown): T {
  if (json && typeof json === 'object' && !Array.isArray(json) && 'data' in (json as Record<string, unknown>)) {
    return normalize<T>((json as Record<string, unknown>).data);
  }
  return normalize<T>(json);
}

async function request<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (init.body !== undefined) headers['Content-Type'] = 'application/json';

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method: init.method ?? 'GET',
      headers,
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check your connection and try again.', 0);
  }

  const text = await res.text();
  let json: unknown = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
  }

  if (!res.ok) {
    const body = (json ?? {}) as Record<string, unknown>;
    const message =
      (typeof body.message === 'string' && body.message) ||
      (typeof body.error === 'string' && body.error) ||
      (res.status === 401 ? 'Your session has expired. Please sign in again.' : `Request failed (${res.status}).`);
    if (res.status === 401 && token) window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    throw new ApiError(message, res.status);
  }
  return unwrap<T>(json);
}

/* ------------------------------ Live implementation ------------------------------ */

const liveApi: FlowDeskApi = {
  auth: {
    login: (p) => request('/auth/login', { method: 'POST', body: p }),
    register: (p) => request('/auth/register', { method: 'POST', body: p }),
    me: () => request('/auth/me'),
  },
  dashboard: {
    async summary() {
      try {
        return await request<DashboardSummary>('/dashboard/summary');
      } catch (e) {
        // Backend has no summary endpoint? Build it from the list endpoints instead.
        if (e instanceof ApiError && (e.status === 404 || e.status === 501)) {
          const [projects, tasks, invoices] = await Promise.all([
            liveApi.projects.list(),
            liveApi.tasks.list(),
            liveApi.invoices.list(),
          ]);
          return computeSummary(projects, tasks, invoices);
        }
        throw e;
      }
    },
  },
  projects: {
    list: () => request('/projects'),
    get: (id) => request(`/projects/${id}`),
    create: (input) => request('/projects', { method: 'POST', body: input }),
    update: (id, input) => request(`/projects/${id}`, { method: 'PUT', body: input }),
    remove: (id) => request(`/projects/${id}`, { method: 'DELETE' }),
  },
  tasks: {
    list: (projectId) => request(projectId ? `/projects/${projectId}/tasks` : '/tasks'),
    create: (projectId, input) => request(`/projects/${projectId}/tasks`, { method: 'POST', body: input }),
    update: (id, input) => request(`/tasks/${id}`, { method: 'PUT', body: input }),
    setStatus: (id, status) => request(`/tasks/${id}`, { method: 'PATCH', body: { status } }),
    remove: (id) => request(`/tasks/${id}`, { method: 'DELETE' }),
    addComment: async (id, body) => {
      await request(`/tasks/${id}/comments`, { method: 'POST', body: { body } });
      // Re-read the task so we always render the server's version of the comment thread.
      return request<Task>(`/tasks/${id}`);
    },
  },
  invoices: {
    list: () => request('/invoices'),
    get: (id) => request(`/invoices/${id}`),
    create: (input) => request('/invoices', { method: 'POST', body: input }),
    update: (id, input) => request(`/invoices/${id}`, { method: 'PUT', body: input }),
    setStatus: (id, status) => request(`/invoices/${id}`, { method: 'PATCH', body: { status } }),
    remove: (id) => request(`/invoices/${id}`, { method: 'DELETE' }),
  },
  clients: {
    list: () => request('/clients'),
    create: (input) => request('/clients', { method: 'POST', body: input }),
  },
  team: {
    list: () => request('/team'),
  },
};

export const api: FlowDeskApi = IS_MOCK ? (mockApi as FlowDeskApi) : liveApi;

/** Demo helper – only does something in mock mode. */
export function resetDemoData(): void {
  if (IS_MOCK) resetMockDb();
}
