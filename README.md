# Operix Frontend

Modern Next.js interface for the Operix Pharmaceutical Workload and Operations Management Platform.

Operix replaces spreadsheet-driven operational tracking with a structured workflow product for
Super Admins, Admins, and Members. The V1 interface is complete and feature-frozen: every navigation
destination is implemented and every data surface is connected to the Operix backend — Dashboard,
Tasks, KPIs, Reports, Operix Connect, Members, Teams, Admins, Inventory, Documents, Todo List,
Activity Feed, Notifications, Profile and Ask Operix, alongside the static User Guide.

## Current Status

| Area                        | Status                                                                                                                   |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Visual UI                   | Implemented and feature-frozen for V1                                                                                    |
| Routes and page composition | Implemented; `/contacts` is retired and returns 404                                                                      |
| Backend integration         | Auth, viewer, health, Admins, Members, Teams, Tasks, KPIs, Reports, Inventory, Documents, Notification, Profile, Connect |
| Operix Connect              | `/connect` — Direct Messages, channels, presence, search, AI summaries                                                   |
| Mock data                   | No rendered screen uses mock data; legacy datasets remain in `src/data`                                                  |
| Auth integration            | Connected through Better Auth session cookies                                                                            |
| Formatting contract         | Prettier plus ESLint                                                                                                     |

## Tech Stack

| Layer     | Technology                           | Purpose                                                      |
| --------- | ------------------------------------ | ------------------------------------------------------------ |
| Framework | Next.js                              | App Router, layouts, static and client-rendered screens      |
| Language  | TypeScript                           | Strict component and data contracts                          |
| UI        | React                                | Component-driven interface                                   |
| Styling   | CSS Modules and global CSS variables | Preserves the approved design while keeping styles colocated |
| Testing   | Vitest, jsdom, Testing Library       | Focused unit and React behavior tests                        |
| Tooling   | ESLint, Prettier, pnpm               | Quality, formatting, and repeatable local workflow           |

## Getting Started

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Create a local `.env.local` file with the backend API base URL:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api/v1
```

The value must be an absolute `http` or `https` URL and must not end with a slash. Production
builds must provide `NEXT_PUBLIC_API_BASE_URL`; the source code does not fall back to localhost.

The app runs at:

```text
http://localhost:3000
```

### Development preview (owner UI review)

The owner's standing UI review environment uses a fixed, separate pair of ports so it can stay
open while other work continues:

```text
Owner UI preview   http://localhost:3100
Preview API        http://localhost:5100/api/v1
```

The preview frontend must point at the preview API, and the preview API must use the owner's
existing development database (not a disposable test database). Because `.env.local` is left
untouched, the API base URL is supplied per process:

```powershell
$env:NEXT_PUBLIC_API_BASE_URL = "http://localhost:5100/api/v1"
pnpm exec next dev -p 3100
```

The preview API listens on `5100` with `PORT`, `BETTER_AUTH_URL`, `FRONTEND_URL` and
`FRONTEND_APP_URL` overridden for that process only, so the existing `.env` database and
credentials keep working and port `5000` is left to whatever already owns it.

Rules:

- run **one** Next.js dev server per checkout — two servers share `.next` and corrupt it;
- destructive or data-mutating test suites must never run against the preview database; use a
  separately isolated environment for those;
- the preview is for visual review and ordinary (non-destructive) UI checks only.

Both preview services are hosted by Scheduled Tasks so they survive terminal or agent exit and
start again at logon:

```text
OperixDevPreviewApi   ->  http://localhost:5100
OperixDevPreviewWeb   ->  http://localhost:3100
```

Pause them with `Stop-ScheduledTask -TaskName OperixDevPreviewApi,OperixDevPreviewWeb`; remove them
with `Unregister-ScheduledTask -TaskName <name> -Confirm:$false`. Launcher scripts and logs live in
`%TEMP%\operix-env02\dev-preview`.

## Scripts

| Command             | Purpose                                            |
| ------------------- | -------------------------------------------------- |
| `pnpm dev`          | Start the local Next.js development server         |
| `pnpm build`        | Create a production build                          |
| `pnpm start`        | Run the production server                          |
| `pnpm typecheck`    | Run TypeScript without emitting files              |
| `pnpm lint`         | Run ESLint                                         |
| `pnpm lint:fix`     | Apply safe ESLint fixes                            |
| `pnpm format`       | Run Prettier on allowed files                      |
| `pnpm format:check` | Check formatting                                   |
| `pnpm test`         | Run Vitest tests                                   |
| `pnpm test:watch`   | Run Vitest in watch mode                           |
| `pnpm verify`       | Run typecheck, lint, format check, test, and build |

## Project Structure

```text
src/
├── app/          # App Router pages, layouts, and global styles
├── components/   # Layout, dashboard, report, KPI, activity, auth, and icon components
├── constants/    # Navigation, theme, copy, and CSS variable constants
├── context/      # Current auth and theme context providers
├── data/         # Mock datasets used by the current UI
├── features/     # Feature API adapters, hooks, and domain components
├── lib/          # Shared API, config, and auth helpers
├── test/         # Unit and integration test suites mirroring src structure
├── types/        # Shared view and domain types
└── utils/        # Pure formatting helpers
```

## Import Conventions

- Use relative imports inside the same component or feature group.
- Use `@/` imports for shared or cross-feature dependencies.
- Keep CSS Module imports relative to the component file.
- Prefer `import type` for type-only imports.
- Avoid deep cross-feature relative paths such as `../../../`.

## Component Conventions

Component folders should use this shape when it is useful:

```text
ComponentName/
├── ComponentName.tsx
├── ComponentName.module.css
└── index.ts
```

Use explicit public exports from component boundaries:

```ts
export { ComponentName } from "./ComponentName";
```

Do not add barrels in every internal folder just for symmetry. A barrel should mark a real public
boundary.

## Styling and Theme

- `src/app/globals.css` owns global reset, theme variables, and global primitives.
- Component styles stay colocated in `ComponentName.module.css`.
- CSS variable values are the source of visual truth.
- This cleanup must not change colors, spacing, typography, chart appearance, card dimensions, or
  responsive behavior.

## Authentication

Authentication uses the real Operix backend contract:

```text
POST /auth/sign-in/email
GET  /viewer/me
GET  /auth/get-session
POST /auth/sign-out
```

`/viewer/me` is the sole authentication and authorization truth. `/auth/get-session` is optional
profile presentation data only. Requests use cookie credentials.

## Mock Data

No rendered screen consumes mock data. The legacy dashboard and report datasets under `src/data` are
still imported by `src/components/dashboard/*` and `src/components/reports/*`, but no route or feature
imports those component groups — the Dashboard renders `features/dashboard` and Reports renders
`features/reports`, both backed by the API. The leftover datasets and components are dead code and
are scheduled for removal after the release freeze.

Do not remove or move business mock data during the freeze unless every consumer is safely updated
and the visual output remains unchanged.

## Backend Integration Status

Every data surface is connected to the Operix backend. There is no pending frontend slice for V1.

| Area                         | Status                                                                      |
| ---------------------------- | --------------------------------------------------------------------------- |
| Auth, viewer, health         | Connected (Better Auth session cookies)                                     |
| Dashboard                    | Connected — `/dashboard/overview`, `/workload`, `/trends`, top contributors |
| Tasks, submissions, review   | Connected, including attachments and GLOBAL distribution                    |
| KPIs                         | Connected — `/kpi/workspace`, objectives, monthly targets                   |
| Reports                      | Connected — Management Report draft, submit, review                         |
| Operix Connect               | Connected — `/connect` REST plus the `/connect` Socket.IO namespace         |
| Members, Teams, Admins       | Connected, including Team assignment and transfer                           |
| Inventory                    | Connected — categories, items, stock, assignments, ledger                   |
| Documents                    | Connected — scoped document list and document AI analysis                   |
| Todo List                    | Connected — Super Admin and Admin only                                      |
| Activity Feed, Notifications | Connected                                                                   |
| Profile                      | Connected — self-service read and update                                    |
| Ask Operix                   | Connected — requires `AI_ENABLED` on the backend                            |
| User Guide                   | Static route at `/guide`; no backend dependency                             |

### Intentionally unsupported

These are deliberate V1 boundaries, not missing integrations:

- **Contacts** — the destination and `/contacts` route were removed; `MandatoryPaymentsCard`
  survives inside the Dashboard.
- **Historical Excel import** — the backend exposes preview/import APIs, but there is no import
  screen; the API is the operator interface by design. (Report, performance and dashboard XLSX
  exports are wired to their own screens.)
- **Inventory warehouse/procurement/batch/expiry/serial/barcode** — out of the approved Inventory V1
  scope.
- **Channel, mention, email, push, and digest notifications** — only Direct Message notifications
  are delivered.
- **Per-message read receipts and saved AI summaries** — not implemented; Connect shows per-viewer
  unread counters, and summaries are generated on demand and never stored.
- **Real-time multi-instance fan-out** — the transport is single-instance by design until a shared
  adapter is approved.

## Page Composition Contract

Route files should stay thin and compose guards plus feature components. API calls, pagination, form
state, mutation handling, and domain error mapping belong in feature modules.

For Admin management:

```text
src/app/(dashboardLayout)/admins/page.tsx
src/app/(dashboardLayout)/admins/[adminId]/page.tsx
src/app/(dashboardLayout)/members/page.tsx
src/app/(dashboardLayout)/members/[memberId]/page.tsx
src/app/(dashboardLayout)/teams/page.tsx
src/app/(dashboardLayout)/teams/[teamId]/page.tsx
```

These routes compose:

```text
AuthGuard
DashboardShell
PermissionGuard
AdminList / AdminDetails
MemberList / MemberDetails
TeamList / TeamDetails
```

Operix Connect follows the same contract:

```text
src/app/(dashboardLayout)/connect/page.tsx
```

It composes `AuthGuard`, `DashboardShell` and `ConnectWorkspace`, and consumes the single
shell-level `ConnectRealtimeProvider` socket rather than opening its own. A deep link such as
`/connect?conversation=<uuid>` resolves inside the workspace and keeps the Connect destination active.

## Quality Gate

```bash
pnpm typecheck
pnpm lint
pnpm format:check
pnpm test
pnpm build
git diff --check
```

Manual visual smoke should cover:

```text
/
/login
/signin
/login/signin
/dashboard
/tasks
/kpi
/reports
/connect
/members
/teams
/admins
/inventory
/documents
/todos
/activity
/history
/notifications
/guide
```

`/contacts` was retired with the Contacts destination and must return 404.

Light, dark, and system theme modes should remain visually unchanged.
