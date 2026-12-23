import type { Comment, Invoice, Milestone, Project, Role, Task } from '@/types';
import { daysFromToday } from '@/lib/utils';

export interface MockUser {
  id: string;
  name: string;
  email: string;
  password: string; // demo data only – never do this in a real backend
  role: Role;
  company?: string;
}

export interface MockDb {
  users: MockUser[];
  projects: Project[];
  tasks: Task[];
  invoices: Invoice[];
  seq: number;
}

const ms = (id: string, title: string, due: number, completed: boolean): Milestone => ({
  id,
  title,
  dueDate: daysFromToday(due),
  completed,
});

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

export function createSeed(): MockDb {
  const users: MockUser[] = [
    { id: 'u_admin1', name: 'Ayesha Khan', email: 'admin@flowdesk.com', password: 'Admin@123', role: 'admin', company: 'FlowDesk Studio' },
    { id: 'u_admin2', name: 'Hamza Ali', email: 'hamza@flowdesk.com', password: 'Admin@123', role: 'admin', company: 'FlowDesk Studio' },
    { id: 'u_admin3', name: 'Zainab Malik', email: 'zainab@flowdesk.com', password: 'Admin@123', role: 'admin', company: 'FlowDesk Studio' },
    { id: 'u_client1', name: 'Daniel Carter', email: 'client@flowdesk.com', password: 'Client@123', role: 'client', company: 'Acme Corp' },
    { id: 'u_client2', name: 'Sara Whitfield', email: 'sara@northwind.io', password: 'Client@123', role: 'client', company: 'Northwind Labs' },
    { id: 'u_client3', name: 'Omar Siddiqui', email: 'omar@lumenretail.com', password: 'Client@123', role: 'client', company: 'Lumen Retail' },
  ];

  const projects: Project[] = [
    {
      id: 'p1',
      name: 'Acme Website Redesign',
      description:
        'A full redesign of the Acme marketing site: new information architecture, component library, CMS integration and performance-first front-end build.',
      clientId: 'u_client1',
      status: 'active',
      startDate: daysFromToday(-50),
      deadline: daysFromToday(21),
      budget: 18000,
      milestones: [
        ms('m1', 'Discovery & research', -40, true),
        ms('m2', 'Wireframes & sitemap', -28, true),
        ms('m3', 'High-fidelity UI design', -10, true),
        ms('m4', 'Front-end build & CMS', 9, false),
        ms('m5', 'QA, launch & handover', 21, false),
      ],
      updatedAt: hoursAgo(5),
    },
    {
      id: 'p2',
      name: 'Acme Mobile App MVP',
      description:
        'Cross-platform customer app for order tracking and support chat. Includes onboarding, push notifications and analytics instrumentation.',
      clientId: 'u_client1',
      status: 'active',
      startDate: daysFromToday(-12),
      deadline: daysFromToday(76),
      budget: 42000,
      milestones: [
        ms('m1', 'Product requirements', -4, true),
        ms('m2', 'UX flows & prototype', 16, false),
        ms('m3', 'Core app development', 52, false),
        ms('m4', 'Beta testing & store release', 76, false),
      ],
      updatedAt: hoursAgo(22),
    },
    {
      id: 'p3',
      name: 'Northwind Analytics Dashboard',
      description:
        'Real-time analytics dashboard with role-based access, scheduled exports and a self-serve report builder for Northwind’s ops teams.',
      clientId: 'u_client2',
      status: 'active',
      startDate: daysFromToday(-70),
      deadline: daysFromToday(9),
      budget: 26500,
      milestones: [
        ms('m1', 'Data model & API contracts', -58, true),
        ms('m2', 'Dashboard shell & auth', -42, true),
        ms('m3', 'Charts & report builder', -15, true),
        ms('m4', 'Performance & accessibility pass', 3, false),
        ms('m5', 'UAT & production rollout', 9, false),
      ],
      updatedAt: hoursAgo(2),
    },
    {
      id: 'p4',
      name: 'Northwind Brand Identity',
      description: 'Logo system, typography, colour palette and brand guidelines delivered as a design kit.',
      clientId: 'u_client2',
      status: 'completed',
      startDate: daysFromToday(-120),
      deadline: daysFromToday(-30),
      budget: 9500,
      milestones: [
        ms('m1', 'Brand discovery workshop', -110, true),
        ms('m2', 'Logo concepts', -92, true),
        ms('m3', 'Guidelines & asset handover', -32, true),
      ],
      updatedAt: hoursAgo(24 * 31),
    },
    {
      id: 'p5',
      name: 'Lumen E-commerce Platform',
      description:
        'Headless storefront with product catalogue, checkout, inventory sync and a merchandising admin. Targeting sub-second page loads.',
      clientId: 'u_client3',
      status: 'active',
      startDate: daysFromToday(-35),
      deadline: daysFromToday(52),
      budget: 56000,
      milestones: [
        ms('m1', 'Architecture & stack selection', -26, true),
        ms('m2', 'Catalogue & search', 4, false),
        ms('m3', 'Cart, checkout & payments', 28, false),
        ms('m4', 'Admin tools & inventory sync', 42, false),
        ms('m5', 'Load testing & go-live', 52, false),
      ],
      updatedAt: hoursAgo(9),
    },
    {
      id: 'p6',
      name: 'Lumen Loyalty Portal',
      description: 'Points, tiers and rewards portal for Lumen’s members. Paused pending partner API access.',
      clientId: 'u_client3',
      status: 'on_hold',
      startDate: daysFromToday(-20),
      deadline: daysFromToday(100),
      budget: 21000,
      milestones: [
        ms('m1', 'Scope & integration audit', -8, true),
        ms('m2', 'Member dashboard', 40, false),
        ms('m3', 'Rewards engine', 78, false),
      ],
      updatedAt: hoursAgo(24 * 6),
    },
  ];

  const comment = (id: string, taskId: string, author: MockUser, body: string, h: number): Comment => ({
    id,
    taskId,
    authorId: author.id,
    authorName: author.name,
    authorRole: author.role,
    body,
    createdAt: hoursAgo(h),
  });

  const [ayesha, hamza, zainab, daniel, sara, omar] = users;

  type Seed = [string, string, string, Task['status'], Task['priority'], number, string | undefined];
  const seeds: Seed[] = [
    // projectId, title, description, status, priority, dueOffset, assigneeId
    ['p1', 'Build responsive homepage', 'Implement the approved homepage design with fluid typography, lazy-loaded media and accessible navigation.', 'in_progress', 'high', 5, 'u_admin2'],
    ['p1', 'Integrate headless CMS', 'Model content types for pages, case studies and blog; wire previews for editors.', 'in_progress', 'medium', 8, 'u_admin3'],
    ['p1', 'Set up analytics & consent banner', 'GA4 events, cookie consent and a privacy-friendly fallback.', 'todo', 'low', 14, 'u_admin3'],
    ['p1', 'Cross-browser QA pass', 'Check Safari, Firefox, Chrome and Edge on desktop and the main mobile devices.', 'todo', 'medium', 18, 'u_admin1'],
    ['p1', 'High-fidelity UI design sign-off', 'Final review of the design system with the Acme marketing team.', 'review', 'high', -1, 'u_admin1'],
    ['p1', 'Content migration plan', 'Inventory existing pages and map them to the new IA.', 'done', 'medium', -20, 'u_admin3'],
    ['p1', 'Sitemap & wireframes', 'Low-fidelity wireframes for the 12 core templates.', 'done', 'medium', -30, 'u_admin1'],

    ['p2', 'Define onboarding flow', 'Map first-run experience, permissions prompts and empty states.', 'in_progress', 'high', 6, 'u_admin1'],
    ['p2', 'Push notification strategy', 'Decide triggers, quiet hours and opt-in copy.', 'todo', 'medium', 20, 'u_admin3'],
    ['p2', 'Technical spike: offline order cache', 'Evaluate local-first storage and sync conflict handling.', 'todo', 'high', 12, 'u_admin2'],
    ['p2', 'Gather product requirements', 'Stakeholder interviews and success metrics.', 'done', 'medium', -6, 'u_admin1'],

    ['p3', 'Chart accessibility audit', 'Keyboard navigation, colour contrast and screen-reader summaries for all charts.', 'in_progress', 'urgent', 2, 'u_admin3'],
    ['p3', 'Optimise query performance', 'Add caching and pagination to the heavy reporting endpoints.', 'review', 'high', 1, 'u_admin2'],
    ['p3', 'Scheduled CSV export', 'Let users schedule weekly exports to email.', 'todo', 'medium', 6, 'u_admin2'],
    ['p3', 'UAT checklist & sign-off', 'Prepare scripts and run with Northwind ops leads.', 'todo', 'high', 8, 'u_admin1'],
    ['p3', 'Role-based access control', 'Admin, analyst and viewer roles with audited permissions.', 'done', 'high', -25, 'u_admin2'],
    ['p3', 'Report builder drag & drop', 'Compose widgets into saved layouts.', 'done', 'medium', -16, 'u_admin3'],

    ['p4', 'Deliver brand guidelines PDF', 'Final export of the guidelines with usage rules.', 'done', 'medium', -33, 'u_admin1'],
    ['p4', 'Logo asset pack', 'SVG, PNG and favicon variants for light and dark.', 'done', 'low', -35, 'u_admin3'],

    ['p5', 'Product search with filters', 'Faceted search, sorting and typo tolerance.', 'in_progress', 'high', 7, 'u_admin2'],
    ['p5', 'Payment gateway integration', 'Cards and wallets with 3-D Secure; sandbox first.', 'todo', 'urgent', 24, 'u_admin2'],
    ['p5', 'Design product detail page', 'Gallery, variants, delivery estimates and reviews.', 'review', 'medium', 3, 'u_admin3'],
    ['p5', 'Inventory sync service', 'Nightly and event-driven sync with the warehouse system.', 'todo', 'medium', 36, 'u_admin1'],
    ['p5', 'Architecture decision records', 'Document stack choices and trade-offs.', 'done', 'low', -22, 'u_admin1'],

    ['p6', 'Confirm partner API access', 'Waiting on credentials from the loyalty vendor.', 'todo', 'high', 10, 'u_admin1'],
    ['p6', 'Member dashboard wireframes', 'Points balance, tier progress and recent activity.', 'todo', 'low', 30, 'u_admin3'],
  ];

  const nameById = new Map(users.map((u) => [u.id, u.name]));
  const tasks: Task[] = seeds.map(([projectId, title, description, status, priority, due, assigneeId], i) => ({
    id: `t${i + 1}`,
    projectId,
    title,
    description,
    status,
    priority,
    dueDate: daysFromToday(due),
    assigneeId,
    assigneeName: assigneeId ? nameById.get(assigneeId) : undefined,
    comments: [],
    createdAt: hoursAgo(24 * (30 - i)),
  }));

  const byTitle = (t: string) => tasks.find((x) => x.title === t)!;
  byTitle('Build responsive homepage').comments = [
    comment('c1', byTitle('Build responsive homepage').id, hamza, 'Hero and navigation are done. Starting on the case-study grid today.', 20),
    comment('c2', byTitle('Build responsive homepage').id, daniel, 'Looks great on my phone! Could the hero CTA be a bit larger on mobile?', 8),
    comment('c3', byTitle('Build responsive homepage').id, hamza, 'Good call — bumping it to 48px tall. Will push a preview this afternoon.', 3),
  ];
  byTitle('High-fidelity UI design sign-off').comments = [
    comment('c4', byTitle('High-fidelity UI design sign-off').id, ayesha, 'Final Figma link shared in the project channel. Please review by Friday.', 30),
    comment('c5', byTitle('High-fidelity UI design sign-off').id, daniel, 'Marketing approved all templates except the pricing page — notes coming.', 12),
  ];
  byTitle('Chart accessibility audit').comments = [
    comment('c6', byTitle('Chart accessibility audit').id, zainab, 'Contrast fixes are merged. Working through keyboard focus order now.', 6),
    comment('c7', byTitle('Chart accessibility audit').id, sara, 'Our compliance team will test with NVDA next week — thanks for prioritising this.', 4),
  ];
  byTitle('Optimise query performance').comments = [
    comment('c8', byTitle('Optimise query performance').id, hamza, 'Report load time dropped from 6.2s to 1.4s on staging. Ready for review.', 10),
  ];
  byTitle('Payment gateway integration').comments = [
    comment('c9', byTitle('Payment gateway integration').id, omar, 'We have sandbox credentials from the bank — sharing them securely.', 15),
  ];
  byTitle('Design product detail page').comments = [
    comment('c10', byTitle('Design product detail page').id, zainab, 'Variant picker prototype is ready in Figma for feedback.', 5),
  ];

  const item = (id: string, description: string, quantity: number, unitPrice: number) => ({ id, description, quantity, unitPrice });

  const invoices: Invoice[] = [
    {
      id: 'i1', number: 'INV-2026-001', clientId: 'u_client1', projectId: 'p1',
      issueDate: daysFromToday(-165), dueDate: daysFromToday(-150), status: 'paid', taxRate: 10,
      items: [item('a', 'Discovery & research workshop', 1, 2800), item('b', 'UX audit report', 1, 1200)],
      notes: 'Thank you for your prompt payment.',
    },
    {
      id: 'i2', number: 'INV-2026-002', clientId: 'u_client2', projectId: 'p4',
      issueDate: daysFromToday(-130), dueDate: daysFromToday(-115), status: 'paid', taxRate: 10,
      items: [item('a', 'Brand identity — concept & design', 1, 6200), item('b', 'Brand guidelines document', 1, 1800)],
    },
    {
      id: 'i3', number: 'INV-2026-003', clientId: 'u_client3', projectId: 'p5',
      issueDate: daysFromToday(-98), dueDate: daysFromToday(-83), status: 'paid', taxRate: 10,
      items: [item('a', 'Architecture & technical planning', 1, 4200), item('b', 'Sprint 0 — environment setup', 40, 95)],
    },
    {
      id: 'i4', number: 'INV-2026-004', clientId: 'u_client2', projectId: 'p3',
      issueDate: daysFromToday(-72), dueDate: daysFromToday(-58), status: 'paid', taxRate: 10,
      items: [item('a', 'Dashboard shell & authentication', 1, 5800), item('b', 'API integration', 32, 110)],
    },
    {
      id: 'i5', number: 'INV-2026-005', clientId: 'u_client1', projectId: 'p1',
      issueDate: daysFromToday(-44), dueDate: daysFromToday(-30), status: 'paid', taxRate: 10,
      items: [item('a', 'Wireframes & sitemap', 1, 3400), item('b', 'UI design — phase 1', 1, 4800)],
    },
    {
      id: 'i6', number: 'INV-2026-006', clientId: 'u_client3', projectId: 'p5',
      issueDate: daysFromToday(-30), dueDate: daysFromToday(-12), status: 'sent', taxRate: 10,
      items: [item('a', 'Catalogue API & data modelling', 1, 7600), item('b', 'DevOps & CI/CD pipeline', 24, 105)],
      notes: 'Payment is overdue. Please remit via bank transfer or contact billing for assistance.',
    },
    {
      id: 'i7', number: 'INV-2026-007', clientId: 'u_client2', projectId: 'p3',
      issueDate: daysFromToday(-16), dueDate: daysFromToday(-2), status: 'sent', taxRate: 10,
      items: [item('a', 'Charts & report builder', 1, 6900), item('b', 'Accessibility review', 12, 120)],
    },
    {
      id: 'i8', number: 'INV-2026-008', clientId: 'u_client1', projectId: 'p2',
      issueDate: daysFromToday(-5), dueDate: daysFromToday(10), status: 'sent', taxRate: 10,
      items: [item('a', 'Product requirements & discovery', 1, 3900), item('b', 'Technical feasibility spike', 16, 115)],
      notes: 'Bank transfer details are included in the project handover pack.',
    },
    {
      id: 'i9', number: 'INV-2026-009', clientId: 'u_client3', projectId: 'p6',
      issueDate: daysFromToday(0), dueDate: daysFromToday(15), status: 'draft', taxRate: 10,
      items: [item('a', 'Scope & integration audit', 1, 2400)],
    },
  ];

  return { users, projects, tasks, invoices, seq: 100 };
}
