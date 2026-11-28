# Product Requirements Document (PRD) — Pharmaceutical Workload & Operations Management Platform (Operix)

## 1. Executive Summary

Operix is a enterprise pharmaceutical workload and operations management platform designed to streamline task allocation, performance monitoring, submission reviewing, and operational reporting across multi-tenant team hierarchies.

---

## 2. Platform Core Architecture & Tech Stack

- **Frontend Framework**: Next.js (App Router), React, TypeScript.
- **Styling & Design System**: Tailwind CSS v4-first for newly redesigned components, with semantic design tokens layered over existing CSS Custom Properties; legacy CSS Modules are migrated incrementally. One shared neutral design system with a restrained red accent for all roles (see section 5.4). No role-specific color themes, no glassmorphism. Responsive grid layouts.
- **Data & State Architecture**: Strict role-scoped access control, background API data fetching, and security-hardened DTO layers.

---

## 3. User Roles & Access Hierarchy

### 3.1 SUPER ADMIN / CHIEF

- **Description**: Executive platform oversight with organization-wide visibility and management authority.
- **Key Responsibilities**: Strategic operations oversight, Admin account management, organization-wide workload balancing, high-level reporting review.

### 3.2 ADMIN

- **Description**: Operational team leaders responsible for direct member management and workload execution.
- **Key Responsibilities**: Task creation and assignment, priority setting, submission reviews (approval/rejection/revisions), team workload balancing, management report generation for Super Admin.

### 3.3 MEMBER / STAFF

- **Description**: Operational staff responsible for executing assigned workflows.
- **Key Responsibilities**: Task execution, progress status updates, work submission with supporting file uploads, feedback review, and task resubmissions.

---

## 4. Operational Requirements by Role

### 4.1 Super Admin / Chief

1. View and manage Admin accounts and organization teams.
2. View all organization Members and current capacity metrics.
3. Access organization-wide tasks, assignments, submissions, and historical logs.
4. Monitor Admin and Member activity in real-time.
5. Track workload distribution, overdue tasks, and overall completion rates.
6. **Direct Operational Data Stream**: Expose raw operational metrics directly in the platform UI so the Chief never needs to manually collect or calculate data across external Excel spreadsheets.

### 4.2 Admin

1. View and create Members assigned under their direct operational responsibility.
2. Create, assign, and reassign tasks with priorities and strict deadlines.
3. Monitor real-time task progress and member capacity.
4. Review submitted work: approve, reject, or request revisions with detailed comments.
5. Utilize member performance and workload insights when allocating new assignments.
6. Generate and submit management reports to the Super Admin.

### 4.3 Member / Staff

1. View personal assigned tasks, details, priorities, and deadlines.
2. Update task execution status (`IN_PROGRESS`, `SUBMITTED`, etc.).
3. Upload supporting attachments and add remarks upon work submission.
4. Receive review feedback and make required corrections for resubmission.
5. Track personal task history and individual performance metrics.

---

## 5. Role-Specific Dashboard Layout & Visual Design

> **STATUS: ROLE-SPECIFIC COLOR PALETTES SUPERSEDED**
>
> The per-role color themes originally specified in this section are **no longer
> valid requirements and must not be implemented**:
>
> - Super Admin: Slate/Indigo (`#6366F1`) - **superseded**
> - Admin: Vibrant Cyan/Teal (`#0284C7`) - **superseded**
> - Member: Emerald/Slate / green (`#10B981`) - **superseded**
>
> All three roles now share **one** visual design system, defined in section 5.4.
> Role distinction is expressed through authorized information, navigation,
> actions and permissions - **not** through assigning each role a different
> primary theme color.
>
> No blue, navy, indigo, teal or green application theme may be introduced.
>
> The per-role **layout composition** below remains valid product context and is
> unchanged. Only the color direction was superseded.

The dashboard interface must present role-appropriate information and layout based on the authenticated user's role (`viewer.role`), rendered with the shared design system in section 5.4.

### 5.1 Super Admin / Chief - Expanded Executive Analytics Layout

- **Visual Style**: Shared design system (section 5.4). No role-specific palette.
- **Layout Structure**:
  - Executive Snapshot Header with organizational health badge (`Super Admin / Chief`).
  - Direct Operational Data Stream notification bar (confirming automated data collection).
  - Multi-metric KPI cards (Active Workload, Operational Scope, Completion & Quality Rates, Management Reports oversight).
  - Expanded dual-grid layout displaying Team Workload distribution, Member Workload tables, Completion Trend charts, and Org-wide Activity Feed.

### 5.2 Admin - Management Control Layout

- **Visual Style**: Shared design system (section 5.4). No role-specific palette.
- **Layout Structure**:
  - Management Header with Scoped Team indicator badge (`Admin`).
  - Active Workload KPI grid focusing on Review Queue, Due Soon, and Revisions Required.
  - Team Summary tiles and Member Workload breakdown table to empower data-driven work allocation.
  - Quick action pathways for task assignment and management report generation.

### 5.3 Member / Staff - Personal Workspace Layout

- **Visual Style**: Shared design system (section 5.4). No role-specific palette.
- **Layout Structure**:
  - Workspace Header with Staff badge (`Member / Staff`).
  - Personal Workload tiles (My Active Tasks, Task Quality & Revisions, My Performance score, Unread Alerts).
  - Streamlined single-column workload view prioritizing urgent deadlines, submission feedback, and personal task history.

### 5.4 Approved Visual Design System - Operix Concept C Refined

This is the authoritative visual direction and applies to **all three roles**.

**Dark theme**

- Pure black primary background.
- Neutral charcoal and neutral grey secondary surfaces.
- White and accessible neutral-grey typography.
- Restrained red brand accent.
- No navy or blue-tinted application background.

**Light theme**

- White primary background.
- Neutral light-grey secondary surfaces.
- Black and charcoal typography.
- Restrained red brand accent.
- No blue-tinted surfaces.

**Design qualities**

- A premium, modern, accessible enterprise operations workspace.
- Immediate understanding of each page and strong information hierarchy.
- Clear separation of information from available actions.
- Obvious existing actions and easy navigation.
- Minimal cognitive load for nontechnical users.
- Comfortable but efficient spacing and professional information density.
- Meaningful hover and focus states, accessible contrast.
- Restrained, purposeful transitions with reduced-motion support.

**Avoid**

- Excessive red glow, decorative borders, or gradients behind dense data.
- Glassmorphism as a structural style.
- Competing visual elements or decorative animation that does not aid comprehension.

"Immersive" means comprehensible and polished - **not** heavily animated.

**Role differentiation rule**

`SUPER_ADMIN`, `ADMIN` and `MEMBER` share the same visual language. They differ in
which data, navigation destinations, actions and permissions are available, never
in primary theme color.

### 5.5 UI Modernization Authority and Status

**Approved**

- The UI modernization design direction (section 5.4) is approved.
- **Tailwind CSS-first** styling is the approved approach for newly redesigned
  components. Existing CSS Modules are migrated incrementally; specialized CSS
  (SVG chart geometry, keyframes) is retained.

**Implemented so far (local, uncommitted)**

- `UI-G1` - CSS cascade normalization in `src/app/globals.css`.
- `UI-G2` - semantic Tailwind theme tokens in `src/app/globals.css`.
- Both change presentation foundations only. No business behavior, calculation,
  data scope or authorization changed.

**Development priority order (fixed)**

1. **Priority 1** - Dashboard and Application Shell.
2. **Priority 2** - Teams.
3. **Priority 3** - Remaining application (Tasks, KPIs, Reports, Inventory,
   Documents, Todos, Activity, Notifications, User Guide, Ask Operix).
4. **Priority 4** - Public and authentication pages (Homepage, Login, Signup,
   Forgot Password).

**Application shell**

- The current live navigation is the horizontal top navigation.
- A collapsible left sidebar plus a compact utility header is **PLANNED, not
  implemented**.
- The shell change must not alter routing, authorization, authentication or
  session behavior.

**Detailed plan**

The full implementation plan, phase breakdown and open product decisions live in
the local UI modernization plan: `resource/UI_MODERNIZATION_V1.md`.

That document is Git-ignored, so it may be absent in a fresh clone. This tracked
PRD remains the authoritative statement of the visual decision even when the local
plan is unavailable.

---

## 6. Data Security Specifications & ID Obfuscation Protocol

### 6.1 Security Constraint

Strictly ensure that **no raw internal database primary keys or record IDs** (e.g., raw User IDs, Admin IDs, Member IDs, Team IDs, Report IDs, Entity IDs) are rendered or visible in client-side UI sections, table columns, badges, tooltips, dialogs, or DOM text nodes.

### 6.2 Public Identifier Standard

When a unique reference must be presented in the user interface:

1. **Human-Readable Names / Handles**: Display the entity's full name, email, or handle whenever available (e.g., `John Doe`, `Admin Smith`, `Engineering Team`).
2. **Obfuscated Public Slugs**: When a name is absent or an explicit reference number is required, format the identifier using the centralized `obfuscateId` security utility (e.g., `USR-****4321`, `ADM-****5678`, `RPT-****9012`, `TM-****0abc`).
3. **Form & Picker Labels**: Re-label raw ID fields in UI components from `Admin ID` / `Team ID` to `Admin Handle` / `Team Reference`.
