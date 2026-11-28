# Operix Frontend

Modern Next.js interface for the Operix Pharmaceutical Workload and Operations Management Platform.

Operix replaces spreadsheet-driven operational tracking with a structured workflow product for
Super Admins, Admins, and Members. This frontend contains the approved visual implementation,
backend-connected authentication foundation, Admin management, Member management, and Team
management. Other business feature screens still use mock data until their integration slices are
approved.

## Current Status

| Area                        | Status                                       |
| --------------------------- | -------------------------------------------- |
| Visual UI                   | Implemented and frozen for this cleanup pass |
| Routes and page composition | Implemented and frozen                       |
| Mock data                   | Active for non-management business screens   |
| Backend integration         | Auth, viewer, health, Admins, Members, Teams |
| Auth integration            | Connected through Better Auth cookies        |
| Formatting contract         | Prettier plus ESLint                         |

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

The current business feature UI is still mock-driven. Mock datasets stay under `src/data` until each
feature integration phase.

Do not remove or move business mock data during structure cleanup unless every consumer is safely
updated and the visual output remains unchanged.

## Backend Integration Status

Backend integration is currently limited to auth, viewer, health infrastructure, Admin management,
Member management, Team management, Member assignment, and Member transfer. Tasks, dashboard data,
performance, reports, and inventory remain pending frontend slices.

The controlled order remains:

```text
Auth integration
→ Admin management
→ Member management
→ Team management
→ task workflows
→ dashboard and reports
→ inventory UI
```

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
/kpi
/reports
/activity
/history
/contacts
/documents
```

Light, dark, and system theme modes should remain visually unchanged.
