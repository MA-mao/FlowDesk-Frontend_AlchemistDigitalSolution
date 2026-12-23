export type Role = 'admin' | 'client';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  company?: string;
}

export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done';
export type Priority = 'low' | 'medium' | 'high' | 'urgent';
export type ProjectStatus = 'planning' | 'active' | 'on_hold' | 'completed';
export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue';

export interface Milestone {
  id: string;
  title: string;
  dueDate: string; // YYYY-MM-DD
  completed: boolean;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  clientId: string;
  clientName?: string;
  clientCompany?: string;
  status: ProjectStatus;
  startDate: string;
  deadline: string;
  budget: number;
  milestones: Milestone[];
  updatedAt?: string;
}

export interface Comment {
  id: string;
  taskId: string;
  authorId: string;
  authorName: string;
  authorRole: Role;
  body: string;
  createdAt: string; // ISO timestamp
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  dueDate: string;
  assigneeId?: string;
  assigneeName?: string;
  comments: Comment[];
  createdAt: string;
}

export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface Invoice {
  id: string;
  number: string;
  clientId: string;
  clientName?: string;
  clientCompany?: string;
  clientEmail?: string;
  projectId?: string;
  projectName?: string;
  issueDate: string;
  dueDate: string;
  status: InvoiceStatus;
  items: LineItem[];
  taxRate: number; // percent, e.g. 10
  notes?: string;
}

export interface Client extends User {
  role: 'client';
}

export interface DashboardSummary {
  activeProjects: number;
  pendingTasks: number;
  overdueInvoices: number;
  totalRevenue: number;
  outstandingBalance: number;
  revenueByMonth: { label: string; value: number }[];
  tasksByStatus: Record<TaskStatus, number>;
}

/* ---------- Payload types ---------- */

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  company?: string;
  role: Role;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface ProjectInput {
  name: string;
  description: string;
  clientId: string;
  status: ProjectStatus;
  startDate: string;
  deadline: string;
  budget: number;
  milestones: Milestone[];
}

export interface TaskInput {
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  dueDate: string;
  assigneeId?: string;
}

export interface InvoiceInput {
  clientId: string;
  projectId?: string;
  issueDate: string;
  dueDate: string;
  status: InvoiceStatus;
  items: LineItem[];
  taxRate: number;
  notes?: string;
}

export interface ClientInput {
  name: string;
  email: string;
  company?: string;
}
