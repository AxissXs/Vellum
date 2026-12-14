# DONE - Completed Vellum Features

This document tracks features and tasks that have shipped. A focused `node:test` suite covers the MCP server; broader API, database, and UI test coverage remains open in [TODO.md](TODO.md).

---

## Auth & Security

### Consistent Session Revocation (July 2026)
> Centralized auth wrappers to fix revoked-sessions still accessing some routes.

- **Problem**: Session revocation via Settings → other browser could still browse projects/tasks because individual API routes repeated `getSession()` boilerplate and stale cookies persisted
- **Solution**: `src/lib/hofs.ts` with `withAuth()`, `withRole()`, `unauthorizedResponse()`, `clearSessionCookie()`; client `api.ts` redirects on 401
- **Refactored routes**: `GET /api/notifications`, `GET+POST /api/projects`, `GET /api/super-admin/users`, `GET+DELETE /api/sessions/me`, `POST /api/auth/logout`
- Acceptance: Revoked sessions get cookies cleared + immediate redirect to login on next request

---

## API Security & Search

### API Visibility Fixes + Search Endpoints (September 2026)
> Fixed 7 visibility/security gaps and added search endpoints.

- **Visibility helpers** — `src/lib/project-access.ts` with `canAccessProject()`, `getAccessibleProject()` for single-project access checks
- **Fixed single-project endpoints** — `GET/PATCH/DELETE /api/projects/[id]` now enforces full company/team/private visibility (was only checking `private`)
- **Fixed milestones** — `GET/POST /api/projects/[id]/milestones` checks parent project access
- **Agent list endpoints** — `GET /api/agent/projects` and `GET /api/agent/tasks` use project-visibility filters; active team memberships are used and task results exclude soft-deleted parent projects
- **Fixed agent comments** — `POST /api/agent/tasks/[id]/comment` rejects deleted tasks + checks project access
- **Task write routes** — `POST /api/tasks`, `POST /api/agent/tasks`, and `PATCH/DELETE /api/tasks/[id]` plus `PATCH/DELETE /api/agent/tasks/[id]` check parent-project access. Task list endpoints use shared visibility filters; the remaining ID-based claim/status access gaps are noted below.
- **Search** — `GET /api/tasks/search?q=...` and `GET /api/projects/search?q=...` use the shared visibility filter for ILIKE search
- **Current audit note** — List filters now ignore soft-deleted team memberships and tasks under soft-deleted parent projects; ID-based claim/status and general comment checks remain under review in `TODO/api-access-audit.md`.
- **HOF upgrade** — `withAuth`/`withRole` now use generics to preserve Next.js route params type safety

### In-Repository MCP Server (December 2026)
> Added a local stdio MCP server that wraps Vellum's token-authenticated HTTP API; no separately published package is required.

- **Transport** — Local `stdio` launched by Node/tsx; no network listener and no direct database access (the repository script is for convenience; client config launches directly to keep stdout protocol-clean)
- **Tools** — `list_tasks`, `search_tasks`, `create_task`, `update_task`, `add_task_comment`, `list_projects`, and `search_projects`
- **Scope** — Excludes `get_task`/`get_project` (no ID-based GET API), claim/status (known parent-access gap), and delete/general-comment operations
- **Security** — HTTPS required for remote instances; sends a user-bound Bearer token only to `/api/agent/*`; errors do not forward API bodies or token values
- **Tests** — `npm run test:mcp` exercises tools through the MCP SDK's in-memory transport and mocks HTTP responses
- **Roadmap** — The standalone `@vellum/mcp-server` proposal is retired; reconsider separate distribution only if a concrete install/distribution need emerges

---

## Core Platform

### Optimistic UI Updates (July 2026)
> Full optimistic-update pattern across all mutations using React Query.

- **Task CRUD** — create, update, delete, reorder
- **Project CRUD** — create, update, delete
- **Team CRUD** — create, update, delete
- **User management** — create, update, delete
- **Comments** — add, edit, delete
- **Milestones** — create, update, delete
- **Team members** — invite, remove, role change
- Pattern: `onMutate` snapshot → apply change → `onError` rollback + toast → `onSuccess` sync → `onSettled` invalidate

### Real-Time Collaboration (July 2026)
> Live task updates across all connected clients via Pusher.

- Kanban board updates instantly when tasks change
- Task moves and status changes broadcast to all viewers
- New comments appear in real-time in TaskDetailModal
- Toast notifications for updates from other users (skips self)
- Architecture: Pusher server channels + client singleton with ref counting

### Drag-and-Drop Kanban (July 2026)
> Full task reordering with @dnd-kit.

- Drag tasks between columns (status changes)
- Drag tasks within column (position changes)
- Persist position changes to database
- Optimistic UI updates for instant feedback

---

## Kanban & Task Management

### Kanban Board as Dedicated Page (July 2026)
> Full-screen Kanban view accessible via dedicated route.

- Route: `/dashboard/kanban`
- Cross-project task view with all tasks
- Filter and group options in sidebar
- Responsive layout
- Drag-and-drop with full space

### Kanban Add Task Button UX Fix (July 2026)
> Fixed broken Add task button and improved placement.

- Root cause identified and fixed: Add task button now successfully creates tasks
- Added Project dropdown field to new-task form in both Kanban views
- Moved Add task button from bottom of column to top (next to column header)

### Task Comments (July 2026)
> Full comment system on tasks with optimistic updates.

- API: `GET/POST /api/comments`, `PATCH/DELETE /api/comments/[id]`
- Display in TaskDetailModal with edit/delete UI
- Optimistic updates via React Query hooks
- Activity logging for create/update/delete
- Real-time comment updates via Pusher

---

## Notifications

### Push Notifications (July 2026)
> Browser push notifications via Web Push (VAPID).

- Service worker registration at `/sw.js`
- VAPID key management for Web Push
- Support events: task assigned, mentioned, due date approaching, status changed, comments
- User notification preferences page (per event type)
- Per-team/project notification preferences
- Users can enable/disable push per event type

### In-App Notification Bell (July 2026)
> Notification centre with dropdown panel and real-time badge.

- Bell icon with unread count badge in sidebar header
- Dropdown panel showing 50 most recent notifications
- Mark individual / all notifications as read with optimistic updates
- Stores notifications in `notifications` table (userId, type, title, content, read, entityType, entityId, actorUserId)
- Triggered on: task assignment, status change, new comment
- Real-time badge updates via Pusher user-specific channel (`user-${userId}`)
- Polling fallback every 30 seconds
- Respects `inAppEnabled` preference per event type
- API: `GET /api/notifications`, `PATCH /api/notifications/[id]`, `POST /api/notifications/mark-all-read`
- Components: `NotificationBell.tsx`, `useNotifications.ts`
- Utilities: `sendInAppNotification()` in `src/lib/notifications.ts`

### Soft Delete System (July 2026)
> Replace permanent deletion with soft deletes; superadmin Trash UI for recovery.

- DB: `deletedAt`/`deletedBy` columns added to tasks, projects, comments, teams, projectMilestones, projectNotes, teamMembers
- All read queries filtered with `isNull(deletedAt)` to exclude soft-deleted rows
- All DELETE routes converted to soft delete (tasks, projects, comments, teams, teamMembers, milestones)
- API: `PATCH /api/super-admin/restore` — bulk restore with activity logging (superadmin only)
- API: `GET /api/super-admin/trash` — paginated listing with type/search filters
- UI: `SuperAdminTrashPanel.tsx` — table with select-all, bulk restore, confirmation modal, pagination
- Trash tab added to SuperAdminClient dashboard
- Migration: `0006_powerful_scorpion.sql`

### Audit Log Enhancement (July 2026)
> Fixed IP capture, added tags/severity, snapshots, and rich detail modals.

- DB: `activity_log_snapshots` table (`logId`, `tableName`, `recordId`, `snapshot` JSON, `snapshotType`)
- DB: `tag` (text) and `severity` (text, default "info") columns on `activity_logs`
- Fixed `getClientIP()` — parses multiple headers, validates format, filters private IPs
- `writeActivityLog()` helper — auto-classifies tag (security/user_action/data_change) and severity (info/warning/critical), writes snapshots
- All 11 mutation routes updated to use `writeActivityLog` with before/after snapshots
- API: `GET /api/super-admin/audit/[id]` — full detail with snapshots, actor, entity state, entity timeline
- API: `GET /api/super-admin/audit` — tag/severity filters added
- API: CSV export now includes tag and severity columns
- UI: `AuditLogDetailModal.tsx` — actor card, severity/tag badges, snapshot diff view, entity timeline
- UI: `SuperAdminAuditPanel.tsx` — tag/severity filter pills, severity badges, clickable rows opening detail modal
- Migration: `0007_next_whistler.sql`

### Telegram Bot Integration (July 2026)
> Full Telegram Bot API integration for notifications, pairing, and supergroup topic routing.

- Superadmin configures bot token, supergroup ID, channel ID in platform settings
- Webhook auto-set on token save with `secret_token` verification (`X-Telegram-Bot-Api-Secret-Token` header)
- Users pair via single-use code: `/start <code>` in bot DMs links Telegram to Vellum account
- Per-event notification preferences with Telegram channel toggle
- Supergroup topic mapping per notification event type
- Channel broadcast for selected event types
- Customizable HTML message templates with `{title}`, `{content}`, `{url}` variables
- API routes: `/api/telegram/webhook`, `/api/telegram/config`, `/api/telegram/pairing-code`, `/api/telegram/unlink`, `/api/telegram/status`
- Superadmin API routes: `/api/super-admin/telegram/settings`, `/api/super-admin/telegram/test`, `/api/super-admin/telegram/stats`, `/api/super-admin/telegram/topics`
- Components: `SuperAdminTelegramPanel.tsx`, `useTelegram.ts` hook
- **Bug fix:** Webhook handler no longer auto-generates a new secret when the DB row is missing — prevents permanent 401 loop after DB resets. Split `getWebhookSecretToken()` into a setup variant (generates if absent) and `readWebhookSecretToken()` (read-only, returns null if absent).
- **Topic binding via bot command:** Superadmin can generate a one-time code per event type; anyone sends `/bindtopic <code>` inside a forum topic to bind it. Uses `telegram_topic_codes` table (code, eventType, used, expiresAt). Code expires in 10 minutes. UI button "Bind existing topic" next to each topic input in superadmin panel.
- **Supergroup pairing via bot command:** Superadmin generates a code, sends `/pairgroup <code>` inside the supergroup to auto-detect and save the supergroup ID. Pairing code stored in `platform_settings` with 10-minute expiry.
- **Supergroup broadcast fix:** `broadcastToSupergroup` and `maybeBroadcastToChannel` are now called independently via `broadcastEvent()`, no longer gated on a specific user assignment. All events (task creation, status change, comments) always broadcast to the supergroup regardless of assignee.
- **Per-section save buttons:** Config, Topic Mappings, Channel Events, and Message Templates each have their own Save button instead of a single "Save All" at the bottom.
---

## Admin & Super Admin

### Super Admin Dashboard (July 2026)
> Comprehensive management and monitoring for super admins.

**Prerequisites**
- `user_sessions` table — login history with IP, userAgent, success/failure
- `user_status` enum (`active`, `inactive`, `banned`) on `users` table
- Migrations generated and applied

**Users Management**
- Route: `/dashboard/super-admin` (superadmin-only)
- Sidebar link visible only to superadmin
- Server layout with role check
- Users table: Name, Email, Role, Status, Created At, Last Login, Last IP
- Inline actions: Change status (Active/Inactive/Banned), Change role
- Sort/filter by last login date, "Last seen" relative time column
- Optimistic updates with rollback on error

**Real-Time Activity Monitoring**
- Live feed polling every 5 seconds
- Unified feed of logins, failed attempts, user actions
- 24h mini stats: logins, failed attempts, active users
- Sparklines and stat cards

**Status-Based Login Enforcement**
- `inactive` users blocked at login with "Account inactive" error
- `banned` users blocked at login with "Account suspended" error
- Banned users have existing sessions destroyed immediately on `getSession()`
- Blocked login attempts logged in `user_sessions`
- Difference: `inactive` = user-initiated pause, `banned` = admin-enforced block

**Session Management**
- `GET /api/super-admin/sessions` — list all active sessions
- `DELETE /api/super-admin/sessions/[id]` — revoke a session
- Self-protection: superadmin cannot revoke own session

**Enhanced Audit Logs**
- `ipAddress` column added to `activity_logs`
- `GET /api/super-admin/audit` with filters (user, action, date range, IP)
- `GET /api/super-admin/audit/export?format=csv` — CSV export
- Filterable table with date-range picker + pagination
- Export button downloads filtered results

**System Health Metrics**
- `GET /api/super-admin/health`
- Cards/charts: active sessions, total users, tasks, projects
- User status breakdown (active/inactive/banned)
- 24h activity summary, failed logins, top actions

**Role / Permission Matrix**
- `GET /api/super-admin/permissions`
- Matrix table (roles × permissions) showing what each role can do
- Toggle highlighting per role column

### Bug Fix: Admin User Creation (July 2026)
> Fixed missing UI update and loading state.

- User list now refreshes automatically after creation
- Loading spinner shows during creation request
- Optimistic update pattern applied

### Superadmin User Detail Modal (July 2026)
> Rich user detail view with session history and activity timeline.

- Click any user row in superadmin users table to open detail modal
- Profile card with avatar, name, email, role/status badges, join date, last login, last IP
- Inline role and status change actions within the modal
- Login sessions table: IP, parsed user agent (browser, OS, device), success/failure, time ago
- Recent activity timeline: action type, entity, severity dot, details, IP
- API: `GET /api/super-admin/users/[id]` returns user profile, sessions, and activity

### Team Management UI (July 2026)
> Team directory and membership management for administrators.

- Admins and superadmins can create/edit teams; only superadmins can delete a team.
- Authorized managers can add existing Vellum users with a team role, allocation, and responsibilities, or remove them.
- Existing membership details are displayed but are not editable in the UI after creation.
- Team lead, member-count, and average-allocation summaries are shown.
- Email invitations are not included; members must already exist as Vellum users.

### User Last-Seen Tracking (July 2026)
> Throttled user activity tracking with superadmin visibility and a feature-flag gate.

- `users.lastSeenAt` and `users.lastSeenIp` are updated by `src/lib/last-seen.ts`, at most once per minute per user per process.
- Tracking is skipped during impersonation and gated by `tracking.lastSeen`.
- Superadmin user list and detail views show last-seen information.

---

## Documentation

### README.md Storytelling (July 2026)
> Added project context and storytelling sections.

- "Why Vellum?" — explains the problem it solves
- "Our Story" — journey from Jira/Trello/Vikunja to building Vellum
- "Name & Meaning" — historical vellum material and project connection
- "Roadmap" — links to TODO.md for planned features

### CONTRIBUTIONS.md Rewrite (July 2026)
> Rewritten for human contributors.

- Reduced from 250 to ~100 lines
- Removed AGENTS.md dependency for humans
- Added critical conventions inline (activity logging, optimistic updates)
- Updated the contribution guide with the current `master`-based workflow, local quality checks, and database safety notes
- All relevant conventions now human-facing
---

## Architecture Decisions (Completed)

| Decision | Rationale | Status |
|----------|-----------|--------|
| Server Components by default | Performance + simpler data fetching | ✅ Applied |
| Custom session auth (not NextAuth) | Fine-grained control, simpler self-host | ✅ Applied |
| Drizzle ORM over Prisma | Type-safe, lightweight, no client gen | ✅ Applied |
| Pusher over raw WebSockets | Managed infra, simpler scaling | ✅ Applied |
| Bun over npm/pnpm | Faster install, native TS support | ✅ Applied |
| React Query + optimistic updates | Fast UI, easy rollback on error | ✅ Applied |
| Activity logging for tracked entity mutations | Audit history, snapshots, and export; some legacy mutation routes still need coverage review | Implemented with follow-up in TODO.md |
| Soft deletes over permanent DELETE | Preserves audit trail, recoverable data | ✅ Applied |

---

## Super Admin Improvements

### Active Session Management (July 2026)
> Users can view and revoke their own active sessions.

- `GET /api/sessions/me` — lists active sessions with IP, user agent, browser/OS detection
- `DELETE /api/sessions/me/[id]` — revokes a single session (cannot revoke current)
- `DELETE /api/sessions/me` — revokes all other sessions (keeps current)
- Settings page shows session list with device icon, browser, OS, IP, and "Active X ago"
- Current session highlighted with green badge, cannot be revoked
- "Revoke All Others" button when multiple sessions exist
- Optimistic UI updates with loading/error toasts

### Enhanced Toast Notifications (July 2026)
> Loading → success/error toasts for all CRUD mutations.

- Added `toast.loading()` in every `mutationFn` before the API call
- Loading toast transitions to `toast.success()` on completion or `toast.error()` on failure
- Applied to all 25 mutations across: `useTasks`, `useProjects`, `useTeams`, `useComments`, `useUsers`, `useMilestones`
- Optimistic updates and rollback logic preserved in `onMutate`/`onError`
- Sonner handles animated entrance/exit automatically

### Application Versioning (July 2026)
> Semantic versioning with UI display.

- Added `"version": "1.0.0"` to `package.json` as source of truth
- Added `NEXT_PUBLIC_APP_VERSION` env var for client-side access
- Version displayed in sidebar footer (visible to all users)
- Superadmin health panel shows both server version (from `package.json`) and client version (from env)
- Health API reads `package.json` at runtime

### Select Dropdown Fixes (July 2026)
> Fixed two UI bugs in superadmin panels.

- **Click propagation**: Role/status selects in users table no longer open the user detail modal when clicked — added `e.stopPropagation()` to prevent event bubbling to the `<tr>` row
- **Dropdown styling**: Native `<select>` dropdowns now render dark options consistently — added `color-scheme: dark` to `globals.css`, fixing all selects across every panel (users, trash, session details)

### User Impersonation (July 2026)
> Superadmin can impersonate any non-superadmin user to see the app from their perspective.

- **API**: `POST /api/super-admin/impersonate` — creates a session as target user, stores superadmin's original session in `tf_impersonator` cookie, skips `userSessions` insert (no lastLoginAt update)
- **API**: `POST /api/super-admin/impersonate/stop` — deletes impersonation session, restores superadmin session from impersonator cookie
- **Banner**: `ImpersonationBanner` component shows amber bar at top of dashboard with "Stop Impersonating" button
- **Layout**: Server-side `layout.tsx` detects impersonator cookie and passes `isImpersonating` prop to `ClientLayout`
- **UI**: "Impersonate" button in `UserDetailModal` (right-aligned, non-superadmin users only)
- **UI**: Inline impersonate icon button in `SuperAdminUsersPanel` actions column (non-superadmin users only)
- **Audit**: Impersonation logged with `action: "impersonated_user"`, `tag: "impersonation"`, `severity: "warning"`, and superadmin details in `details` field
- **Auth**: Exported `IMPERSONATOR_SESSION_COOKIE` constant from `src/lib/auth.ts`
- **Audit panels**: Added "Impersonation" to `tagLabels` and tag filter in `SuperAdminAuditPanel` and `AuditLogDetailModal`

### Comment Replies (July 2026)
> Threaded 1-level-deep replies on task comments with notifications and real-time updates.

- **DB**: Added `parentId` nullable self-referencing FK to `comments` table (migration `0010_past_kingpin.sql`)
- **API**: `POST /api/comments` accepts optional `parentId`; validates it exists, is not already a reply (enforces 1-level max nesting)
- **Notifications**: Replies notify parent comment author via `sendNotification()`; top-level comments still notify task assignee
- **Activity logging**: Log action descriptions distinguish replies (`"Replied to a comment on task: ..."`) vs top-level comments
- **Pusher broadcast**: Reply events broadcast on `task-${taskId}` channel for real-time updates across clients
- **Optimistic updates**: `useCreateComment` hook updated to include `parentId`; temp IDs replaced on success; `useDeleteComment` now also removes child replies optimistically
- **UI**: Reply button with count badge on each top-level comment; inline RichTextEditor reply form; nested replies displayed with left border indent (1 level deep); edit/delete still work on replies
- **Files**: `src/db/schema.ts`, `src/app/api/comments/route.ts`, `src/hooks/useComments.ts`, `src/hooks/useRealtime.ts`, `src/app/dashboard/projects/[id]/TaskDetailModal.tsx`

### Quick Task Assignment (July 2026)
> Rapidly assign or unassign users from kanban cards and the task detail modal.

- **Component**: `src/components/TaskAssigneePopover.tsx` — standalone avatar button that opens a searchable user dropdown
- **Features**: Avatar trigger, search filter by name, click to toggle assignment, optimistic UI update with rollback on error, toast notifications
- **Integration**: Wired into `KanbanBoard.tsx` (project board task cards), `KanbanBoardClient.tsx` (global kanban), and `TaskDetailModal.tsx` (read mode)
- **Notifications**: Reuses existing `/api/tasks/[id]` PATCH route; new assignee gets in-app + push notification automatically
- **Responsive**: Works at `size="sm"` (cards) and `size="md"` (modal)

### Task Modal Redesign (July 2026)
> Two-column layout with visual pickers, linked project badge, keyboard shortcuts, and responsive sizing.

- **Layout**: Two-column body on desktop (details left 3/5, activity right 2/5), stacked on mobile; full-screen on mobile, centered modal with max-w-3xl on desktop
- **Header**: Status badge with colored dot next to title, priority badge, clickable project link with color dot
- **Visual selectors**: Status and priority shown as pill buttons with colored dots in edit mode; read mode shows dot + label
- **Assignee**: Avatar + name display; edit mode shows user picker as clickable avatar/name pills
- **Keyboard shortcuts**: `Esc` to close/cancel/reply, `E` to enter edit mode
- **Activity section**: Right column shows comments and replies with relative timestamps, inline reply forms, nested display with left border
- **Files updated**: `src/app/dashboard/projects/[id]/TaskDetailModal.tsx`

### Keyboard Shortcuts (July 2026)
> Power-user keyboard shortcuts across the dashboard.

- `?` — toggles Keyboard Shortcuts help modal (works even when a modal is open)
- `n` — opens "Add task" form on todo column inside kanban pages; navigates to `/dashboard/kanban` from other pages
- `/` — focuses the primary search input on the current page (e.g., `kanban-search` on the kanban board)
- `Esc` — closes the help modal, then falls back to closing any open `[role="dialog"]` modal via its close button or synthetic Escape event
- Guards: `n` and `/` are suppressed when an `<input>`, `<textarea>`, or `contenteditable` is focused, and when any modal is already open
- New files: `src/hooks/useKeyboardShortcuts.ts`, `src/components/KeyboardShortcutsHelp.tsx`
- Wired into `ClientLayout.tsx` (header button + modal), `KanbanBoardClient.tsx`, and `KanbanBoard.tsx` (listeners for `keyboard:new-task`)

---

## How to Update This File

When a task from [TODO.md](TODO.md) is fully completed and merged:

1. Move its entry from TODO.md → DONE.md (this file)
2. Add the completion date in parentheses
3. Update any related documentation (STRUCTURE.md, AGENTS.md, README.md links)
4. Commit with: `docs(done): add <feature-name> to completed list`

---

## Kanban Drag-and-Drop Fix (July 2026)

Fixed **regression** where drag-and-drop became completely broken after a previous partial fix — tasks could only be dropped in the `todo` column and then appeared locked. Also restored smooth optimistic-move UX that had been lost.

**Root Causes:**
1. **Missing `DragOverlay`** — `handleDragOver` optimistically removed the task from the source column and inserted it into the target column. Without a `DragOverlay`, the original DOM element was unmounted, breaking `useSortable` transform continuity and causing the task to jump/appear locked.
2. **Stale `handleDragEnd` logic** — `handleDragEnd` used `columnsRef.current`, but `handleDragOver` had already mutated the state, making `activeColumn === overColumn` in every case. It then called `reorderTasks` instead of `updateTask` with a new `status`, so the backend never received the status change.
3. **No rollback on failure** — When the API call failed, the board stayed in the broken optimistic state.

**Fixes Applied:**
- Added `<DragOverlay>` to both `KanbanBoard.tsx` and `KanbanBoardClient.tsx` — renders the dragged task via a portal so the original element can unmount safely.
- Added `sourceColumnRef` + `snapshotRef` — captures original column key and full board snapshot on drag start.
- Rewrote `handleDragOver` to safely move tasks between columns using `prev` state lookups only.
- Rewrote `handleDragEnd` to use `sourceColumnRef` for the *original* column, `columnsRef.current` for the *target*, and `snapshotRef` for instant rollback on error or drop-outside.
- Handles drops on empty columns (`overId` matches column key).
- Handles same-column reorder vs cross-column move correctly.

**Files Changed:**
- `src/app/dashboard/kanban/KanbanBoardClient.tsx`
- `src/app/dashboard/projects/[id]/KanbanBoard.tsx`

---

## Notification System Bug Fixes (July 2026)

Resolved duplicate, missing, and incorrect notifications across the platform.

**Root Causes:**
1. **Duplicate broadcasts** — `sendNotification()` internally called `broadcastToSupergroup()` AND `maybeBroadcastToChannel()`, but every API route that called `sendNotification()` ALSO separately called `broadcastEvent()`. This meant every status change, assignment, and comment got broadcast twice to the Telegram supergroup.
2. **Personal messages leaked to supergroup** — In `sendNotification()`, the personal assignment message "Task Assigned to **You**" was broadcast to the entire supergroup alongside the DM to the user.
3. **No-op saves fired notifications** — The task PATCH route checked `if (status !== undefined)` instead of `if (statusChanged && before.status !== status)`. Saving a task without actually changing its status would still trigger a "status changed" notification.
4. **Missing notifications on Kanban moves** — If a task was unassigned, moving it between columns (status change) sent no notification at all because it was gated behind `task.assigneeId`.
5. **Missing deep links** — The `notifications` table had no `url` column, so in-app notification items could not navigate to the relevant task/project.

**Fixes Applied:**
- **Schema**: Added `url text` column to `notifications` table.
- **Separation of concerns**: Removed `broadcastToSupergroup` and `maybeBroadcastToChannel` from `sendNotification()`. `sendNotification()` now only sends direct-to-user notifications (in-app, push, Telegram DM). `broadcastEvent()` is called separately by API routes only for public/objective events.
- **No-op guard**: Task PATCH now tracks `statusChanged` and `assigneeChanged` by comparing the `before` snapshot to the request body. Notifications fire only when values actually change.
- **Kanban move fallback**: Status change notifications now fall back to the task creator when no assignee exists (instead of silently dropping).
- **Deep links**: All notification calls now include `url` pointing to the relevant task/project. `NotificationBell.tsx` navigates on click and shows an `ExternalLink` icon for linked notifications. API GET returns `url` field.
- **Better routing**: URLs changed from generic `/dashboard/tasks` to specific project paths (`/dashboard/projects/{projectId}`).

**Files Changed:**
- `src/db/schema.ts` — added `url` column to `notifications`
- `src/lib/notifications.ts` — removed internal broadcast from `sendNotification()`, added `url` to `sendInAppNotification()`
- `src/app/api/tasks/[id]/route.ts` — no-op guards, fallback to creator, proper broadcast separation
- `src/app/api/tasks/route.ts` — always broadcast task creation, removed conditional skip
- `src/app/api/notifications/route.ts` — return `url` field
- `src/hooks/useNotifications.ts` — added `url` to `NotificationItem` type
- `src/components/NotificationBell.tsx` — navigate on click, show link icon
- `drizzle/0012_confused_epoch.sql` — migration for new column

---

## Feature Flags System - Phase 1 (July 2026)

> Database-backed feature flag system with superadmin toggle UI and 60s in-memory cache.

**Phase 1 — Core infrastructure:**
- **DB**: Added `feature_flags` table (`key`, `enabled`, `label`, `description`, `category`, `createdAt`, `updatedAt`)
- **Migration**: `drizzle/0013_slim_dark_phoenix.sql`
- **Seed**: 7 default flags in `bootstrap.ts` (push, telegram, email, last seen, snapshots, audit, realtime)
- **Server helper**: `src/lib/feature-flags.ts` — `isFeatureEnabled()`, `getAllFlags()` with 60s cache, `invalidateFlagCache()`
- **Public API**: `GET /api/feature-flags` — returns enabled flags as `{ flags: Record<string, boolean> }`
- **Superadmin API**: `GET/PUT /api/super-admin/feature-flags` — full metadata list + batch update + cache invalidation
- **UI**: `SuperAdminFeatureFlagsPanel.tsx` — grouped by category, toggle switches, "Modified" badges, save button, optimistic updates with rollback
- **Tab**: Added "Feature Flags" tab to `SuperAdminClient.tsx`
- **Last-seen gating**: `last-seen.ts` now checks `isFeatureEnabled("tracking.lastSeen")` before writing; gate TODO removed from `auth.ts`

**Phase 2 — Completed (September 2026)**: Telegram, push, activity snapshots, audit logging, last-seen tracking, and realtime broadcasts are gated by their respective flags. See “Feature Flags Phase 2 — Gating” below.

**Files changed:**
- `src/db/schema.ts` — added `featureFlags` table
- `src/db/bootstrap.ts` — added `seedFeatureFlags()` helper
- `src/lib/feature-flags.ts` — new
- `src/lib/last-seen.ts` — gated by feature flag
- `src/lib/auth.ts` — removed stale TODO comment
- `src/app/api/feature-flags/route.ts` — new
- `src/app/api/super-admin/feature-flags/route.ts` — new
- `src/app/dashboard/super-admin/SuperAdminFeatureFlagsPanel.tsx` — new
- `src/app/dashboard/super-admin/SuperAdminClient.tsx` — added tab + import

---

## Dark/Light Theme Toggle (July 2026)

> Comprehensive theme system with semantic color tokens, system preference detection, and zero-FOUC class injection.

**Infrastructure**
- **CSS**: `@custom-variant dark (&:where(.dark, .dark *))` in `globals.css` drives Tailwind v4's dark mode via class strategy
- **Semantic tokens**: surface, text, border, and overlay tokens change with the selected theme. The custom `--slate-*` scale stays the same across themes; new theme-sensitive UI should use semantic tokens.
- **Custom tokens**: `--surface-page`, `--surface-card`, `--text-primary`, `--text-muted`, `--border-default`, `--overlay-hover`, `--overlay-active`, `--status-danger-bg`, etc. for theme-aware components
- **Anti-FOUC script**: Inline `<script>` in `layout.tsx` reads `localStorage` before hydration and applies `.dark` class to `<html>` instantly
- **Color scheme**: `color-scheme` CSS property set per-theme so native controls (scrollbars, inputs, selects) respect the active theme

**Theme Provider**
- `src/providers/ThemeProvider.tsx` — React context with `useSyncExternalStore` for system preference, `setTheme()`, `toggleTheme()`
- `useIsMounted()` SSR-safe hook for hydration-guarding theme-sensitive components
- Persists preference to `localStorage` key `vellum-theme`
- Three modes: `light`, `dark`, `system`

**UI**
- `src/components/ThemeToggle.tsx` — Sun/Moon icon button with dropdown menu (System / Light / Dark)
- Integrated into `ClientLayout.tsx` dashboard header next to Notification Bell
- Dropdown uses semantic tokens for consistent theming

**Edge Cases Handled**
- `prose-invert` → `prose dark:prose-invert` so prose content is readable in both themes
- `Toaster` from Sonner now follows `resolvedTheme` dynamically via `ThemeAwareToaster`
- Modal backdrops (`bg-black/50`, `bg-black/60`, `bg-black/70`) remain dark in both themes for visual hierarchy
- All remaining hardcoded `bg-white/*`, `border-white/*`, `text-white` references converted to semantic equivalents

**Files Changed**
- `src/app/globals.css` — theme tokens, `@custom-variant dark`, scrollbar colors
- `src/app/layout.tsx` — anti-FOUC script, `ThemeProvider` wrapper, `suppressHydrationWarning`
- `src/providers/ThemeProvider.tsx` — new
- `src/providers/QueryProvider.tsx` — `ThemeAwareToaster`
- `src/components/ThemeToggle.tsx` — new
- `src/app/dashboard/ClientLayout.tsx` — theme toggle integration
- `src/app/globals.css` — semantic tokens + `@custom-variant dark`
- `src/components/RichTextEditor.tsx` — `prose dark:prose-invert`, code color fix
- `src/components/ThemeToggle.tsx` — uses semantic tokens instead of hardcoded dark values
- 38 additional files — bulk replacement of hardcoded `slate`, `white`, `black` color classes via `scripts/apply-theme-tokens.ts`
- `scripts/apply-theme-tokens.ts` — bulk replacement script (committed as helper)

### Private Project Visibility Enforcement (August 2026)
> Enforce the `visibility` field on projects so private projects are only visible to their owner.

- **Shared helper** — `src/lib/project-visibility.ts` with `getTeamVisibleProjectIds()` and `buildProjectVisibilityCondition()`
- **API** — `GET /api/projects` filters by visibility
- **Server pages** — `projects/page.tsx`, `dashboard/page.tsx`, `kanban/page.tsx`, `projects/[id]/page.tsx` all enforce visibility
- **Detail page** — returns 404 for non-owners accessing private projects
- **Global kanban** — excludes tasks from inaccessible projects
- **Stats** — only counts visible projects
- **Current audit note** — The shared team-visibility helper still includes soft-deleted memberships; current API list/search and task-parent gaps are tracked in `TODO/api-access-audit.md`.

### Self-Service Password Change (August 2026)
> Users can change their own password from the Settings page.

- **API** — `POST /api/auth/change-password` with current password verification
- **UI** — "Change Password" section in `/dashboard/settings` with current/new/confirm fields
- **Validation** — current password correct, new password min 8 chars, passwords match
- **Audit** — activity logged for security trail

### UI: Searchable Team Multi-Select (August 2026)
> Replaced checkbox lists with a searchable, multi-select dropdown for team assignment.

- **New component** — `src/components/TeamMultiSelect.tsx` with search, keyboard navigation, tag chips
- **Create project form** — updated to use `TeamMultiSelect`
- **Edit project form** — updated to use `TeamMultiSelect`

### API Tokens & Agent Endpoints (September 2026)
> Per-user API token auth, selected token-authenticated task/comment/agent endpoints, activity attribution, and developer documentation. The published OpenAPI and Postman artifacts describe a subset of the application API, not every route.

- **DB**: Added `api_tokens` table (`userId`, `name`, `tokenHash`, `prefix`, `lastUsedAt`, `expiresAt`, `createdAt`) and `actorType` column to `activity_logs`
- **Auth**: `src/lib/api-auth.ts` — `getTokenUser()` validates Bearer tokens via prefix lookup + bcrypt verify, throttled `lastUsedAt` update
- **Auth integration**: `getSession()` updated to accept optional `req` and fall back to Bearer token auth; new `getSessionWithAuthMethod()` returns auth method
- **Token CRUD**: `GET/POST /api/tokens`, `DELETE /api/tokens/[id]` — create named tokens with optional expiry, show full token once, revoke
- **Agent endpoints**: task list/create/search/update/delete, claim/status/comment actions, and project list/search are available under `/api/agent/*`
- **Activity attribution**: Token-enabled task/comment mutation routes set `actorType: "agent"`; cookie-authenticated mutations set `actorType: "user"`
- **OpenAPI**: `src/lib/openapi.ts` — OpenAPI 3.0.3 spec for selected task, project, agent, and token endpoints at `GET /api/docs`; bearer support is endpoint-specific
- **Postman**: `src/lib/postman.ts` — Postman Collection v2.1.0 examples for task/agent requests plus a cookie-login flow for session-only token management at `GET /api/docs/postman`
- **API docs page**: `/docs/api` — overview of selected integration endpoints, authentication notes, and machine-readable spec links
- **Agent docs page**: `/docs/agents` — REST and in-repository MCP setup, endpoint/tool scope, workflow examples, and access caveats
- **UI**: `ApiTokensSection` in Settings — create, list, revoke tokens with reveal-once alert
- **Audit UI**: Agent badge displayed on activity log entries with `actorType: "agent"` in both list and detail views
- **Migration**: `drizzle/0016_api_tokens.sql`

### Feature Flags Phase 2 — Gating (September 2026)
> Gated remaining optional features behind feature flags.

- `src/lib/telegram.ts` — `sendTelegramNotification()` checks `notifications.telegram` flag
- `src/lib/push.ts` — `sendPushNotification()` checks `notifications.push` flag
- `src/lib/audit.ts` — `writeActivityLog()` checks `audit.enabled` flag; snapshot writes gated by `tracking.activitySnapshots`
- `src/lib/pusher-broadcast.ts` — both broadcast functions check `realtime.enabled` flag
- All gates use `isFeatureEnabled()` with 60s cache; disabled features skip all logic, DB writes, and side effects

### Database Indexes (September 2026)
> Performance indexes for commonly queried columns.

- `tasks` — `project_id`, `status`, `assignee_id`, composite `(project_id, status)`
- `activity_logs` — `user_id`, composite `(entity_type, entity_id)`, `created_at`
- `sessions` — `user_id`
- `notifications` — `user_id`, composite `(user_id, read)`
- `team_members` — `user_id`, `team_id`
- `comments` — `task_id`
- `push_subscriptions` — `user_id`
- Migration: `drizzle/0018_thin_ma_gnuci.sql`

### Changelog (September 2026)
> Added `CHANGELOG.md` following Keep a Changelog format.

---

*Last reviewed: December 14, 2026*
