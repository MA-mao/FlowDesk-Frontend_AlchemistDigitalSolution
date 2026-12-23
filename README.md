# FlowDesk — Client Portal, Project Tracker & Invoice Management UI

A responsive, production-grade frontend for agencies and their clients: track projects and milestones, run a Kanban task board, and create / print invoices — all in one portal.

**Stack:** React 18 · TypeScript · Vite · Tailwind CSS · React Router · lucide-react

- **Live demo:** `https://<your-app>.vercel.app` ← _add your deployed URL here_
- **Repository:** `FlowDesk-Frontend_AlchemistDigitalSolution`

---

## Features

| Area | What's included |
| --- | --- |
| **Auth** | Login & Register with client-side validation, inline errors, password show/hide, password-strength meter, "keep me signed in", automatic redirect to login for unauthenticated users (and back to the page they wanted after signing in), auto sign-out on a 401 |
| **Roles** | **Admin** – all clients, create/edit/delete projects, tasks and invoices, agency metrics. **Client** – only their own projects, milestone progress, task comments, and their (non-draft) invoices. Role-based navigation + protected routes |
| **Dashboard** | Active Projects, Pending Tasks, Overdue Invoices, Revenue / Balance cards with animated counters, revenue bar chart, tasks-by-status donut, upcoming deadlines, invoices to follow up |
| **Project detail** | Timeline with "today" marker and milestone dots, clickable milestone checklist (admin), deadline indicators, stats, **Kanban board** (To Do / In Progress / Review / Done) |
| **Kanban** | Drag & drop on desktop; per-card "Move to" dropdown on touch screens; optimistic updates with rollback on failure; search + status + priority filters |
| **Task drawer** | Description, priority badge, due date (with overdue state), assignee, status, threaded comments (clients can comment too) |
| **Invoices** | List with number, client, issue/due date, total and status badge (Draft / Sent / Paid / Overdue); status filter + search; mark sent/paid; table on desktop, cards on mobile |
| **Invoice form** | Dynamic line items (description, qty, unit price), live subtotal / tax / grand total, validation |
| **Invoice preview** | Clean A4 sheet with **Print / Save as PDF** (dedicated print CSS: UI chrome hidden, always light, no clipped content — also correct when printing from dark mode) |
| **UX polish** | Branded animated **splash screen**, loading skeletons, empty states, error states + error boundary, toast notifications, dark / light mode (persisted, no flash), page transitions, reduced-motion support, keyboard accessible dialogs |

## Demo credentials (mock mode)

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@flowdesk.com` | `Admin@123` |
| Client (Acme Corp) | `client@flowdesk.com` | `Client@123` |
| Client (Northwind) | `sara@northwind.io` | `Client@123` |
| Client (Lumen) | `omar@lumenretail.com` | `Client@123` |

The login page also has one-tap "Admin" and "Client" demo cards. Use **user menu → Reset demo data** to restore the sample workspace.

## Getting started

```bash
npm install
cp .env.example .env     # optional – leave VITE_API_URL empty for mock mode
npm run dev              # http://localhost:5173
```

Other scripts: `npm run build` (type-check + production build), `npm run preview`, `npm run typecheck`.

## Connecting to the FlowDesk Backend API

All network access lives in **`src/services/api.ts`**. Set the base URL in `.env`:

```env
VITE_API_URL=https://your-backend.example.com/api
VITE_USE_MOCK=false
```

- `VITE_API_URL` empty (or `VITE_USE_MOCK=true`) → built-in **mock API** (data persisted in `localStorage`, same interface as the live client).
- `VITE_API_URL` set → live REST calls with `Authorization: Bearer <token>`.

The client accepts either `{ data: ... }` or bare JSON responses, and maps Mongo-style `_id` → `id`. Endpoints it expects:

| Resource | Endpoints |
| --- | --- |
| Auth | `POST /auth/login`, `POST /auth/register`, `GET /auth/me` → `{ token, user }` |
| Dashboard | `GET /dashboard/summary` (optional – computed from lists if it 404s) |
| Projects | `GET /projects`, `GET /projects/:id`, `POST /projects`, `PUT /projects/:id`, `DELETE /projects/:id` |
| Tasks | `GET /tasks`, `GET /projects/:id/tasks`, `POST /projects/:id/tasks`, `PUT /tasks/:id`, `PATCH /tasks/:id` (`{status}`), `DELETE /tasks/:id`, `POST /tasks/:id/comments` (`{body}`), `GET /tasks/:id` |
| Invoices | `GET /invoices`, `GET /invoices/:id`, `POST /invoices`, `PUT /invoices/:id`, `PATCH /invoices/:id` (`{status}`), `DELETE /invoices/:id` |
| Clients / team | `GET /clients`, `POST /clients`, `GET /team` |

If your backend's paths or field names differ, adjust only the `liveApi` object in `src/services/api.ts` — no page code changes are needed. Types are in `src/types/index.ts`.

## Security notes

- No secrets are committed; `.env` is git-ignored, only `.env.example` is tracked.
- The token is sent only in the `Authorization` header and stored in `sessionStorage` (or `localStorage` when "keep me signed in" is on). If your backend can issue `httpOnly` + `SameSite` cookies, prefer that.
- Role checks in the UI are for experience only — **the backend must enforce authorization**. The mock passwords exist solely for the demo.

## Project structure

```
src/
  components/   ui/ (button, fields, modal/drawer, badges…), layout/, kanban/, projects/, charts/
  context/      Auth, Theme, Toast providers
  hooks/        useApi, useDebounce, useCountUp…
  lib/          utils, validators, constants, storage, summary
  pages/        Login, Register, Dashboard, Projects, ProjectDetail, Invoices, InvoiceForm, InvoicePreview, Clients
  services/     api.ts (single API layer) + mock/ (seed data & mock API)
  types/        shared TypeScript types
```

## Deployment

**Vercel:** import the repo (framework: Vite). `vercel.json` already rewrites all routes to `index.html`.
**Netlify:** `netlify.toml` is included (build `npm run build`, publish `dist`, SPA redirect).
Add `VITE_API_URL` in the host's environment settings to use a live backend.

## Screenshots

| | Desktop | Mobile |
| --- | --- | --- |
| Dashboard | ![](docs/screenshots/desktop-dashboard.png) | ![](docs/screenshots/mobile-dashboard.png) |
| Kanban board | ![](docs/screenshots/desktop-kanban.png) | ![](docs/screenshots/mobile-kanban.png) |
| Invoice preview | ![](docs/screenshots/desktop-invoice-preview.png) | ![](docs/screenshots/mobile-invoice-preview.png) |

More: [Dark dashboard](docs/screenshots/desktop-dashboard-dark.png) · [Dark kanban](docs/screenshots/desktop-kanban-dark.png) · [Task drawer](docs/screenshots/desktop-task-drawer.png) · [Invoices list](docs/screenshots/desktop-invoices.png) · [Invoice form](docs/screenshots/desktop-invoice-form-dark.png) · [Client view](docs/screenshots/desktop-client-invoices.png) · [Splash](docs/screenshots/splash.png)

---
Built for the AlchemistDigitalSolution Task 5 (Final).
