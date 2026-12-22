<div align="center">

# Operix Frontend

### Pharmaceutical Workload & Operations Management Platform

**Turn operational work into measurable progress.**

A modern Next.js workspace for tasks, teams, performance, reporting, real-time collaboration, and operational decisions — built around the principle **Work → Activity → Data → Analytics → Decision**.

<br />

[![Node.js](https://img.shields.io/badge/Node.js-22.12%2B-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Next.js](https://img.shields.io/badge/Next.js-16.4.6-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3.1-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-Client_4.8.4-010101?style=for-the-badge&logo=socketdotio&logoColor=white)](https://socket.io/)
[![Vitest](https://img.shields.io/badge/Testing-Vitest_5-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)](https://vitest.dev/)
[![Status](https://img.shields.io/badge/Status-V1_Web-0F766E?style=for-the-badge)](#scope--boundaries)

<br />

[Application Entry](./src/app/page.tsx) · [Auth Context](./src/context/AuthContext.tsx) · [API Client](./src/lib/api/client.ts) · [Environment Config](./src/lib/config/env.ts) · [Preview Assets](./public/previews)

<sub>Local development runs at <code>http://localhost:3000</code>. No production deployment URL is configured in this repository.</sub>

</div>

---

## Table of Contents

- [Project Preview](#project-preview)
- [Product Overview](#product-overview)
- [Engineering Value](#engineering-value)
- [Frontend Features & Role-Aware UI](#frontend-features--role-aware-ui)
- [Route Map](#route-map)
- [Architecture](#architecture)
- [Authentication & Session Integration](#authentication--session-integration)
- [Backend API Dependencies](#backend-api-dependencies)
- [Styling & Theme Architecture](#styling--theme-architecture)
- [Responsive UI & Accessibility](#responsive-ui--accessibility)
- [Testing Strategy](#testing-strategy)
- [Installation & Local Setup](#installation--local-setup)
- [Environment Variables](#environment-variables)
- [Available Scripts](#available-scripts)
- [Repository Structure](#repository-structure)
- [Security Considerations](#security-considerations)
- [Deployment Requirements](#deployment-requirements)
- [Scope & Boundaries](#scope--boundaries)
- [Related Documentation](#related-documentation)

---

## Project Preview

<div align="center">

![Operix dashboard preview — dark theme](./public/previews/dashboard-dark.webp)

**Role-aware dashboard** — executive task health, workload analytics, completion trends, top contributors, and task status distribution.

</div>

| Tasks & Assignment                                                                         | KPI & Performance                                                                    |
| ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| ![Operix tasks preview](./public/previews/tasks-dark.webp)                                 | ![Operix KPI preview](./public/previews/performance-dark.webp)                       |
| Task workspace with filters, table, operational insight panels, and the assignment dialog. | KPI workspace with objectives, target comparisons, monthly attainment, and insights. |

| Operix Connect                                                              | Open Ops AI                                                          |
| --------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| ![Operix Connect preview](./public/previews/connect-dark.webp)              | ![Operix Open Ops preview](./public/previews/open-ops-dark.webp)     |
| Channels, direct messages, presence, search, and AI conversation summaries. | Read-only conversational workspace over authorized operational data. |

| Workflow — Create                                                                  | Workflow — Review                                                                        |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| ![Operix create task preview](./public/previews/workflow-create-dark.webp)         | ![Operix review preview](./public/previews/workflow-review-dark.webp)                    |
| Authentic Create Task capture used in the public scroll-driven How It Works story. | Authentic Review Submission capture used in the public scroll-driven How It Works story. |

> These are sanitized illustrative product captures from `public/previews/`, also used on the public homepage. Light-theme variants (`*-light.webp`) and additional feature previews are included in the same directory. No live operational data or credentials are shown.

---

## Product Overview

**Operix Frontend** is the web application for Operix, a pharmaceutical workload and operations management platform. It gives Super Admins, Admins, and Members a single interface for structured daily work — from task creation and assignment through submission, review, performance visibility, reporting, inventory, and real-time collaboration.

### What the frontend delivers

- **Public product homepage** — canonical Operix identity, Particle Rays hero, authentic product previews, feature overview, scroll-driven How It Works workflow story, Open Ops/Connect overview, and portal-access conversion.
- **Authentication experience** — sign in, forgot/reset/setup password, public portal-access requests, safe `/signup` redirect, and authenticated `/` → `/dashboard` redirect.
- **Role-aware operations workspace** — collapsible sidebar, compact utility header, mobile drawer, theme switching, permission guards, and route-specific workspaces.
- **Complete V1 business surfaces** — Dashboard, Tasks, KPI, Reports, Connect, Open Ops, Members, Teams, Admins, Inventory, Documents, Todos, Activity, History, Notifications, Profile, and User Guide.
- **Backend-connected data** — every rendered data surface consumes the Operix API; no rendered route uses mock data.

### Target users

- **Super Admin** — organization-wide visibility, account/team governance, registration approval, global task distribution, reports review, KPI targets, inventory, and operational analytics.
- **Admin** — team-scoped member, task, submission review, report authoring, inventory, and performance workflows.
- **Member** — assigned and available work, submissions, KPI visibility, inventory assignments, notifications, Connect, and Open Ops.

---

## Engineering Value

Operix Frontend is designed as a production-oriented product surface rather than a collection of demo pages:

- **Backend-authoritative authorization** — UI permissions mirror backend policy for clarity, while the API remains the final authority.
- **Typed API boundary** — one shared API client normalizes URLs, query strings, cookies, errors, JSON, multipart uploads, and downloads.
- **Feature-module architecture** — each business capability owns its API adapters, hooks, components, types, and utilities under `src/features/*`.
- **Honest data presentation** — loading, empty, error, unavailable, and measured-zero states are distinguished across dashboards and operational tables.
- **Theme-aware, responsive workspaces** — light/dark/system themes, desktop sidebar/rail behavior, mobile drawer navigation, and dense operational tables.
- **Real-time with REST fallback** — one shell-level Socket.IO provider handles Connect events while REST remains the source of truth.
- **Accessible interaction patterns** — semantic landmarks, visible focus rings, ARIA state, keyboard-friendly menus/dialogs, and reduced-motion support.
- **Verification discipline** — strict TypeScript, ESLint, Prettier, Vitest behavior suites, and production build checks.

---

## Frontend Features & Role-Aware UI

| Area                         | Implemented capability                                                                                                                                                                                                                                              | Role visibility                                                                 |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| **Public Homepage**          | Product storytelling, authentic previews, feature grid, scroll-driven How It Works, Open Ops/Connect, portal access CTA, footer anchors                                                                                                                             | Public                                                                          |
| **Authentication**           | Sign in, forgot password, reset password, account setup, request portal access, `/signup` alias redirect                                                                                                                                                            | Public / unauthenticated                                                        |
| **Dashboard**                | Role-aware overview, executive task health, analytics row, workload/trends, activity and notifications panels                                                                                                                                                       | All active roles                                                                |
| **Tasks**                    | List/filter/sort, create, detail, assignment dialog, claim/release, start/complete, safe cancellation, categories, submissions, review queue, recurrence editing, GLOBAL distribution, bulk recipient modes with idempotency, grouped deadline batches, attachments | All active roles; create/assign/cancel/review authority is role and Team scoped |
| **Submissions & Reviews**    | Versioned submissions, revision history, author-only editing, review decisions, pending review panel, evidence attachments with truthful storage-unavailable state, advisory AI review                                                                              | Responsible users submit and edit; authorized reviewers review                  |
| **KPI & Performance**        | KPI workspace, objectives, targets, monthly attainment, member/team performance views, exports                                                                                                                                                                      | All active roles with role/Team scope                                           |
| **Reports**                  | Management Report list, create/edit draft, submit, detail, review, and XLSX export; performance and dashboard export actions live in Performance views                                                                                                              | Super Admin / Admin                                                             |
| **Operix Connect**           | Direct messages, channels, participants, reactions, read state, presence, full-text search, AI summaries, DM notifications                                                                                                                                          | All active roles                                                                |
| **Open Ops AI**              | Owner-private conversation list/history, rename, delete, send message; Ask Operix integration                                                                                                                                                                       | All active roles                                                                |
| **Inventory**                | Categories, items, stock-in/out/adjustments, returnable assignments, returns, transactions, summary                                                                                                                                                                 | All active roles with role/Team scope                                           |
| **Documents**                | Scoped document list and advisory document AI analysis                                                                                                                                                                                                              | All active roles                                                                |
| **Todos**                    | Private checklist list, summary, create/edit, complete/reopen, clear completed                                                                                                                                                                                      | Super Admin / Admin only                                                        |
| **Members & Teams**          | Member list/detail/status/transfer, Team list/detail/membership/admin reassignment, directory pagination                                                                                                                                                            | Super Admin / Admin; several mutations are Super Admin only                     |
| **Admins**                   | Admin list, detail, edit, status management, registration approval, and Role Promotion Requests review (approve/reject with blocker feedback)                                                                                                                       | Super Admin only                                                                |
| **Activity & Notifications** | Scoped Activity feed/history and notification inbox with unread counts, mark-read actions, and role-gated deep links                                                                                                                                                | All active roles                                                                |
| **Profile**                  | Own profile read and permitted update (name/designation); Account & Access tab lets active Members request Admin access and view pending/rejected/approved status                                                                                                   | All active roles                                                                |
| **User Guide**               | Static in-app guide route                                                                                                                                                                                                                                           | All active roles                                                                |
| **Theme & Shell**            | Collapsible sidebar, utility header, mobile navigation, command palette, theme toggle, user menu                                                                                                                                                                    | Authenticated                                                                   |

---

## Route Map

### Public & Authentication Routes

| Route                                | Purpose                                                                       |
| ------------------------------------ | ----------------------------------------------------------------------------- |
| `/`                                  | Public Operix homepage; authenticated visitors are redirected to `/dashboard` |
| `/login`, `/login/signin`, `/signin` | Sign-in entry routes                                                          |
| `/request-portal-access`             | Public portal-access request form                                             |
| `/signup`                            | Redirects to `/request-portal-access` via `next.config.ts`                    |
| `/forgot-password`                   | Password reset request                                                        |
| `/reset-password`                    | Password reset completion                                                     |
| `/setup-password`                    | First-time account setup from an approved registration                        |

### Authenticated Workspace Routes

| Route group               | Routes                                                                                                                                                                                                                                                                                   |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Overview**              | `/dashboard`                                                                                                                                                                                                                                                                             |
| **Work**                  | `/tasks`, `/tasks/new`, `/tasks/[taskId]`, `/submissions/[submissionId]`                                                                                                                                                                                                                 |
| **Performance & Reports** | `/kpi`, `/kpi/members/[memberId]`, `/kpi/teams/[teamId]`, `/reports`, `/reports/new`, `/reports/[reportId]`, `/reports/[reportId]/edit`                                                                                                                                                  |
| **Collaboration**         | `/connect`, `/open-ops`, `/notifications`, `/activity`, `/history`                                                                                                                                                                                                                       |
| **People**                | `/admins`, `/admins/[adminId]`, `/members`, `/members/[memberId]`, `/teams`, `/teams/[teamId]`                                                                                                                                                                                           |
| **Operations**            | `/inventory`, `/inventory/categories`, `/inventory/categories/[categoryId]`, `/inventory/items/new`, `/inventory/items/[itemId]`, `/inventory/items/[itemId]/edit`, `/inventory/assignments`, `/inventory/assignments/[assignmentId]`, `/inventory/transactions`, `/documents`, `/todos` |
| **Account**               | `/profile`, `/guide`                                                                                                                                                                                                                                                                     |

> Route files stay thin: they compose guards and feature components. API calls, pagination, form state, mutation handling, and domain error mapping live inside feature modules.

---

## Architecture

Operix Frontend is a **Next.js App Router** application using a **feature-module** architecture and a single shared API client. It is a decoupled client of the sibling NestJS backend (`Operix-Backend`).

```mermaid
flowchart TD
  Root["Root Layout · ThemeProvider + AuthProvider"] --> Public["Public / Auth Routes"]
  Root --> Guards["AuthGuard → PermissionGuard"]
  Guards --> Shell["DashboardShell · Sidebar + Utility Header + ConnectRealtimeProvider"]
  Shell --> Pages["App Router Feature Pages"]
  Pages --> Feature["Feature Modules · Components + Hooks + API Adapters"]
  Feature --> Client["Shared API Client · credentials: include"]
  Client --> REST["Operix REST API · /api/v1"]
  Shell --> Realtime["ConnectRealtimeProvider · Socket.IO /connect"]
  Realtime --> WS["Operix Socket.IO Namespace"]
  Feature --> Context["AuthContext · ThemeContext"]
```

### Application Layers

| Layer                            | Responsibility                                                                             | Key locations                                    |
| -------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------ |
| **App Router**                   | Public, auth, and authenticated route composition; metadata; loading states; global styles | `src/app/`                                       |
| **Providers**                    | Session/viewer hydration, theme persistence, real-time connection                          | `src/context/`, `src/features/connect/realtime/` |
| **Layout Shell**                 | Collapsible sidebar, utility header, mobile drawer, dynamic page title, Connect provider   | `src/components/layout/`                         |
| **Feature Modules**              | Domain UI, hooks, API adapters, validation, types, and feature utilities                   | `src/features/*`                                 |
| **Shared UI & Auth**             | Reusable controls, icons, loading states, `AuthGuard`, `PermissionGuard`                   | `src/components/`                                |
| **API Client**                   | URL/query construction, cookie credentials, error normalization, multipart, downloads      | `src/lib/api/`                                   |
| **Configuration & Auth Helpers** | API base URL validation, role labels, navigation and task permission helpers               | `src/lib/config/`, `src/lib/auth/`               |
| **Testing**                      | Vitest + jsdom suites mirroring source structure                                           | `src/test/`                                      |

### Component & Feature Organization

Feature modules are grouped by business domain:

```text
src/features/
├── activities/        # Activity feed
├── admins/            # Super Admin account management
├── assistant/         # Ask Operix entry points
├── auth/              # Auth pages, forms, registration API/adapters
├── connect/           # Channels, DMs, search, presence, summaries, realtime provider
├── dashboard/         # Role-aware dashboard analytics and panels
├── documents/         # Scoped document repository and AI analysis
├── files/             # Authorized file downloads and previews
├── guide/             # Static in-app user guide
├── health/            # API health indicator helpers
├── home/              # Public homepage, previews, motion hooks, header/footer
├── inventory/         # Categories, items, stock, assignments, ledger, summary
├── members/           # Member management
├── notifications/     # Notification inbox and read state
├── open-ops/          # Owner-private AI conversations
├── performance/       # KPI workspace and performance views
├── profile/           # Self-service profile
├── reports/           # Management Reports and exports
├── submissions/       # Submission and review UI
├── tasks/             # Task lifecycle, assignment, recurrence, bulk, attachments
├── teams/             # Team directory, details, membership
├── todos/             # Private Super Admin/Admin checklist
└── user-management/   # Shared account-management primitives
```

Feature modules include `admin-promotion/` (Member-to-Admin request and Super Admin review UI) alongside the domains listed above. Each feature may contain `api/`, `components/`, `hooks/`, `types/`, and `utils/`. Cross-feature imports use the `@/` alias; shared primitives live in `src/components`, `src/lib`, `src/context`, `src/constants`, `src/types`, and `src/utils`.

---

## Authentication & Session Integration

Authentication uses the real Operix Better Auth contract with cookie credentials.

```text
POST /auth/sign-in/email           → establishes Better Auth session cookie
GET  /viewer/me                    → sole authentication + authorization truth
GET  /auth/get-session             → optional profile presentation data
POST /auth/sign-out                → clears session
POST /auth/request-password-reset  → non-enumerating reset request
POST /auth/reset-password          → password reset / first-time setup
```

### Session lifecycle

1. `AuthProvider` mounts in the root layout and calls `GET /viewer/me` once.
2. `viewerApi` validates the response shape (`userId`, `role`, `status`, `scope`) before accepting it.
3. `AuthContext` exposes `viewer`, `role`, `status`, `scope`, `isAuthenticated`, `isLoading`, hydration error/retry, `signIn`, and `signOut`.
4. `AuthGuard` redirects unauthenticated sessions to `/login` and shows a retry state when session hydration fails.
5. `PermissionGuard` and `src/lib/auth/permissions.ts` hide or block UI actions that the current role cannot perform.
6. The backend re-validates every request; frontend guards are user-experience controls, not the security boundary.
7. `AuthProvider` revalidates the trusted viewer from `GET /viewer/me` on window focus/visibility changes so role or status changes (including approved Member-to-Admin promotions) refresh without client-side role mutation.
8. Auth cookies are sent with `credentials: "include"`. The frontend does **not** persist auth tokens in `localStorage`; local storage is used only for theme, sidebar preference, and deleted-notification ID bookkeeping.

### Registration & account setup

- `/request-portal-access` submits `POST /registration-requests` with `name` and `email`.
- Super Admins review requests, approve with role/team details, reject with a reason, or resend setup links.
- Approved users complete `/setup-password` using a Better Auth reset token; the backend activates the account.
- Public `/signup` is not a signup form; it redirects to `/request-portal-access`.

---

## Backend API Dependencies

All requests use the configured `NEXT_PUBLIC_API_BASE_URL` (for example `http://localhost:5000/api/v1`) and include credentials. The shared client supports JSON, `FormData` uploads, query parameters, normalized `OperixApiError` errors, and blob downloads.

| Frontend area                | Backend endpoint groups consumed                                                                                                                                                                                                                                                                                                                                                                                            |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Auth & profile**           | `/viewer/me`, `/auth/*`, `/profile`                                                                                                                                                                                                                                                                                                                                                                                         |
| **Registration**             | `/registration-requests` and approve/reject/resend-setup actions                                                                                                                                                                                                                                                                                                                                                            |
| **Dashboard & analytics**    | `/dashboard/overview`, `/dashboard/workload`, `/dashboard/kpi-comparison`, `/dashboard/trends`, `/dashboard/top-contributors`, `/dashboard/ai-brief`                                                                                                                                                                                                                                                                        |
| **Tasks**                    | `/tasks`, `/tasks/categories`, `/tasks/:id`, `/tasks/:id/history`, `/tasks/:id/cancel`, `/tasks/:id/assignments`, `/tasks/:id/self-claim`, `/tasks/:id/claim`, `/tasks/:id/release`, `/tasks/:id/start`, `/tasks/:id/complete`, `/tasks/:id/distribution`, `/tasks/bulk`, `/tasks/bulk/recipients`, `/tasks/bulk/recipient-options`, `/task-recurrences/:id`, `/tasks/ai/draft`, `/tasks/:id/ai-assignment-recommendations` |
| **Submissions & files**      | `/tasks/:id/submissions`, `/submissions/:id`, `/submissions/:id/revisions`, `/submissions/:id/reviews`, `/reviews/pending`, `/submissions/:id/ai-review`, `/submissions/:id/attachments`, `/tasks/:id/attachments`, `/files/capabilities`, `/files/:id/download`                                                                                                                                                            |
| **KPI & performance**        | `/kpi/workspace`, `/kpi/objectives`, `/kpi/targets`, `/performance/members`, `/performance/members/:id`, `/performance/teams/:id`, `/performance/teams/:id/members`                                                                                                                                                                                                                                                         |
| **Reports**                  | `/reports`, `/reports/:id`, `/reports/:id/submit`, `/reports/:id/review`, `/exports/management-reports`                                                                                                                                                                                                                                                                                                                     |
| **Exports**                  | `/exports/performance/members`, `/exports/performance/teams/:id`, `/exports/dashboard/trends`, `/exports/management-reports`                                                                                                                                                                                                                                                                                                |
| **Connect**                  | `/connect/search`, `/connect/recipients`, `/connect/conversations/*`, `/connect/channels/*`, `/connect/presence`, Socket.IO namespace `/connect`                                                                                                                                                                                                                                                                            |
| **Open Ops / Ask Operix**    | `/assistant/ask`, `/assistant/conversations`, `/assistant/conversations/:id`, `/assistant/conversations/:id/messages`                                                                                                                                                                                                                                                                                                       |
| **Inventory**                | `/inventory/categories`, `/inventory/items`, `/inventory/items/:id/stock-in`, `/stock-out`, `/adjustments`, `/assignments`, `/inventory/assignments`, `/inventory/transactions`, `/inventory/summary`                                                                                                                                                                                                                       |
| **Documents**                | `/documents`, `/documents/:id/ai-analysis`                                                                                                                                                                                                                                                                                                                                                                                  |
| **People & teams**           | `/admins`, `/members`, `/members/:id/transfer`, `/teams`, `/teams/directory`, `/teams/:id/reassign-admin`, `/teams/:id/members`, `/admin-promotion-requests`, `/admin-promotion-requests/me`, `/admin-promotion-requests/:id/approve`, `/admin-promotion-requests/:id/reject`                                                                                                                                               |
| **Todos**                    | `/todos`, `/todos/summary`, `/todos/:id`, `/todos/:id/complete`, `/todos/:id/reopen`, `/todos/completed`                                                                                                                                                                                                                                                                                                                    |
| **Activity & notifications** | `/activities`, `/notifications`, `/notifications/unread-count`, `/notifications/:id/read`, `/notifications/read-all`                                                                                                                                                                                                                                                                                                        |

### Data flow

```text
User interaction
  → feature component / hook
  → feature API adapter
  → shared apiRequest / apiMultipartRequest / apiDownload
  → Operix REST API with session cookie
  → viewer + role + scope validation on backend
  → typed response or normalized OperixApiError
  → feature state update and UI re-render
```

Connect real-time events arrive through `ConnectRealtimeProvider`, mounted once inside `DashboardShell`. REST remains the source of truth; Socket.IO provides best-effort live updates and notification events.

---

## Styling & Theme Architecture

| Concern              | Implementation                                                                                                                                        |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Utility styling**  | Tailwind CSS v4 with semantic tokens declared through `@theme inline` in `src/app/globals.css`                                                        |
| **Theme switching**  | `data-theme="dark"` / `.dark` on `<html>`; custom `@custom-variant dark` follows the app theme rather than OS preference alone                        |
| **Theme preference** | `ThemeProvider` supports `light`, `dark`, and `system`, persists `operix-theme`, and applies a pre-paint init script to avoid theme flash             |
| **Legacy styles**    | Existing CSS Modules remain colocated where still in use (for example complex feature surfaces); new UI favors Tailwind utilities and semantic tokens |
| **Design tokens**    | Canvas, elevated/subtle surfaces, ink hierarchy, brand accent, borders, status colours, shadows, radii, and focus rings resolve through CSS variables |
| **Motion**           | Homepage motion is scoped to `home-*` classes; non-essential motion is disabled under `prefers-reduced-motion`                                        |
| **Previews**         | Theme-aware WebP captures in `public/previews/` switch between light and dark assets through the `dark` variant                                       |

---

## Responsive UI & Accessibility

Implemented frontend patterns include:

- **Responsive shell** — collapsible desktop sidebar, compact utility header, mobile navigation drawer with `inert` background content while open, and flexible content columns.
- **Responsive workspaces** — tables, forms, dashboards, and public homepage sections adapt across mobile, tablet, and desktop breakpoints.
- **Semantic structure** — landmarks (`header`, `nav`, `main`, `footer`), heading hierarchy, labelled forms, buttons, and links.
- **Keyboard support** — focus-visible rings, keyboard-accessible menus/dialogs, Escape handling, focus return, and tab-safe mobile navigation.
- **ARIA state** — `aria-current`, `aria-expanded`, `aria-controls`, `aria-describedby`, labelled controls, and live/alert states where appropriate.
- **Reduced motion** — `prefers-reduced-motion` handling for homepage reveals, particle effects, transitions, and scroll-driven workflow scenes.
- **Truthful states** — distinct loading, empty, error, unavailable, and measured-zero presentations rather than fabricated values.
- **Theme parity** — light, dark, and system modes share the same semantic token contract.

> These are implemented design and engineering practices; they are not a claim of completed third-party WCAG certification.

---

## Testing Strategy

| Tool                | Role                                                 |
| ------------------- | ---------------------------------------------------- |
| **Vitest 5.1**      | Test runner                                          |
| **jsdom**           | Browser-like test environment                        |
| **Testing Library** | Component and behavior assertions by role/label/text |
| **jest-dom**        | DOM matchers configured in `vitest.setup.ts`         |

Test suites live under `src/test/` and mirror the application structure (`app`, `components`, `constants`, `context`, `features`, `lib`, `support`, `utils`). They cover authentication flows, guards, navigation, feature behavior, API adapters, hooks, homepage previews/motion, responsive workspaces, and regression scenarios.

`vitest.config.mts` configures the `@/` alias, jsdom environment, global test APIs, setup file, and bounded worker concurrency (`maxWorkers: 4`). No CI workflow files are present in this repository.

---

## Installation & Local Setup

### Prerequisites

- **Node.js** `22.12+` recommended (matches the sibling backend runtime; this repository has no `engines` field)
- **pnpm** `11.21.0` pinned via `packageManager` (Corepack recommended)
- A running **Operix Backend** API and PostgreSQL database

### 1. Install dependencies

```bash
git clone <frontend-repository-url> Operix-Frontend
cd Operix-Frontend
pnpm install --frozen-lockfile
```

### 2. Configure environment

```bash
cp .env.example .env.local
# Windows PowerShell:
# Copy-Item .env.example .env.local
```

Set:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api/v1
```

Rules enforced by `src/lib/config/env.ts`:

- the variable is **required** and has no localhost fallback;
- it must be an absolute `http://` or `https://` URL;
- it must **not** end with a trailing slash.

`NEXT_PUBLIC_API_BASE_URL` is read at build time and inlined into the client bundle.

### 3. Start the backend

In the sibling backend repository, follow its `README.md` database setup steps (environment, Prisma generate/migrate, optional Super Admin seed), then start the API:

```bash
cd ../Operix-Backend
pnpm install --frozen-lockfile
pnpm dev                  # http://localhost:5000/api/v1
```

Ensure `FRONTEND_URL` and `FRONTEND_APP_URL` in the backend `.env` match the frontend origin (`http://localhost:3000` by default).

### 4. Start the frontend

```bash
cd ../Operix-Frontend
pnpm dev
```

```text
Frontend    http://localhost:3000
API base    http://localhost:5000/api/v1
Swagger     http://localhost:5000/api/docs   (when SWAGGER_ENABLED=true on backend)
```

### Production build

```bash
NEXT_PUBLIC_API_BASE_URL=https://api.example.com/api/v1 pnpm build
pnpm start
```

PowerShell:

```powershell
$env:NEXT_PUBLIC_API_BASE_URL = "https://api.example.com/api/v1"
pnpm build
pnpm start
```

The example API URL is a placeholder — use your real deployed API origin.

---

## Environment Variables

| Variable                   | Required | Purpose                                             | Example                        |
| -------------------------- | -------- | --------------------------------------------------- | ------------------------------ |
| `NEXT_PUBLIC_API_BASE_URL` | Yes      | Absolute Operix API base URL, inlined at build time | `http://localhost:5000/api/v1` |

> Only `NEXT_PUBLIC_API_BASE_URL` is declared in `.env.example`. Do not place secrets in `NEXT_PUBLIC_*` variables; they are exposed to the browser. `.env.local` is gitignored.

---

## Available Scripts

| Command             | Purpose                                                        |
| ------------------- | -------------------------------------------------------------- |
| `pnpm dev`          | Start the Next.js development server                           |
| `pnpm build`        | Create an optimized production build                           |
| `pnpm start`        | Run the production server                                      |
| `pnpm typecheck`    | Run `tsc --noEmit`                                             |
| `pnpm lint`         | Run ESLint with Next.js core-web-vitals and TypeScript configs |
| `pnpm lint:fix`     | Apply safe ESLint fixes                                        |
| `pnpm format`       | Format with Prettier                                           |
| `pnpm format:check` | Verify Prettier formatting                                     |
| `pnpm test`         | Run Vitest once                                                |
| `pnpm test:watch`   | Run Vitest in watch mode                                       |
| `pnpm verify`       | Run typecheck, lint, format check, test, and build             |

### Recommended quality gate

```bash
pnpm typecheck
pnpm lint
pnpm format:check
pnpm test
pnpm build
git diff --check
```

---

## Repository Structure

```text
Operix-Frontend/
├── public/
│   ├── previews/                  # 36 sanitized theme-aware WebP app captures
│   ├── favicon.svg
│   └── icon.svg
├── src/
│   ├── app/
│   │   ├── (authRouteGroup)/      # Login, signin, request access, forgot/reset/setup password
│   │   ├── (dashboardLayout)/     # Authenticated workspace routes
│   │   ├── globals.css            # Theme tokens, global primitives, homepage motion
│   │   ├── layout.tsx             # Root metadata, theme init, ThemeProvider + AuthProvider
│   │   ├── loading.tsx
│   │   └── page.tsx               # Public homepage entry
│   ├── components/
│   │   ├── activity/
│   │   ├── auth/                  # AuthGuard, PermissionGuard, auth UI
│   │   ├── dashboard/
│   │   ├── icons/
│   │   ├── kpi/
│   │   ├── layout/                # AppSidebar, UtilityHeader, DashboardHeader, DashboardShell, ThemeToggle
│   │   ├── reports/
│   │   └── ui/
│   ├── constants/                 # Navigation, copy, theme, and token constants
│   ├── context/                   # AuthContext, ThemeContext
│   ├── data/                      # Legacy frozen datasets retained during V1 freeze
│   ├── features/                  # Domain modules (23 feature areas)
│   ├── hooks/                     # Shared React hooks
│   ├── json/                      # Static JSON content
│   ├── lib/
│   │   ├── api/                   # Shared fetch client, URL builder, error normalization
│   │   ├── auth/                  # Role labels and permission helpers
│   │   └── config/                # NEXT_PUBLIC_API_BASE_URL validation
│   ├── test/                      # Vitest suites mirroring src structure
│   ├── types/                     # Shared domain and API types
│   └── utils/                     # Formatting and pure helpers
├── .env.example
├── next.config.ts                 # /signup → /request-portal-access redirect
├── vitest.config.mts
├── vitest.setup.ts
├── package.json
└── README.md
```

> Local working notes and reference material (`contexts/`, `resource/`, `AGENT.md`, `.agents/`, `skills-lock.json`) are gitignored and not part of the tracked repository.

---

## Security Considerations

- **No frontend secrets** — only public configuration belongs in `NEXT_PUBLIC_*`; the frontend never holds database, SMTP, storage, or AI provider credentials.
- **Session cookies** — authentication uses cookie credentials; no auth token is written to `localStorage`.
- **Backend authority** — `AuthGuard`, `PermissionGuard`, and permission helpers improve UX, but every protected operation is enforced by the backend guards and scope policies.
- **Validated viewer contract** - `/viewer/me` is shape-checked before the UI trusts role/status/scope; the viewer is refreshed on focus/visibility and never mutated from client-side promotion results.
- **Author-only and lifecycle-aware actions** - Task cancellation, submission editing/revision history, pending reviews, bulk recipient targeting, and Admin promotion review are rendered only when backend-authoritative permissions allow the action, with server conflict/blocker messages surfaced safely.
- **Normalized errors** — API failures become typed `OperixApiError` values with safe user-facing messages; unexpected errors are not silently treated as success.
- **Safe rendering** — React text rendering is used for user and API content; previews and static assets are local sanitized captures.
- **Authenticated file access** — file downloads flow through the shared API client with session credentials rather than exposing storage URLs.
- **Safe redirects** — `/signup` redirects to `/request-portal-access`; authenticated `/` redirects to `/dashboard`.
- **No production URLs or secrets** — no production endpoints or credentials are hardcoded in the tracked repository.

---

## Deployment Requirements

- **Build-time API URL** — set `NEXT_PUBLIC_API_BASE_URL` in the build environment to the public HTTPS Operix API origin (no trailing slash). Rebuild when the API origin changes.
- **Node runtime** — use a Node.js version compatible with Next.js 16.4.6 (Node 22.12+ recommended, matching backend runtime).
- **Backend alignment** — configure backend `FRONTEND_URL` (CORS/WebSocket origin allowlist) and `FRONTEND_APP_URL` (browser/email links) to match the deployed frontend origin.
- **Cookie/CORS behavior** — production API and frontend origins must allow credentialed requests and cookies; use HTTPS in deployed environments.
- **Build and serve** — run `pnpm build` then `pnpm start` on a Node host or deploy the Next.js build to a compatible platform.
- **Static assets** — serve `public/` normally; theme-aware previews under `/previews/*` are used by the public homepage.
- **Deployment URL** — not configured in this repository. Add the real production URL and any real documentation/demo links after deployment.

### Verified local links

| Link                                                           | Purpose                                |
| -------------------------------------------------------------- | -------------------------------------- |
| [`src/app/page.tsx`](./src/app/page.tsx)                       | Public homepage route                  |
| [`src/context/AuthContext.tsx`](./src/context/AuthContext.tsx) | Session and viewer hydration           |
| [`src/lib/api/client.ts`](./src/lib/api/client.ts)             | Shared API client                      |
| [`src/lib/config/env.ts`](./src/lib/config/env.ts)             | API base URL validation                |
| [`src/app/globals.css`](./src/app/globals.css)                 | Theme tokens and global styles         |
| [`public/previews`](./public/previews)                         | Sanitized theme-aware preview captures |
| [`.env.example`](./.env.example)                               | Frontend environment contract          |
| [`next.config.ts`](./next.config.ts)                           | `/signup` redirect configuration       |

---

## Scope & Boundaries

### Supported

- Public homepage and authentication experiences
- Role-aware dashboard shell and navigation
- Dashboard, Tasks, Submissions, KPI, Reports, Connect, Open Ops, Inventory, Documents, Todos, Members, Teams, Admins, Activity, Notifications, Profile, and Guide
- Real-time Connect via Socket.IO with REST reconciliation
- Theme-aware, responsive, keyboard-accessible UI

### Intentionally out of scope

- Public self-registration (requests go through Super Admin approval)
- Legacy `/contacts` destination (route is not present)
- Historical Excel import UI (backend exposes operator APIs; frontend does not render an import screen)
- Inventory procurement, warehouse, batch, expiry, serial, barcode, or valuation features
- Channel/mention/email/push/digest notifications
- Saved AI summaries, AI streaming, or organization-wide chat search
- Multi-instance real-time fan-out (single-instance backend transport)

---

## Related Documentation

- Sibling backend repository: `Operix-Backend` (NestJS API, Prisma schema, OpenAPI docs at `/api/docs`)
- Tracked product requirements live in the backend repository at `resource/PRD.md`
- Tracked frontend preview assets: [`public/previews`](./public/previews)
- Tracked environment contract: [`.env.example`](./.env.example)

---

<div align="center">

**Operix Frontend** — _Work → Activity → Data → Analytics → Decision._

</div>
